-- Побажання до сайту: тригер site_feedback_touch скасовував on delete set null (01.12.2026).
-- Коли видаляли акаунт, база ставила author_id / handled_by = null, а тригер повертав старе значення,
-- тож звернення лишалося прив'язаним до видаленого профілю (посилання в нікуди, і помилки не було).
-- Тепер ці поля можна лише очистити (null), але не підмінити. Після застосування прогнати tests/rls_roles.sql.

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
    select coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1)) into new.handled_name
    from public.profiles p where p.id = auth.uid();
  else
    new.handled_by := case when new.handled_by is null then null else old.handled_by end;
    new.handled_name := old.handled_name;
  end if;
  return new;
end $$;

-- Прибрати посилання на вже видалені профілі (якщо такі з'явилися до виправлення)
update public.site_feedback f set author_id = null
  where author_id is not null and not exists (select 1 from public.profiles p where p.id = f.author_id);
update public.site_feedback f set handled_by = null
  where handled_by is not null and not exists (select 1 from public.profiles p where p.id = f.handled_by);
