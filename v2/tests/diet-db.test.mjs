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
  await db.exec('reset role; set role anon')
  await denied(query('select * from public.diet_documents'))
  await db.exec('reset role; set role service_role')
  for(let i=1;i<=9;i++) assert.equal((await query('select public.diet_take_ai_call($1) as ok',[a]))[0].ok, i<=8)
})
