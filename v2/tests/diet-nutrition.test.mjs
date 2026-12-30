import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {totals,makeEntry,ciqualFood,splitMacros,recipe} from '../src/diet/model.mjs'
import {reading,completeFood,withLabel,roundedShares} from '../src/diet/nutrition.mjs'
import {normalizeProduct} from '../supabase/functions/diet/providers.mjs'
import {previewEntries} from '../src/diet/import.mjs'
import table from '../supabase/functions/diet/ciqual.json' with {type:'json'}

test('Valeurs pour une portion · poids, volume et anciennes portions sans unité explicite',()=>{
  const serving={...base,unit:'portion',basis:1,portion:75}
  assert.throws(()=>item(serving,150,'g'))
  for (const unit of ['g','ml']) {
    const label={...serving,portionUnit:unit}
    const two=totals([item(label,150,unit)])
    assert.deepEqual(two.values,totals([item(label,2,'portion')]).values)
    assert.throws(()=>item(label,150,unit==='g'?'ml':'g'))
    nearly(totals([item(label,37.5,unit)]).values[0],175)
  }
})

const base={id:'my:test',name:'QA',unit:'g',basis:100,values:[350,12,62,7,null]}
const item=(food=base,qty=100,unit='g')=>makeEntry(food,qty,unit,'lunch')
const nearly=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y)
test('Fibres · correspondances SQL et client vérifiées avec le même export Anses',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261230015757_diet_ciqual_fibers.sql',import.meta.url),'utf8')
  const rows=[...sql.matchAll(/\('([^']+)','((?:[^']|'')+)','(\d+)',([\d.]+)::numeric\)/g)]
  assert.equal(rows.length,13)
  for(const [,id,raw,code,dose] of rows){
    const food={...base,id,name:raw.replaceAll("''","'")}
    const resolved=completeFood(food)
    const source=table.find(r=>r[0]===code)
    assert.equal(resolved.fiberCiqual,code)
    assert.equal(resolved.values[4],Number(dose))
    assert.equal(resolved.values[4],reading(source[6]).value)
    assert.deepEqual(resolved.values.slice(0,4),base.values.slice(0,4))
    assert.equal(completeFood({...food,name:'Autre préparation'}).values[4],null)
    assert.equal(completeFood({...food,unit:'ml'}).values[4],null)
    assert.equal(completeFood({...food,values:[350,12,62,7,0]}).values[4],0)
    assert.equal(completeFood(resolved),resolved)
  }
  assert.equal(base.values[4],null)
  assert.equal(completeFood({...base,name:'Banane'}).values[4],null)
})

test('Journal, modèle et import · quantités, fiche historique, unités et repas prévus',()=>{
  const oats={...base,id:'lidl-power:avoine',name:"Flocons d'avoine",portion:45}
  const doc=JSON.parse(JSON.stringify([{food:oats,meal:'lunch',qty:75,unit:'g'}]))
  const before=structuredClone(doc)
  nearly(totals(doc).values[4],8.4)
  assert.deepEqual(doc,before)
  const rows=previewEntries([{food:oats,meal:'lunch',quantity:1.5,unit:'portion',portion:45}])
  ;[350,12,62,7,11.2].forEach((value,i)=>nearly(totals(rows).values[i],value*.675))
  rows[0].qty=2
  nearly(totals([...rows,{...item(),pending:true}]).values[4],10.08)
  const liquid={...base,basis:100,unit:'ml',portion:30,density:1.2}
  nearly(totals([item(liquid,2,'portion')]).values[0],210)
  nearly(totals([item(liquid,60,'g')]).values[0],175)
  assert.throws(()=>item(base,100,'ml'))
  assert.throws(()=>item(base,1,'portion'))
})

test('Fibres · zéro, donnée absente, traces et limite sur une portion',()=>{
  const rows=['0','-','traces','< 0,25'].map((raw,i)=>item(ciqualFood(['qa'+i,'Test','20','1','2','3',raw,'00']),40))
  const t=totals(rows)
  assert.deepEqual(t.missing,[0,0,0,0,3])
  assert.deepEqual(t.details.map(r=>r.issues[0].kind),['unknown','trace','limit'])
  assert.equal(t.details[2].issues[0].limit,0.25)
  assert.equal(totals([rows[0]]).details.length,0)
  assert.equal(reading('0,042').value,.042)
  assert.equal(reading('  ').value,null)
  const known=item({...base,values:[350,12,62,7,8]})
  for(const yieldG of [null,300]){
    const dish=recipe('dish','Recette QA',[known,item()],4,yieldG)
    assert.equal(dish.values[4],null)
    const partial=totals([item(dish,2,'portion')])
    nearly(partial.values[4],4)
    assert.equal(partial.missing[4],1)
  }
})
test('Part des macros · total affiché à 100 %, aucune répartition fictive',()=>{
  for (const macros of [[1,1,1],[9,9,4],[33.05,31.25,44.9],[0,20,30]]) {
    const shares=roundedShares(splitMacros([150,...macros,3]))
    assert.equal(shares.reduce((a,b)=>a+b),100)
  }
  assert.deepEqual(roundedShares(splitMacros([0,0,0,0,0])),[0,0,0])
  assert.equal(splitMacros([10,1,null,3,2]),null)
  assert.deepEqual(roundedShares(splitMacros([500,9,9,4,0])),[34,33,33])
  const first=item({...base,values:[100,2,2,2,0.042]})
  nearly(totals(Array(100).fill(first)).values[4],4.2)
})
test('Code-barres · les références à seuil, traces et absence restent distinctes de zéro',()=>{
  const p={code:'3017620422003',product_name:'QA',nutriments:{'energy-kcal_100g':80,proteins_100g:4,carbohydrates_100g:5,fat_100g:3}}
  const modified=props=>normalizeProduct({...p,nutriments:{...p.nutriments,...props}})
  assert.equal(modified({fiber_100g:0}).values[4],0)
  for(const value of [false,null,'   ','-',undefined]) assert.equal(modified({fiber_100g:value}).values[4],null)
  assert.equal(modified({fiber_100g:'1,2'}).values[4],1.2)
  assert.equal(totals([item(modified({fiber_100g:0,fiber_modifier:'<'}))]).missing[4],1)
  assert.equal(totals([item(modified({fiber_100g:0,fiber_modifier:'traces'}))]).details[0].issues[0].kind,'trace')
})

test('Saisie des fibres · étiquette facultative, modification, effacement et traces',()=>{
  const before=structuredClone(base)
  const trace={...base,labels:['350','12','62','7','traces']}
  const confirmed=withLabel(trace,'0')
  assert.equal(confirmed.values[4],0)
  assert.equal(totals([item(confirmed)]).details.length,0)
  assert.equal(withLabel(confirmed,'').labels[4],'traces')
  assert.equal(withLabel(confirmed,'').values[4],null)
  const again=withLabel(confirmed,'2,5')
  nearly(totals([item(again,40)]).values[4],1)
  assert.equal(withLabel(base,null),base)
  assert.deepEqual(base,before)
  for(const n of ['-2','-','101','Infinity']) assert.throws(()=>withLabel(base,n))
})
