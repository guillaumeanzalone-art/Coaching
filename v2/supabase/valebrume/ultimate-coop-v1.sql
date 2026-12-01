create schema vb_ultimate;
revoke all on schema vb_ultimate from public,anon,authenticated;
grant usage on schema vb_ultimate to authenticated;
create table vb_ultimate.rooms(
 code text primary key, host uuid not null references auth.users(id) on delete cascade, guest uuid references auth.users(id) on delete cascade,
 host_session uuid not null, guest_session uuid, guest_role text check(guest_role in ('archer','warrior')),
 host_at timestamptz not null default now(), guest_at timestamptz,
 snapshot jsonb not null default '{}', input jsonb not null default '{}'
);
alter table vb_ultimate.rooms enable row level security;
revoke all on vb_ultimate.rooms from public,anon,authenticated;
create function vb_ultimate.action(p_action text,p_code text,p_session uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r vb_ultimate.rooms%rowtype; t timestamptz:=clock_timestamp(); c text:=upper(coalesce(p_code,'')); h boolean; d jsonb:=coalesce(p_data,'{}'); 
begin
 if u is null or not exists(select 1 from public.app_users where user_id=u and role='athlete') then raise exception 'Profil non autorisé' using errcode='42501';end if;
 if p_session is null or p_action not in ('create','join','host','guest','leave') or p_action is null or jsonb_typeof(d)<>'object' or octet_length(d::text)>90000 then raise exception 'Requête invalide' using errcode='22023';end if;
 if p_action='create' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,71831));
  if exists(select 1 from vb_ultimate.rooms where host=u and host_at>t-interval '20 seconds') then return jsonb_build_object('status','busy');end if;
  delete from vb_ultimate.rooms where host_at<t-interval '2 hours';
  c:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
  insert into vb_ultimate.rooms(code,host,host_session,host_at) values(c,u,p_session,t);
  return jsonb_build_object('status','ok','code',c,'role','host');
 end if;
 if c !~ '^[A-F0-9]{12}$' then return jsonb_build_object('status','missing');end if;
 select * into r from vb_ultimate.rooms where code=c for update;
 if not found or r.host_at<t-interval '20 seconds' then return jsonb_build_object('status','missing');end if;
 h:=r.host=u and r.host_session=p_session;
 if p_action='join' then
  if r.host=u or (r.guest is not null and r.guest_at>t-interval '12 seconds') or coalesce(r.snapshot->>'mode','town')<>'town' then return jsonb_build_object('status','busy');end if;
  if coalesce(d->>'role','') not in ('warrior','archer') then raise exception 'Classe invalide';end if;
  update vb_ultimate.rooms set guest=u,guest_session=p_session,guest_role=d->>'role',guest_at=t,input='{}' where code=c;
  return jsonb_build_object('status','ok','code',c,'role','guest','snapshot',r.snapshot);
 end if;
 if not h and not (r.guest=u and r.guest_session=p_session and r.guest_at>t-interval '12 seconds') then raise exception 'Accès interdit' using errcode='42501';end if;
 if p_action='leave' then
  if h then delete from vb_ultimate.rooms where code=c;else update vb_ultimate.rooms set guest=null,guest_session=null,guest_at=null,guest_role=null,input='{}' where code=c;end if;
  return jsonb_build_object('status','left');
 end if;
 if h and p_action='host' then
  if r.host_at>t-interval '300 milliseconds' then return jsonb_build_object('status','throttled');end if;
  update vb_ultimate.rooms set snapshot=d,host_at=t where code=c;
  return jsonb_build_object('status','ok','guest',case when r.guest_at>t-interval '12 seconds' then r.guest_role else null end,'input',case when r.guest_at>t-interval '2 seconds' then r.input else '{}'::jsonb end);
 elsif not h and p_action='guest' then
  if r.guest_at>t-interval '300 milliseconds' then return jsonb_build_object('status','throttled');end if;
  if jsonb_typeof(d->'x') is distinct from 'number' or jsonb_typeof(d->'y') is distinct from 'number' or abs((d->>'x')::numeric)>1 or abs((d->>'y')::numeric)>1 or jsonb_typeof(d->'dash') is distinct from 'boolean' then raise exception 'Commande invalide' using errcode='22023';end if;
  update vb_ultimate.rooms set input=jsonb_build_object('x',d->'x','y',d->'y','dash',d->'dash'),guest_at=t where code=c;
  return jsonb_build_object('status','ok','snapshot',r.snapshot);
 end if;
 raise exception 'Action interdite' using errcode='42501';
end $$;
revoke all on function vb_ultimate.action(text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function vb_ultimate.action(text,text,uuid,jsonb) to authenticated;
create function public.vb_ultimate_coop_v1(p_action text,p_code text,p_session uuid,p_data jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select vb_ultimate.action(p_action,p_code,p_session,p_data)$$;
revoke all on function public.vb_ultimate_coop_v1(text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.vb_ultimate_coop_v1(text,text,uuid,jsonb) to authenticated;