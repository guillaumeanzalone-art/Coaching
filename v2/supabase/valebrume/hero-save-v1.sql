create schema vb_hero;
revoke all on schema vb_hero from public,anon,authenticated;
grant usage on schema vb_hero to authenticated;
create table vb_hero.saves(
 user_id uuid primary key references auth.users(id) on delete cascade,
 athlete_slug text not null,
 revision bigint not null check(revision>0),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=1048576),
 previous_payload jsonb,
 updated_at timestamptz not null default now()
);
alter table vb_hero.saves enable row level security;
revoke all on vb_hero.saves from public,anon,authenticated;
create function vb_hero.save_action(p_slug text,p_action text,p_revision bigint,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s vb_hero.saves%rowtype;
begin
 if u is null or not exists(select 1 from public.app_users a where a.user_id=u and a.role='athlete' and a.athlete_slug=p_slug) then
  raise exception 'Profil non autorisé' using errcode='42501';
 end if;
 if p_action is null or p_action not in ('read','write') then raise exception 'Action invalide';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,71829));
 select * into s from vb_hero.saves where user_id=u;
 if s.user_id is not null and s.athlete_slug<>p_slug then raise exception 'Profil modifié : assistance requise' using errcode='42501';end if;
 if p_action='read' then return jsonb_build_object('status','ok','revision',coalesce(s.revision,0),'payload',s.payload,'updated_at',s.updated_at);end if;
 if p_revision is null or p_revision<0 or p_payload is null or jsonb_typeof(p_payload)<>'object'
 or octet_length(p_payload::text)>1048576 or jsonb_typeof(p_payload->'valebrume') is distinct from 'object'
 or jsonb_typeof(p_payload->'region') is distinct from 'string'
 or jsonb_typeof(p_payload->'valebrume'->'bag') is distinct from 'array' then
 raise exception 'Sauvegarde invalide ou trop volumineuse' using errcode='22023';
 end if;
 if s.payload=p_payload then return jsonb_build_object('status','ok','revision',s.revision,'updated_at',s.updated_at);end if;
 if coalesce(s.revision,0)<>p_revision then return jsonb_build_object('status','conflict','revision',coalesce(s.revision,0),'updated_at',s.updated_at);end if;
 insert into vb_hero.saves(user_id,athlete_slug,revision,payload) values(u,p_slug,1,p_payload)
 on conflict(user_id) do update set revision=vb_hero.saves.revision+1,previous_payload=vb_hero.saves.payload,payload=excluded.payload,updated_at=now()
 returning * into s;
 return jsonb_build_object('status','ok','revision',s.revision,'updated_at',s.updated_at);
end;
$$;
revoke all on function vb_hero.save_action(text,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function vb_hero.save_action(text,text,bigint,jsonb) to authenticated;
create function public.vb_hero_save_v1(p_slug text,p_action text,p_revision bigint default 0,p_payload jsonb default null) returns jsonb
language sql security invoker set search_path='' as $$select vb_hero.save_action(p_slug,p_action,p_revision,p_payload)$$;
revoke all on function public.vb_hero_save_v1(text,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.vb_hero_save_v1(text,text,bigint,jsonb) to authenticated;
