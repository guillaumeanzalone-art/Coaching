-- Private calendar data. All mutations except reading/acknowledging the inbox
-- go through the authenticated calendar Edge Function.
create table public.calendar_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date check (birth_date >= date '1900-01-01' and birth_date <= current_date),
  dismissed_at timestamptz,
  updated_at timestamptz not null default now()
);
create table public.calendar_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  reminder_minutes integer not null default 60 check (reminder_minutes between 0 and 10080),
  birthday_days integer not null default 7 check (birthday_days between 0 and 30)
);
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 150),
  description text not null default '' check (length(description) <= 4000),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  timezone text not null default 'Europe/Paris',
  all_day boolean not null default false,
  kind text not null check (kind in ('competition','training','meeting','group','birthday','other')),
  visibility text not null check (visibility in ('private','selected','all')),
  recurrence text not null default 'none' check (recurrence in ('none','daily','weekly','monthly','yearly')),
  repeat_until date,
  notify boolean not null default true,
  reminder_minutes integer check (reminder_minutes between 0 and 10080),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  unique (id,coach_id)
);
create index calendar_events_coach_start on public.calendar_events(coach_id,starts_at);
create table public.calendar_participants (
  event_id uuid not null,
  coach_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (event_id,user_id),
  foreign key (event_id,coach_id) references public.calendar_events(id,coach_id) on delete cascade
);
create index calendar_participants_user on public.calendar_participants(user_id,event_id);
create table public.calendar_availability (
  coach_id uuid primary key references auth.users(id) on delete cascade,
  timezone text not null default 'Europe/Paris',
  weekly jsonb not null default '[]' check (jsonb_typeof(weekly) = 'array'),
  exceptions jsonb not null default '[]' check (jsonb_typeof(exceptions) = 'array'),
  minimum_notice_minutes integer not null default 1440 check (minimum_notice_minutes between 0 and 43200),
  max_per_day integer not null default 6 check (max_per_day between 1 and 50),
  buffer_minutes integer not null default 10 check (buffer_minutes between 0 and 120),
  cancellation_notice_minutes integer not null default 1440 check (cancellation_notice_minutes between 0 and 43200),
  allow_reschedule boolean not null default true,
  allow_cancel boolean not null default true
);
create table public.calendar_appointment_types (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  enabled boolean not null default true
);
create index calendar_types_coach on public.calendar_appointment_types(coach_id);
create table public.calendar_google_links (
  coach_id uuid primary key references auth.users(id) on delete cascade,
  calendar_id text not null unique,
  encrypted_refresh text not null,
  status text not null default 'connected' check (status in ('connected','expired','disconnected')),
  updated_at timestamptz not null default now()
);
create table public.calendar_oauth_states (
  state_hash text primary key,
  coach_id uuid not null references auth.users(id) on delete cascade,
  encrypted_verifier text not null,
  expires_at timestamptz not null
);
create table public.calendar_bookings (
  id uuid primary key,
  coach_id uuid not null references auth.users(id) on delete cascade,
  athlete_id uuid not null references auth.users(id) on delete cascade,
  type_id uuid not null references public.calendar_appointment_types(id),
  type_title text not null,
  duration_minutes integer not null check (duration_minutes between 5 and 480),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  timezone text not null,
  status text not null check (status in ('pending','confirmed','moving','cancel_pending','cancelled','failed')),
  proposed_start timestamptz,
  proposed_end timestamptz,
  google_calendar_id text not null,
  google_event_id text not null,
  google_etag text,
  last_error text,
  note text not null default '' check (length(note) <= 2000),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  last_checked_at timestamptz,
  unique (google_calendar_id,google_event_id),
  check ((proposed_start is null and proposed_end is null) or proposed_end > proposed_start)
);
create index calendar_bookings_coach_active on public.calendar_bookings(coach_id,starts_at,ends_at)
  where status in ('pending','confirmed','moving','cancel_pending');
