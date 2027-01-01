-- Only the public invokers are exposed by PostgREST. The two privileged
-- routines retain their auth.uid(), membership and participation checks.
create schema fonte_api;
revoke all on schema fonte_api from public, anon, authenticated;
grant usage on schema fonte_api to authenticated;
alter function public.fonte_mode(boolean) set schema fonte_api;
alter function public.fonte_board(text) set schema fonte_api;
create function public.fonte_mode(p_enabled boolean default null) returns jsonb
language sql security invoker set search_path='' as $$
 select fonte_api.fonte_mode(p_enabled)
$$;
create function public.fonte_board(p_period text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select fonte_api.fonte_board(p_period)
$$;
revoke all on function public.fonte_mode(boolean), public.fonte_board(text) from public, anon;
grant execute on function public.fonte_mode(boolean), public.fonte_board(text) to authenticated;
create policy no_direct_access on fonte.preferences as restrictive for all to anon,authenticated using(false) with check(false);
create policy no_direct_access on fonte.settings as restrictive for all to anon,authenticated using(false) with check(false);
create policy no_direct_access on fonte.events as restrictive for all to anon,authenticated using(false) with check(false);
create policy no_direct_access on fonte.prescriptions as restrictive for all to anon,authenticated using(false) with check(false);

-- Use a longer registered display name only when it matches the same first name.
create or replace view fonte.members as
 select u.user_id,u.role,lower(u.athlete_slug) slug,
  coalesce(case when trim(ap.display_name) like '% %' and ap.display_name not like '%@%'
    and lower(split_part(trim(ap.display_name),' ',1))=lower(trim(u.display_name)) then trim(ap.display_name) end,
    case when u.display_name not like '%@%' then nullif(trim(u.display_name),'') end,
    case when ap.display_name not like '%@%' then nullif(trim(ap.display_name),'') end,'Athlète') pseudo
 from public.app_users u join auth.users au on au.id=u.user_id
 left join public.athlete_profiles_v3 ap on ap.slug=u.athlete_slug
 where (u.role='coach' or (u.role='athlete' and nullif(trim(u.athlete_slug),'') is not null))
 and coalesce(ap.active,true) and au.deleted_at is null and (au.banned_until is null or au.banned_until<now())
 and coalesce(au.raw_app_meta_data->>'is_test','false')<>'true'
 and concat_ws(' ',u.display_name,u.athlete_slug,au.email) !~* '(^|[^[:alnum:]])(test|demo|démo|sandbox|qa|review|appletest|testflight)[0-9]*([^[:alnum:]]|$)|@example[.](org|net|com)$';
