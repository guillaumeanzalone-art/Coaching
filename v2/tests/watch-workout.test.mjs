import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {workoutFrame,repTarget,asKg,checkCommand,actionChanges,RPE_VALUES} from '../src/watch-workout.mjs'

const set=(key,needsRPE=true)=>({
  line:{key,name:'QA',kg:160,reps:5,needsRPE,rest:120},
  current:{status:'pending',load:'160',rpe:''},
})
const action=(frame,index=0)=>({
  ...frame.rows[index],session:frame.session,id:randomUUID(),
  kg:155.25,reps:4,rpe:frame.rows[index].needsRPE ? 8:null,at:Date.now(),
})
test('Poignet · RPE identiques au sélecteur, exercices libres, temps et prescriptions',()=>{
  assert.deepEqual(RPE_VALUES,[6,6.5,7,7.5,8,8.5,9,9.5,10])
  assert.equal(repTarget(' 4 – 6 '),4)
  assert.equal(repTarget('5 à 8'),5)
  assert.equal(repTarget('AMRAP'),0)
  assert.equal(repTarget('30 sec'),null)
  assert.equal(repTarget('60s'),null)
  assert.equal(asKg('142,5'),142.5)
  assert.equal(asKg('  '),null)
  const timing=set('hold',false)
  timing.line.reps=null
  const {frame,journal}=workoutFrame({},'qa',[set('bar'),set('abs',false),timing],0)
  const first=action(frame)
  const check=patch=>checkCommand(frame,journal,{...first,...patch})
  for (const rpe of RPE_VALUES) assert.equal(check({rpe}),'accept')
  for (const rpe of [5.5,7.2,11,null]) assert.equal(check({rpe}),'conflict')
  for (const invalid of [{kg:-3},{kg:NaN},{reps:-2},{reps:0},{reps:3.5},{at:Date.now()+60000},{session:'elsewhere'}]) {
    assert.equal(check(invalid),'conflict')
  }
  assert.equal(check({...action(frame,1),rpe:8}),'conflict')
  assert.equal(check({...action(frame,1)}),'accept')
  assert.equal(actionChanges(action(frame,1)).rpe,'')
  assert.equal(Object.hasOwn(actionChanges({...first,kg:null}),'load'),false)
  assert.equal(actionChanges({...first,kg:0}).load,'0')
  assert.equal(check({at:Date.now()-400000}),'accept')
  assert.equal(check({...action(frame,2),reps:null}),'accept')
  assert.equal(check({...action(frame,2),reps:1}),'conflict')
})

test('Poignet · identité durable, rejeu, correction iPhone, annulation et série suivante indépendante',()=>{
  const state={}
  const rows=[set('a'),set('b')]
  const view=(info=state,session='monday')=>workoutFrame(info,session,rows,0)
  const old=view(), command=action(old.frame),other=action(old.frame,1)
  assert.deepEqual(view(structuredClone(state)).frame,old.frame)
  assert.equal(checkCommand(view(state,'tuesday').frame,old.journal,command),'conflict')
  rows[0].current.load='177'
  const changed=view()
  assert.equal(checkCommand(changed.frame,changed.journal,command),'conflict')
  assert.equal(checkCommand(changed.frame,changed.journal,other),'accept')
  rows[0].current.load='160'
  const refresh=view()
  assert.notEqual(refresh.frame.rows[0].token,command.token)
  const accepted=action(refresh.frame)
  const doubleTap={...accepted,id:randomUUID()}
  rows[0].current={...actionChanges(accepted),status:'done'}
  refresh.journal.applied[accepted.id]=accepted.key
  view() // the phone persists the terminal revision before sending its receipt
  const reopened=view(JSON.parse(JSON.stringify(state)))
  assert.equal(checkCommand(reopened.frame,reopened.journal,accepted),'duplicate')
  assert.equal(checkCommand(reopened.frame,reopened.journal,doubleTap),'conflict')
  assert.equal(reopened.frame.rows[0].key,'b')
  assert.equal(checkCommand(reopened.frame,reopened.journal,other),'accept')
  rows[0].current=set('a').current
  assert.equal(checkCommand(view().frame,refresh.journal,accepted),'duplicate')
  assert.equal(checkCommand(view().frame,refresh.journal,doubleTap),'conflict')
})

test('iOS · cible de la montre embarquée dans App, sources partagées et versions alignées',async()=>{
  const xcode=createRequire(import.meta.url)('xcode')
  const root=new URL('../ios/App/',import.meta.url)
  const pbx=xcode.project(decodeURIComponent(new URL('App.xcodeproj/project.pbxproj',root).pathname).replace(/^\/(?=[a-z]:)/i,''))
  pbx.parseSync()
  const objects=pbx.hash.project.objects
  const targets=Object.values(objects.PBXNativeTarget).filter(t=>t.isa)
  const watch=targets.find(t=>t.name==='GAWatch')
  const host=targets.find(t=>t.name==='App')
  const names=(node,type)=>{
    const phase=node.buildPhases.map(b=>objects[type][b.value||b]).find(Boolean)
    return phase.files.map(ref=>objects.PBXFileReference[objects.PBXBuildFile[ref.value||ref].fileRef].path)
  }
  const sources=t=>names(t,'PBXSourcesBuildPhase')
  assert.ok(sources(watch).includes('WorkoutProtocol.swift'))
  assert.ok(sources(host).includes('WorkoutProtocol.swift'))
  assert.ok(sources(host).includes('WorkoutWatchPlugin.swift'))
  assert.ok(sources(watch).includes('TrainingWatchApp.swift'))
  assert.ok(sources(watch).includes('TrainingScreen.swift'))
  assert.ok(!sources(watch).includes('AppDelegate.swift'))
  const targetsByPhase=host.buildPhases.map(p=>objects.PBXCopyFilesBuildPhase[p.value]).filter(Boolean)
  const embedded=targetsByPhase.find(p=>p.dstSubfolderSpec===16 || p.dstSubfolderSpec==='16')
  assert.equal(objects.PBXBuildFile[embedded.files[0].value||embedded.files[0]].fileRef,watch.productReference)
  const configs=t=>objects.XCConfigurationList[t.buildConfigurationList].buildConfigurations
    .map(x=>objects.XCBuildConfiguration[x.value||x].buildSettings)
  configs(watch).forEach((w,i)=>{
    const app=configs(host)[i]
    assert.equal(w.SDKROOT,'watchos')
    assert.equal(w.INFOPLIST_KEY_WKCompanionAppBundleIdentifier,app.PRODUCT_BUNDLE_IDENTIFIER)
    assert.equal(w.MARKETING_VERSION,app.MARKETING_VERSION)
    assert.equal(w.CURRENT_PROJECT_VERSION,app.CURRENT_PROJECT_VERSION)
  })
  const phone=await readFile(new URL('App/WorkoutWatchPlugin.swift',root),'utf8')
  assert.match(phone,/\.activate\(\)/)
  assert.ok(!phone.includes('supabase'))
})
