-- Papers that belong to a whole unit: its exam, and its review sheets. The online exam gets its answer key and its form link.
alter type app.file_kind add value 'online_exam_answers';
alter type app.file_kind add value 'review';
alter type app.file_kind add value 'review_answers';

alter table app.lessons
  add column sort text not null default 'lesson' check (sort in ('lesson', 'exam', 'review')),
  add column form text not null default '' check (form = '' or form ~ '^https://(docs\.google\.com/forms/|forms\.gle/)[A-Za-z0-9/_?=&.%-]+$'),
  add check (form = '' or sort <> 'review'),
  drop constraint lessons_course_id_term_unit_number_key,
  add constraint lesson_place unique (course_id, term, unit, sort, number);

create function app.sort_order(sort text) returns int language sql immutable set search_path = '' as $$ select array_position(array['lesson', 'review', 'exam'], sort) $$;

create or replace function public.library() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'ar', c.name_ar, 'en', c.name_en, 'unit', c.unit_name, 'lessons',
    (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'sort', l.sort, 'form', l.form, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en,
      'files', (select coalesce(jsonb_object_agg(v.kind, (select count(*) from app.pages p where p.version_id = v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
      order by l.term, l.unit, app.sort_order(l.sort), l.number), '[]') from app.lessons l where l.course_id = c.id)) order by c.position, c.id), '[]')
    from app.courses c where c.type = 'bac' or exists (select 1 from app.lessons l where l.course_id = c.id));
end $$;

create or replace function public.lesson(lesson uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select jsonb_build_object('id', l.id, 'sort', l.sort, 'form', l.form, 'course', l.course_id, 'courseAr', c.name_ar, 'courseEn', c.name_en, 'unitName', c.unit_name, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en, 'display', l.display,
    'files', (select coalesce(jsonb_object_agg(v.kind, app.page_list(v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
    from app.lessons l join app.courses c on c.id = l.course_id where l.id = lesson);
end $$;

drop function public.save_lesson(text, int, int, int, text, text);
create function public.save_lesson(course text, sort text, term int, unit int, number int, title_ar text, title_en text, form text) returns uuid language plpgsql security definer set search_path = '' as $$
declare found uuid;
begin
  perform app.need_edit(course);
  insert into app.lessons as l (course_id, sort, term, unit, number, title_ar, title_en, form)
  values (course, save_lesson.sort, save_lesson.term, save_lesson.unit, save_lesson.number, coalesce(trim(save_lesson.title_ar), ''), coalesce(trim(save_lesson.title_en), ''), coalesce(trim(save_lesson.form), ''))
  on conflict on constraint lesson_place do update set title_ar = excluded.title_ar, title_en = excluded.title_en, form = excluded.form
  returning l.id into found;
  return found;
exception when check_violation then raise sqlstate 'PT400' using message = 'lesson_incomplete';
end $$;

-- Each sort of row takes its own files only.
create function app.check_kind() returns trigger language plpgsql set search_path = '' as $$
declare s text := (select l.sort from app.lessons l where l.id = new.lesson_id);
begin
  if s is not null and not (new.kind::text = any (case s
    when 'lesson' then array['slides', 'homework', 'homework_answers', 'exam', 'exam_answers', 'online_exam_answers']
    when 'exam' then array['exam', 'exam_answers', 'online_exam_answers']
    else array['review', 'review_answers'] end)) then raise sqlstate 'PT400' using message = 'wrong_kind'; end if;
  return new;
end $$;
create trigger check_kind before insert on app.versions for each row execute function app.check_kind();

revoke execute on function app.check_kind(), app.sort_order(text), public.save_lesson(text, text, int, int, int, text, text, text) from public, anon, authenticated;
grant execute on function public.save_lesson(text, text, int, int, int, text, text, text) to authenticated;
