create schema vb_presence;
revoke all on schema vb_presence from public,anon,authenticated;
grant usage on schema vb_presence to authenticated;
create table vb_presence.players(
 user_id uuid primary key references auth.users(id) on delete cascade,
 session_id uuid not null,
 region text not null,
 x double precision not null,
 y double precision not null,
 face integer not null check(face between 0 and 7),
 role text not null check(role in ('warrior','archer','mage')),
 moving boolean not null,
 updated_at timestamptz not null default now()
);
create index vb_presence_region_time on vb_presence.players(region,updated_at desc);
alter table vb_presence.players enable row level security;
revoke all on vb_presence.players from public,anon,authenticated;
create function vb_presence.pulse(p_slug text,p_session uuid,p_action text,p_region text,p_x double precision,p_y double precision,p_face integer,p_role text,p_moving boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s vb_presence.players%rowtype; ts timestamptz:=clock_timestamp(); peers jsonb;
begin
 if u is null or not exists(select 1 from public.app_users a where a.user_id=u and a.role='athlete' and a.athlete_slug=p_slug) then raise exception 'Profil non autorisé' using errcode='42501';end if;
 if p_session is null or p_action is null or p_action not in ('join','pulse','leave') then raise exception 'Action invalide' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,71830));
 select * into s from vb_presence.players where user_id=u;
 if p_action='leave' then delete from vb_presence.players where user_id=u and session_id=p_session;return jsonb_build_object('status','left','peers','[]'::jsonb);end if;
 if p_region is null or p_region not in ('town','forest','ruins','marsh','stonewatch','capital','fields','bridge','clearing','ronce','watchers','sands','oasis','sable','dunes','levee','port','tide','highroad','pass','frost') then raise exception 'Région non partagée' using errcode='22023';end if;
 if p_x is null or p_y is null or not(p_x between 1 and case when p_region='town' then 543 else 22 end) or not(p_y between 1 and case when p_region='town' then 111 else 18 end) or p_face is null or p_face not between 0 and 7 or p_role is null or p_role not in ('warrior','archer','mage') or p_moving is null then raise exception 'Position invalide' using errcode='22023';end if;
 if s.user_id is not null and s.session_id<>p_session and s.updated_at>ts-interval '12 seconds' then return jsonb_build_object('status','busy','peers','[]'::jsonb);end if;
 if p_action='pulse' and (s.user_id is null or s.session_id<>p_session or s.updated_at<=ts-interval '12 seconds') then return jsonb_build_object('status','expired','peers','[]'::jsonb);end if;
 if s.user_id is not null and s.updated_at>ts-interval '1200 milliseconds' then return jsonb_build_object('status','throttled','peers','[]'::jsonb);end if;
 insert into vb_presence.players(user_id,session_id,region,x,y,face,role,moving,updated_at)
 values(u,p_session,p_region,p_x,p_y,p_face,p_role,p_moving,ts)
 on conflict(user_id) do update set session_id=excluded.session_id,region=excluded.region,x=excluded.x,y=excluded.y,face=excluded.face,role=excluded.role,moving=excluded.moving,updated_at=excluded.updated_at;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.alias,'name','Voyageur '||upper(substr(p.alias,1,6)),'x',p.x,'y',p.y,'face',p.face,'role',p.role,'moving',p.moving)),'[]'::jsonb) into peers
 from (select md5(q.user_id::text||':valebrume-presence-v1') alias,q.x,q.y,q.face,q.role,q.moving from vb_presence.players q where q.user_id<>u and q.region=p_region and q.updated_at>ts-interval '12 seconds' and exists(select 1 from public.app_users a where a.user_id=q.user_id and a.role='athlete') and abs(q.x-p_x)<=24 and abs(q.y-p_y)<=24 order by (q.x-p_x)^2+(q.y-p_y)^2 limit 24) p;
 return jsonb_build_object('status','ok','peers',peers);
end;
$$;
revoke all on function vb_presence.pulse(text,uuid,text,text,double precision,double precision,integer,text,boolean) from public,anon,authenticated;
grant execute on function vb_presence.pulse(text,uuid,text,text,double precision,double precision,integer,text,boolean) to authenticated;
create function public.vb_presence_v1(p_slug text,p_session uuid,p_action text,p_region text default null,p_x double precision default null,p_y double precision default null,p_face integer default null,p_role text default null,p_moving boolean default false) returns jsonb
language sql security invoker set search_path='' as $$select vb_presence.pulse(p_slug,p_session,p_action,p_region,p_x,p_y,p_face,p_role,p_moving)$$;
revoke all on function public.vb_presence_v1(text,uuid,text,text,double precision,double precision,integer,text,boolean) from public,anon,authenticated;
grant execute on function public.vb_presence_v1(text,uuid,text,text,double precision,double precision,integer,text,boolean) to authenticated;
