-- Помічник сайту (чат на Claude API): ліміти запитів.
-- Сама функція чату: supabase/functions/chat (Edge Function, ключ Anthropic лише в секретах Supabase).
-- Таблицю і функцію бачить лише service_role (Edge Function), не анонім і не користувачі.
-- IP-адресу не зберігаємо: лише SHA-256 від IP і дати, тож записи різних днів не пов'язати між собою.

create table if not exists public.chat_usage (
  id bigint generated always as identity primary key,
  ip_hash text not null check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now()
);
create index if not exists chat_usage_ip_time on public.chat_usage (ip_hash, created_at);
create index if not exists chat_usage_time on public.chat_usage (created_at);

alter table public.chat_usage enable row level security;
-- Політик немає навмисно: через REST таблицю не читає і не пише ніхто, крім service_role.
revoke all on public.chat_usage from public, anon, authenticated;

-- Перевіряє ліміти і, якщо можна, записує запит. Повертає 'ok', 'ip' (забагато з однієї адреси) або 'day' (денний ліміт сайту).
-- Ліміти задає Edge Function (змінні CHAT_LIMIT_IP і CHAT_LIMIT_DAY), тут лише межі на випадок помилки.
create or replace function public.chat_allow(p_ip_hash text, p_per_ip int default 15, p_per_day int default 300)
returns text
language plpgsql security definer set search_path = public as $$
declare
  per_ip int := least(greatest(coalesce(p_per_ip, 15), 1), 100);
  per_day int := least(greatest(coalesce(p_per_day, 300), 1), 5000);
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'chat_allow: invalid hash';
  end if;
  -- Один запит за раз, щоб паралельні виклики не обійшли ліміт
  perform pg_advisory_xact_lock(hashtext('chat_allow'));
  delete from public.chat_usage where created_at < now() - interval '2 days';
  if (select count(*) from public.chat_usage where created_at > now() - interval '1 day') >= per_day then
    return 'day';
  end if;
  if (select count(*) from public.chat_usage where ip_hash = p_ip_hash and created_at > now() - interval '10 minutes') >= per_ip then
    return 'ip';
  end if;
  insert into public.chat_usage (ip_hash) values (p_ip_hash);
  return 'ok';
end $$;
revoke all on function public.chat_allow(text, int, int) from public, anon, authenticated;
grant execute on function public.chat_allow(text, int, int) to service_role;
