begin;
create schema if not exists vb_collective;
revoke all on schema vb_collective from public,anon,authenticated;
grant usage on schema vb_collective to authenticated;
create table vb_collective.members (
 athlete_slug text primary key, user_id uuid not null unique references auth.users(id) on delete cascade,
 guild text not null check(guild in ('aube','ronces','givre')), alias text not null check(char_length(alias) between 2 and 24),
 joined_at timestamptz not null default now(), unique(guild,athlete_slug)
);
create table vb_collective.raids (
 guild text not null check(guild in ('aube','ronces','givre')), week date not null, max_hp integer not null default 2400 check(max_hp=2400),
 hp integer not null default 2400 check(hp between 0 and max_hp), defeated_at timestamptz, primary key(guild,week)
);
create table vb_collective.strikes (
 guild text not null, week date not null, athlete_slug text not null, request_id uuid not null,
 struck_at timestamptz not null default now(), damage integer not null check(damage between 1 and 120),
 primary key(athlete_slug,request_id),
 foreign key(guild,week) references vb_collective.raids(guild,week),
 foreign key(guild,athlete_slug) references vb_collective.members(guild,athlete_slug) on delete cascade
);
create index vb_strikes_guild_week on vb_collective.strikes(guild,week);
create index vb_strikes_athlete_time on vb_collective.strikes(athlete_slug,struck_at desc);
alter table vb_collective.members enable row level security;
alter table vb_collective.raids enable row level security;
alter table vb_collective.strikes enable row level security;
revoke all on all tables in schema vb_collective from public,anon,authenticated;
create function vb_collective.action(p_slug text,p_action text,p_guild text,p_alias text,p_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); m vb_collective.members%rowtype; r vb_collective.raids%rowtype;
 ts timestamptz:=now(); wk date:=date_trunc('week',now() at time zone 'UTC')::date;
 today date:=(now() at time zone 'UTC')::date;
 last_hit timestamptz; hits integer; dealt integer:=0; msg text:=''; ranking jsonb; medals integer;
begin
 if u is null or not exists(select 1 from public.app_users a where a.user_id=u and a.role='athlete' and a.athlete_slug=p_slug) then
   raise exception 'Profil athlète non autorisé' using errcode='42501';
 end if;
 if p_action not in ('status','join','strike') or p_action is null then raise exception 'Action inconnue'; end if;
 select * into m from vb_collective.members where athlete_slug=p_slug;
 if p_action='join' then
   if m.athlete_slug is not null then msg:='Tu as déjà une guilde.';
   elsif p_guild not in ('aube','ronces','givre') or p_guild is null or p_alias is null or char_length(trim(p_alias)) not between 2 and 24 then raise exception 'Guilde ou pseudonyme invalide';
   else
    insert into vb_collective.members(athlete_slug,user_id,guild,alias) values(p_slug,u,p_guild,trim(p_alias)) on conflict do nothing;
    select * into m from vb_collective.members where athlete_slug=p_slug;
    msg:='Bienvenue dans ta guilde !';
   end if;
 end if;
 if m.athlete_slug is null then return jsonb_build_object('joined',false,'message',msg); end if;
 if m.user_id<>u then raise exception 'Profil non autorisé' using errcode='42501';end if;
 if p_action='strike' then
   if p_request is null then raise exception 'Identifiant de frappe requis';end if;
   insert into vb_collective.raids(guild,week) values(m.guild,wk) on conflict do nothing;
   select * into r from vb_collective.raids where guild=m.guild and week=wk for update;
   select max(struck_at),count(*) filter(where (struck_at at time zone 'UTC')::date=today) into last_hit,hits from vb_collective.strikes where athlete_slug=p_slug and week=wk;
   if exists(select 1 from vb_collective.strikes where athlete_slug=p_slug and request_id=p_request) then msg:='Frappe déjà enregistrée.';
   elsif r.hp=0 then msg:='Boss déjà vaincu cette semaine.';
   elsif hits>=5 then msg:='Cinq frappes utilisées aujourd’hui.';
   elsif last_hit is not null and ts<last_hit+interval '30 seconds' then msg:='Attends la recharge de 30 secondes.';
   else
     dealt:=least(120,r.hp);
     insert into vb_collective.strikes(guild,week,athlete_slug,request_id,struck_at,damage) values(m.guild,wk,p_slug,p_request,ts,dealt);
     update vb_collective.raids set hp=hp-dealt, defeated_at=case when hp-dealt=0 then ts else null end where guild=m.guild and week=wk;
     msg:='Frappe validée : '||dealt||' dégâts.';
   end if;
 end if;
 select * into r from vb_collective.raids where guild=m.guild and week=wk;
 select max(struck_at),count(*) filter(where (struck_at at time zone 'UTC')::date=today) into last_hit,hits from vb_collective.strikes where athlete_slug=p_slug and week=wk;
 select coalesce(jsonb_agg(jsonb_build_object('alias',a.alias,'damage',a.damage,'mine',a.athlete_slug=p_slug) order by a.damage desc,a.alias,a.athlete_slug),'[]'::jsonb) into ranking
 from (select mm.alias,mm.athlete_slug,sum(s.damage)::integer damage from vb_collective.strikes s join vb_collective.members mm on mm.athlete_slug=s.athlete_slug where s.guild=m.guild and s.week=wk group by mm.alias,mm.athlete_slug order by sum(s.damage) desc,mm.alias,mm.athlete_slug limit 50) a;
 select count(distinct s.week) into medals from vb_collective.strikes s join vb_collective.raids rr on rr.guild=s.guild and rr.week=s.week where s.athlete_slug=p_slug and rr.hp=0;
 return jsonb_build_object('joined',true,'guild',m.guild,'alias',m.alias,'week',wk,'ends_at',(wk+7)::timestamp at time zone 'UTC','hp',coalesce(r.hp,2400),'max_hp',2400,'hits_left',greatest(0,5-hits),'cooldown_seconds',greatest(0,coalesce(ceil(extract(epoch from last_hit+interval '30 seconds'-ts))::integer,0)),'ranking',ranking,'medals',medals,'dealt',dealt,'message',msg);
end;
$$;
revoke all on function vb_collective.action(text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function vb_collective.action(text,text,text,text,uuid) to authenticated;
create function public.vb_guild_action_v1(p_slug text,p_action text,p_guild text default null,p_alias text default null,p_request uuid default null) returns jsonb
language sql security invoker set search_path='' as $$select vb_collective.action(p_slug,p_action,p_guild,p_alias,p_request)$$;
revoke all on function public.vb_guild_action_v1(text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.vb_guild_action_v1(text,text,text,text,uuid) to authenticated;
commit;
