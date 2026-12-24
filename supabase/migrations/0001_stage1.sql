-- Stage 1: staff, public courses, protected lessons and their files.
-- Tables live in a private schema with no grants. Everything goes through the functions in
-- public, and each function checks the signed-in person first.

create schema app;
revoke all on schema app from public;

create type app.role as enum ('owner', 'supervisor', 'instructor');
create type app.course_type as enum ('prog', 'robot', 'bac');
create type app.file_kind as enum ('slides', 'homework', 'homework_answers', 'exam', 'exam_answers', 'preview');

create table app.staff (
  id uuid primary key references auth.users (id) on delete cascade,
  login text not null unique,
  name text not null check (length(trim(name)) between 2 and 80),
  role app.role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table app.courses (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,39}$'),
  type app.course_type not null,
  name_ar text not null, name_en text not null,
  about_ar text not null default '', about_en text not null default '',
  stops jsonb not null default '[]' check (jsonb_typeof(stops) = 'array'),
  age_from int, age_to int,
  sessions int check (sessions > 0),
  price_month int check (price_month > 0),
  price_session int check (price_session > 0),
  published boolean not null default false,
  position int not null default 0,
  check (age_from between 4 and 25 and age_to between age_from and 25),
  -- a published course always has its ages and prices
  check (not published or (age_from is not null and age_to is not null and price_month is not null and price_session is not null))
);

create table app.course_editors (
  staff_id uuid references app.staff (id) on delete cascade,
  course_id text references app.courses (id) on delete cascade,
  primary key (staff_id, course_id)
);

create table app.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references app.courses (id),
  term int not null check (term between 1 and 3),
  unit int not null check (unit between 1 and 99),
  number int not null check (number between 1 and 99),
  title_ar text not null default '', title_en text not null default '',
  display text not null default 'images' check (display in ('images')),
  unique (course_id, term, unit, number)
);

create table app.versions (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references app.courses (id),
  lesson_id uuid references app.lessons (id),
  kind app.file_kind not null,
  number int not null,
  current boolean not null default true,
  created_by uuid references app.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'preview') = (lesson_id is null))
);
create unique index one_current on app.versions (course_id, coalesce(lesson_id, '00000000-0000-0000-0000-000000000000'), kind) where current;
create unique index one_number on app.versions (course_id, coalesce(lesson_id, '00000000-0000-0000-0000-000000000000'), kind, number);

-- a page id is also the key of the stored file
create table app.pages (
  id uuid primary key,
  version_id uuid not null references app.versions (id) on delete cascade,
  position int not null check (position > 0),
  content_type text not null check (content_type in ('image/webp', 'image/jpeg', 'image/png', 'application/pdf')),
  size int not null check (size > 0),
  unique (version_id, position)
);

alter table app.staff enable row level security;
alter table app.courses enable row level security;
alter table app.course_editors enable row level security;
alter table app.lessons enable row level security;
alter table app.versions enable row level security;
alter table app.pages enable row level security;
revoke all on all tables in schema app from public, anon, authenticated;

-- ---------- checks ----------

-- An access token stays valid until it expires, so the session behind it is checked too:
-- signing out and changing a password take effect on the next request.
create function app.current_role() returns app.role language sql stable security definer set search_path = '' as $$
  select s.role from app.staff s where s.id = auth.uid() and s.active
    and exists (select 1 from auth.sessions x where x.user_id = s.id and x.id::text = auth.jwt() ->> 'session_id')
$$;

create function app.need(variadic allowed app.role[]) returns void language plpgsql stable security definer set search_path = '' as $$
declare mine app.role := app.current_role();
begin
  if mine is null then raise sqlstate 'PT401' using message = 'signed_out'; end if;
  if not (mine = any (allowed)) then raise sqlstate 'PT403' using message = 'not_allowed'; end if;
end $$;

create function app.can_edit(course text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(app.current_role() = 'owner'
    or (app.current_role() = 'supervisor' and exists (select 1 from app.course_editors e where e.staff_id = auth.uid() and e.course_id = course)), false)
$$;

create function app.need_edit(course text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor');
  if not app.can_edit(course) then raise sqlstate 'PT403' using message = 'not_allowed'; end if;
end $$;

create function app.page_list(version uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', content_type, 'size', size) order by position), '[]') from app.pages where version_id = version
$$;

-- ---------- visitors ----------

create function public.site_courses() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'type', c.type, 'ar', jsonb_build_array(c.name_ar, c.about_ar), 'en', jsonb_build_array(c.name_en, c.about_en),
    'from', c.age_from, 'to', c.age_to, 'sessions', c.sessions, 'month', c.price_month, 'session', c.price_session, 'stops', c.stops,
    'preview', coalesce((select jsonb_agg(p.id order by p.position) from app.versions v join app.pages p on p.version_id = v.id
      where v.course_id = c.id and v.kind = 'preview' and v.current), '[]')) order by c.position, c.id), '[]')
  from app.courses c where c.published
