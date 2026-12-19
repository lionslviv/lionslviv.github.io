-- Детальні біографії членів клубу, які бачать лише члени клубу після входу.
--
-- Навіщо: на публічній сторінці профілю коротке біо з коду (content.ts), а повний текст,
-- який учасник надіслав клубу, показується лише членам (роль member, editor чи admin).
-- Тексти зберігаються лише в базі: репозиторій публічний, тож у коді їх немає.
-- Вносить і змінює адміністратор (SQL Editor), читають члени клубу через RLS.
-- Абзаци розділяються порожнім рядком; HTML не підтримується, сторінка виводить текст через textContent.
-- Повторний запуск безпечний.

create table if not exists public.member_bios (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,64}$'),
  bio_en text check (char_length(bio_en) <= 8000),
  bio_uk text check (char_length(bio_uk) <= 8000),
  bio_da text check (char_length(bio_da) <= 8000),
  updated_at timestamptz not null default now()
);

alter table public.member_bios enable row level security;
revoke all on public.member_bios from anon, public;
grant select, insert, update, delete on public.member_bios to authenticated;

drop policy if exists "member_bios: members read" on public.member_bios;
create policy "member_bios: members read" on public.member_bios
  for select using (public.is_member());

drop policy if exists "member_bios: admin writes" on public.member_bios;
create policy "member_bios: admin writes" on public.member_bios
  for all using (public.is_admin()) with check (public.is_admin());
