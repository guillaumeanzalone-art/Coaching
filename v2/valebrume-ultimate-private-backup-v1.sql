-- Applied to the Coaching Supabase project on 2026-12-01.
-- Isolated, private backups. This is not a trusted competitive score database.
begin;
create table public.vb_ultimate_saves_v1 (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 profile_slug text not null,
 revision bigint not null default 1 check(revision>=1),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=524288),
 updated_at timestamptz not null default now(),
 primary key(user_id,profile_slug),
 check(char_length(profile_slug) between 1 and 160)
);
alter table public.vb_ultimate_saves_v1 enable row level security;
revoke all on public.vb_ultimate_saves_v1 from public,anon,authenticated;
grant select,insert,update on public.vb_ultimate_saves_v1 to authenticated;
create policy vb_ultimate_own_select on public.vb_ultimate_saves_v1 for select to authenticated using ((select auth.uid())=user_id and profile_slug=(select public.rpg_current_athlete_slug()) and (select public.rpg_current_app_role())='athlete');
create policy vb_ultimate_own_insert on public.vb_ultimate_saves_v1 for insert to authenticated with check ((select auth.uid())=user_id and profile_slug=(select public.rpg_current_athlete_slug()) and (select public.rpg_current_app_role())='athlete');
create policy vb_ultimate_own_update on public.vb_ultimate_saves_v1 for update to authenticated using ((select auth.uid())=user_id and profile_slug=(select public.rpg_current_athlete_slug()) and (select public.rpg_current_app_role())='athlete') with check ((select auth.uid())=user_id and profile_slug=(select public.rpg_current_athlete_slug()) and (select public.rpg_current_app_role())='athlete');
commit;