create index calendar_bookings_athlete on public.calendar_bookings(athlete_id,starts_at);
create index calendar_bookings_reconcile on public.calendar_bookings(coach_id,status,last_checked_at);
create table public.calendar_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  dedupe_key text not null,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  unique(user_id,dedupe_key)
);
create index calendar_notifications_user on public.calendar_notifications(user_id,created_at desc);

alter table public.calendar_profiles enable row level security;
alter table public.calendar_preferences enable row level security;
alter table public.calendar_events enable row level security;
alter table public.calendar_participants enable row level security;
alter table public.calendar_availability enable row level security;
alter table public.calendar_appointment_types enable row level security;
alter table public.calendar_google_links enable row level security;
alter table public.calendar_oauth_states enable row level security;
alter table public.calendar_bookings enable row level security;
alter table public.calendar_notifications enable row level security;

revoke all on public.calendar_profiles,public.calendar_preferences,public.calendar_events,
 public.calendar_participants,public.calendar_availability,public.calendar_appointment_types,
 public.calendar_google_links,public.calendar_oauth_states,public.calendar_bookings,
 public.calendar_notifications from public,anon,authenticated;
grant select,insert,update,delete on public.calendar_profiles,public.calendar_preferences,
 public.calendar_events,public.calendar_participants,public.calendar_availability,
 public.calendar_appointment_types,public.calendar_google_links,public.calendar_oauth_states,
 public.calendar_bookings,public.calendar_notifications to service_role;
grant select on public.calendar_profiles,public.calendar_preferences,public.calendar_events,
 public.calendar_participants,public.calendar_notifications to authenticated;
grant update (seen_at) on public.calendar_notifications to authenticated;

create policy calendar_own_profile on public.calendar_profiles for select to authenticated
 using (user_id = (select auth.uid()));
create policy calendar_own_preferences on public.calendar_preferences for select to authenticated
 using (user_id = (select auth.uid()));
create policy calendar_participant_read on public.calendar_participants for select to authenticated
 using (user_id = (select auth.uid()) or (coach_id = (select auth.uid()) and (select public.is_coach())));
create policy calendar_event_read on public.calendar_events for select to authenticated using (
 (coach_id = (select auth.uid()) and (select public.is_coach())) or
 (exists(select 1 from public.app_users u where u.user_id = (select auth.uid()) and u.role = 'athlete')
  and (visibility = 'all' or (visibility = 'selected' and exists(
   select 1 from public.calendar_participants p where p.event_id = calendar_events.id and p.user_id = (select auth.uid())
  ))))
);
create policy calendar_inbox_read on public.calendar_notifications for select to authenticated
 using (user_id = (select auth.uid()));
create policy calendar_inbox_ack on public.calendar_notifications for update to authenticated
 using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Onboarding is conditional even if another device already completed it.
create function public.calendar_set_birth(p_actor uuid,p_date date,p_onboarding boolean)
 returns jsonb language plpgsql set search_path = '' as $$
 declare result public.calendar_profiles;
 begin
  if not exists(select 1 from public.app_users where user_id=p_actor and role='athlete') then
   raise exception 'Profil non autorisé' using errcode='42501';
  end if;
  if p_date is null then
   insert into public.calendar_profiles(user_id,dismissed_at) values (p_actor,now())
   on conflict(user_id) do update set dismissed_at=coalesce(calendar_profiles.dismissed_at,now())
   where calendar_profiles.birth_date is null;
  else
   insert into public.calendar_profiles(user_id,birth_date) values(p_actor,p_date)
   on conflict(user_id) do update set birth_date=excluded.birth_date,updated_at=now()
   where not p_onboarding or calendar_profiles.birth_date is null;
  end if;
  select * into result from public.calendar_profiles where user_id=p_actor;
  return to_jsonb(result);
 end $$;

