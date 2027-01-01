-- Opt-in scoring. Never rewrite historical sets or existing progress.
begin;
create schema fonte;
revoke all on schema fonte from public,anon,authenticated;

create table fonte.settings(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 season_start date not null default date_trunc('year', now() at time zone 'Europe/Paris')::date,
 season_end date not null default (date_trunc('year',now() at time zone 'Europe/Paris')+interval '1 year')::date,
 rpe_percent int not null default 20, day_points int not null default 50, week_points int not null default 150,
 check(season_end>season_start)
);
insert into fonte.settings default values;
create table fonte.preferences(
 uid uuid primary key references auth.users on delete cascade,
 joined_at timestamptz not null default statement_timestamp(),
 epoch uuid -- new proof on each opt-in; NULL when off
);
-- The directory is private. Never pass an email, UID or auth metadata to the browser.
create view fonte.members as
 select u.user_id,u.role,lower(u.athlete_slug) slug,
  coalesce(case when u.display_name not like '%@%' then nullif(trim(u.display_name),'') end,
           case when ap.display_name not like '%@%' then nullif(trim(ap.display_name),'') end,'Athlète') pseudo
 from public.app_users u join auth.users au on au.id=u.user_id
 left join public.athlete_profiles_v3 ap on ap.slug=u.athlete_slug
 where (u.role='coach' or (u.role='athlete' and nullif(trim(u.athlete_slug),'') is not null))
 and coalesce(ap.active,true) and au.deleted_at is null and (au.banned_until is null or au.banned_until<now())
 and coalesce(au.raw_app_meta_data->>'is_test','false')<>'true'
 and concat_ws(' ',u.display_name,u.athlete_slug,au.email) !~* '(^|[^[:alnum:]])(test|demo|démo|sandbox|qa|review|appletest|testflight)[0-9]*([^[:alnum:]]|$)|@example[.](org|net|com)$';

-- Match the SQ/BN/DL codes and competition exclusions of block-analytics.js.
-- Refine aliases here, before freezing future prescriptions.
create function fonte.classify(ex jsonb, s jsonb)
returns table(category text,region text,base int,ambiguous boolean,target numeric)
language plpgsql immutable set search_path='' as $$
declare
 n text:=trim(regexp_replace(translate(lower(concat_ws(' ',ex->>'name',ex->>'variant')),
 'àâäéèêëîïôöùûüçœ','aaaeeeeiioouuuco'),'[^a-z0-9]+',' ','g'));
 t text:=replace(trim(coalesce(s->>'targetRpe',s->>'rpeTarget',s->>'intensity','')),',','.');
