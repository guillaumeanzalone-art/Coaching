import test from 'node:test'
import assert from 'node:assert/strict'
import rows from '../supabase/functions/diet/ciqual.json' with {type:'json'}
import { ciqualFood, validFood, foodIndex, findFoods, makeEntry, totals, splitMacros, recipe,
  goalAt, trends, shift, mergeEntries, recentFoods } from '../src/diet/model.mjs'
import { localDraft, matchDraft, previewEntries, templateDraft } from '../src/diet/import.mjs'
import { validBarcode, normalizeProduct, openFoodFacts, askDietAssistant, validateDraft } from '../supabase/functions/diet/providers.mjs'

const catalog=rows.map(ciqualFood)
const rice=catalog.find(f=>f.id==='ciqual:9104')
const lunch=(qty=100)=>makeEntry(rice,qty,'g','lunch')
const index=foodIndex(catalog)
const code='3017620422003'
const close=(v,n)=>assert.ok(Math.abs(v-n)<1e-7, v+' ≠ '+n)

test('Daily Diète · intégrité Ciqual, recherche accentuée et quantités',()=>{
  assert.equal(rows.length,3484)
  assert.equal(new Set(catalog.map(f=>f.id)).size,rows.length)
  assert.equal(catalog.filter(validFood).length,3483)
  assert.equal(findFoods(index,'riz blanc cuit').some(f=>f.id===rice.id),true)
  assert.equal(findFoods(index,'BROCOLI cuit').length>0,true)
  const {values}=totals([lunch(150),lunch(50)])
  ;[310,6.62,66.4,1.4,2.8].forEach((v,i)=>close(values[i],v))
  close(splitMacros(values).reduce((a,b)=>a+b),100)
  for(const qty of [NaN,-1,Infinity,0]) assert.throws(()=>lunch(qty))
  assert.throws(()=>makeEntry(rice,10,'ml','lunch'))
  close(totals([makeEntry(rice,200,'ml','lunch',null,0.5)]).values[0],155)
  assert.throws(()=>makeEntry(rice,1,'portion','dinner'))
  close(totals([makeEntry(rice,2,'portion','lunch',50)]).values[0],155)
})

test('Recettes · rendement cuit, portions, fiche et copies indépendantes',()=>{
  const food=structuredClone(rice)
  const dish=makeEntry(food,200,'g','lunch')
  food.values[0]=1
  const byWeight=recipe('rec','Plat',[dish],4,400)
  const byServing=recipe('rec','Plat',[dish],4)
  for (const product of [byWeight,byServing]) close(totals([makeEntry(product,2,'portion','snack')]).values[0],155)
  assert.throws(()=>makeEntry(byServing,100,'g','lunch'))
  assert.throws(()=>recipe('rec','Plat',[dish],0))
  const copy=mergeEntries([],[dish])
  copy[0].food.values[0]=555
  assert.equal(dish.food.values[0],155)
  assert.equal(recentFoods([{day:'2026-07-07',entries:copy},{day:'2026-07-06',entries:[dish]}]).length,1)
  assert.throws(()=>mergeEntries(Array(250).fill(dish),[dish]))
})

test('Historique · moyennes sur jours saisis, objectifs datés, traces, année bissextile',()=>{
  assert.equal(shift('2024-03-01',-1),'2024-02-29')
  assert.equal(shift('2026-12-31',1),'2027-01-01')
  const goals=[{author_id:'athlete',effective:'2026-12-01',kcal:2200},{author_id:'coach',effective:'2026-12-01',kcal:2300},
    {author_id:'athlete',effective:'2027-01-02',kcal:2400}]
  assert.equal(goalAt(goals,'2027-01-01','athlete').kcal,2300)
  const partial=lunch()
  partial.food.values[4]=null
  const report=trends([{day:'2026-12-31',entries:[partial]},{day:'2027-01-02',entries:[lunch(200)]},
    {day:'2027-01-01',entries:[]},{day:'2026-12-01',entries:[lunch()]}],goals,[{day:'2026-11-01'},{day:'2027-01-02',kg:74}], '2027-01-02',7,'athlete')
  assert.equal(report.days,2)
  assert.equal(report.metrics[0].average,232.5)
  assert.equal(report.metrics[0].target,2350)
  assert.equal(report.metrics[4].complete,1)
  assert.equal(report.metrics[4].average,2.8)
  assert.equal(report.weights.length,1)
})