-- Save the event and its visibility in one transaction. Revision protects edits
-- made on two devices. The service validates timezone and recurrence formats.
create function public.calendar_save_event(p_actor uuid, p_event jsonb, p_users uuid[], p_revision integer)
 returns jsonb language plpgsql set search_path = '' as $$
 declare v_id uuid:=coalesce((p_event->>'id')::uuid,gen_random_uuid()); result public.calendar_events;
 begin
  if not exists(select 1 from public.app_users where user_id=p_actor and role='coach') then
   raise exception 'Action réservée au coach' using errcode='42501';
  end if;
  if exists(select 1 from unnest(p_users) as participant(user_id)
     where not exists(select 1 from public.app_users u where u.user_id=participant.user_id and u.role='athlete')) then
   raise exception 'Participant non autorisé';
  end if;
  if p_revision is null then
   insert into public.calendar_events(id,coach_id,title,description,starts_at,ends_at,timezone,all_day,kind,visibility,recurrence,repeat_until,notify,reminder_minutes)
   values(v_id,p_actor,p_event->>'title',p_event->>'description',(p_event->>'starts_at')::timestamptz,(p_event->>'ends_at')::timestamptz,
     p_event->>'timezone',(p_event->>'all_day')::boolean,p_event->>'kind',p_event->>'visibility',p_event->>'recurrence',
     (p_event->>'repeat_until')::date,(p_event->>'notify')::boolean,(p_event->>'reminder_minutes')::integer)
   returning * into result;
  else
   update public.calendar_events set title=p_event->>'title',description=p_event->>'description',
     starts_at=(p_event->>'starts_at')::timestamptz,ends_at=(p_event->>'ends_at')::timestamptz,timezone=p_event->>'timezone',
     all_day=(p_event->>'all_day')::boolean,kind=p_event->>'kind',visibility=p_event->>'visibility',recurrence=p_event->>'recurrence',
     repeat_until=(p_event->>'repeat_until')::date,notify=(p_event->>'notify')::boolean,reminder_minutes=(p_event->>'reminder_minutes')::integer,
     revision=revision+1,updated_at=now()
   where id=v_id and coach_id=p_actor and revision=p_revision returning * into result;
   if not found then raise exception 'Événement modifié ou inaccessible' using errcode='40001'; end if;
  end if;
  delete from public.calendar_participants where event_id=v_id;
  if result.visibility='selected' then
   insert into public.calendar_participants(event_id,coach_id,user_id)
   select v_id,p_actor,u from unnest(p_users) as ids(u) on conflict do nothing;
  end if;
  -- Remove old calendar messages for recipients who lost access to this event.
  delete from public.calendar_notifications n
   where (n.dedupe_key like ('event:'||result.id||':%') or n.dedupe_key like ('reminder:'||result.id||':%'))
    and n.user_id<>p_actor
    and (result.visibility='private' or (result.visibility='selected' and not n.user_id=any(p_users)));
  if result.notify and result.visibility<>'private' then
   insert into public.calendar_notifications(user_id,dedupe_key,title,body)
   select u.user_id,'event:'||result.id||':'||result.revision,
     case when p_revision is null then 'Nouvel événement' else 'Événement modifié' end,result.title
   from public.app_users u
   left join public.calendar_preferences pref on pref.user_id=u.user_id
   where u.role='athlete' and coalesce(pref.enabled,true)
    and (result.visibility='all' or u.user_id=any(p_users))
   on conflict(user_id,dedupe_key) do nothing;
  end if;
  return to_jsonb(result);
 end $$;

-- Transactional notification outbox. A confirmed booking or a deleted
-- shared event is durable together with its notification, even if the
-- caller loses its network connection after the database commit.
create function public.calendar_booking_notice() returns trigger
 language plpgsql set search_path = '' as $$
 declare headline text; athlete_name text; detail text;
 begin
  if new.status='cancelled' and old.status<>'cancelled' then
   headline:='Rendez-vous annulé';
  elsif new.status='confirmed' and old.status='pending' then
   headline:='Rendez-vous confirmé';
  elsif new.status='confirmed' and (new.starts_at<>old.starts_at or new.ends_at<>old.ends_at) then
   headline:='Rendez-vous modifié';
  else return new;
  end if;
  select coalesce(nullif(display_name,''),athlete_slug,'Athlète') into athlete_name
   from public.app_users where user_id=new.athlete_id;
  detail:=new.type_title||' · '||coalesce(athlete_name,'Athlète')||' · '||
   to_char(new.starts_at at time zone new.timezone,'DD/MM/YYYY HH24:MI');
  insert into public.calendar_notifications(user_id,dedupe_key,title,body)
   select ids.id,'booking:'||new.id||':'||new.revision,headline,detail
   from unnest(array[new.coach_id,new.athlete_id]) ids(id)
   left join public.calendar_preferences p on p.user_id=ids.id
   where coalesce(p.enabled,true)
   on conflict(user_id,dedupe_key) do nothing;
  return new;
 end $$;
