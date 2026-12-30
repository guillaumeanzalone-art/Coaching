import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'

const uuid = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const [a,b,coach,outsider]=[1,2,3,4].map(uuid)
const defs = new URL('../supabase/migrations/', import.meta.url)
test('Daily Diète · synchronisation PostgreSQL, consentement et accès croisés des trois rôles',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table public.app_users(user_id uuid primary key, role text);
    create function public.is_coach() returns boolean language sql stable as $$ select exists(select 1 from public.app_users where user_id=auth.uid() and role='coach') $$;
    grant usage on schema auth to authenticated; grant select on public.app_users to authenticated;
    insert into auth.users values ('${a}'),('${b}'),('${coach}'),('${outsider}');
    insert into public.app_users values ('${a}','athlete'),('${b}','athlete'),('${coach}','coach'),('${outsider}','pending');
  `)
  const file=(await readdir(defs)).find(f=>f.endsWith('_daily_diet.sql'))
  await db.exec(await readFile(new URL(file,defs),'utf8'))
  const names=(await readdir(defs)).find(f=>f.endsWith('_diet_meal_names.sql'))
  await db.exec(await readFile(new URL(names,defs),'utf8'))
  await db.exec(`
    alter table public.app_users add column athlete_slug text, add column display_name text;
    update public.app_users set athlete_slug='qa' where user_id='${a}';
    create table public.training_sessions_v2(athlete_slug text,status text,completed_at timestamptz);
    create table public.workout_sessions(athlete_slug text,completed_at timestamptz);
    create table public.workout_day_status(athlete_slug text,status text,resolved_at timestamptz);
    grant select on public.training_sessions_v2,public.workout_sessions,public.workout_day_status to authenticated;
    insert into public.training_sessions_v2 values('qa','completed','2026-03-28 23:45Z'),('qa','in_progress','2026-03-31 08:00Z'),('other','completed','2026-03-20 10:00Z');
    insert into public.workout_sessions values('qa','2026-03-29 05:00Z');
    insert into public.workout_day_status values('qa','completed','2026-03-30 22:30Z'),('qa','skipped','2026-03-24 13:20Z');
  `)
  const weekly=(await readdir(defs)).find(f=>f.endsWith('_diet_weekly_journal.sql'))
  await db.exec(await readFile(new URL(weekly,defs),'utf8'))
  const actor=id=>db.exec(`reset role; set role authenticated; set request.jwt.claim.sub='${id}'`)
  const query=async (sql,params=[]) => (await db.query(sql,params)).rows
  const count=async table=>(await query('select count(*)::int as n from public.diet_'+table))[0].n
  const denied=promise=>assert.rejects(promise,e=>e.code==='42501')
  await actor(a)
  const day=(await query("insert into public.diet_documents(kind,title,day) values ('day','Journal','2026-12-01') returning *"))[0]
  assert.equal(day.visibility,'private')
  await query("insert into public.diet_meal_names(names) values ('{\"snack\":\"Goûter\"}')")
  assert.equal((await query("select names->>'snack' as name from public.diet_meal_names"))[0].name,'Goûter')
  await query("insert into public.diet_permissions(user_id) values ($1)",[a])
  await query("insert into public.diet_weights(day,kg) values ('2026-12-01',78.4)")
  await query("insert into public.diet_goals(effective,kcal,protein,carbs,fat) values('2026-12-01',2400,150,280,75)")
  const food={id:'my:test',name:'Aliment de test',unit:'g',basis:100,values:[130,10,20,1,1]}
  await query('insert into public.diet_foods(food_id,food) values($1,$2::jsonb)',[food.id,JSON.stringify(food)])
  const row=JSON.stringify([{food,unit:'g',meal:'lunch',qty:150}])
  const write=()=>query("update public.diet_documents set entries=$1::jsonb where id=$2 and revision=1 returning revision",[row,day.id])
  assert.equal((await write())[0].revision,2)
  assert.equal((await write()).length,0,'stale client cannot overwrite')
  await assert.rejects(()=>query("insert into public.diet_documents(kind,title,day) values ('day','Doublon','2026-12-01')"),e=>e.code==='23505')
  await denied(query("insert into public.diet_documents(user_id,kind,title) values($1,'template','Intrus')",[b]))
  await denied(query('update public.diet_documents set author_id=$1',[b]))
  await denied(query('select public.diet_take_ai_call($1)',[a]))
  await assert.rejects(query("update public.diet_documents set entries='[{}]' where id=$1",[day.id]),e=>e.code==='23514')
  await denied(query("insert into public.diet_goals(user_id,effective,kcal,protein,carbs,fat) values($1,'2026-12-01',2400,150,280,75)",[b]))
  await actor(coach)
  assert.equal(await count('meal_names'),0)
  for(const name of ['documents','weights','goals','foods']) assert.equal(await count(name),0,name+' privé par défaut')
  await denied(query("insert into public.diet_comments(document_id,body) values ($1,'Interdit')",[day.id]))
  await query("insert into public.diet_documents(user_id,kind,title,entries) values($1,'template','Programme nutrition',$2)",[a,row])
  await query("insert into public.diet_goals(user_id,effective,kcal,protein,carbs,fat) values($1,'2026-12-02',2600,160,310,75)",[a])
  await actor(a)
  assert.equal(await count('goals'),2)
  assert.equal(await count('documents'),2)
  assert.equal((await query("update public.diet_documents set visibility='community' where kind='template' returning id")).length,0)
  await query("update public.diet_documents set visibility='coach' where kind='day'")
  await actor(b)
  for (const name of ['documents','weights','goals','foods']) assert.equal(await count(name),0)
  await actor(coach)
  assert.equal(await count('documents'),2)
  assert.equal(await count('weights'),0)
  assert.equal((await query("update public.diet_documents set entries='[]' where kind='day' returning id")).length,0)
  await query("insert into public.diet_comments(document_id,body) values ($1,'Conseil privé')",[day.id])
  await actor(a)
  assert.equal(await count('comments'),1)
  await query("update public.diet_documents set visibility='community' where kind='day'")
  await actor(b)
  assert.equal(await count('documents'),1)
  assert.equal(await count('comments'),0)
  await query('insert into public.diet_stars(document_id) values ($1)',[day.id])
  const doc=(await query('select entries from public.diet_documents where id=$1',[day.id]))[0]
  assert.equal(doc.entries[0].qty,150)
  doc.entries[0].qty=200
  await query("insert into public.diet_documents(kind,title,entries) values('template','Copie',$1)",[JSON.stringify(doc.entries)])
  await actor(outsider)
  assert.equal(await count('documents'),0)
  await actor(a)
  await query("update public.diet_documents set visibility='private' where kind='day'")
  assert.equal((await query('select entries from public.diet_documents where id=$1',[day.id]))[0].entries[0].qty,150)
  await actor(b)
  assert.equal((await query('select entries from public.diet_documents where id=$1',[day.id])).length,0)
  assert.equal((await query('select entries from public.diet_documents'))[0].entries[0].qty,200)
  await actor(coach)
  assert.equal(await count('comments'),0)
  await actor(a)
  await query('update public.diet_permissions set journal=true,weight=true')
  await actor(coach)
  assert.equal(await count('weights'),1)
  assert.equal(await count('goals'),2)
  assert.equal(await count('comments'),1)
  assert.equal(await count('foods'),0)
  await actor(b)
  assert.equal(await count('weights'),0)
  await denied(query('insert into public.diet_permissions(user_id,journal) values ($1,true)',[a]))
  const stats=async id=>(await query('select public.diet_activity($1) as data',[id]))[0].data
  await actor(a)
  const slots=JSON.stringify(Array.from({length:7},(_,i)=>({title:'Jour '+i,rest:i===2,entries:JSON.parse(row)})))
  const create=(id,offset=0)=>query('insert into public.diet_weeks(user_id,effective,slots) values($1,current_date+$2::int,$3::jsonb) returning revision',[id,offset,slots])
  assert.equal((await create(a))[0].revision,1)
  await assert.rejects(create(a,-2),e=>e.code==='22023')
  await assert.rejects(query("update public.diet_weeks set slots='[]'"),e=>e.code==='23514')
  const sync=()=>query("update public.diet_weeks set slots=$1::jsonb where revision=1 returning revision",[slots])
  assert.equal((await sync())[0].revision,2)
  assert.equal((await sync()).length,0)
  assert.deepEqual((await stats(a)).training,['2026-03-29','2026-03-31'])
  assert.equal((await stats(a)).weeks[0].rests[2],true)
  const pending=JSON.parse(row).map(e=>({...e,pending:true}))
  await query("insert into public.diet_documents(kind,title,day,entries) values('day','Prévu','2026-12-03',$1::jsonb)",[JSON.stringify(pending)])
  assert.equal((await stats(a)).days.find(d=>d.day==='2026-12-03').logged,0)
  await query("update public.diet_documents set entries=$1::jsonb where day='2026-12-03'",[row])
  assert.equal((await stats(a)).days.find(d=>d.day==='2026-12-03').logged,1)
  await actor(b)
  assert.equal(await count('weeks'),0)
  assert.equal(await stats(a),null)
  await denied(create(a,2))
  await actor(coach)
  assert.equal(await count('weeks'),1)
  assert.equal((await stats(a)).training.length,2)
  assert.equal((await sync()).length,0)
  await denied(create(a,2))
  await actor(a)
  await query("update public.diet_permissions set journal=false")
  await actor(coach)
  assert.equal(await count('weeks'),0)
  assert.equal(await stats(a),null)
  await db.exec('reset role; set role anon')
  await denied(query("select * from public.diet_weeks"))
  await denied(stats(a))
  await denied(query('select * from public.diet_documents'))
  // Backfill exercises the same RLS schema, document validation and version triggers.
  await actor(a)
  const imported={...food,id:'lidl-power:avoine',name:"Flocons d'avoine",values:[370,12,60,8,null]}
  const old=JSON.stringify([imported,{...imported,values:[370,12,60,8,0]},{...imported,labels:[null,null,null,null,'traces']}]
    .map(food=>({...JSON.parse(row)[0],food,pending:true})))
  await query("insert into public.diet_documents(kind,title,day,entries) values('day','QA',current_date+5,$1::jsonb)",[old])
  const menu=JSON.stringify(Array.from({length:7},()=>({title:'QA',rest:false,entries:JSON.parse(old)})))
  await query("insert into public.diet_weeks(user_id,effective,slots) values($1,current_date+6,$2::jsonb)",[a,menu])
  await db.exec('reset role')
  const fibers=(await readdir(defs)).find(f=>f.endsWith('_diet_ciqual_fibers.sql'))
  const update=await readFile(new URL(fibers,defs),'utf8')
  await db.exec(update)
  await actor(a)
  const after=async()=> (await query("select entries,revision from public.diet_documents where day=current_date+5"))[0]
  const patched=await after()
  const expected=JSON.parse(old)
  expected[0].food.values[4]=11.2
  expected[0].food.fiberCiqual='32140'
  assert.deepEqual(patched.entries,expected)
  const fixed=(await query("select slots from public.diet_weeks where effective=current_date+6"))[0]
  assert.deepEqual(fixed.slots[6].entries,expected)
  await db.exec('reset role')
  await db.exec(update)
  await actor(a)
  assert.deepEqual(await after(),patched)
  await db.exec('reset role; set role service_role')
  for(let i=1;i<=9;i++) assert.equal((await query('select public.diet_take_ai_call($1) as ok',[a]))[0].ok, i<=8)
})
