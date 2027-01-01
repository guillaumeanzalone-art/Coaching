import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'

// Isolated PostgreSQL instance with synthetic auth and workout rows only.
export async function fonteFixture(t) {
  const db=new PGlite()
  t.after(()=>db.close())
  const [a,b,coach,unknown]=Array.from({length:4},()=>randomUUID())
  const plan={blocks:[{sourceKey:'block1',weeks:[{days:[
    {exercises:[{id:'bench',type:'BN',name:'Bench',sets:[{id:'s',intensity:'@7,5'}]},{id:'rdl',type:'DL',name:'Romanian Deadlift',sets:[{id:'r'}]}]},
    {exercises:[{id:'arm',type:'AC',name:'Curl',sets:[{id:'c'}]}]}
  ]}]}]}
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table public.app_users(user_id uuid primary key, role text,athlete_slug text,display_name text);
    insert into auth.users values ('${a}'),('${b}'),('${coach}'),('${unknown}');
    alter table auth.users add column email text,add column raw_app_meta_data jsonb,add column deleted_at timestamptz,add column banned_until timestamptz;
    create table athlete_profiles_v3(slug text primary key,active boolean,display_name text);
    create table athlete_progress(athlete_slug text primary key,level int,rpg_class text);
    insert into athlete_progress values ('a',23,'mage'),('b',14,'archer');
    create table xp_transactions(athlete_slug text,program_key text,week_index int,day_index int,set_index int,created_at timestamptz,reason text);
    alter table xp_transactions enable row level security;
    grant select on xp_transactions to authenticated;
    create policy xp_read_authenticated on xp_transactions for select to authenticated using(true);
    insert into app_users values ('${a}','athlete','a','A'),('${b}','athlete','b','B'),('${coach}','coach',null,'C'),('${unknown}','pending',null,'P');
    create function public.can_edit_athlete(slug text) returns boolean language sql stable security definer as $$
     select exists(select from public.app_users where user_id=auth.uid() and (role='coach' or (role='athlete' and athlete_slug=slug))) $$;
    create table public.program_versions_v2(athlete_slug text,version int,status text,program_json jsonb);
    insert into program_versions_v2 select athlete_slug,1,'active','${JSON.stringify(plan)}' from app_users where role='athlete';
    create table public.workout_sets(athlete_slug text,athlete_name text,program_key text,week_index smallint,day_index smallint,set_index smallint,
      exercise_code text,exercise_name text,reps smallint,load_kg numeric,rpe numeric,completed boolean,completed_by uuid,completed_at timestamptz,updated_at timestamptz,
      prescribed_load_min_kg numeric,prescribed_load_max_kg numeric,exercise_key text,tracking_mode text,actual_reps smallint,duration_seconds int,set_outcome text,
      primary key(athlete_slug,program_key,week_index,day_index,set_index));
    grant usage on schema auth to authenticated;
    grant select,insert,update on workout_sets to authenticated;
    alter table workout_sets enable row level security;
    create policy training on workout_sets to authenticated using (can_edit_athlete(athlete_slug)) with check(can_edit_athlete(athlete_slug));
  `)
  await db.exec(await readFile('supabase/migrations/20270101214214_fonte.sql','utf8'))
  await db.exec(await readFile('supabase/migrations/20270101214703_fonte_private_api.sql','utf8'))
  const one=async(s,params=[])=>(await db.query('select '+s,params)).rows[0]
  const login=id=>db.exec(`reset role; set role authenticated; set request.jwt.claim.sub='${id}'`)
  return {db,a,b,coach,unknown,one,login}
}