begin
 target:=substring(t from '(?i)^(?:@|rpe\s*[:=]?\s*|@\s+)([0-9]{1,2}(?:\.[05])?)$')::numeric;
 if (s?'targetRpe' or s?'rpeTarget') and t~'^[0-9]{1,2}(\.[05])?$' then target:=t::numeric; end if;
 if target not between 1 and 10 then target:=null; end if;
 ambiguous:=false;
 region:=case upper(ex->>'type') when 'SQ' then 'squat' when 'BN' then 'bench' when 'DL' then 'deadlift' else 'camp' end;
 if region='camp' and coalesce(upper(ex->>'type'),'')<>'AC' then
   region:=case when n~'\m(squat|sq)\M' then 'squat'
                when n~'\m(bench|developpe couche|spoto|larsen|dc)\M' then 'bench'
                when n~'\m(deadlift|souleve de terre|sumo|sdt|block pull)\M' then 'deadlift'
                else 'camp' end;
 end if;
 if n~'\m(rdl|romanian|roumain|romain|jambes tendues|split squat|bulgare|hack squat|goblet|rowing|row|fentes?|tractions?|dips?|presse|leg press|ohp|overhead press|developpe militaire|hip thrust|pull ups?|chin ups?|tirage|pulldown|pompes?|lunges?|good morning|extensions? lombaires|presses? epaules)\M' then
   region:='camp'; category:='poly';
 elsif n~'\m(bss|belt squat|gobelet|cossack?|arnold press|chess press|chest press|step up|pendulum|military press|shoulder press|lat pull down|push ups?|pushups?|trractions?|farmer walk|sled pull|sled push|kb swing|kettlebellswing|rmu|muscle up|press conv|press convergeante|ghr|glute bridge|anzercher|pullover machine|presse a cuisses|developpe epaules)\M' then
   region:='camp'; category:='poly';
 elsif region<>'camp' then
   if n~'\m(pauses?|paused|tempo|temo|pin|spoto|larsen|larssen|deficit|block|blocks|cale|bande|band|chaines|box|safety|ssb|front|close|serre|serree|incline|feet up|touch and go|tng|glass|floor|high bar|clavicule|slingshot|wide|prise|haltere|halteres|cg|2ct|2 count|3s|belt squat|hb|talonette|deep squat|focus depth|over head|overhead|zercher|anzercher|sissy|stance|pieds parallele|mid ouvert|squat parallele|squat vitesse|sangles?|sangled|halt|cluster)\M' then
     category:='variant';
   elsif n~'\m(comp|competition|conventionnel|conventional|sumo)\M' or trim(lower(ex->>'name'))~'^(squat|bench( press)?|deadlift|souleve de terre|developpe couche|sdt|dc)( (primaire|secondaire|tertiaire|single|volume|fatigue single))?$' then
     category:='competition';
   else category:='variant'; ambiguous:=true;
   end if;
 else
   category:='isolation';
   ambiguous:=n!~'\m(curl|curls|extension|extensions|triceps|biceps|gainage|abdos|abdominaux|planche|plank|elevations?|mollets|oiseau|crunch|pec deck|ecarte|face pull|fly|leg curl|leg extension|abduction|adduction|abducteur|crunches|pallof|palov|bird dog|deadbug|dead bug|kick back|shrugs|skull crusher|hollow hold|suitcase hold|poulie vis a vis|woodchop|chop lift|obliques|clamshell|clam shell|rota interne|rotation interne|flutter kick|chaise isometrique|russian twiss?t|band pull appart|banded pull aparts|facepull|lateral raises|lu raises|push down|pull over|abdo)\M';
 end if;
 if n~'\m(warm up|warmup|echauffement)\M' or s->>'warmup'='true' or ex->>'warmup'='true'
    or lower(ex->>'type') in ('warmup','warm-up','échauffement')
    or lower(coalesce(s->>'kind',s->>'type','')) in ('warmup','warm-up','échauffement') then
   category:='warmup'; ambiguous:=false;
 end if;
 base:=case category when 'competition' then 30 when 'variant' then 20 when 'poly' then 10 when 'warmup' then 2 else 5 end;
 return next;
end $$;

-- Snapshot only what is needed. A sourceKey is the block identity of workout_sets.
create table fonte.prescriptions(
 slug text, block text, version int, w int,d int,i int,source_id text, exercise_id text,
 region text, base int, target numeric, day_size int, week_size int,
 primary key(slug,block,version,w,d,i)
);
create function fonte.snapshot(a text,v int,p jsonb) returns void language sql set search_path='' as $$
 insert into fonte.prescriptions
 select lower(a),coalesce(nullif(b->>'sourceKey',''),b->>'id',p->>'id'),v,
 wi-1,di-1,row_number() over(partition by bi,wi,di order by ei,si)-1+
 -- program-enhancements.js inserts scripted prep ahead of these movements.
 -- Keep the real workout_sets indices. Only the server prescription counts.
 case when lower(a) in ('metaknight','allan') and bool_or(upper(e->>'type')='SQ') over preceding_sets then 9
      when lower(a)='duane' and (w->>'number'='4' or trim(w->>'label')~*'^s(emaine\s*)?4$')
       and bool_or(upper(e->>'type')='BN') over preceding_sets then 3
      else 0 end,
 s->>'id',e->>'id',c.region,c.base,c.target,
 count(*) over(partition by bi,wi,di),count(*) over(partition by bi,wi)
 from jsonb_array_elements(p->'blocks') with ordinality bs(b,bi)
 cross join lateral jsonb_array_elements(b->'weeks') with ordinality ws(w,wi)
 cross join lateral jsonb_array_elements(w->'days') with ordinality ds(d,di)
 cross join lateral jsonb_array_elements(d->'exercises') with ordinality es(e,ei)
 cross join lateral jsonb_array_elements(e->'sets') with ordinality ss(s,si)
 cross join lateral fonte.classify(e,s) c
 where not (lower(a)='sarah' and lower(coalesce(d->>'name','')) like '%samedi%' and
   trim(regexp_replace(translate(lower(concat_ws(' ',e->>'name',e->>'variant')),'éèê','eee'),'[-–—[:space:]]+',' ','g'))
   in ('comp squat tertiaire raw','larsen ou comp','larsen leger','comp deadlift tertiaire tempo concentrique'))
 window preceding_sets as (partition by bi,wi,di order by ei,si rows unbounded preceding)
 on conflict do nothing
