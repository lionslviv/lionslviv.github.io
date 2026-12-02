-- Посилення форм після аудиту 02.12.2026. Застосовувати в SQL Editor після 20261201000000_feedback_fk_fix.sql.
-- Після застосування прогнати tests/rls_roles.sql (очікується passed = total).
--
-- 1) Дату створення задає база. Раніше відвідувач міг сам передати created_at (наприклад, 2020 рік):
--    такі записи не потрапляли у вікно «за останні 10 хвилин», тож ліміти відгуків, заявок, побажань
--    і коментарів обходилися повністю, а коментар чи відгук отримував довільну дату.
-- 2) Ліміт на одну адресу для форм без входу. Раніше ліміт був лише спільний на всіх, тож один скрипт
--    міг вичерпати його і закрити форму для решти відвідувачів. IP не зберігається: лише хеш із сіллю дня.
-- 3) Опис файлів у побажанні перевіряється по полях. Раніше запис без name чи з мегабайтом зайвих даних
--    проходив, а вкладка «Побажання» в адмінці на такому записі переставала показувати всі звернення.
-- 4) Квота на файли побажань для одного акаунта (60 файлів, 250 МБ), щоб один акаунт не заповнив сховище.
-- 5) Довжини полів, які могли рости без меж (RSVP, підпис фото, журнал), і денний ліміт коментарів.

-- ---------- 1. Дата створення з бази ----------
-- security invoker: для запитів з сайту current_user = anon або authenticated. Відновлення з копії
-- і ручні правки в SQL Editor (postgres) дати не чіпають.
create or replace function public.stamp_created_at() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then
    return new;
  end if;
  new.created_at := now();
  return new;
end $$;

drop trigger if exists a_stamp_created_at on public.reviews;
create trigger a_stamp_created_at before insert on public.reviews for each row execute function public.stamp_created_at();
drop trigger if exists a_stamp_created_at on public.contact_requests;
create trigger a_stamp_created_at before insert on public.contact_requests for each row execute function public.stamp_created_at();
drop trigger if exists a_stamp_created_at on public.site_feedback;
create trigger a_stamp_created_at before insert on public.site_feedback for each row execute function public.stamp_created_at();
drop trigger if exists a_stamp_created_at on public.comments;
create trigger a_stamp_created_at before insert on public.comments for each row execute function public.stamp_created_at();
drop trigger if exists a_stamp_created_at on public.photos;
create trigger a_stamp_created_at before insert on public.photos for each row execute function public.stamp_created_at();

-- Час запису в журналі дій теж задає база
create or replace function public.set_audit_actor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.actor_id := auth.uid();
  new.at := now();
  select coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1)) into new.actor_name
  from public.profiles p where p.id = auth.uid();
  return new;
end $$;

-- ---------- 2. Ліміт на одну адресу для форм без входу ----------
-- Адреса відвідувача із заголовків запиту (PostgREST кладе їх у request.headers).
-- CF-Connecting-IP ставить Cloudflare перед Supabase; якщо його немає, беремо перший запис X-Forwarded-For.
-- IPv6 рахуємо на мережу /64. null = адреси немає (запит не через API): тоді діє лише спільний ліміт.
create or replace function public.request_ip() returns text
language plpgsql stable set search_path = public as $$
declare
  h json;
  ip text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    return null;
  end;
  if h is null then return null; end if;
  ip := nullif(trim(h ->> 'cf-connecting-ip'), '');
  if ip is null then
    ip := nullif(trim(split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)), '');
  end if;
  if ip is null or ip !~ '^[0-9a-fA-F:.]{3,45}$' then return null; end if;
  ip := regexp_replace(lower(ip), '^::ffff:(\d+\.\d+\.\d+\.\d+)$', '\1');
  begin
    if family(ip::inet) = 6 then
      ip := host(network(set_masklen(ip::inet, 64))) || '/64';
    else
      ip := host(ip::inet);
    end if;
  exception when others then
    return null;
  end;
  return ip;
end $$;