$$;

-- Says whether this person may open this file now. Called for every protected request.
create function public.open_page(page uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('kind', v.kind, 'type', p.content_type, 'public', v.kind = 'preview' and v.current and c.published)
  from app.pages p join app.versions v on v.id = p.version_id join app.courses c on c.id = v.course_id
  where p.id = page
    and ((v.kind = 'preview' and v.current and c.published)
      or (app.current_role() is not null and (v.current or app.can_edit(v.course_id))))
$$;

-- ---------- all staff ----------

create function public.me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'name', s.name, 'role', s.role,
    'edits', case s.role when 'owner' then (select coalesce(jsonb_agg(id order by position, id), '[]') from app.courses)
      else (select coalesce(jsonb_agg(course_id order by course_id), '[]') from app.course_editors where staff_id = s.id) end)
  from app.staff s where s.id = auth.uid() and app.current_role() is not null
$$;

create function public.library() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'type', c.type, 'ar', c.name_ar, 'en', c.name_en, 'lessons',
    (select jsonb_agg(jsonb_build_object('id', l.id, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en,
      'files', (select coalesce(jsonb_object_agg(v.kind, (select count(*) from app.pages p where p.version_id = v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
      order by l.term, l.unit, l.number) from app.lessons l where l.course_id = c.id)) order by c.position, c.id), '[]')
    from app.courses c where exists (select 1 from app.lessons l where l.course_id = c.id));
end $$;

create function public.lesson(lesson uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select jsonb_build_object('id', l.id, 'course', l.course_id, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en, 'display', l.display,
    'files', (select coalesce(jsonb_object_agg(v.kind, app.page_list(v.id)), '{}') from app.versions v where v.lesson_id = l.id and v.current))
    from app.lessons l where l.id = lesson);
end $$;

-- The presenting screen gets slides only: it never learns that answer keys exist.
create function public.present(lesson uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner', 'supervisor', 'instructor');
  return (select jsonb_build_object('id', l.id, 'term', l.term, 'unit', l.unit, 'number', l.number, 'ar', l.title_ar, 'en', l.title_en, 'display', l.display,
    'version', v.id, 'slides', app.page_list(v.id))
    from app.lessons l left join app.versions v on v.lesson_id = l.id and v.kind = 'slides' and v.current where l.id = lesson);
end $$;

-- ---------- content ----------

create function public.may_edit(course text) returns boolean language sql stable security definer set search_path = '' as $$ select app.can_edit(course) $$;

create function public.save_lesson(course text, term int, unit int, number int, title_ar text, title_en text) returns uuid language plpgsql security definer set search_path = '' as $$
declare found uuid;
begin
  perform app.need_edit(course);
  insert into app.lessons as l (course_id, term, unit, number, title_ar, title_en)
  values (course, save_lesson.term, save_lesson.unit, save_lesson.number, coalesce(trim(save_lesson.title_ar), ''), coalesce(trim(save_lesson.title_en), ''))
  on conflict on constraint lessons_course_id_term_unit_number_key do update set title_ar = excluded.title_ar, title_en = excluded.title_en
  returning l.id into found;
  return found;
end $$;

create function public.versions(course text, lesson uuid, kind text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need_edit(course);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'number', v.number, 'current', v.current, 'at', v.created_at, 'by', s.name, 'pages', app.page_list(v.id)) order by v.number desc), '[]')
    from app.versions v left join app.staff s on s.id = v.created_by
    where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = versions.kind::app.file_kind);
end $$;