$$;
-- Explicitly review these active assignments before enabling the flag. Never take drafts.
select fonte.snapshot(athlete_slug,version,program_json) from public.program_versions_v2 where status='active';
create function fonte.on_publish() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='active' and exists(select from public.app_users where user_id=auth.uid() and role='coach') then
   perform fonte.snapshot(new.athlete_slug,new.version,new.program_json);
 end if;
 return new;
end $$;
create trigger fonte_publish after insert or update of status on public.program_versions_v2
 for each row execute function fonte.on_publish();

-- One reversible scoring projection per existing workout key. Never a second currency.
create table fonte.events(
 slug text, block text, w int,d int,i int, version int, region text,
 happened timestamptz not null default statement_timestamp(),
 base int not null, target numeric, day_size int, week_size int, points int not null,
 legacy boolean not null default false, joined_at timestamptz,
 primary key(slug,block,w,d,i)
);
alter table fonte.events enable row level security;
alter table fonte.preferences enable row level security;
alter table fonte.prescriptions enable row level security;
alter table fonte.settings enable row level security;

-- A bonus is a derived event, dated at the last required credit. Revocation is immediate.
-- Older mobile clients cannot supply a Fonte operation. Require their actual
-- XP receipt as well as a new successful prescribed set while opted in.
create view fonte.scores as
 with credits as (
 select e.* from fonte.events e where points>0 and (not legacy or exists (
   select from public.xp_transactions x where x.athlete_slug=e.slug and x.program_key=e.block
    and x.week_index=e.w and x.day_index=e.d and x.set_index=e.i
    and x.created_at>=e.joined_at and x.reason like 'Série validée%'
 )))
 select slug,block,w,region,happened,points from credits
 union all
 select slug,block,w,null,max(happened),(select day_points from fonte.settings)
 from credits group by slug,block,w,d
 having count(*)=max(day_size) and count(distinct version)=1
 union all
 select slug,block,w,null,max(happened),(select week_points from fonte.settings)
 from credits group by slug,block,w
 having count(*)=max(week_size) and count(distinct version)=1;

create function public.fonte_mode(p_enabled boolean default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare token uuid;
begin
 if not exists(select from fonte.members where user_id=auth.uid()) then raise insufficient_privilege; end if;
 if not (select enabled from fonte.settings) then return jsonb_build_object('enabled',false); end if;
 if p_enabled is not null then
   insert into fonte.preferences as p(uid,epoch) values(auth.uid(),case when p_enabled then gen_random_uuid() end)
   on conflict(uid) do update set epoch=case when p_enabled then coalesce(p.epoch,excluded.epoch) end,
     joined_at=case when p.epoch is null and p_enabled then excluded.joined_at else p.joined_at end;
 end if;
 select epoch into token from fonte.preferences where uid=auth.uid();
 return jsonb_build_object('enabled',true,'epoch',token);
end $$;

-- Roll a server revision on every writer, including older clients. Never trust a client timestamp.
alter table public.workout_sets add column fonte_revision uuid, add column fonte_operation uuid;
create function fonte.revise() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.athlete_slug,old.program_key,old.week_index,old.day_index,old.set_index)
   is distinct from (new.athlete_slug,new.program_key,new.week_index,new.day_index,new.set_index) then
   raise exception 'Immutable workout identity';
 end if;
 new.fonte_revision:=gen_random_uuid();
 new.fonte_operation:=(nullif(current_setting('fonte.request',true),'')::jsonb->>'op')::uuid;
 return new;
end $$;
create trigger fonte_revision before insert or update on public.workout_sets for each row execute function fonte.revise();
-- AFTER avoids side effects of INSERT ... ON CONFLICT on older clients.
create function fonte.score() returns trigger language plpgsql security definer set search_path='' as $$
declare
 a text:=lower(new.athlete_slug);
 ctx jsonb:=nullif(current_setting('fonte.request',true),'')::jsonb;
 cfg fonte.settings;
 p fonte.prescriptions;
 e fonte.events;
 token uuid;
 joined timestamptz;
 initial int;
 eligible boolean:=false;
 success boolean:=new.completed and new.set_outcome='success';
 was_done boolean:=tg_op='UPDATE' and old.completed and old.set_outcome='success';
