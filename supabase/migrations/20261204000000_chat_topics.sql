-- Аналітика помічника сайту: які теми питають і на що сайт не має відповіді. Застосовувати після 20261203000000_albums_captions.sql.
-- Після застосування прогнати tests/rls_roles.sql (очікується passed = total) і передеплоїти функцію помічника (lib.ts).
--
-- Зберігаємо лише лічильники: день (Київ), мова відповіді, тема зі списку, розділ сайту, чи знайшлася відповідь.
-- Жодного тексту запитання, IP, хешу чи ідентифікатора відвідувача: окреме запитання з таблиці не відновити.
-- Тему обирає модель із закритого списку (TOPICS у supabase/functions/chat/lib.ts), база перевіряє той самий список.
-- Пише лише Edge Function (service_role) через chat_stat; читають редактори й адміни (адмінка → «Помічник»).
-- Записи старші за два роки видаляються.

create table if not exists public.chat_topics (
  day date not null,
  lang text not null check (lang in ('en', 'uk')),
  topic text not null check (topic in ('about', 'lions', 'members', 'events', 'news', 'projects', 'join', 'donate', 'contacts', 'website', 'other', 'offtopic')),
  section text not null check (section ~ '^[a-z0-9-]{1,40}$'),
  answered boolean,
  n integer not null default 0 check (n >= 0),
  constraint chat_topics_key unique nulls not distinct (day, lang, topic, section, answered)
);
create index if not exists chat_topics_day on public.chat_topics (day);

alter table public.chat_topics enable row level security;
drop policy if exists "chat_topics: editors read" on public.chat_topics;
create policy "chat_topics: editors read" on public.chat_topics for select using (public.is_editor());
revoke all on public.chat_topics from public, anon, authenticated;
grant select on public.chat_topics to authenticated;

create or replace function public.chat_stat(p_lang text, p_topic text, p_answered boolean, p_section text)
returns void
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Europe/Kyiv')::date;
begin
  -- Невідоме значення не зберігаємо як є: тема й розділ стають other, мова en
  insert into public.chat_topics (day, lang, topic, section, answered, n)
  values (
    d,
    case when p_lang = 'uk' then 'uk' else 'en' end,
    case when p_topic in ('about', 'lions', 'members', 'events', 'news', 'projects', 'join', 'donate', 'contacts', 'website', 'other', 'offtopic') then p_topic else 'other' end,
    case when p_section ~ '^[a-z0-9-]{1,40}$' then p_section else 'other' end,
    p_answered,
    1
  )
  on conflict on constraint chat_topics_key do update set n = public.chat_topics.n + 1;
  delete from public.chat_topics where day < d - 730;
end $$;
revoke all on function public.chat_stat(text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.chat_stat(text, text, boolean, text) to service_role;
