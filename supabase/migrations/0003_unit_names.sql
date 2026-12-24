-- One book is divided into chapters, the other into units.
alter table app.courses add column unit_name text not null default 'unit' check (unit_name in ('unit', 'chapter'));

create or replace function public.library() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'ar', c.name_ar, 'en', c.name_en, 'unit', c.unit_name, 'lessons',
    (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en,
      'files', (select coalesce(jsonb_object_agg(v.kind, (select count(*) from app.pages p where p.version_id = v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
      order by l.term, l.unit, l.number), '[]') from app.lessons l where l.course_id = c.id)) order by c.position, c.id), '[]')
    from app.courses c where c.type = 'bac' or exists (select 1 from app.lessons l where l.course_id = c.id));
end $$;

create or replace function public.lesson(lesson uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select jsonb_build_object('id', l.id, 'course', l.course_id, 'courseAr', c.name_ar, 'courseEn', c.name_en, 'unitName', c.unit_name, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en, 'display', l.display,
    'files', (select coalesce(jsonb_object_agg(v.kind, app.page_list(v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
    from app.lessons l join app.courses c on c.id = l.course_id where l.id = lesson);
end $$;

create or replace function public.save_course(course jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare c app.courses := jsonb_populate_record(null::app.courses, '{"about_ar":"","about_en":"","stops":[],"published":false,"position":0,"unit_name":"unit"}'::jsonb || course);
begin
  perform app.need('owner');
  insert into app.courses select c.* on conflict (id) do update set (type, name_ar, name_en, about_ar, about_en, stops, age_from, age_to, sessions, price_month, price_session, published, position, unit_name)
    = (excluded.type, excluded.name_ar, excluded.name_en, excluded.about_ar, excluded.about_en, excluded.stops, excluded.age_from, excluded.age_to, excluded.sessions, excluded.price_month, excluded.price_session, excluded.published, excluded.position, excluded.unit_name);
exception when check_violation or not_null_violation then raise sqlstate 'PT400' using message = 'course_incomplete';
end $$;