create trigger calendar_booking_notice after update on public.calendar_bookings
 for each row execute function public.calendar_booking_notice();

create function public.calendar_event_delete_notice() returns trigger
 language plpgsql set search_path = '' as $$
 begin
  if old.notify and old.visibility<>'private' then
   insert into public.calendar_notifications(user_id,dedupe_key,title,body)
   select u.user_id,'event-deleted:'||old.id,'Événement annulé',old.title
   from public.app_users u
   left join public.calendar_preferences p on p.user_id=u.user_id
   where u.role='athlete' and coalesce(p.enabled,true)
    and (old.visibility='all' or exists(select 1 from public.calendar_participants cp where cp.event_id=old.id and cp.user_id=u.user_id))
   on conflict(user_id,dedupe_key) do nothing;
  end if;
  return old;
 end $$;
create trigger calendar_event_delete_notice before delete on public.calendar_events
 for each row execute function public.calendar_event_delete_notice();

-- The reservation is held before contacting Google. Advisory xact locks
-- serialize all claims for a coach, including moves, buffers and daily limits.
-- Pending network operations keep both the original and proposed interval held.
create function public.calendar_claim_booking(p_actor uuid,p_id uuid,p_coach uuid,p_type uuid,
 p_start timestamptz,p_operation text,p_note text default '')
 returns jsonb language plpgsql set search_path = '' as $$
 declare b public.calendar_bookings; a public.calendar_availability; t public.calendar_appointment_types;
  linked public.calendar_google_links; actor_role text; end_at timestamptz; local_start timestamp; local_end timestamp; padding interval;
 begin
  select role into actor_role from public.app_users where user_id=p_actor;
  if actor_role is null or actor_role not in ('athlete','coach') then raise exception 'Profil non autorisé' using errcode='42501'; end if;
  if p_operation not in ('book','move','cancel') then raise exception 'Action inconnue'; end if;
  if p_operation<>'book' then
   select * into b from public.calendar_bookings where id=p_id;
   if not found or (b.coach_id<>p_actor and b.athlete_id<>p_actor) then raise exception 'Rendez-vous inaccessible' using errcode='42501'; end if;
   p_coach:=b.coach_id;
  elsif actor_role<>'athlete' then raise exception 'Réservation réservée aux athlètes' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_coach::text,0));
  select * into a from public.calendar_availability where coach_id=p_coach;
  select * into linked from public.calendar_google_links where coach_id=p_coach and status='connected';
  if linked.coach_id is null or a.coach_id is null then raise exception 'Agenda ou disponibilités non configurés'; end if;
  if p_operation='book' then
   select * into b from public.calendar_bookings where id=p_id;
   if found then
    if b.athlete_id=p_actor and b.coach_id=p_coach and b.type_id=p_type and b.starts_at=p_start then
     return jsonb_build_object('booking',to_jsonb(b),'acquired',false);
    end if;
    raise exception 'Référence déjà utilisée' using errcode='23505';
   end if;
   select * into t from public.calendar_appointment_types where id=p_type and coach_id=p_coach and enabled;
   if not found then raise exception 'Type de rendez-vous indisponible'; end if;
   end_at:=p_start+make_interval(mins=>t.duration_minutes);
  else
   select * into b from public.calendar_bookings where id=p_id for update;
   if b.status<>'confirmed' or b.google_calendar_id<>linked.calendar_id then raise exception 'Rendez-vous en cours de synchronisation'; end if;
   if actor_role='athlete' and (b.starts_at<now()+make_interval(mins=>a.cancellation_notice_minutes)
      or (p_operation='move' and not a.allow_reschedule) or (p_operation='cancel' and not a.allow_cancel)) then
    raise exception 'Le délai ou les conditions de modification ne le permettent pas';
   end if;
   if p_operation='cancel' then
    update public.calendar_bookings set status='cancel_pending',last_error=null,updated_at=now() where id=p_id returning * into b;
    return jsonb_build_object('booking',to_jsonb(b),'acquired',true);
   end if;
   end_at:=p_start+make_interval(mins=>b.duration_minutes);
  end if;
  if p_start is null or p_start<now()+make_interval(mins=>a.minimum_notice_minutes) or p_start>now()+interval '90 days' then
   raise exception 'Créneau hors délai de réservation';
  end if;
  local_start:=p_start at time zone a.timezone; local_end:=end_at at time zone a.timezone;
  if local_start::date<>local_end::date or local_end-local_start<>end_at-p_start
     or extract(second from local_start)<>0 or mod(extract(minute from local_start)::integer,5)<>0
     or not exists(select 1 from jsonb_array_elements(a.weekly) w
      where (w->>'day')::integer=extract(isodow from local_start)
       and local_start::time >= (w->>'start')::time and local_end::time <= (w->>'end')::time)
     or exists(select 1 from jsonb_array_elements(a.exceptions) e
      where p_start<(e->>'end')::timestamptz and end_at>(e->>'start')::timestamptz) then
   raise exception 'Créneau hors disponibilités';
  end if;
  padding:=make_interval(mins=>a.buffer_minutes);
  if exists(select 1 from public.calendar_bookings r where r.coach_id=p_coach and r.id<>p_id
    and r.status in ('pending','confirmed','moving','cancel_pending')
    and ((p_start<r.ends_at+padding and end_at>r.starts_at-padding)
      or (p_start<r.proposed_end+padding and end_at>r.proposed_start-padding))) then
   raise exception 'Ce créneau vient d’être réservé' using errcode='23P01';
  end if;
  if (select count(*) from public.calendar_bookings r where r.coach_id=p_coach and r.id<>p_id
   and r.status in ('pending','confirmed','moving','cancel_pending')
   and ((r.starts_at at time zone a.timezone)::date=local_start::date
     or (r.proposed_start at time zone a.timezone)::date=local_start::date))>=a.max_per_day then
   raise exception 'Nombre maximum de rendez-vous atteint pour ce jour';
  end if;
  if p_operation='book' then
   insert into public.calendar_bookings(id,coach_id,athlete_id,type_id,type_title,duration_minutes,starts_at,ends_at,timezone,status,google_calendar_id,google_event_id,note)
   values(p_id,p_coach,p_actor,t.id,t.title,t.duration_minutes,p_start,end_at,a.timezone,'pending',linked.calendar_id,replace(p_id::text,'-',''),coalesce(p_note,''))
   returning * into b;
  else
   update public.calendar_bookings set status='moving',proposed_start=p_start,proposed_end=end_at,last_error=null,updated_at=now()
   where id=p_id returning * into b;
  end if;
  return jsonb_build_object('booking',to_jsonb(b),'acquired',true);
 end $$;

revoke all on function public.calendar_set_birth(uuid,date,boolean),
 public.calendar_save_event(uuid,jsonb,uuid[],integer),
 public.calendar_claim_booking(uuid,uuid,uuid,uuid,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.calendar_set_birth(uuid,date,boolean),
 public.calendar_save_event(uuid,jsonb,uuid[],integer),
 public.calendar_claim_booking(uuid,uuid,uuid,uuid,timestamptz,text,text) to service_role;
revoke all on function public.calendar_booking_notice(), public.calendar_event_delete_notice() from public,anon,authenticated;
grant execute on function public.calendar_booking_notice(), public.calendar_event_delete_notice() to service_role;
