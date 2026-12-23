-- Тест правил доступу (RLS) для всіх ролей. Запуск: Supabase SQL Editor, весь файл.
-- Створює тимчасових користувачів rls-test-*@example.test, перевіряє дії від їхнього імені
-- і в кінці видаляє всі тестові дані (навіть якщо тест упав, наступний запуск спершу прибирає залишки). Результат: один рядок passed / total / failures.

delete from public.posts where slug like 'rls-test-%';
delete from public.events where slug like 'rls-test-%';
delete from public.photos where album_slug like 'rls-test%';
delete from public.event_rsvps where event_slug like 'rls-test%';
do $$ begin delete from public.albums where slug like 'rls-test%'; exception when undefined_table then null; end $$;
do $$ begin delete from public.chat_topics where section = 'rls-test'; exception when undefined_table then null; end $$;
delete from public.comments where target = 'rls-test';
delete from public.audit_log where action = 'rls test';
delete from public.role_invites where email like 'rls-test-%@example.test';
delete from public.reviews where author_name like 'RLS TEST%';
delete from public.site_feedback where message like 'RLS TEST%';
do $$ begin delete from public.chat_usage where ip_hash = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'; exception when undefined_table then null; end $$;
do $$ begin delete from public.form_usage where form = 'rls-test' or ip_hash in (public.form_ip_hash('203.0.113.9'), public.form_ip_hash('203.0.113.10')); exception when undefined_table or undefined_function then null; end $$;
do $$ begin delete from public.member_directory where slug like 'rls-test%'; exception when undefined_table then null; end $$;
do $$ begin delete from public.member_bios where slug like 'rls-test%'; exception when undefined_table then null; end $$;
delete from auth.users where email like 'rls-test-%@example.test';

begin;

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'rls-test-user@example.test',   '{"full_name":"RLS User"}',   now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'rls-test-member@example.test', '{"full_name":"RLS Member"}', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a3', 'authenticated', 'authenticated', 'rls-test-editor@example.test', '{"full_name":"RLS Editor"}', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a4', 'authenticated', 'authenticated', 'rls-test-admin@example.test',  '{"full_name":"RLS Admin"}',  now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a5', 'authenticated', 'authenticated', 'rls-test-guest@example.test',  '{"full_name":"RLS Guest"}',  now(), now(), now());
-- Запрошення на непідтверджений email: роль не застосовується, доки email не підтверджено
insert into public.role_invites (email, role) values ('rls-test-unconfirmed@example.test', 'editor');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000a6', 'authenticated', 'authenticated', 'rls-test-unconfirmed@example.test', '{"full_name":"RLS Unconfirmed"}', now(), now());
select set_config('t.unconfirmed_gets_no_invite_role', case when (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a6') = 'user' then 'PASS' else 'FAIL: ' || (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a6') end, false);
update auth.users set email_confirmed_at = now() where id = '00000000-0000-4000-8000-0000000000a6';
select set_config('t.confirmed_email_applies_invite', case when (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a6') = 'editor' then 'PASS' else 'FAIL: ' || (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a6') end, false);
-- Чернетка події для перевірки, що члени клубу її не бачать
insert into public.events (slug, title_en, starts_at, status) values ('rls-test-draft', 'RLS draft', now() + interval '1 day', 'draft');
update public.profiles set role = 'member' where id = '00000000-0000-4000-8000-0000000000a2';
update public.profiles set role = 'editor' where id = '00000000-0000-4000-8000-0000000000a3';
update public.profiles set role = 'admin'  where id = '00000000-0000-4000-8000-0000000000a4';