-- Records files that are already stored, makes them current, and returns the ids of files that fell out of the last three versions.
create function public.add_version(course text, lesson uuid, kind text, files jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k app.file_kind := kind::app.file_kind; made uuid; next_number int; gone jsonb;
begin
  perform app.need_edit(course);
  if k = 'preview' then perform app.need('owner'); end if; -- every visitor sees these pictures
  if lesson is not null and not exists (select 1 from app.lessons l where l.id = lesson and l.course_id = course) then raise sqlstate 'PT404' using message = 'no_lesson'; end if;
  if jsonb_typeof(files) is distinct from 'array' or jsonb_array_length(files) = 0 then raise sqlstate 'PT400' using message = 'no_files'; end if;
  perform 1 from app.courses c where c.id = course for update;
  select coalesce(max(v.number), 0) + 1 into next_number from app.versions v where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k;
  update app.versions v set current = false where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k and v.current;
  insert into app.versions (course_id, lesson_id, kind, number, created_by) values (course, lesson, k, next_number, auth.uid()) returning id into made;
  insert into app.pages (id, version_id, position, content_type, size)
    select (f ->> 'id')::uuid, made, n, f ->> 'type', (f ->> 'size')::int from jsonb_array_elements(files) with ordinality as x (f, n);
  if (k in ('slides', 'preview')) <> (not exists (select 1 from app.pages p where p.version_id = made and p.content_type = 'application/pdf')) then raise sqlstate 'PT400' using message = 'wrong_type'; end if;
  with old as (select v.id from app.versions v where v.course_id = course and v.lesson_id is not distinct from lesson and v.kind = k and not v.current order by v.number desc offset 2),
    files as (select p.id from app.pages p where p.version_id in (select id from old)),
    cut as (delete from app.versions where id in (select id from old))
  select coalesce(jsonb_agg(id), '[]') into gone from files;
  return jsonb_build_object('version', made, 'number', next_number, 'removed', gone);
end $$;

create function public.restore_version(version uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v app.versions;
begin
  perform app.need('owner', 'supervisor');
  select * into v from app.versions where id = version;
  if v.id is null then raise sqlstate 'PT404' using message = 'no_version'; end if;
  perform app.need_edit(v.course_id);
  if v.kind = 'preview' then perform app.need('owner'); end if;
  perform 1 from app.courses c where c.id = v.course_id for update;
  update app.versions o set current = false where o.course_id = v.course_id and o.lesson_id is not distinct from v.lesson_id and o.kind = v.kind and o.current;
  update app.versions set current = true where id = version;
end $$;

-- ---------- owner ----------

create function public.owner_courses() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner');
  return (select coalesce(jsonb_agg(to_jsonb(c) order by c.position, c.id), '[]') from app.courses c);
end $$;

create function public.save_course(course jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare c app.courses := jsonb_populate_record(null::app.courses, '{"about_ar":"","about_en":"","stops":[],"published":false,"position":0}'::jsonb || course);
begin
  perform app.need('owner');
  insert into app.courses select c.* on conflict (id) do update set (type, name_ar, name_en, about_ar, about_en, stops, age_from, age_to, sessions, price_month, price_session, published, position)
    = (excluded.type, excluded.name_ar, excluded.name_en, excluded.about_ar, excluded.about_en, excluded.stops, excluded.age_from, excluded.age_to, excluded.sessions, excluded.price_month, excluded.price_session, excluded.published, excluded.position);
exception when check_violation or not_null_violation then raise sqlstate 'PT400' using message = 'course_incomplete';
end $$;

create function public.staff_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need('owner');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'login', s.login, 'name', s.name, 'role', s.role, 'active', s.active,
    'edits', (select coalesce(jsonb_agg(e.course_id order by e.course_id), '[]') from app.course_editors e where e.staff_id = s.id)) order by s.created_at, s.login), '[]') from app.staff s);
end $$;

create function public.save_staff(person uuid, login text, name text, role text, active boolean, edits text[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need('owner');
  if person = auth.uid() and (role <> 'owner' or not active) then raise sqlstate 'PT400' using message = 'own_account'; end if;
  insert into app.staff as s (id, login, name, role, active) values (person, save_staff.login, trim(save_staff.name), save_staff.role::app.role, save_staff.active)
  on conflict (id) do update set name = excluded.name, role = excluded.role, active = excluded.active;
  delete from app.course_editors e where e.staff_id = person;
  if role = 'supervisor' then insert into app.course_editors select person, c.id from app.courses c where c.id = any (coalesce(edits, '{}')); end if;
exception
  when unique_violation then raise sqlstate 'PT409' using message = 'login_taken';
  when check_violation or not_null_violation then raise sqlstate 'PT400' using message = 'staff_incomplete';
end $$;

-- ---------- who may call what ----------

revoke execute on all functions in schema app from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.site_courses(), public.open_page(uuid) to anon, authenticated;
grant execute on function public.me(), public.library(), public.lesson(uuid), public.present(uuid), public.may_edit(text),
  public.save_lesson(text, int, int, int, text, text), public.versions(text, uuid, text), public.add_version(text, uuid, text, jsonb), public.restore_version(uuid),
  public.owner_courses(), public.save_course(jsonb), public.staff_list(), public.save_staff(uuid, text, text, text, boolean, text[]) to authenticated;
