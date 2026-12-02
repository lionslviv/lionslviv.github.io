-- Мінімальна заглушка Supabase для локального прогону міграцій і tests/rls_roles.sql на звичайному PostgreSQL 16.
-- Відтворює лише те, на що спираються міграції: ролі anon / authenticated / service_role, схеми auth і storage,
-- auth.uid() з request.jwt.claims і права за замовчуванням, як у Supabase. Справжню базу це не замінює:
-- після міграції tests/rls_roles.sql запускається ще й у Supabase SQL Editor.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
    create role authenticated nologin noinherit;
    create role service_role nologin noinherit bypassrls;
    create role supabase_admin nologin;
  end if;
end $$;
grant anon, authenticated, service_role to current_user;

create schema auth;
create schema storage;
grant usage on schema auth, storage to anon, authenticated, service_role;

create table auth.users (
  instance_id uuid, id uuid primary key, aud text, role text, email text, raw_user_meta_data jsonb,
  email_confirmed_at timestamptz, created_at timestamptz, updated_at timestamptz
);
create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' $$;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;

create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text,
  owner uuid default auth.uid(), metadata jsonb, created_at timestamptz default now()
);
alter table storage.objects enable row level security;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
create function storage.foldername(name text) returns text[] language plpgsql immutable as $$
declare p text[];
begin
  p := string_to_array(name, '/');
  return p[1:array_length(p, 1) - 1];
end $$;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;

-- Як у Supabase: нові таблиці й функції в public доступні anon і authenticated, захист дають лише RLS і revoke
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
