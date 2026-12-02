-- Локальна перевірка квоти на файли побажань (лише на заглушці: у справжній базі рядки storage.objects
-- створює Storage API, тож тут ми їх не чіпаємо). Результат: один рядок passed / total / failures.
begin;
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000c1', 'authenticated', 'authenticated', 'quota-user@example.test', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000c2', 'authenticated', 'authenticated', 'quota-big@example.test', now(), now(), now());

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}', true);
do $$
declare n int := 0;
begin
  for i in 1..60 loop
    begin insert into storage.objects (bucket_id, name, metadata) values ('feedback-files', auth.uid()::text || '/f' || i || '.jpg', '{"size": 1000}'); n := n + 1; exception when others then null; end;
  end loop;
  begin insert into storage.objects (bucket_id, name, metadata) values ('feedback-files', auth.uid()::text || '/f61.jpg', '{"size": 1000}'); perform set_config('t.quota_file_count', 'FAIL: file 61 accepted', false);
  exception when others then perform set_config('t.quota_file_count', case when n = 60 then 'PASS' else 'FAIL: only ' || n || ' of 60 accepted' end, false); end;
  begin insert into storage.objects (bucket_id, name) values ('feedback-files', '00000000-0000-4000-8000-0000000000c2/x.jpg'); perform set_config('t.foreign_folder_closed', 'FAIL: inserted', false);
  exception when others then perform set_config('t.foreign_folder_closed', 'PASS', false); end;
  begin insert into storage.objects (bucket_id, name) values ('feedback-files', auth.uid()::text || '/../x.jpg'); perform set_config('t.dotdot_closed', 'FAIL: inserted', false);
  exception when others then perform set_config('t.dotdot_closed', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c2","role":"authenticated"}', true);
do $$
begin
  insert into storage.objects (bucket_id, name, metadata) values ('feedback-files', auth.uid()::text || '/big1.pdf', '{"size": 200000000}');
  insert into storage.objects (bucket_id, name, metadata) values ('feedback-files', auth.uid()::text || '/big2.pdf', '{"size": 100000000}');
  begin insert into storage.objects (bucket_id, name, metadata) values ('feedback-files', auth.uid()::text || '/big3.pdf', '{"size": 1000}'); perform set_config('t.quota_total_size', 'FAIL: accepted over 250 MB', false);
  exception when others then perform set_config('t.quota_total_size', 'PASS', false); end;
exception when others then perform set_config('t.quota_total_size', 'FAIL: ' || sqlerrm, false);
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  begin insert into storage.objects (bucket_id, name) values ('feedback-files', 'anon/x.jpg'); perform set_config('t.anon_upload_closed', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_upload_closed', 'PASS', false); end;
end $$;
reset role;
-- База тестова і створюється заново на кожен прогін, тож фіксуємо: результати лежать у змінних сесії
commit;

with r as (select name as test, current_setting('t.' || name, true) as result
from unnest(array['quota_file_count', 'foreign_folder_closed', 'dotdot_closed', 'quota_total_size', 'anon_upload_closed']) as name)
select count(*) filter (where result = 'PASS') as passed, count(*) as total,
  coalesce(string_agg(test || ': ' || coalesce(nullif(result, ''), 'not run'), '; ') filter (where result is distinct from 'PASS'), 'none') as failures
from r;