test('Import local · plusieurs repas, virgules décimales, volumes et ambiguïtés',()=>{
  const d=localDraft("Déjeuner : 0,15 kg de riz ; Dîner : 33 cl de lait\n0,5 l eau\n1 à 2 portions de pomme\nPoulet\n100 g ou 150 g de riz")
  assert.deepEqual(d.items.map(x=>x.quantity),[150,330,500,null,null,null])
  assert.equal(d.items[1].meal,'dinner')
  assert.equal(d.items[0].query,'riz')
  const matches=matchDraft(d,index)
  assert.equal(matches[0].food,null)
  assert.throws(()=>previewEntries(matches),/Ligne 1/)
  const lines=matchDraft(localDraft('Déjeuner : 150 g de '+rice.name),index)
  assert.equal(totals(previewEntries(lines)).values[0],232.5)
  lines[0].food={...rice,values:[null,1,1,1,0]}
  assert.throws(()=>previewEntries(lines),/Ligne 1/)
})

test('Modèles locaux · fiches résolues, régimes et exclusions explicites',()=>{
  for (const pattern of ['plant','mixed','vegetarian']) {
    const draft=templateDraft(catalog,{kcal:2250,protein:100},pattern,'noisette, amande')
    assert.ok(!draft.items.some(row=>/noisette|amande/i.test(row.query)))
    assert.equal(previewEntries(matchDraft(draft,index)).length,10)
  }
  assert.throws(()=>templateDraft(catalog,null,'plant','riz, avoine, soja, pomme'))
})

test('Open Food Facts · code, refus des entrées invalides, étiquettes, réseau indisponible',async()=>{
  assert.ok(validBarcode(code))
  assert.ok(!validBarcode('3017620422000'))
  const product={code,product_name:'Contrôle',quantity:'500 ml',serving_size:'125 ml',nutriments:{'energy-kj_100g':418.4,proteins_100g:3,carbohydrates_100g:14,fat_100g:4}}
  const f=normalizeProduct(product)
  assert.equal(f.unit,'ml')
  close(totals([makeEntry(f,1,'portion','dinner')]).values[0],125)
  assert.equal(f.values[4],null)
  assert.equal(normalizeProduct({...product,nutriments:{}}),null)
  const request=async url=>Response.json({hits:[product],product})
  assert.equal((await openFoodFacts({code},request))[0].id,f.id)
  assert.equal((await openFoodFacts({query:'aliment'},request)).length,1)
  await assert.rejects(openFoodFacts({code:'bad'},request))
  await assert.rejects(openFoodFacts({code},()=>Response.json({}, {status:503})))
})

test('OpenAI · brouillon strict, sans stockage, nutrition de la base, aucune donnée du profil',async()=>{
  const row={query:rice.name,meal:'lunch',unit:'g',quantity:100,warning:'',kcal:9999}
  const request=async (url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses')
    const body=JSON.parse(options.body)
    assert.equal(body.model,'gpt-5.4-mini')
    assert.equal(body.store,false)
    assert.equal(body.text.format.strict,true)
    assert.deepEqual(JSON.parse(body.input).targets,[])
    const text=JSON.stringify({warning:'',items:[row]})
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]})
  }
  const input={mode:'import',text:'Déjeuner riz 100 g',goals:{kcal:2200,email:'privé'}}
  const result=await askDietAssistant(input,'test',null,request)
  assert.ok(!('kcal' in result.items[0]))
  assert.equal(totals(previewEntries(matchDraft(result,index))).values[0],155)
  assert.equal(validateDraft({items:[{...row,quantity:-1}]}).items[0].quantity,null)
  await assert.rejects(askDietAssistant(input,'',null,request),/OpenAI/)
  await assert.rejects(askDietAssistant({...input,mode:'generate',text:'restriction hydrique'},'test',null,request))
  await assert.rejects(askDietAssistant(input,'test',null,()=>Response.json({status:'incomplete'})))
})