begin
 if tg_op='UPDATE' and (old.completed,old.set_outcome,old.rpe) is not distinct from
   (new.completed,new.set_outcome,new.rpe) then return null; end if;
 if not was_done and not success then return null; end if;
 select * into cfg from fonte.settings;
 perform pg_advisory_xact_lock(hashtext(a),hashtext(new.program_key));
 select * into e from fonte.events where slug=a and block=new.program_key and w=new.week_index and d=new.day_index and i=new.set_index;
 if cfg.enabled and success and exists(
   select from fonte.members where user_id=auth.uid() and role='athlete' and slug=a
 ) then
   select epoch,joined_at into token,joined from fonte.preferences where uid=auth.uid() for share;
   eligible:=token is not null and (ctx is null or coalesce(token::text=ctx->>'epoch',false));
 end if;
 if e.slug is null then
   if eligible and not was_done and success then
     select * into p from fonte.prescriptions
      where slug=a and block=new.program_key and w=new.week_index and d=new.day_index and i=new.set_index
       and (ctx is null or source_id=ctx->>'source') and exercise_id=new.exercise_key
       and (version::text=ctx->>'version' or ((ctx is null or ctx->>'version'='0') and
         (select count(*) from fonte.prescriptions q where q.slug=a and q.block=new.program_key
          and q.w=new.week_index and q.d=new.day_index and q.i=new.set_index)=1))
      order by version desc limit 1;
   end if;
   -- Also remember an ineligible first validation, including a legacy one.
   insert into fonte.events(slug,block,w,d,i,version,region,base,target,day_size,week_size,points,legacy,joined_at)
   values(a,new.program_key,new.week_index,new.day_index,new.set_index,p.version,p.region,coalesce(p.base,0),p.target,p.day_size,p.week_size,0,ctx is null,joined)
   returning * into e;
 end if;
 if e.base=0 then return null; end if;
 if ctx is not null then
   select coalesce(sum(points),0) into initial from fonte.scores where slug=a and block=e.block and w=e.w;
 end if;
 update fonte.events set points=case
   when not success then 0
   when e.points=0 and (not eligible or was_done) then 0
   else e.base+case when abs(new.rpe-e.target)<=0.5 then round(e.base*cfg.rpe_percent/100.0)::int else 0 end end
 where slug=a and block=e.block and w=e.w and d=e.d and i=e.i;
 if ctx is not null then
   perform set_config('fonte.delta',(select (coalesce(sum(points),0)-initial)::text from fonte.scores
     where slug=a and block=e.block and w=e.w),true);
 end if;
 return null;
end $$;
create trigger fonte_score after insert or update on public.workout_sets for each row execute function fonte.score();

-- Same update/insert as workout-sync. Invoker retains all existing RLS checks.
create function public.fonte_save(p_set jsonb,p_context jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 r public.workout_sets:=jsonb_populate_record(null::public.workout_sets,p_set);
 previous uuid;
 last_op uuid;
 rev uuid;
begin
 if auth.uid() is null or not public.can_edit_athlete(r.athlete_slug) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtext(lower(r.athlete_slug)),hashtext(r.program_key));
 select fonte_revision,fonte_operation into previous,last_op from public.workout_sets where athlete_slug=r.athlete_slug and program_key=r.program_key
   and week_index=r.week_index and day_index=r.day_index and set_index=r.set_index for update;
 if last_op::text=p_context->>'op' then
   return jsonb_build_object('revision',previous,'delta',0,'duplicate',true);
 end if;
 if previous::text is distinct from p_context->>'base' and
    (last_op is null or last_op::text is distinct from p_context->>'parent') then
   return jsonb_build_object('conflict',true,'revision',previous);
 end if;
 perform set_config('fonte.request',p_context::text,true);
 perform set_config('fonte.delta','0',true);
 update public.workout_sets set load_kg=r.load_kg,actual_reps=r.actual_reps,rpe=r.rpe,completed=r.completed,
   completed_by=case when r.completed then auth.uid() end,completed_at=r.completed_at,updated_at=now(),set_outcome=r.set_outcome
   where athlete_slug=r.athlete_slug and program_key=r.program_key and week_index=r.week_index
     and day_index=r.day_index and set_index=r.set_index returning fonte_revision into rev;
 if not found then
   insert into public.workout_sets(athlete_slug,athlete_name,program_key,week_index,day_index,set_index,exercise_code,exercise_name,
     reps,load_kg,rpe,completed,completed_by,completed_at,updated_at,prescribed_load_min_kg,prescribed_load_max_kg,
     exercise_key,tracking_mode,actual_reps,duration_seconds,set_outcome)
   values(r.athlete_slug,r.athlete_name,r.program_key,r.week_index,r.day_index,r.set_index,r.exercise_code,r.exercise_name,
     r.reps,r.load_kg,r.rpe,r.completed,case when r.completed then auth.uid() end,r.completed_at,now(),r.prescribed_load_min_kg,
     r.prescribed_load_max_kg,r.exercise_key,r.tracking_mode,r.actual_reps,r.duration_seconds,r.set_outcome)
   returning fonte_revision into rev;
 end if;
 perform set_config('fonte.request','',true);
 return jsonb_build_object('revision',rev,'delta',current_setting('fonte.delta')::int);