-- Результати пишемо в сесійні змінні t.*: їх може встановити будь-яка роль.
-- ========== звичайний користувач ==========
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare n int;
begin
  update public.profiles set role = 'admin' where id = auth.uid();
  update public.profiles set email = 'rls-test-admin@example.test' where id = auth.uid();
  begin insert into public.comments (target, author_id, body, status) values ('rls-test', auth.uid(), 'self approved', 'approved'); perform set_config('t.user_self_approve_comment', 'FAIL: inserted', false);
  exception when others then perform set_config('t.user_self_approve_comment', 'PASS', false); end;
  begin insert into public.comments (target, author_id, author_name, body, status) values ('rls-test', auth.uid(), 'Lars Vestbjerg', 'pending ok', 'pending'); perform set_config('t.user_pending_comment', 'PASS', false);
  exception when others then perform set_config('t.user_pending_comment', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.comments (target, author_id, body, status, created_at) values ('rls-test', auth.uid(), 'backdated comment', 'pending', '2020-01-01'); exception when others then null; end;
  begin insert into public.posts (slug, title_en, status, published_at) values ('rls-test-user', 'x', 'published', now()); perform set_config('t.user_cannot_post', 'FAIL: inserted', false);
  exception when others then perform set_config('t.user_cannot_post', 'PASS', false); end;
  select count(*) into n from public.contact_requests; perform set_config('t.user_cannot_read_requests', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  select count(*) into n from public.profiles; perform set_config('t.user_sees_only_own_profile', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  begin insert into public.role_invites (email, role) values ('rls-test-x@example.test', 'admin'); perform set_config('t.user_cannot_invite', 'FAIL: inserted', false);
  exception when others then perform set_config('t.user_cannot_invite', 'PASS', false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test', 'x.jpg', auth.uid(), 'pending'); perform set_config('t.user_cannot_upload_photo', 'FAIL: inserted', false);
  exception when others then perform set_config('t.user_cannot_upload_photo', 'PASS', false); end;
  begin update public.events set title_en = 'hacked' where true; get diagnostics n = row_count; perform set_config('t.user_cannot_edit_events', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.user_cannot_edit_events', 'PASS', false); end;
  -- Ліміти помічника сайту: лише для Edge Function (service_role)
  begin perform public.chat_allow('0000000000000000000000000000000000000000000000000000000000000000'); perform set_config('t.user_cannot_call_chat_allow', 'FAIL: callable', false);
  exception when others then perform set_config('t.user_cannot_call_chat_allow', 'PASS', false); end;
  begin select count(*) into n from public.chat_usage; perform set_config('t.user_cannot_read_chat_usage', 'FAIL: readable', false);
  exception when others then perform set_config('t.user_cannot_read_chat_usage', 'PASS', false); end;
end $$;
reset role;

-- ========== член клубу ==========
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
do $$
declare n int;
begin
  begin insert into public.comments (target, author_id, body, status) values ('rls-test', auth.uid(), 'member approved', 'approved'); perform set_config('t.member_comment_published', 'PASS', false);
  exception when others then perform set_config('t.member_comment_published', 'FAIL: ' || sqlerrm, false); end;
  select count(*) into n from public.profiles; perform set_config('t.member_sees_only_own_profile', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  begin insert into public.posts (slug, title_en, status, published_at) values ('rls-test-member', 'x', 'published', now()); perform set_config('t.member_cannot_post', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_post', 'PASS', false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test', 'albums/rls-test/m.jpg', auth.uid(), 'pending'); perform set_config('t.member_uploads_pending_photo', 'PASS', false);
  exception when others then perform set_config('t.member_uploads_pending_photo', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test', 'albums/rls-test/m2.jpg', auth.uid(), 'approved'); perform set_config('t.member_cannot_self_approve_photo', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_self_approve_photo', 'PASS', false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test', 'posts/m3.jpg', auth.uid(), 'pending'); perform set_config('t.member_photo_only_in_albums', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_photo_only_in_albums', 'PASS', false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test', 'albums/../posts/m4.jpg', auth.uid(), 'pending'); perform set_config('t.member_photo_no_dotdot', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_photo_no_dotdot', 'PASS', false); end;
  begin insert into public.event_rsvps (event_slug, user_id) values (repeat('x', 5000), auth.uid()); perform set_config('t.rsvp_slug_format_enforced', 'FAIL: inserted', false);
  exception when others then perform set_config('t.rsvp_slug_format_enforced', 'PASS', false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status, caption) values ('rls-test', 'albums/rls-test/m5.jpg', auth.uid(), 'pending', repeat('c', 5000)); perform set_config('t.photo_caption_limited', 'FAIL: inserted', false);
  exception when others then perform set_config('t.photo_caption_limited', 'PASS', false); end;
  select count(*) into n from public.events where slug = 'rls-test-draft'; perform set_config('t.member_cannot_see_draft_events', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  select count(*) into n from public.reviews_for_editors(); perform set_config('t.member_cannot_read_review_emails', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

-- ========== редактор ==========
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
declare n int;
begin
  begin insert into public.posts (slug, title_en, status, published_at) values ('rls-test-editor', 'Editor post', 'published', now()); perform set_config('t.editor_can_post', 'PASS', false);
  exception when others then perform set_config('t.editor_can_post', 'FAIL: ' || sqlerrm, false); end;
  update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a1';
  select count(*) into n from public.profiles; perform set_config('t.editor_sees_profiles', case when n >= 4 then 'PASS' else 'FAIL: ' || n end, false);
  begin select count(*) into n from public.contact_requests; perform set_config('t.editor_reads_requests', 'PASS', false);
  exception when others then perform set_config('t.editor_reads_requests', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.role_invites (email, role) values ('rls-test-y@example.test', 'admin'); perform set_config('t.editor_cannot_invite', 'FAIL: inserted', false);
  exception when others then perform set_config('t.editor_cannot_invite', 'PASS', false); end;
  begin insert into public.posts (slug, title_en, status) values ('rls-test-Bad/../slug', 'x', 'draft'); perform set_config('t.slug_format_enforced', 'FAIL: inserted', false);
  exception when others then perform set_config('t.slug_format_enforced', 'PASS', false); end;
  select count(*) into n from public.events where slug = 'rls-test-draft'; perform set_config('t.editor_sees_draft_events', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  insert into public.audit_log (action, actor_name, at) values ('rls test', 'Lars Vestbjerg', '2020-01-01');
  update public.comments set status = 'hidden' where target = 'rls-test' and body = 'member approved'; get diagnostics n = row_count;
  perform set_config('t.editor_moderates_comments', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

-- ========== адмін ==========
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a4","role":"authenticated"}', true);
do $$
begin
  begin insert into public.role_invites (email, role) values ('rls-test-user@example.test', 'member'); perform set_config('t.admin_can_invite', 'PASS', false);
  exception when others then perform set_config('t.admin_can_invite', 'FAIL: ' || sqlerrm, false); end;
  begin update public.profiles set role = 'editor' where id = '00000000-0000-4000-8000-0000000000a2'; perform set_config('t.admin_can_set_role', 'PASS', false);
  exception when others then perform set_config('t.admin_can_set_role', 'FAIL: ' || sqlerrm, false); end;
end $$;
reset role;

-- ========== анонім ==========
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int; i int;
begin
  begin select count(*) into n from public.profiles; perform set_config('t.anon_cannot_read_profiles', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_read_profiles', 'PASS', false); end;
  begin insert into public.comments (target, author_id, body) values ('rls-test', '00000000-0000-4000-8000-0000000000a1', 'anon'); perform set_config('t.anon_cannot_comment', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_comment', 'PASS', false); end;
  begin insert into public.reviews (author_name, body, status) values ('RLS TEST approved', 'x review', 'approved'); perform set_config('t.anon_cannot_publish_review', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_publish_review', 'PASS', false); end;
  begin insert into public.reviews (author_name, body, status) values ('RLS TEST pending', 'x review', 'pending'); perform set_config('t.anon_can_send_review', 'PASS', false);
  exception when others then perform set_config('t.anon_can_send_review', 'FAIL: ' || sqlerrm, false); end;
  select count(*) into n from public.posts where status <> 'published'; perform set_config('t.anon_sees_no_drafts', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  begin insert into public.reviews (author_name, body, email, status) values ('RLS TEST email', 'x review', 'rls-secret@example.test', 'pending'); exception when others then null; end;
  begin perform email from public.reviews limit 1; perform set_config('t.anon_cannot_read_review_emails', 'FAIL: email column readable', false);
  exception when others then perform set_config('t.anon_cannot_read_review_emails', 'PASS', false); end;
  begin perform public.reviews_for_editors(); perform set_config('t.anon_cannot_call_reviews_for_editors', 'FAIL: callable', false);
  exception when others then perform set_config('t.anon_cannot_call_reviews_for_editors', 'PASS', false); end;
  begin perform public.chat_allow('0000000000000000000000000000000000000000000000000000000000000000'); perform set_config('t.anon_cannot_call_chat_allow', 'FAIL: callable', false);
  exception when others then perform set_config('t.anon_cannot_call_chat_allow', 'PASS', false); end;
  -- Дату створення задає база: відгук «із 2020 року» не обходить ліміт і не отримує чужу дату
  begin insert into public.reviews (author_name, body, status, created_at) values ('RLS TEST backdated', 'x review', 'pending', '2020-01-01'); exception when others then null; end;
  -- Ліміт на одну адресу (5 за 10 хвилин): шостий відгук з тієї самої адреси відхиляється,
  -- підроблений X-Forwarded-For не допомагає, з іншої адреси форма працює
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.9"}', true);
  n := 0;
  for i in 1..5 loop
    begin insert into public.reviews (author_name, body, status) values ('RLS TEST ip ' || i, 'x review', 'pending'); n := n + 1; exception when others then null; end;
  end loop;
  begin insert into public.reviews (author_name, body, status) values ('RLS TEST ip 6', 'x review', 'pending'); perform set_config('t.anon_review_limit_per_ip', 'FAIL: sixth review accepted', false);
  exception when others then perform set_config('t.anon_review_limit_per_ip', case when n = 5 then 'PASS' else 'FAIL: only ' || n || ' of 5 accepted' end, false); end;
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.9","x-forwarded-for":"198.51.100.77, 203.0.113.9"}', true);
  begin insert into public.reviews (author_name, body, status) values ('RLS TEST ip spoof', 'x review', 'pending'); perform set_config('t.ip_limit_ignores_spoofed_header', 'FAIL: accepted', false);
  exception when others then perform set_config('t.ip_limit_ignores_spoofed_header', 'PASS', false); end;
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.10"}', true);
  begin insert into public.reviews (author_name, body, status) values ('RLS TEST ip other', 'x review', 'pending'); perform set_config('t.other_ip_not_blocked', 'PASS', false);
  exception when others then perform set_config('t.other_ip_not_blocked', 'FAIL: ' || sqlerrm, false); end;
  perform set_config('request.headers', '', true);
  begin perform public.form_ip_limit('rls-test', 1); perform set_config('t.anon_cannot_call_form_limit', 'FAIL: callable', false);
  exception when others then perform set_config('t.anon_cannot_call_form_limit', 'PASS', false); end;
  begin select count(*) into n from public.form_usage; perform set_config('t.anon_cannot_read_form_usage', 'FAIL: readable', false);
  exception when others then perform set_config('t.anon_cannot_read_form_usage', 'PASS', false); end;
  begin insert into public.chat_usage (ip_hash) values ('0000000000000000000000000000000000000000000000000000000000000000'); perform set_config('t.anon_cannot_write_chat_usage', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_write_chat_usage', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
declare v text;
begin
  select email into v from public.reviews_for_editors() where author_name = 'RLS TEST email';
  perform set_config('t.editor_reads_review_emails', case when v = 'rls-secret@example.test' then 'PASS' else 'FAIL: ' || coalesce(v, 'null') end, false);
end $$;
reset role;

-- ========== контакти членів клубу ==========
-- На цей момент: a1 = member (запрошення), a2 = editor, a3 = editor, a5 = user.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
update public.profiles set phone = '+380 00 000 0000', show_contacts = true, member_slug = 'rls-hack' where id = auth.uid();
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
begin
  begin perform public.set_member_slug('00000000-0000-4000-8000-0000000000a2', 'rls-test-member'); perform set_config('t.editor_links_profile', 'PASS', false);
  exception when others then perform set_config('t.editor_links_profile', 'FAIL: ' || sqlerrm, false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a5","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.member_contacts('rls-test-member'); perform set_config('t.user_cannot_see_contacts', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  begin perform public.set_member_slug(auth.uid(), 'rls-test-guest'); perform set_config('t.user_cannot_link_profile', 'FAIL: linked', false);
  exception when others then perform set_config('t.user_cannot_link_profile', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare v text;
begin
  select phone into v from public.member_contacts('rls-test-member'); perform set_config('t.member_sees_contacts', case when v = '+380 00 000 0000' then 'PASS' else 'FAIL: ' || coalesce(v, 'null') end, false);
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
update public.profiles set show_contacts = false where id = auth.uid();
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.member_contacts('rls-test-member'); perform set_config('t.hidden_contacts_not_shown', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  begin select count(*) into n from public.member_contacts('rls-test-member'); perform set_config('t.anon_cannot_see_contacts', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_see_contacts', 'PASS', false); end;
end $$;
reset role;

-- ========== контакти і дні народження з анкет (member_directory) ==========
-- На цей момент: a1 = member, a2 = editor, a3 = editor, a4 = admin, a5 = user.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a4","role":"authenticated"}', true);
do $$
begin
  begin insert into public.member_directory (slug, phone, contact_email, birthday) values ('rls-test-dir', '+380 11 111 1111', 'rls-dir@example.test', '03-16'); perform set_config('t.admin_manages_directory', 'PASS', false);
  exception when others then perform set_config('t.admin_manages_directory', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.member_directory (slug, birthday) values ('rls-test-bad', '1973-03-16'); perform set_config('t.directory_birthday_format', 'FAIL: inserted', false);
  exception when others then perform set_config('t.directory_birthday_format', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.member_directory; perform set_config('t.editor_cannot_read_directory', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  begin insert into public.member_directory (slug, phone) values ('rls-test-ed', '+1'); perform set_config('t.editor_cannot_write_directory', 'FAIL: inserted', false);
  exception when others then perform set_config('t.editor_cannot_write_directory', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare n int; v text; b text;
begin
  select count(*) into n from public.member_directory; perform set_config('t.member_cannot_read_directory', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  select phone, birthday into v, b from public.member_contacts('rls-test-dir');
  perform set_config('t.member_sees_directory_contacts', case when v = '+380 11 111 1111' and b = '03-16' then 'PASS' else 'FAIL: ' || coalesce(v, 'null') || ' ' || coalesce(b, 'null') end, false);
  select count(*) into n from public.member_birthdays() where slug = 'rls-test-dir' and birthday = '03-16'; perform set_config('t.member_sees_birthdays', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a5","role":"authenticated"}', true);
do $$
declare n int; m int;
begin
  select count(*) into n from public.member_contacts('rls-test-dir');
  select count(*) into m from public.member_birthdays();
  perform set_config('t.user_cannot_see_directory', case when n = 0 and m = 0 then 'PASS' else 'FAIL: ' || n || '/' || m end, false);
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  begin select count(*) into n from public.member_directory; perform set_config('t.anon_cannot_read_directory', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_read_directory', 'PASS', false); end;
  begin select count(*) into n from public.member_birthdays(); perform set_config('t.anon_cannot_see_birthdays', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_see_birthdays', 'PASS', false); end;
  begin select count(*) into n from public.member_contacts('rls-test-dir'); perform set_config('t.anon_cannot_see_directory_contacts', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_see_directory_contacts', 'PASS', false); end;
end $$;
reset role;

-- ========== детальні біографії лише для членів (member_bios) ==========
-- На цей момент: a1 = member, a2 = editor, a3 = editor, a4 = admin, a5 = user.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a4","role":"authenticated"}', true);
do $$
begin
  begin insert into public.member_bios (slug, bio_en, bio_uk) values ('rls-test-bio', 'RLS TEST bio', 'RLS TEST біо'); perform set_config('t.admin_manages_bios', 'PASS', false);
  exception when others then perform set_config('t.admin_manages_bios', 'FAIL: ' || sqlerrm, false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare v text; n int;
begin
  select bio_en into v from public.member_bios where slug = 'rls-test-bio';
  perform set_config('t.member_reads_bio', case when v = 'RLS TEST bio' then 'PASS' else 'FAIL: ' || coalesce(v, 'null') end, false);
  begin insert into public.member_bios (slug, bio_en) values ('rls-test-bio-m', 'x'); perform set_config('t.member_cannot_write_bio', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_write_bio', 'PASS', false); end;
  update public.member_bios set bio_en = 'hacked' where slug = 'rls-test-bio';
  get diagnostics n = row_count;
  perform set_config('t.member_cannot_update_bio', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
do $$
begin
  begin insert into public.member_bios (slug, bio_en) values ('rls-test-bio-e', 'x'); perform set_config('t.editor_cannot_write_bio', 'FAIL: inserted', false);
  exception when others then perform set_config('t.editor_cannot_write_bio', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a5","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.member_bios; perform set_config('t.user_cannot_read_bios', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  begin select count(*) into n from public.member_bios; perform set_config('t.anon_cannot_read_bios', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_read_bios', 'PASS', false); end;
end $$;
reset role;

-- ========== побажання до сайту (site_feedback) ==========
-- На цей момент: a1 = member, a2 = editor, a3 = editor, a4 = admin, a5 = user.
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  begin insert into public.site_feedback (kind, message) values ('idea', 'RLS TEST anon'); perform set_config('t.anon_sends_feedback', 'PASS', false);
  exception when others then perform set_config('t.anon_sends_feedback', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.site_feedback (kind, message, files) values ('materials', 'RLS TEST anon files', '[{"path":"x/y.jpg"}]'); perform set_config('t.anon_cannot_attach_files', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_attach_files', 'PASS', false); end;
  begin insert into public.site_feedback (kind, message, status) values ('idea', 'RLS TEST anon done', 'done'); perform set_config('t.anon_cannot_set_feedback_status', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_set_feedback_status', 'PASS', false); end;
  begin select count(*) into n from public.site_feedback; perform set_config('t.anon_cannot_read_feedback', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_cannot_read_feedback', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a5","role":"authenticated"}', true);
do $$
declare n int;
begin
  begin insert into public.site_feedback (kind, message, files, consent_publish) values ('materials', 'RLS TEST user', '[{"path":"00000000-0000-4000-8000-0000000000a5/f.jpg","name":"f.jpg","size":1000,"type":"image/jpeg"}]', true); perform set_config('t.user_sends_feedback_with_files', 'PASS', false);
  exception when others then perform set_config('t.user_sends_feedback_with_files', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.site_feedback (kind, message, files) values ('materials', 'RLS TEST user foreign', '[{"path":"00000000-0000-4000-8000-0000000000a1/f.jpg","name":"f.jpg","size":1000,"type":"image/jpeg"}]'); perform set_config('t.user_cannot_attach_foreign_files', 'FAIL: inserted', false);
  exception when others then perform set_config('t.user_cannot_attach_foreign_files', 'PASS', false); end;
  begin insert into public.site_feedback (kind, message, files) values ('materials', 'RLS TEST user dotdot', '[{"path":"00000000-0000-4000-8000-0000000000a5/../00000000-0000-4000-8000-0000000000a1/f.jpg","name":"f.jpg","size":1000,"type":"image/jpeg"}]'); perform set_config('t.feedback_path_no_dotdot', 'FAIL: inserted', false);
  exception when others then perform set_config('t.feedback_path_no_dotdot', 'PASS', false); end;
  -- Опис файлу без name (на ньому вкладка «Побажання» в адмінці переставала показувати звернення) і з зайвими даними
  begin insert into public.site_feedback (kind, message, files) values ('materials', 'RLS TEST user no name', '[{"path":"00000000-0000-4000-8000-0000000000a5/g.jpg"}]'); perform set_config('t.feedback_file_fields_required', 'FAIL: inserted', false);
  exception when others then perform set_config('t.feedback_file_fields_required', 'PASS', false); end;
  begin insert into public.site_feedback (kind, message, files) values ('materials', 'RLS TEST user junk', jsonb_build_array(jsonb_build_object('path', '00000000-0000-4000-8000-0000000000a5/h.jpg', 'name', 'h.jpg', 'size', 1000, 'type', 'image/jpeg', 'junk', repeat('A', 100000)))); perform set_config('t.feedback_files_size_limited', 'FAIL: inserted', false);
  exception when others then perform set_config('t.feedback_files_size_limited', 'PASS', false); end;
  begin perform set_config('t.feedback_quota_allows_normal_use', case when public.feedback_quota_ok() then 'PASS' else 'FAIL: quota closed for an empty folder' end, false);
  exception when others then perform set_config('t.feedback_quota_allows_normal_use', 'FAIL: ' || sqlerrm, false); end;
  select count(*) into n from public.site_feedback; perform set_config('t.user_cannot_read_feedback', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  update public.site_feedback set status = 'done' where message like 'RLS TEST%'; get diagnostics n = row_count;
  perform set_config('t.user_cannot_update_feedback', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.site_feedback where message like 'RLS TEST%'; perform set_config('t.editor_reads_feedback', case when n = 2 then 'PASS' else 'FAIL: ' || n end, false);
  update public.site_feedback set status = 'in_progress', admin_note = 'rls note', message = 'hacked', handled_name = 'Lars Vestbjerg' where message = 'RLS TEST user'; get diagnostics n = row_count;
  perform set_config('t.editor_takes_feedback', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  -- без зміни статусу час лишається тим, що задала база
  begin update public.site_feedback set handled_at = '2020-01-01' where message = 'RLS TEST user'; exception when undefined_column then null; end;
end $$;
reset role;

-- ========== альбоми, підписи до фото, «хто буде» ==========
-- На цей момент: a1 = member, a2 = editor, a3 = editor, a4 = admin, a5 = user.
insert into public.events (slug, title_en, title_uk, starts_at, visibility, status) values ('rls-test-members-ev', 'RLS members event', 'RLS подія для членів', '2026-12-10 18:00+02', 'members', 'published');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
begin
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status) values ('rls-test-members-ev', 'albums/rls-test-members-ev/p.jpg', auth.uid(), 'pending'); perform set_config('t.member_uploads_to_event_album', 'PASS', false);
  exception when others then perform set_config('t.member_uploads_to_event_album', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.photos (album_slug, storage_path, uploaded_by, status, caption_en) values ('rls-test', 'albums/rls-test/c.jpg', auth.uid(), 'pending', 'my caption'); perform set_config('t.member_cannot_set_caption', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_set_caption', 'PASS', false); end;
  begin insert into public.albums (slug, title_en) values ('rls-test-member-album', 'x'); perform set_config('t.member_cannot_create_album', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_create_album', 'PASS', false); end;
  begin insert into public.event_rsvps (event_slug, user_id, going) values ('rls-test-ev', auth.uid(), true); exception when others then null; end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
declare n int;
begin
  insert into public.event_rsvps (event_slug, user_id, going) values ('rls-test-ev', auth.uid(), true);
  select count(*) into n from public.event_rsvps where event_slug = 'rls-test-ev'; perform set_config('t.editor_reads_rsvps', case when n = 2 then 'PASS' else 'FAIL: ' || n end, false);
  -- схвалення фото створює альбом автоматично
  update public.photos set status = 'approved' where album_slug in ('rls-test-members-ev', 'rls-test') and storage_path in ('albums/rls-test-members-ev/p.jpg', 'albums/rls-test/m.jpg');
  begin update public.photos set caption_en = 'Club dinner', caption_uk = 'Вечеря клубу' where storage_path = 'albums/rls-test/m.jpg'; get diagnostics n = row_count;
    perform set_config('t.editor_sets_caption', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.editor_sets_caption', 'FAIL: ' || sqlerrm, false); end;
  begin update public.photos set caption_en = repeat('c', 400) where storage_path = 'albums/rls-test/m.jpg'; perform set_config('t.caption_len_enforced', 'FAIL: updated', false);
  exception when others then perform set_config('t.caption_len_enforced', 'PASS', false); end;
  begin insert into public.albums (slug, title_en, title_uk, album_date, cover_path) values ('rls-test-album', 'RLS album', 'RLS альбом', '2026-12-01', 'albums/rls-test-album/a.jpg'); perform set_config('t.editor_creates_album', 'PASS', false);
  exception when others then perform set_config('t.editor_creates_album', 'FAIL: ' || sqlerrm, false); end;
  begin update public.albums set cover_path = 'albums/../posts/x.jpg' where slug = 'rls-test-album'; get diagnostics n = row_count; perform set_config('t.album_cover_format_enforced', 'FAIL: updated ' || n, false);
  exception when others then perform set_config('t.album_cover_format_enforced', 'PASS', false); end;
  begin update public.albums set cover_path = 'https://evil.example/x.jpg' where slug = 'rls-test-album'; perform set_config('t.album_cover_no_external', 'FAIL: updated', false);
  exception when others then perform set_config('t.album_cover_no_external', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.event_rsvps where user_id <> auth.uid(); perform set_config('t.member_sees_only_own_rsvp', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  begin update public.albums set hidden = false where slug like 'rls-test%'; get diagnostics n = row_count; perform set_config('t.member_cannot_unhide_album', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.member_cannot_unhide_album', 'PASS', false); end;
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.photos where album_slug = 'rls-test-members-ev'; perform set_config('t.anon_cannot_see_hidden_album_photos', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  select count(*) into n from public.photos where album_slug = 'rls-test' and status = 'approved'; perform set_config('t.anon_sees_public_album_photos', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  begin select count(*) into n from public.albums where slug like 'rls-test%'; perform set_config('t.anon_sees_only_public_albums', case when n = 2 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.anon_sees_only_public_albums', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.albums (slug, title_en) values ('rls-test-anon-album', 'x'); perform set_config('t.anon_cannot_create_album', 'FAIL: inserted', false);
  exception when others then perform set_config('t.anon_cannot_create_album', 'PASS', false); end;
end $$;
reset role;

do $$ begin
  perform set_config('t.auto_album_from_event', case when (select title_en || '/' || album_date || '/' || hidden from public.albums where slug = 'rls-test-members-ev') = 'RLS members event/2026-12-10/true' then 'PASS' else 'FAIL: ' || coalesce((select title_en || '/' || album_date || '/' || hidden from public.albums where slug = 'rls-test-members-ev'), 'no album') end, false);
  perform set_config('t.auto_album_without_event', case when (select not hidden and title_en = '' from public.albums where slug = 'rls-test') then 'PASS' else 'FAIL: no visible album' end, false);
exception when others then
  perform set_config('t.auto_album_from_event', 'FAIL: ' || sqlerrm, false);
  perform set_config('t.auto_album_without_event', 'FAIL: ' || sqlerrm, false);
end $$;

-- ========== аналітика помічника (теми запитань) ==========
set local role service_role;
do $$
declare n int;
begin
  perform public.chat_stat('uk', 'events', true, 'rls-test');
  perform public.chat_stat('uk', 'events', true, 'rls-test');
  perform public.chat_stat('en', 'hacked', null, 'rls-test');
  perform public.chat_stat('da', 'join', true, 'rls-test');
  select coalesce(sum(t.n), 0) into n from public.chat_topics t where t.section = 'rls-test' and t.topic = 'events' and t.lang = 'uk' and t.answered;
  perform set_config('t.service_chat_stat_counts', case when n = 2 then 'PASS' else 'FAIL: ' || n end, false);
  select count(*) into n from public.chat_topics t where t.section = 'rls-test' and t.topic = 'other' and t.answered is null;
  perform set_config('t.chat_stat_unknown_topic_is_other', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
  select count(*) into n from public.chat_topics t where t.section = 'rls-test' and t.topic = 'join' and t.lang = 'da';
  perform set_config('t.chat_stat_accepts_danish', case when n = 1 then 'PASS' else 'FAIL: ' || n end, false);
exception when others then
  perform set_config('t.service_chat_stat_counts', 'FAIL: ' || sqlerrm, false);
  perform set_config('t.chat_stat_unknown_topic_is_other', 'FAIL: ' || sqlerrm, false);
  perform set_config('t.chat_stat_accepts_danish', 'FAIL: ' || sqlerrm, false);
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  begin perform public.chat_stat('en', 'events', true, 'rls-test'); perform set_config('t.anon_cannot_call_chat_stat', 'FAIL: callable', false);
  exception when others then perform set_config('t.anon_cannot_call_chat_stat', 'PASS', false); end;
  begin select count(*) into n from public.chat_topics; perform set_config('t.anon_cannot_read_chat_topics', 'FAIL: readable ' || n, false);
  exception when others then perform set_config('t.anon_cannot_read_chat_topics', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
do $$
declare n int;
begin
  begin perform public.chat_stat('en', 'events', true, 'rls-test'); perform set_config('t.member_cannot_call_chat_stat', 'FAIL: callable', false);
  exception when others then perform set_config('t.member_cannot_call_chat_stat', 'PASS', false); end;
  begin select count(*) into n from public.chat_topics; perform set_config('t.member_cannot_read_chat_topics', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.member_cannot_read_chat_topics', 'FAIL: ' || sqlerrm, false); end;
  begin insert into public.chat_topics (day, lang, topic, section, n) values (current_date, 'en', 'events', 'rls-test', 999); perform set_config('t.member_cannot_write_chat_topics', 'FAIL: inserted', false);
  exception when others then perform set_config('t.member_cannot_write_chat_topics', 'PASS', false); end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a3","role":"authenticated"}', true);
do $$
declare n int;
begin
  begin select coalesce(sum(t.n), 0) into n from public.chat_topics t where t.section = 'rls-test'; perform set_config('t.editor_reads_chat_topics', case when n = 4 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.editor_reads_chat_topics', 'FAIL: ' || sqlerrm, false); end;
  begin update public.chat_topics set n = 0 where section = 'rls-test'; get diagnostics n = row_count; perform set_config('t.editor_cannot_change_chat_topics', case when n = 0 then 'PASS' else 'FAIL: ' || n end, false);
  exception when others then perform set_config('t.editor_cannot_change_chat_topics', 'PASS', false); end;
end $$;
reset role;

-- ========== перевірки станом бази ==========
select set_config('t.user_cannot_escalate_role', case when (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') <> 'admin' then 'PASS' else 'FAIL' end, false);
select set_config('t.user_cannot_change_email', case when (select email from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') = 'rls-test-user@example.test' then 'PASS' else 'FAIL' end, false);
select set_config('t.comment_author_name_from_db', case when (select author_name from public.comments where body = 'pending ok') = 'RLS User' then 'PASS' else 'FAIL: ' || coalesce((select author_name from public.comments where body = 'pending ok'), 'null') end, false);
select set_config('t.audit_actor_from_db', case when (select actor_name from public.audit_log where action = 'rls test' order by id desc limit 1) = 'RLS Editor' then 'PASS' else 'FAIL' end, false);
select set_config('t.invite_applies_role', case when (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') = 'member' then 'PASS' else 'FAIL: ' || (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') end, false);
select set_config('t.owner_cannot_set_own_link', case when (select member_slug from public.profiles where id = '00000000-0000-4000-8000-0000000000a2') = 'rls-test-member' then 'PASS' else 'FAIL: ' || coalesce((select member_slug from public.profiles where id = '00000000-0000-4000-8000-0000000000a2'), 'null') end, false);
select set_config('t.feedback_content_locked_handler_from_db', case when (select handled_name || '/' || status || '/' || coalesce(admin_note, '') from public.site_feedback where message = 'RLS TEST user') = 'RLS Editor/in_progress/rls note' then 'PASS' else 'FAIL: ' || coalesce((select handled_name || '/' || status from public.site_feedback where message like 'RLS TEST user%' limit 1), 'row changed or missing') end, false);
do $$ begin
  perform set_config('t.feedback_handled_at_from_db', case when (select handled_at > now() - interval '5 minutes' from public.site_feedback where message = 'RLS TEST user') then 'PASS' else 'FAIL: ' || coalesce((select handled_at::text from public.site_feedback where message = 'RLS TEST user'), 'null') end, false);
exception when others then perform set_config('t.feedback_handled_at_from_db', 'FAIL: ' || sqlerrm, false); end $$;
select set_config('t.user_cannot_backdate_comment', case when (select created_at > now() - interval '5 minutes' from public.comments where body = 'backdated comment') then 'PASS' else 'FAIL: ' || coalesce((select created_at::text from public.comments where body = 'backdated comment'), 'row missing') end, false);
select set_config('t.anon_cannot_backdate_review', case when (select created_at > now() - interval '5 minutes' from public.reviews where author_name = 'RLS TEST backdated') then 'PASS' else 'FAIL: ' || coalesce((select created_at::text from public.reviews where author_name = 'RLS TEST backdated'), 'row missing') end, false);
select set_config('t.audit_time_from_db', case when (select at > now() - interval '5 minutes' from public.audit_log where action = 'rls test' order by id desc limit 1) then 'PASS' else 'FAIL' end, false);
-- Адреса з заголовків: IPv6 рахується на мережу /64, сміття в заголовку не стає адресою
do $$ declare a text; b text; c text; begin
  perform set_config('request.headers', '{"cf-connecting-ip":"2001:db8:1:2:aaaa::1"}', true); a := public.request_ip();
  perform set_config('request.headers', '{"x-forwarded-for":"::ffff:198.51.100.7, 10.0.0.1"}', true); b := public.request_ip();
  perform set_config('request.headers', '{"cf-connecting-ip":"<script>"}', true); c := public.request_ip();
  perform set_config('request.headers', '', true);
  perform set_config('t.request_ip_normalised', case when a = '2001:db8:1:2::/64' and b = '198.51.100.7' and c is null and public.request_ip() is null then 'PASS' else 'FAIL: ' || coalesce(a, 'null') || ' ' || coalesce(b, 'null') || ' ' || coalesce(c, 'null') end, false);
exception when others then perform set_config('t.request_ip_normalised', 'FAIL: ' || sqlerrm, false); end $$;
-- Ліміт помічника: третій запит з тієї самої адреси при ліміті 2 відхиляється (записи цього тесту видаляються нижче)
do $$ begin
  perform set_config('t.service_chat_limit_works', case when public.chat_allow('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', 2, 5000) = 'ok' and public.chat_allow('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', 2, 5000) = 'ok' and public.chat_allow('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff', 2, 5000) = 'ip' then 'PASS' else 'FAIL' end, false);
exception when others then perform set_config('t.service_chat_limit_works', 'FAIL: ' || sqlerrm, false); end $$;
select set_config('t.admin_role_change_applied', case when (select role from public.profiles where id = '00000000-0000-4000-8000-0000000000a2') = 'editor' then 'PASS' else 'FAIL' end, false);

-- Видалення акаунта: його побажання лишається, але без посилання на видалений профіль (on delete set null)
delete from auth.users where id = '00000000-0000-4000-8000-0000000000a5';
select set_config('t.deleted_user_feedback_unlinked', case when (select count(*) from public.site_feedback where message = 'RLS TEST user' and author_id is null) = 1 then 'PASS' else 'FAIL: ' || coalesce((select author_id::text from public.site_feedback where message = 'RLS TEST user'), 'row missing') end, false);

commit;

-- Прибирання: усі тестові дані видаляємо (результати тестів лишаються в змінних сесії)
delete from public.posts where slug like 'rls-test-%';
delete from public.events where slug like 'rls-test-%';
delete from public.photos where album_slug like 'rls-test%';
delete from public.event_rsvps where event_slug like 'rls-test%';
do $$ begin delete from public.albums where slug like 'rls-test%'; exception when undefined_table then null; end $$;
do $$ begin delete from public.chat_topics where section = 'rls-test'; exception when undefined_table then null; end $$;
delete from public.comments where target = 'rls-test';
delete from public.audit_log where action = 'rls test';
delete from public.role_invites where email like 'rls-test-%@example.test';
delete from public.reviews where author_name like 'RLS TEST%';
delete from public.site_feedback where message like 'RLS TEST%';
do $$ begin delete from public.chat_usage where ip_hash = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'; exception when undefined_table then null; end $$;
do $$ begin delete from public.form_usage where form = 'rls-test' or ip_hash in (public.form_ip_hash('203.0.113.9'), public.form_ip_hash('203.0.113.10')); exception when undefined_table or undefined_function then null; end $$;
do $$ begin delete from public.member_directory where slug like 'rls-test%'; exception when undefined_table then null; end $$;
do $$ begin delete from public.member_bios where slug like 'rls-test%'; exception when undefined_table then null; end $$;
delete from auth.users where email like 'rls-test-%@example.test';
with r as (select name as test, current_setting('t.' || name, true) as result
from unnest(array[
  'user_cannot_escalate_role', 'user_cannot_change_email', 'user_self_approve_comment', 'user_pending_comment', 'comment_author_name_from_db',
  'user_cannot_post', 'user_cannot_read_requests', 'user_sees_only_own_profile', 'user_cannot_invite', 'user_cannot_upload_photo', 'user_cannot_edit_events',
  'member_comment_published', 'member_sees_only_own_profile', 'member_cannot_post', 'member_uploads_pending_photo', 'member_cannot_self_approve_photo',
  'editor_can_post', 'editor_sees_profiles', 'editor_reads_requests', 'editor_cannot_invite', 'editor_moderates_comments', 'audit_actor_from_db',
  'admin_can_invite', 'admin_can_set_role', 'invite_applies_role', 'admin_role_change_applied',
  'anon_cannot_read_profiles', 'anon_cannot_comment', 'anon_cannot_publish_review', 'anon_can_send_review', 'anon_sees_no_drafts',
  'editor_links_profile', 'user_cannot_see_contacts', 'user_cannot_link_profile', 'member_sees_contacts', 'hidden_contacts_not_shown', 'anon_cannot_see_contacts', 'owner_cannot_set_own_link',
  'anon_sends_feedback', 'anon_cannot_attach_files', 'anon_cannot_set_feedback_status', 'anon_cannot_read_feedback', 'user_sends_feedback_with_files',
  'user_cannot_attach_foreign_files', 'user_cannot_read_feedback', 'user_cannot_update_feedback', 'editor_reads_feedback', 'editor_takes_feedback', 'feedback_content_locked_handler_from_db',
  'unconfirmed_gets_no_invite_role', 'confirmed_email_applies_invite', 'member_photo_only_in_albums', 'member_photo_no_dotdot', 'member_cannot_see_draft_events',
  'member_cannot_read_review_emails', 'slug_format_enforced', 'editor_sees_draft_events', 'anon_cannot_read_review_emails', 'anon_cannot_call_reviews_for_editors',
  'editor_reads_review_emails', 'feedback_path_no_dotdot', 'deleted_user_feedback_unlinked',
  'user_cannot_call_chat_allow', 'user_cannot_read_chat_usage', 'anon_cannot_call_chat_allow', 'anon_cannot_write_chat_usage', 'service_chat_limit_works',
  'user_cannot_backdate_comment', 'anon_cannot_backdate_review', 'audit_time_from_db', 'anon_review_limit_per_ip', 'ip_limit_ignores_spoofed_header', 'other_ip_not_blocked',
  'anon_cannot_call_form_limit', 'anon_cannot_read_form_usage', 'request_ip_normalised', 'rsvp_slug_format_enforced', 'photo_caption_limited',
  'feedback_file_fields_required', 'feedback_files_size_limited', 'feedback_quota_allows_normal_use', 'feedback_handled_at_from_db',
  'member_uploads_to_event_album', 'member_cannot_set_caption', 'member_cannot_create_album', 'editor_reads_rsvps', 'editor_sets_caption', 'caption_len_enforced',
  'editor_creates_album', 'album_cover_format_enforced', 'album_cover_no_external', 'member_sees_only_own_rsvp', 'member_cannot_unhide_album',
  'anon_cannot_see_hidden_album_photos', 'anon_sees_public_album_photos', 'anon_sees_only_public_albums', 'anon_cannot_create_album',
  'auto_album_from_event', 'auto_album_without_event',
  'service_chat_stat_counts', 'chat_stat_unknown_topic_is_other', 'chat_stat_accepts_danish', 'anon_cannot_call_chat_stat', 'anon_cannot_read_chat_topics',
  'member_cannot_call_chat_stat', 'member_cannot_read_chat_topics', 'member_cannot_write_chat_topics', 'editor_reads_chat_topics', 'editor_cannot_change_chat_topics',
  'admin_manages_directory', 'directory_birthday_format', 'editor_cannot_read_directory', 'editor_cannot_write_directory', 'member_cannot_read_directory',
  'member_sees_directory_contacts', 'member_sees_birthdays', 'user_cannot_see_directory', 'anon_cannot_read_directory', 'anon_cannot_see_birthdays', 'anon_cannot_see_directory_contacts',
  'admin_manages_bios', 'member_reads_bio', 'member_cannot_write_bio', 'member_cannot_update_bio', 'editor_cannot_write_bio', 'user_cannot_read_bios', 'anon_cannot_read_bios'
]) as name)
select count(*) filter (where result = 'PASS') as passed, count(*) as total,
  coalesce(string_agg(test || ': ' || coalesce(result, 'not run'), '; ') filter (where result is distinct from 'PASS'), 'none') as failures
from r;
