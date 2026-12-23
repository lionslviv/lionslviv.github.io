-- Дні народження лише в одному місці: `birthday` у src/data/content.ts (публічний календар, /events.ics, профіль).
-- Копія в member_directory більше не потрібна: сайт її не читає, а дві копії могли розійтися.
-- Застосовувати в SQL Editor після 20261220000000_member_bios.sql. Потім прогнати tests/rls_roles.sql (passed = total).
-- Телефони й email залишаються без змін. Можна виконати повторно. Сайт працює і до, і після міграції.

drop function if exists public.member_birthdays();

-- Та сама функція, що в 20261205000000, без дня народження.
drop function if exists public.member_contacts(text);
create function public.member_contacts(p_slug text)
returns table (full_name text, phone text, contact_email text, telegram text, linkedin text)
language sql stable security definer set search_path = public as $$
  with p as (
    select * from public.profiles where show_contacts and member_slug = p_slug limit 1
  ), d as (
    select * from public.member_directory where slug = p_slug
  )
  select p.full_name,
         coalesce(nullif(p.phone, ''), d.phone),
         coalesce(nullif(p.contact_email, ''), d.contact_email),
         p.telegram, p.linkedin
  from (select 1) one
  left join p on true
  left join d on true
  where public.is_member() and (p.member_slug is not null or d.slug is not null)
$$;
revoke all on function public.member_contacts(text) from public, anon;
grant execute on function public.member_contacts(text) to authenticated;

alter table public.member_directory drop column if exists birthday;