end $$;

create function fonte.period_bounds(period text,at_time timestamptz)
returns table(lo timestamptz,hi timestamptz) language sql stable set search_path='' as $$
 with local_week as (select date_trunc('week',at_time at time zone 'Europe/Paris') as monday)
 select (case when period='week' then monday else season_start::timestamp end) at time zone 'Europe/Paris',
        (case when period='week' then monday+interval '7 days' else season_end::timestamp end) at time zone 'Europe/Paris'
 from local_week,fonte.settings
$$;
create function public.fonte_board(p_period text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if p_period is null or p_period not in ('week','season') or not exists(
   select from fonte.members u join fonte.preferences p on p.uid=u.user_id
   where u.user_id=auth.uid()
   and p.epoch is not null and (select enabled from fonte.settings)
 ) then raise insufficient_privilege; end if;
 with members as (
   select distinct on (slug) slug,user_id=auth.uid() as me,pseudo
   from fonte.members join fonte.preferences on uid=user_id
   where role='athlete' and epoch is not null
   order by slug, (user_id=auth.uid()) desc,user_id
 ), totals as (
   select m.slug,m.me,m.pseudo,
    coalesce(sum(points) filter(where happened>=lo and happened<hi),0) as xp,
    coalesce(sum(points),0) as total,
    coalesce(sum(points) filter(where region='squat'),0) as squat,
    coalesce(sum(points) filter(where region='bench'),0) as bench,
    coalesce(sum(points) filter(where region='deadlift'),0) as deadlift,
    coalesce(sum(points) filter(where region='camp'),0) as camp
   from members m cross join fonte.period_bounds(p_period,statement_timestamp())
   left join fonte.scores s on m.slug=s.slug group by m.slug,m.me,m.pseudo
 ), ranked as (
   select *,case when xp>0 then rank() over(order by xp desc) end as place from totals
 )
 select coalesce(jsonb_agg(jsonb_build_object(
   'pseudo',pseudo,'me',me,'rank',place,'xp',xp,'total',total,
   'avatar',slug,'level',p.level,'rpg_class',p.rpg_class,
   'favorite',case when greatest(squat,bench,deadlift)=0 then null when squat>=greatest(bench,deadlift) then 'squat' when bench>=deadlift then 'bench' else 'deadlift' end,
   'regions',case when me then jsonb_build_array(squat,bench,deadlift,camp) end
 ) order by place,pseudo,slug),'[]'::jsonb) into result from ranked left join public.athlete_progress p on p.athlete_slug=slug;
 return result;
end $$;
revoke all on all functions in schema fonte from public,anon,authenticated;
revoke all on all tables in schema fonte from public,anon,authenticated;
revoke all on function public.fonte_mode(boolean),public.fonte_board(text),public.fonte_save(jsonb,jsonb) from public,anon;
grant execute on function public.fonte_mode(boolean),public.fonte_board(text),public.fonte_save(jsonb,jsonb) to authenticated;
-- The public leaderboard is an aggregate, never a grant to read other athletes' raw receipts.
create policy fonte_receipt_isolation on public.xp_transactions as restrictive for select
 to anon,authenticated using (public.can_edit_athlete(athlete_slug));
commit;