create table if not exists public.form_salt (
  day date primary key,
  salt text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
create table if not exists public.form_usage (
  id bigint generated always as identity primary key,
  form text not null check (char_length(form) <= 40),
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);
create index if not exists form_usage_lookup on public.form_usage (form, ip_hash, created_at);
alter table public.form_salt enable row level security;
alter table public.form_usage enable row level security;
-- Політик немає навмисно: через REST ці таблиці не читає і не пише ніхто.
revoke all on public.form_salt, public.form_usage from public, anon, authenticated;

-- Хеш адреси із сіллю дня (Київ). Сіль випадкова, зберігається два дні: після цього хеш не відновити.
create or replace function public.form_ip_hash(p_ip text) returns text
language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Europe/Kyiv')::date;
  s text;
begin
  insert into public.form_salt (day) values (d) on conflict (day) do nothing;
  select salt into s from public.form_salt where day = d;
  return encode(sha256(convert_to(p_ip || '|' || s, 'UTF8')), 'hex');
end $$;

-- Не більше p_per_ip записів форми p_form з однієї адреси за 10 хвилин. Записує використання.
create or replace function public.form_ip_limit(p_form text, p_per_ip int default 5) returns void
language plpgsql security definer set search_path = public as $$
declare
  ip text := public.request_ip();
  h text;
begin
  if ip is null then return; end if;
  delete from public.form_salt where day < (now() at time zone 'Europe/Kyiv')::date - 1;
  delete from public.form_usage where created_at < now() - interval '1 day';
  h := public.form_ip_hash(ip);
  if (select count(*) from public.form_usage where form = p_form and ip_hash = h and created_at > now() - interval '10 minutes') >= greatest(p_per_ip, 1) then
    raise exception 'Too many messages from this address, try again later' using errcode = 'P0001';
  end if;
  insert into public.form_usage (form, ip_hash) values (p_form, h);
end $$;

revoke all on function public.request_ip() from public, anon, authenticated;
revoke all on function public.form_ip_hash(text) from public, anon, authenticated;
revoke all on function public.form_ip_limit(text, int) from public, anon, authenticated;

-- Відгуки: 5 з однієї адреси і 40 разом за 10 хвилин (було лише 20 разом)
create or replace function public.reviews_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Too many reviews, try again later' using errcode = 'P0001';
  end if;
  perform public.form_ip_limit('reviews', 5);
  return new;
end $$;

-- Заявки: так само
create or replace function public.requests_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_requests where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Too many requests, try again later' using errcode = 'P0001';
  end if;
  perform public.form_ip_limit('requests', 5);
  return new;
end $$;

-- Побажання: з акаунта до 5 за 10 хвилин (як було); без входу 5 з однієї адреси і 30 разом (було 10 разом)
create or replace function public.site_feedback_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.author_id is not null then
    if (select count(*) from public.site_feedback where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 5 then
      raise exception 'Too many messages, try again later' using errcode = 'P0001';
    end if;
  else
    if (select count(*) from public.site_feedback where author_id is null and created_at > now() - interval '10 minutes') >= 30 then
      raise exception 'Too many messages, try again later' using errcode = 'P0001';
    end if;
    perform public.form_ip_limit('feedback', 5);
  end if;
  return new;
end $$;

-- Коментарі: до 5 за хвилину (як було) і до 60 за добу з одного акаунта
create or replace function public.comments_rate_limit() returns trigger language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.comments where author_id = new.author_id and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'Too many comments, try again in a minute' using errcode = 'P0001';
  end if;
  if (select count(*) from public.comments where author_id = new.author_id and created_at > now() - interval '1 day') >= 60 then
    raise exception 'Too many comments today, try again tomorrow' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- ---------- 3. Опис файлів у побажанні ----------
-- Кожен запис: { path, name, size, type } з правильними типами, шлях лише у власній папці, без зайвого обсягу.
create or replace function public.feedback_files_ok(f jsonb) returns boolean
language sql stable set search_path = public as $$
  select jsonb_typeof(f) = 'array'
    and jsonb_array_length(f) <= 8
    and octet_length(f::text) <= 8000
    and (jsonb_array_length(f) = 0 or (
      auth.uid() is not null
      and not exists (
        select 1 from jsonb_array_elements(f) e
        where jsonb_typeof(e) <> 'object'
          or jsonb_typeof(e -> 'path') is distinct from 'string'
          or jsonb_typeof(e -> 'name') is distinct from 'string'
          or jsonb_typeof(e -> 'type') is distinct from 'string'
          or jsonb_typeof(e -> 'size') is distinct from 'number'
          or (e ->> 'path') not like auth.uid()::text || '/%'
          or position('..' in (e ->> 'path')) > 0
          or char_length(e ->> 'path') > 200
          or char_length(e ->> 'name') not between 1 and 200
          or char_length(e ->> 'type') > 120
      )
    ))
$$;

-- ---------- 4. Квота на файли побажань ----------
-- security definer: рахує файли автора у приватному бакеті. Якщо порахувати не вдалося, завантаження не блокуємо.
create or replace function public.feedback_quota_ok() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  n bigint;
  bytes bigint;
begin
  if auth.uid() is null then return false; end if;
  if public.is_editor() then return true; end if;
  select count(*), coalesce(sum(nullif(o.metadata ->> 'size', '')::bigint), 0) into n, bytes
  from storage.objects o
  where o.bucket_id = 'feedback-files' and o.name like auth.uid()::text || '/%';
  return n < 60 and bytes < 250 * 1024 * 1024;
exception when others then
  return true;
end $$;
revoke all on function public.feedback_quota_ok() from public, anon;
grant execute on function public.feedback_quota_ok() to authenticated;

drop policy if exists "feedback files: upload own folder" on storage.objects;
create policy "feedback files: upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'feedback-files' and (storage.foldername(name))[1] = auth.uid()::text
    and position('..' in name) = 0 and public.feedback_quota_ok());

-- ---------- 5. Довжини полів ----------
-- not valid: наявні рядки не перевіряються, нові й змінені перевіряються.
alter table public.event_rsvps drop constraint if exists event_rsvps_slug_format;
alter table public.event_rsvps add constraint event_rsvps_slug_format check (event_slug ~ '^[a-z0-9][a-z0-9-]{0,99}$') not valid;
alter table public.photos drop constraint if exists photos_text_len;
alter table public.photos add constraint photos_text_len check (
  album_slug ~ '^[a-z0-9][a-z0-9-]{0,99}$' and char_length(storage_path) <= 300 and char_length(coalesce(caption, '')) <= 500
) not valid;
alter table public.audit_log drop constraint if exists audit_log_action_len;
alter table public.audit_log add constraint audit_log_action_len check (char_length(action) <= 500) not valid;
alter table public.role_invites drop constraint if exists role_invites_email_len;
alter table public.role_invites add constraint role_invites_email_len check (char_length(email) between 3 and 200) not valid;

-- ---------- 6. Побажання: час зміни статусу ----------
-- Адмінка показувала «Оновлено ... ким» з часом останньої правки (наприклад, нотатки), а не часом,
-- коли редактор узяв звернення в роботу. Час зміни статусу тепер окремий і його задає база.
alter table public.site_feedback add column if not exists handled_at timestamptz;

create or replace function public.site_feedback_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  new.kind := old.kind; new.page := old.page; new.message := old.message; new.name := old.name; new.email := old.email;
  new.files := old.files; new.consent_publish := old.consent_publish; new.created_at := old.created_at;
  -- автора можна лише прибрати (видалення акаунта), але не замінити
  new.author_id := case when new.author_id is null then null else old.author_id end;
  if new.status is distinct from old.status then
    new.handled_by := auth.uid();
    new.handled_at := now();
    select coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1)) into new.handled_name
    from public.profiles p where p.id = auth.uid();
  else
    new.handled_by := case when new.handled_by is null then null else old.handled_by end;
    new.handled_name := old.handled_name;
    new.handled_at := old.handled_at;
  end if;
  return new;
end $$;

drop policy if exists "feedback: anyone sends" on public.site_feedback;
create policy "feedback: anyone sends" on public.site_feedback for insert with check (
  status = 'new' and admin_note is null and handled_by is null and handled_name is null and handled_at is null
  and author_id is not distinct from auth.uid()
  and public.feedback_files_ok(files)
);
