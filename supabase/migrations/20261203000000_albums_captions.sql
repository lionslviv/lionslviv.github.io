-- Альбоми галереї в базі, підписи до фото, обкладинка альбому. Застосовувати в SQL Editor після 20261202000000_forms_hardening.sql.
-- Після застосування прогнати tests/rls_roles.sql (очікується passed = total).
--
-- 1) Таблиця albums: назва (EN/UA), дата, звʼязок з подією, обкладинка, «приховано». Редактори керують в адмінці
--    (вкладка «Альбоми»). Альбом із коду (src/data/content.ts) з тим самим slug отримує назву й обкладинку з бази.
-- 2) Альбом створюється автоматично, щойно редактор схвалює перше фото: назва й дата беруться з події з тим самим slug.
--    Альбом події «лише для членів клубу» або чернетки створюється прихованим: редактор сам вирішує, чи показувати його.
-- 3) Фото прихованого альбому не видно на сайті й через API (раніше схвалене фото бачив будь-хто).
-- 4) Підписи до фото двома мовами (caption_en, caption_uk) задає редактор у модерації.
-- Код сайту працює і до, і після міграції: без таблиці albums альбоми, як і раніше, будуються з подій.

-- ---------- 1. Альбоми ----------
create table if not exists public.albums (
  slug text primary key,
  title_en text not null default '',
  title_uk text not null default '',
  album_date date,
  event_slug text,
  cover_path text,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint albums_format check (
    slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'
    and (event_slug is null or event_slug ~ '^[a-z0-9][a-z0-9-]{0,99}$')
    and char_length(title_en) <= 160 and char_length(title_uk) <= 160
    -- обкладинка: фото з бази (albums/<slug>/...) або фото альбому з коду (/gallery/<slug>/<файл>)
    and (cover_path is null or (
      char_length(cover_path) <= 300 and position('..' in cover_path) = 0
      and (cover_path ~ '^albums/[a-z0-9][a-z0-9-]{0,99}/[A-Za-z0-9._-]+$' or cover_path ~ '^/gallery/[a-z0-9][a-z0-9-]{0,99}/[A-Za-z0-9._-]+$')
    ))
  )
);
alter table public.albums enable row level security;

drop policy if exists "albums: public" on public.albums;
create policy "albums: public" on public.albums for select using (not hidden);
drop policy if exists "albums: editors" on public.albums;
create policy "albums: editors" on public.albums for all using (public.is_editor()) with check (public.is_editor());
grant select on public.albums to anon, authenticated;
grant insert, update, delete on public.albums to authenticated;

-- Дату створення і зміни задає база
create or replace function public.albums_touch() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if current_user not in ('postgres', 'service_role', 'supabase_admin') then new.created_at := now(); end if;
  else
    new.created_at := old.created_at;
    new.slug := old.slug; -- адреса альбому і привʼязка фото до нього не змінюються
  end if;
  return new;
end $$;
drop trigger if exists albums_touch on public.albums;
create trigger albums_touch before insert or update on public.albums for each row execute function public.albums_touch();

-- Чи видно альбом на сайті (немає запису = видно, як і раніше). security definer: політика фото
-- перевіряє прихований альбом, якого анонім сам не бачить.
create or replace function public.album_visible(p_slug text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.albums a where a.slug = p_slug and a.hidden)
$$;
revoke all on function public.album_visible(text) from public;
grant execute on function public.album_visible(text) to anon, authenticated;

-- ---------- 2. Автоматичний альбом після схвалення фото ----------
create or replace function public.photos_auto_album() returns trigger
language plpgsql security definer set search_path = public as $$
declare ev record;
begin
  if new.status <> 'approved' or exists (select 1 from public.albums where slug = new.album_slug) then
    return new;
  end if;
  select e.title_en, e.title_uk, (e.starts_at at time zone 'Europe/Kyiv')::date as d, e.visibility, e.status
    into ev from public.events e where e.slug = new.album_slug;
  if found then
    insert into public.albums (slug, title_en, title_uk, album_date, event_slug, hidden)
    values (new.album_slug, ev.title_en, ev.title_uk, ev.d, new.album_slug, ev.visibility = 'members' or ev.status <> 'published')
    on conflict (slug) do nothing;
  else
    -- Подія з коду (регулярна зустріч) або альбом без події: назву й дату сайт бере з коду, редактор може уточнити
    insert into public.albums (slug, event_slug) values (new.album_slug, new.album_slug) on conflict (slug) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.photos_auto_album() from public, anon, authenticated;
drop trigger if exists photos_auto_album on public.photos;
create trigger photos_auto_album after insert or update of status on public.photos for each row execute function public.photos_auto_album();

-- ---------- 3. Фото прихованого альбому ----------
drop policy if exists "photos: approved or own" on public.photos;
create policy "photos: approved or own" on public.photos for select using (
  (status = 'approved' and public.album_visible(album_slug)) or uploaded_by = auth.uid() or public.is_editor()
);

-- ---------- 4. Підписи до фото ----------
alter table public.photos add column if not exists caption_en text;
alter table public.photos add column if not exists caption_uk text;
alter table public.photos drop constraint if exists photos_caption_len;
alter table public.photos add constraint photos_caption_len check (char_length(coalesce(caption_en, '')) <= 300 and char_length(coalesce(caption_uk, '')) <= 300);

-- Член клубу не задає підпис сам: підписи бачить кожен відвідувач, тож їх пише редактор у модерації
drop policy if exists "photos: members add" on public.photos;
create policy "photos: members add" on public.photos for insert with check (
  public.is_member() and uploaded_by = auth.uid() and status = 'pending'
  and storage_path like 'albums/%' and position('..' in storage_path) = 0
  and caption_en is null and caption_uk is null
);
