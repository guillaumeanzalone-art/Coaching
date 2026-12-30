import test from 'node:test'
import assert from 'node:assert/strict'
import { totals, makeEntry, trends } from '../src/diet/model.mjs'
import { progress, activityIndex, activePlan, emptyWeek, slotFrom, suggestedWeek, validWeek, scheduled, consumed,
  keepLogged, applyModel, toggleGroup, groups, groupKey, replan, addLogged, weekday, monday, zonedDay, updateLog, milestones } from '../src/diet/week.mjs'

const meal=(id='a',type='lunch',time='')=>makeEntry({name:id,id,unit:'g',basis:100,values:[150,7,22,3,2],source:time+' · QA'},100,'g',type)
const plan={title:'Menu QA',entries:[meal(),meal('b'),meal('c','dinner')]}
const day=(date,logged=1,total=1,rest=null)=>({day:date,logged,total,rest})

test('Semaines · semaine ISO, duplication indépendante, historique et fuseau en changement d’heure',()=>{
  assert.equal(weekday('2027-01-03'),6)
  assert.equal(monday('2027-01-03'),'2026-12-28')
  const slots=emptyWeek()
  slots[0]=slotFrom(plan)
  slots[1]=slotFrom(slots[0],true)
  slots[1].entries[0].qty=170
  assert.equal(plan.entries[0].qty,100)
  assert.equal(slots[0].entries[0].qty,100)
  assert.equal(validWeek(slots),true)
  assert.equal(validWeek(slots.slice(0,6)),false)
  const versions=[{effective:'2026-12-31',slots},{effective:'2027-01-03',slots:emptyWeek()}]
  assert.equal(activePlan(versions,'2026-12-30'),undefined)
  assert.equal(activePlan(versions,'2027-01-01'),versions[0])
  assert.equal(activePlan(versions,'2027-01-04'),versions[1])
  const t=new Date('2026-03-29T22:30Z')
  assert.equal(zonedDay('Europe/Paris',t),'2026-03-30')
  assert.equal(zonedDay('America/Montreal',t),'2026-03-29')
  assert.equal(zonedDay('Europe/Paris',new Date('2026-10-25T01:15Z')),'2026-10-25')
})
test('Import · ordre des sept modèles et collations du même jour à heures différentes',()=>{
  const models=emptyWeek().map((_,i)=>({title:'0'+(i+1)+' · QA',entries:[meal()]}))
  models.forEach(m=>{m.entries[0].food.sourceUrl='https://example.invalid/qa.html'})
  const result=suggestedWeek([...models].reverse())
  assert.equal(result[6].title,models[6].title)
  assert.equal(suggestedWeek(models.slice(0,6)),null)
  assert.equal(suggestedWeek([...models,models[0]]),null)
  const snacks=[meal('a','snack','16:00'),meal('b','snack','22:30')]
  const rows=scheduled(null,{...plan,entries:snacks}).entries
  assert.equal(groups(rows).length,2)
  assert.equal(consumed(toggleGroup(rows,groupKey(rows[0]))).length,1)
})
test('Journal · le prévu ne compte pas, les modifications et les repas manuels se dédupliquent',()=>{
  const rows=scheduled(null,plan).entries
  assert.deepEqual(totals(rows).values,[0,0,0,0,0])
  const manual=addLogged(rows,[{...meal(),qty:125}])
  assert.equal(manual.length,3)
  assert.equal(totals(manual).values[0],187.5)
  const done=toggleGroup(manual,'lunch')
  assert.equal(totals(done).values[0],337.5)
  const undo=toggleGroup(done,'lunch')
  assert.equal(totals(undo).values[0],0)
  assert.deepEqual(toggleGroup(undo,'lunch'),done)
  const frozen={day:'2026-12-18',entries:done}
  assert.equal(scheduled(frozen,{...plan,entries:[]}),frozen)
  assert.equal(replan(done,plan).length,3)
  assert.equal(replan(done,plan)[0].qty,125)
  const days=[frozen,{day:'2026-12-17',entries:rows}]
  assert.equal(trends(days,[],[],'2026-12-18',7,'a').days,1)
  assert.equal(totals([meal()]).values[0],150,'ancienne ligne manuelle sans statut')
})
test('Calendrier · saisie adaptée, repos, séances multiples, record et journée en cours',()=>{
  const state={days:[day('2026-12-07'),day('2026-12-08',1,3,true),day('2026-12-09'),day('2026-12-10',0,2)],
    weeks:[],training:['2026-12-07','2026-12-07','2026-12-09','2026-12-11']}
  assert.equal(activityIndex(state)('2026-12-08').partial,true)
  const stats=progress(state,'2026-12-10')
  assert.equal(stats.train.current,2)
  assert.equal(stats.train.best,2)
  assert.equal(stats.nutrition.current,3)
  assert.equal(stats.any.current,3)
  const later=progress(state,'2026-12-11')
  assert.equal(later.nutrition.current,0)
  assert.equal(later.nutrition.best,3)
  assert.equal(later.train.current,1)
  assert.equal(later.train.periods.length,2)
  const fixed=updateLog(state,{day:'2026-12-10',rest_day:true,entries:[meal('swap','dinner')]})
  assert.equal(progress(fixed,'2026-12-11').train.current,3)
  assert.equal(progress(fixed,'2026-12-11').any.current,5)
  const erased=updateLog(fixed,{day:'2026-12-08',entries:[]})
  assert.equal(progress(erased,'2026-12-11').nutrition.best,2)
  assert.equal(progress(erased,'2026-12-11').any.current,3)
})
test('Séries · repos hebdomadaires, priorité à la séance et seuils annuels',()=>{
  const state={weeks:[{effective:'2026-12-01',rests:[false,true,false,false,false,false,true],planned:Array(7).fill(true)}],
    days:[],training:['2026-12-07','2026-12-09']}
  assert.equal(progress(state,'2026-12-09').train.current,2)
  assert.equal(activityIndex(state)('2026-12-08').rest,true)
  assert.equal(activityIndex(state)('2026-12-08').planned,true)
  state.training.push('2026-12-08')
  assert.equal(progress(state,'2026-12-09').train.current,3)
  const logged=Array.from({length:365},(_,i)=>day(new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10)))
  assert.equal(progress({days:logged,weeks:[],training:[]},'2026-12-31').nutrition.best,365)
  assert.deepEqual(milestones,[3,7,14,30,60,100,365])
})

test('Repas adaptés · même aliment à deux heures, saisie partielle et modèle réappliqué',()=>{
  const early=meal('a','snack','16:00'),late=meal('a','snack','22:30')
  const rows=scheduled(null,{entries:[early,late,meal('b','snack','22:30')]}).entries
  const logged=addLogged(rows,[{...meal('a','snack'),slotTime:'22:30',qty:140}])
  assert.equal(logged[0].pending,true)
  assert.equal(logged[1].qty,140)
  assert.equal(groupKey(logged[1]),'snack@22:30')
  const adapted=keepLogged(logged,'snack@22:30')
  assert.equal(adapted.length,2)
  assert.equal(totals(adapted).values[0],210)
  assert.throws(()=>keepLogged(logged,'snack@16:00'))
  assert.equal(applyModel(adapted,[late]),adapted)
  const full=applyModel(adapted,[early,late])
  assert.equal(full.length,2)
  assert.equal(totals(full).values[0],360)
})
