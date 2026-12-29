-- Additive community preferences and structured event details. Existing rows,
-- notifications, booking locks and Google links are preserved.
alter table public.calendar_profiles add column share_birthday boolean not null default false;
alter table public.calendar_events drop constraint calendar_events_kind_check,
  add constraint calendar_events_kind_check check (kind in ('competition','pr','training','meeting','group','birthday','other')),
  add column subject_id uuid references auth.users(id) on delete set null,
  add column pr_movement text check (length(btrim(pr_movement)) between 1 and 100),
  add column pr_target_kg numeric check (pr_target_kg > 0 and pr_target_kg <= 2000),
  add column location text check (length(location) <= 500),
  add column tracking_url text check (length(tracking_url) <= 2048 and tracking_url ~ '^https?://'),
  add constraint calendar_pr_details_check check (kind <> 'pr' or (pr_movement is not null and pr_target_kg is not null and not all_day));

-- Keep the same RPC signature and grants for previous clients. The subject can
-- become null if an account is deleted; the historical event remains intact.
create or replace function public.calendar_save_event(p_actor uuid, p_event jsonb, p_users uuid[], p_revision integer)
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
  if nullif(p_event->>'subject_id','') is not null and not exists(
    select 1 from public.app_users u where u.user_id=(p_event->>'subject_id')::uuid and (u.role='athlete' or u.user_id=p_actor)
  ) then raise exception 'Participant non autorise'; end if;
  if p_revision is null then
   insert into public.calendar_events(id,coach_id,title,description,starts_at,ends_at,timezone,all_day,kind,visibility,recurrence,repeat_until,notify,reminder_minutes,subject_id,pr_movement,pr_target_kg,location,tracking_url)
   values(v_id,p_actor,p_event->>'title',p_event->>'description',(p_event->>'starts_at')::timestamptz,(p_event->>'ends_at')::timestamptz,
     p_event->>'timezone',(p_event->>'all_day')::boolean,p_event->>'kind',p_event->>'visibility',p_event->>'recurrence',
     (p_event->>'repeat_until')::date,(p_event->>'notify')::boolean,(p_event->>'reminder_minutes')::integer,
     (p_event->>'subject_id')::uuid,p_event->>'pr_movement',(p_event->>'pr_target_kg')::numeric,p_event->>'location',p_event->>'tracking_url')
   returning * into result;
  else
   update public.calendar_events set title=p_event->>'title',description=p_event->>'description',
     starts_at=(p_event->>'starts_at')::timestamptz,ends_at=(p_event->>'ends_at')::timestamptz,timezone=p_event->>'timezone',
     all_day=(p_event->>'all_day')::boolean,kind=p_event->>'kind',visibility=p_event->>'visibility',recurrence=p_event->>'recurrence',
     repeat_until=(p_event->>'repeat_until')::date,notify=(p_event->>'notify')::boolean,reminder_minutes=(p_event->>'reminder_minutes')::integer,
     subject_id=case when p_event ? 'subject_id' then (p_event->>'subject_id')::uuid when kind=p_event->>'kind' then subject_id else null end,
     pr_movement=case when p_event ? 'pr_movement' then p_event->>'pr_movement' when kind=p_event->>'kind' then pr_movement else null end,
     pr_target_kg=case when p_event ? 'pr_target_kg' then (p_event->>'pr_target_kg')::numeric when kind=p_event->>'kind' then pr_target_kg else null end,
     location=case when p_event ? 'location' then p_event->>'location' when kind=p_event->>'kind' then location else null end,
     tracking_url=case when p_event ? 'tracking_url' then p_event->>'tracking_url' when kind=p_event->>'kind' then tracking_url else null end,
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
