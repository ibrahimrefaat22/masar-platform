-- A change of one thing sends that thing only, so an old tab cannot undo what someone else changed.

-- Keeps the new version, the one that was in use until now, and the newest of the others.
create or replace function public.add_version(course text, lesson uuid, kind text, files jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k app.file_kind := kind::app.file_kind; made uuid; used uuid; next_number int; gone jsonb;
begin
  perform app.need_edit(course);
  if k = 'preview' then perform app.need('owner'); end if; -- every visitor sees these pictures
  if lesson is not null and not exists (select 1 from app.lessons l where l.id = lesson and l.course_id = course) then raise sqlstate 'PT404' using message = 'no_lesson'; end if;
  if jsonb_typeof(files) is distinct from 'array' or jsonb_array_length(files) = 0 then raise sqlstate 'PT400' using message = 'no_files'; end if;
  perform 1 from app.courses c where c.id = course for update;
  select coalesce(max(v.number), 0) + 1 into next_number from app.versions v where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k;
  update app.versions v set current = false where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k and v.current returning v.id into used;
  insert into app.versions (course_id, lesson_id, kind, number, created_by) values (course, lesson, k, next_number, auth.uid()) returning id into made;
  insert into app.pages (id, version_id, position, content_type, size)
    select (f ->> 'id')::uuid, made, n, f ->> 'type', (f ->> 'size')::int from jsonb_array_elements(files) with ordinality as x (f, n);
  if (k in ('slides', 'preview')) <> (not exists (select 1 from app.pages p where p.version_id = made and p.content_type = 'application/pdf')) then raise sqlstate 'PT400' using message = 'wrong_type'; end if;
  with old as (select v.id from app.versions v where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k and not v.current
      order by (v.id is not distinct from used) desc, v.number desc offset 2),
    files as (select p.id from app.pages p where p.version_id in (select id from old)),
    cut as (delete from app.versions where id in (select id from old))
  select coalesce(jsonb_agg(id), '[]') into gone from files;
  return jsonb_build_object('version', made, 'number', next_number, 'removed', gone);
end $$;

-- Reads the version again once no upload can remove it.
create or replace function public.restore_version(version uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v app.versions;
begin
  perform app.need('owner', 'supervisor');
  select * into v from app.versions where id = version;
  if v.id is null then raise sqlstate 'PT404' using message = 'no_version'; end if;
  perform app.need_edit(v.course_id);
  if v.kind = 'preview' then perform app.need('owner'); end if;
  perform 1 from app.courses c where c.id = v.course_id for update;
  if not exists (select 1 from app.versions x where x.id = version) then raise sqlstate 'PT404' using message = 'no_version'; end if;
  update app.versions o set current = false where o.course_id = v.course_id and o.lesson_id is not distinct from v.lesson_id and o.kind = v.kind and o.current;
  update app.versions set current = true where id = version;
end $$;

-- With `fresh` the place must be empty: a new lesson never replaces one that someone else just added.
drop function public.save_lesson(text, text, int, int, int, text, text, text);
create function public.save_lesson(course text, sort text, term int, unit int, number int, title_ar text, title_en text, form text, fresh boolean default false) returns uuid language plpgsql security definer set search_path = '' as $$
declare found uuid;
begin
  perform app.need_edit(course);
  insert into app.lessons as l (course_id, sort, term, unit, number, title_ar, title_en, form)
  values (course, save_lesson.sort, save_lesson.term, save_lesson.unit, save_lesson.number, coalesce(trim(save_lesson.title_ar), ''), coalesce(trim(save_lesson.title_en), ''), coalesce(trim(save_lesson.form), ''))
  on conflict on constraint lesson_place do update set title_ar = excluded.title_ar, title_en = excluded.title_en, form = excluded.form where not fresh
  returning l.id into found;
  if found is null then raise sqlstate 'PT409' using message = 'lesson_exists'; end if;
  return found;
exception when check_violation then
  if save_lesson.term not between 1 and 3 or save_lesson.unit not between 1 and 99 or save_lesson.number not between 1 and 99 then raise sqlstate 'PT400' using message = 'bad_place'; end if;
  raise sqlstate 'PT400' using message = 'lesson_incomplete';
end $$;

-- A lesson, exam or review that was added by mistake. One that ever had files stays.
create function public.remove_lesson(lesson uuid) returns void language plpgsql security definer set search_path = '' as $$
declare its_course text := (select l.course_id from app.lessons l where l.id = lesson);
begin
  perform app.need('owner', 'supervisor');
  if its_course is null then raise sqlstate 'PT404' using message = 'no_lesson'; end if;
  perform app.need_edit(its_course);
  delete from app.lessons l where l.id = lesson;
exception when foreign_key_violation then raise sqlstate 'PT409' using message = 'lesson_has_files';
end $$;

create function public.order_courses(ids text[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need('owner');
  update app.courses c set position = array_position(ids, c.id) - 1 where c.id = any (ids);
end $$;

create function public.show_course(course text, published boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need('owner');
  update app.courses c set published = show_course.published where c.id = course;
  if not found then raise sqlstate 'PT404' using message = 'no_course'; end if;
exception when check_violation then raise sqlstate 'PT400' using message = 'course_incomplete';
end $$;

create function public.switch_staff(person uuid, active boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need('owner');
  if person = auth.uid() and not active then raise sqlstate 'PT400' using message = 'own_account'; end if;
  update app.staff s set active = switch_staff.active where s.id = person;
  if not found then raise sqlstate 'PT404' using message = 'no_person'; end if;
end $$;

revoke execute on function public.save_lesson(text, text, int, int, int, text, text, text, boolean), public.remove_lesson(uuid),
  public.order_courses(text[]), public.show_course(text, boolean), public.switch_staff(uuid, boolean) from public, anon, authenticated;
grant execute on function public.save_lesson(text, text, int, int, int, text, text, text, boolean), public.remove_lesson(uuid),
  public.order_courses(text[]), public.show_course(text, boolean), public.switch_staff(uuid, boolean) to authenticated;
