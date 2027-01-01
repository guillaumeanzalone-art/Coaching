import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fonteFixture} from '../scripts/fonte-fixture.mjs'
import {randomUUID} from 'node:crypto'
import {enhanceProgramForAthlete} from '../src/program-enhancements.js'

test('Fonte • inscription volontaire, comptes exclus et reçus des anciennes versions mobiles',async t=>{
  const {db,a,b,coach,login,one}=await fonteFixture(t)
  await db.exec(`update fonte.settings set enabled=true;
    update app_users set display_name='A B' where athlete_slug='a';
    update auth.users set raw_app_meta_data='{"is_test":true}' where id='${b}'`)
  const board=async()=> (await one("fonte_board('week') as rows")).rows
  await login(b)
  await assert.rejects(one('fonte_mode(true)'))
  await login(coach)
  await one('fonte_mode(true)')
  assert.deepEqual(await board(),[])
  await login(a)
  const insert=i=>db.exec(`insert into workout_sets(athlete_slug,program_key,week_index,day_index,set_index,exercise_key,completed,set_outcome,rpe)
    values ('a','block1',0,0,${i},'${i===0?'bench':'rdl'}',true,'success',8)`)
  await insert(1)
  await one('fonte_mode(true)')
  await insert(0)
  assert.equal((await board())[0].xp,0)
  await db.exec(`reset role; insert into xp_transactions select 'a','block1',0,0,i,now(),'Série validée' from generate_series(0,1) i`)
  await login(a)
  const [me]=await board()
  assert.deepEqual([me.pseudo,me.me,me.xp,me.regions],['A B',true,36,[0,36,0,0]])
  await login(coach)
  const [row]=await board()
  assert.deepEqual([row.me,row.xp,row.regions],[false,36,null])
  await login(b)
  assert.equal((await one('count(*) from xp_transactions')).count,0)
  await login(a)
  await db.exec("update workout_sets set completed=false where set_index=0")
  assert.equal((await board())[0].xp,0)
  await db.exec("update workout_sets set completed=true where set_index=0")
  assert.equal((await board())[0].xp,36)
})

