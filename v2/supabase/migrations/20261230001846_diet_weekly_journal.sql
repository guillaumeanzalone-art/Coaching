-- Weekly plans are effective-dated snapshots of existing templates. The journal
-- remains the single source of consumption, including on old clients.
alter table public.diet_permissions add column time_zone text not null default 'Europe/Paris'
  check(length(time_zone) between 1 and 80);
alter table public.diet_documents add column rest_day boolean;
grant update(rest_day) on public.diet_documents to authenticated;

create function public.diet_zone_valid() returns trigger language plpgsql set search_path='' as $$
begin
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=new.time_zone) then
    raise exception 'Invalid time zone' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function public.diet_zone_valid() from public,anon,authenticated;
create trigger diet_zone_check before insert or update of time_zone on public.diet_permissions
  for each row execute function public.diet_zone_valid();

create function public.diet_week_valid(slots jsonb) returns boolean language sql immutable security invoker set search_path='' as $$
  select jsonb_typeof(slots)='array' and jsonb_array_length(slots)=7 and not exists(
    select 1 from jsonb_array_elements(slots) d where not coalesce(
      jsonb_typeof(d->'title')='string' and length(d->>'title')<=120 and
      jsonb_typeof(d->'rest')='boolean' and jsonb_typeof(d->'entries')='array'
      and jsonb_array_length(d->'entries')<=250 and public.diet_entries_valid(d->'entries')
    ,false)
  )
$$;
revoke all on function public.diet_week_valid(jsonb) from public,anon;
grant execute on function public.diet_week_valid(jsonb) to authenticated, service_role;
create table public.diet_weeks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  effective date not null,
  slots jsonb not null check(octet_length(slots::text)<=2000000 and public.diet_week_valid(slots)),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key(user_id,effective)
);
alter table public.diet_weeks enable row level security;
revoke all on public.diet_weeks from public,anon,authenticated;
grant select,insert,update(slots) on public.diet_weeks to authenticated;
grant select on public.diet_weeks to service_role;
create policy diet_week_read on public.diet_weeks for select to authenticated using (
  (select public.diet_member()) and (user_id=(select auth.uid()) or (
    (select public.is_coach()) and exists(select from public.diet_permissions p where p.user_id=diet_weeks.user_id and p.journal)
  ))
);
create policy diet_week_insert on public.diet_weeks for insert to authenticated with check (
  (select public.diet_member()) and user_id=(select auth.uid())
);
create policy diet_week_edit on public.diet_weeks for update to authenticated
  using ((select public.diet_member()) and user_id=(select auth.uid()))
  with check ((select public.diet_member()) and user_id=(select auth.uid()));

create function public.diet_week_stamp() returns trigger language plpgsql set search_path='' as $$
declare tz text;
begin
  select time_zone into tz from public.diet_permissions where user_id=new.user_id;
  if new.effective < (now() at time zone coalesce(tz,'Europe/Paris'))::date then
    raise exception 'Past programme snapshots cannot be replaced' using errcode='22023';
  end if;
  new.revision:=case when tg_op='UPDATE' then old.revision+1 else 1 end;
  new.updated_at:=now();
  return new;
end $$;
revoke all on function public.diet_week_stamp() from public,anon,authenticated;
create trigger diet_week_revision before insert or update on public.diet_weeks
  for each row execute function public.diet_week_stamp();

-- Only dates and counts travel to the calendar. No workout notes or exercises.
-- SECURITY INVOKER keeps the existing athlete/coach RLS active on every source.
create function public.diet_activity(profile uuid) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare tz text; slug text; train jsonb;
begin
  if not public.diet_member() or (profile is distinct from auth.uid() and
    not (public.is_coach() and exists(select from public.diet_permissions where user_id=profile and journal))) then
    return null;
  end if;
  select time_zone into tz from public.diet_permissions where user_id=profile;
  tz:=coalesce(tz,'Europe/Paris');
  select coalesce(nullif(a.athlete_slug,''),case when a.role='coach' then lower(trim(a.display_name)) end)
    into slug from public.app_users a where a.user_id=profile;
  select coalesce(jsonb_agg(t.day order by t.day),'[]') into train from (
    select (completed_at at time zone tz)::date as day from public.training_sessions_v2
      where athlete_slug=slug and status='completed' and completed_at is not null
    union
    select (completed_at at time zone tz)::date from public.workout_sessions
      where athlete_slug=slug and completed_at is not null
    union
    select (resolved_at at time zone tz)::date from public.workout_day_status
      where athlete_slug=slug and status='completed' and resolved_at is not null
  ) t;
  return jsonb_build_object(
    'zone',tz,'training',train,
    'weeks',coalesce((select jsonb_agg(jsonb_build_object(
      'effective',w.effective,
      'rests',(select jsonb_agg((slot->>'rest')::boolean order by i) from jsonb_array_elements(w.slots) with ordinality as x(slot,i)),
      'planned',(select jsonb_agg(jsonb_array_length(slot->'entries')>0 order by i) from jsonb_array_elements(w.slots) with ordinality as x(slot,i))
    ) order by w.effective) from public.diet_weeks w where w.user_id=profile),'[]'),
    'days',coalesce((select jsonb_agg(jsonb_build_object('day',d.day,'rest',d.rest_day,
      'logged',stats.logged,'total',stats.total) order by d.day)
      from public.diet_documents d cross join lateral (
        select count(*) as total,count(*) filter(where coalesce(line->'pending','false'::jsonb)<>'true'::jsonb) as logged
        from jsonb_array_elements(d.entries) line
      ) stats where d.user_id=profile and d.kind='day'),'[]')
  );
end $$;
revoke all on function public.diet_activity(uuid) from public,anon;
grant execute on function public.diet_activity(uuid) to authenticated;

-- Activate only previously imported, unambiguous seven-day sets. Never mark them eaten.
with numbered as (
  select user_id, title, entries, entries->0->'food'->>'sourceUrl' as origin,
    substring(title,2,1)::int as weekday
  from public.diet_documents
  where kind='template' and visibility='private' and author_id=user_id
    and title ~ '^0[1-7][[:space:]]*[·.-]' and entries->0->'food'->>'sourceUrl' is not null
), complete as (
  select user_id,origin,jsonb_agg(jsonb_build_object('title',title,'entries',entries,'rest',false) order by weekday) as slots
  from numbered group by user_id,origin having count(*)=7 and count(distinct weekday)=7
)
insert into public.diet_weeks(user_id,effective,slots)
select c.user_id,(now() at time zone coalesce(p.time_zone,'Europe/Paris'))::date,c.slots
from complete c left join public.diet_permissions p using(user_id)
where (select count(*) from complete b where b.user_id=c.user_id)=1 and public.diet_week_valid(c.slots)
on conflict do nothing;
