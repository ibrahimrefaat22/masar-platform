-- The daily clean-up asks which stored files no longer belong to any version.
create function public.unused_files(ids uuid[]) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(i), '[]') from unnest(ids) as i where not exists (select 1 from app.pages p where p.id = i)
$$;
revoke execute on function public.unused_files(uuid[]) from public, anon, authenticated;
grant execute on function public.unused_files(uuid[]) to service_role;