test('Fonte • droits, révisions et attribution transactionnelle sur PostgreSQL',async t=>{
  const {db,a,b,coach,unknown,one,login}=await fonteFixture(t)
  const mode=async enabled=>(await one('fonte_mode($1) as m',[enabled])).m
  const board=async(period='week')=>(await one('fonte_board($1) as b',[period])).b
  const set={athlete_slug:'a',program_key:'block1',week_index:0,day_index:0,set_index:0,exercise_key:'bench',completed:true,set_outcome:'success',rpe:8,completed_at:'2000-01-01'}
  const save=async(s,ctx)=>(await one('fonte_save($1,$2) as r',[JSON.stringify(s),JSON.stringify(ctx)])).r
  await login(a)
  assert.equal((await mode(true)).enabled,false)
  await db.exec('reset role; update fonte.settings set enabled=true; set role anon')
  await assert.rejects(board())
  await login(unknown)
  await assert.rejects(()=>mode(true))
  await login(a)
  await assert.rejects(db.exec('update fonte.events set points=10000'))
  await assert.rejects(board())
  const ctx={...await mode(true),version:1,source:'s',op:randomUUID()}
  await assert.rejects(save({...set,athlete_slug:'b'},ctx))
  assert.equal((await save({...set,set_index:77},ctx)).delta,0)
  assert.equal((await save({...set,day_index:7},ctx)).delta,0)
  const first=await save(set,ctx)
  assert.equal(first.delta,36)
  assert.equal((await save(set,{...ctx,op:randomUUID()})).conflict,true)
  assert.equal((await save(set,ctx)).duplicate,true)
  const edit={...ctx,base:first.revision,op:randomUUID()}
  const diff=await save({...set,rpe:9},edit)
  assert.equal(diff.delta,-6)
  const undo=await save({...set,completed:false},{...ctx,base:diff.revision,op:randomUUID()})
  assert.equal(undo.delta,-30)
  assert.equal((await save(set,ctx)).conflict,true)
  assert.equal((await save(set,{...ctx,base:diff.revision,op:randomUUID()})).conflict,true)
  const restored=await save(set,{...ctx,base:undo.revision,op:randomUUID()})
  assert.equal(restored.delta,36)
  await db.exec("reset role; update program_versions_v2 set status='archived'; insert into program_versions_v2 values('a',2,'active','{}')")
  await login(a)
  const row=await save({...set,exercise_key:'rdl',set_index:1},{...ctx,source:'r',op:randomUUID()})
  assert.equal(row.delta,60)
  const arm={...set,day_index:1,exercise_key:'arm'}
  const armCtx={...ctx,source:'c',op:randomUUID()}
  const finish=await save(arm,armCtx)
  assert.equal(finish.delta,205)
  assert.equal((await board())[0].xp,301)
  assert.equal((await save({...arm,completed:false},{...armCtx,op:randomUUID(),base:finish.revision})).delta,-205)
  await mode(false)
  await assert.rejects(board())
  await login(b)
  const bSet={...set,athlete_slug:'b'}
  const off=await save({...bSet,set_index:1,exercise_key:'rdl'},{...ctx,source:'r'})
  assert.equal(off.delta,0)
  const bCtx={...ctx,...await mode(true),op:randomUUID()}
  assert.equal((await save(bSet,bCtx)).delta,36)
  assert.equal((await save({...bSet,set_index:1,exercise_key:'rdl'},{...bCtx,source:'r',base:off.revision,op:randomUUID()})).delta,0)
  assert.equal((await board()).length,1)
  await db.exec("reset role; update fonte.events set happened=now()-interval '10 days' where slug='a'; update fonte.events set happened=now()-interval '9 days' where slug='b'")
  await login(a)
  assert.notEqual((await mode(true)).epoch,ctx.epoch)
  assert.equal((await board())[0].xp,0)
  assert.equal((await board())[0].total,96)
  const retract=await save({...set,set_index:1,exercise_key:'rdl',completed:false},{...ctx,base:row.revision,op:randomUUID()})
  assert.equal(retract.delta,-60)
  await db.exec("reset role; update fonte.events set happened=now() where i=0")
  await login(a)
  const result=await board()
  assert.deepEqual(result.map(x=>x.rank),[1,1])
  assert.equal(result[0].total,36)
  assert.equal(result[1].regions,null)
  assert.equal(result[0].level,23)
  assert.equal(result[1].rpg_class,'archer')
  assert.deepEqual(Object.keys(result[1]).sort(),['avatar','favorite','level','me','pseudo','rank','regions','rpg_class','total','xp'])
  assert.equal((await one("count(*) from workout_sets where athlete_slug='b'")).count,0)
  await db.exec("reset role;update fonte.settings set season_start=current_date+1,season_end=current_date+90")
  await login(a)
  assert.equal((await board('season'))[0].xp,0)
  assert.equal((await board('season'))[0].total,36)
  // Only a coach publication can extend the snapshot. An old epoch cannot
  // qualify even a genuine prescription delivered after reactivation.
  await login(coach)
  await db.exec(`reset role; insert into program_versions_v2
    select 'a',2,'active',jsonb_set(program_json,'{blocks,0,sourceKey}','"block2"') from program_versions_v2 where version=1 and athlete_slug='a'`)
  await login(a)
  const second={...set,program_key:'block2'}
  const stale=await save(second,{...ctx,version:2,op:randomUUID()})
  assert.equal(stale.delta,0)
  const active={...ctx,...await mode(true),version:2}
  const undoStale=await save({...second,completed:false},{...active,base:stale.revision,op:randomUUID()})
  assert.equal((await save(second,{...active,base:undoStale.revision,op:randomUUID()})).delta,0)
  const failed=await save({...second,set_index:1,exercise_key:'rdl',set_outcome:'failed'},{...active,source:'r',op:randomUUID()})
  assert.equal(failed.delta,0)
  assert.equal((await save({...second,set_index:1,exercise_key:'rdl'},{...active,source:'r',parent:null,base:failed.revision,op:randomUUID()})).delta,10)
  await db.exec(`reset role; insert into program_versions_v2
    select 'a',3,'active',jsonb_set(program_json,'{blocks,0,sourceKey}','"untrusted"') from program_versions_v2 where version=1 and athlete_slug='a'`)
  assert.equal((await one("count(*) from fonte.prescriptions where block='untrusted'")).count,0)
  await db.exec('reset role')
  // A failure in the scoring trigger rolls back both writes.
  await db.exec("alter table fonte.events add constraint simulate_error check(i<>100)")
  await login(a)
  await assert.rejects(save({...set,set_index:100},ctx),/simulate_error/)
  assert.equal((await one("count(*) from workout_sets where set_index=100")).count,0)
  await db.exec('reset role')
  for(const [date,hours] of [['2026-03-29',167],['2026-10-25',169]]){
    assert.equal(Number((await one("extract(epoch from hi-lo)/3600 as hours from fonte.period_bounds('week',$1)",[date])).hours),hours)
  }
  for(const [name,type,base] of [['Squat','SQ',30],['Bench Spoto','BN',20],['Block Pull','DL',20],['RDL','DL',10],['Gainage','AC',5],['Échauffement','SQ',2]]){
    assert.equal((await one("base from fonte.classify($1,'{}')",[JSON.stringify({name,type})])).base,base)
  }
  const exercises=['SQ','BN','AC'].map(type=>({type,id:type,name:type==='SQ'?'Comp squat tertiaire raw':type,sets:[{id:type}]}))
  assert.equal((await one("region from fonte.classify('{\"name\":\"Larsen\"}','{}')")).region,'bench')
  assert.equal((await one("region from fonte.classify('{\"name\":\"Romanian deadlift\"}','{}')")).region,'camp')
  const program={blocks:[{sourceKey:'block',weeks:[{number:4,days:[{id:'d',name:'Samedi',exercises}]}]}]}
  for(const slug of ['metaknight','allan','duane','sarah']){
    const enhanced=enhanceProgramForAthlete(slug,program)
    const ids=enhanced.blocks[0].weeks[0].days[0].exercises.flatMap(e=>e.sets.map(s=>s.id))
    await one('fonte.snapshot($1,1,$2)',[slug,JSON.stringify(program)])
    const rows=(await db.query('select i,source_id from fonte.prescriptions where slug=$1 order by i',[slug])).rows
    assert.deepEqual(rows.map(r=>r.source_id),ids.filter(id=>['SQ','BN','AC'].includes(id)))
    for (const r of rows) assert.equal(ids[r.i],r.source_id)
  }
})
