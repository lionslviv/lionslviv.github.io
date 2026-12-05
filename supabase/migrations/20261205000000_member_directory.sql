-- Контакти і дні народження членів клубу з анкет вступу, які вносить адміністратор.
--
-- Навіщо: не всі члени мають акаунт на сайті і заповнили контакти в кабінеті.
-- Дані зберігаються лише в базі (у публічному репозиторії їх немає), таблицю бачить і змінює лише адмін.
-- Показ: member_contacts(slug) і member_birthdays() віддають дані лише члену клубу
-- (роль member, editor чи admin, яку видає адміністратор). Якщо власник профілю сам відкрив
-- контакти в кабінеті, показуються його власні телефон і email, а порожні поля доповнюються з анкети.
-- День народження: лише день і місяць ('MM-DD'), без року.

create table if not exists public.member_directory (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,64}$'),
  phone text check (char_length(phone) <= 40),
  contact_email text check (char_length(contact_email) <= 120),
  birthday text check (birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),
  updated_at timestamptz not null default now()
);

alter table public.member_directory enable row level security;
revoke all on public.member_directory from anon, public;
grant select, insert, update, delete on public.member_directory to authenticated;

drop policy if exists "member_directory: admin only" on public.member_directory;
create policy "member_directory: admin only" on public.member_directory
  for all using (public.is_admin()) with check (public.is_admin());

-- Повертає один рядок: контакти власника (якщо він їх відкрив) або з анкети, плюс день народження.
drop function if exists public.member_contacts(text);
create function public.member_contacts(p_slug text)
returns table (full_name text, phone text, contact_email text, telegram text, linkedin text, birthday text)
language sql stable security definer set search_path = public as $$
  with p as (
    select * from public.profiles where show_contacts and member_slug = p_slug limit 1
  ), d as (
    select * from public.member_directory where slug = p_slug
  )
  select p.full_name,
         coalesce(nullif(p.phone, ''), d.phone),
         coalesce(nullif(p.contact_email, ''), d.contact_email),
         p.telegram, p.linkedin, d.birthday
  from (select 1) one
  left join p on true
  left join d on true
  where public.is_member() and (p.member_slug is not null or d.slug is not null)
$$;

-- Дні народження для календаря подій (лише членам клубу).
create or replace function public.member_birthdays()
returns table (slug text, birthday text)
language sql stable security definer set search_path = public as $$
  select d.slug, d.birthday from public.member_directory d
  where public.is_member() and d.birthday is not null
  order by d.birthday
$$;

revoke all on function public.member_contacts(text) from public, anon;
revoke all on function public.member_birthdays() from public, anon;
grant execute on function public.member_contacts(text) to authenticated;
grant execute on function public.member_birthdays() to authenticated;
