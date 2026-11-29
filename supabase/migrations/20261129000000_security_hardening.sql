-- Посилення безпеки після аудиту 29.11.2026. Застосовувати в SQL Editor після 20261128000000_site_feedback.sql.
-- Після застосування прогнати tests/rls_roles.sql (очікується passed = total).
--
-- 1) Email авторів відгуків більше не видно через публічний REST (раніше select на всі колонки reviews мали anon і authenticated).
-- 2) Роль із запрошення отримує лише акаунт з підтвердженим email.
-- 3) Члени клубу не бачать чернеток подій.
-- 4) Сховище public-media: без переліку файлів для всіх (фото на модерації не можна перебрати), члени клубу вантажать лише в albums/.
-- 5) Обмеження частоти для відгуків і заявок без входу, довжини полів, формат slug, шляхи файлів без "..".

-- ---------- 1. Відгуки: email бачать лише редактори ----------
revoke select on public.reviews from anon, authenticated;
grant select (id, author_name, author_kind, body, consent_publish, status, created_at) on public.reviews to anon, authenticated;

create or replace function public.reviews_for_editors(p_limit int default 200)
returns setof public.reviews
language sql stable security definer set search_path = public as $$
  select * from public.reviews where public.is_editor() order by created_at desc limit least(greatest(p_limit, 1), 500)
$$;
revoke all on function public.reviews_for_editors(int) from public, anon;
grant execute on function public.reviews_for_editors(int) to authenticated;

alter table public.reviews drop constraint if exists reviews_email_len;
alter table public.reviews add constraint reviews_email_len check (email is null or char_length(email) <= 200) not valid;

-- ---------- 2. Запрошення лише для підтвердженого email ----------
-- Раніше роль із запрошення ставилась уже під час реєстрації, до підтвердження email:
-- непідтверджений акаунт з чужою адресою міг отримати роль редактора чи адміна.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id, new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when new.email_confirmed_at is not null
      then coalesce((select role from public.role_invites where lower(email) = lower(new.email)), 'user')
      else 'user' end
  );
  return new;
end $$;

-- Підтвердження email (посилання з листа або Google) застосовує запрошення
create or replace function public.apply_invite_on_confirm() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.app_role;
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    select role into r from public.role_invites where lower(email) = lower(new.email);
    if r is not null then
      update public.profiles set role = r where id = new.id and role = 'user';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row execute function public.apply_invite_on_confirm();

create or replace function public.apply_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles p set role = new.role
  from auth.users u
  where u.id = p.id and lower(u.email) = lower(new.email) and u.email_confirmed_at is not null;
  return new;
end $$;

-- ---------- 3. Члени клубу бачать лише опубліковані події ----------
drop policy if exists "events: members" on public.events;
create policy "events: members" on public.events for select using (public.is_member() and status = 'published');

-- ---------- 4. Сховище public-media ----------
-- Публічні файли віддаються за прямим посиланням і без цієї політики. Перелік файлів
-- (і видалення, якому потрібен select) лишаємо редакторам.
drop policy if exists "media: read all" on storage.objects;
drop policy if exists "media: editors read" on storage.objects;
create policy "media: editors read" on storage.objects for select to authenticated
  using (bucket_id = 'public-media' and public.is_editor());
drop policy if exists "media: members upload" on storage.objects;
create policy "media: members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media' and public.is_member() and position('..' in name) = 0
    and ((storage.foldername(name))[1] = 'albums' or public.is_editor()));

drop policy if exists "photos: members add" on public.photos;
create policy "photos: members add" on public.photos for insert with check (
  public.is_member() and uploaded_by = auth.uid() and status = 'pending'
  and storage_path like 'albums/%' and position('..' in storage_path) = 0
);

-- ---------- 5. Файли побажань без ".." у шляху ----------
create or replace function public.feedback_files_ok(f jsonb) returns boolean
language sql stable set search_path = public as $$
  select jsonb_typeof(f) = 'array'
    and jsonb_array_length(f) <= 8
    and (jsonb_array_length(f) = 0 or (
      auth.uid() is not null
      and not exists (
        select 1 from jsonb_array_elements(f) e
        where jsonb_typeof(e) <> 'object'
          or coalesce(e ->> 'path', '') not like auth.uid()::text || '/%'
          or position('..' in coalesce(e ->> 'path', '')) > 0
          or char_length(coalesce(e ->> 'name', '')) > 200
      )
    ))
$$;

-- ---------- 6. Частота відгуків і заявок ----------
create or replace function public.reviews_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Too many reviews, try again later' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists reviews_rate_limit on public.reviews;
create trigger reviews_rate_limit before insert on public.reviews for each row execute function public.reviews_rate_limit();

create or replace function public.requests_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_requests where created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'Too many requests, try again later' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists requests_rate_limit on public.contact_requests;
create trigger requests_rate_limit before insert on public.contact_requests for each row execute function public.requests_rate_limit();

-- ---------- 7. Формат slug і довжини полів профілю ----------
-- slug потрапляє в адреси статичних сторінок і в ICS: лише малі латинські літери, цифри, дефіс.
-- not valid: наявні рядки не перевіряються, нові й змінені перевіряються.
alter table public.posts drop constraint if exists posts_slug_format;
alter table public.posts add constraint posts_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{0,99}$') not valid;
alter table public.events drop constraint if exists events_slug_format;
alter table public.events add constraint events_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{0,99}$') not valid;

alter table public.profiles drop constraint if exists profiles_text_len;
alter table public.profiles add constraint profiles_text_len check (
  char_length(full_name) <= 120 and char_length(coalesce(profession, '')) <= 120 and char_length(coalesce(club_position, '')) <= 120
) not valid;
alter table public.comments drop constraint if exists comments_target_len;
alter table public.comments add constraint comments_target_len check (char_length(target) <= 120) not valid;
