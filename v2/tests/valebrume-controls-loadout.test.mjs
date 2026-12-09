import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const load=(...files)=>{
 const app={}
 for(const name of files)vm.runInNewContext(readFileSync(new URL('../public/valebrume/ultimate/'+name,import.meta.url),'utf8'),app)
 return app
}

test('joystick and an action own different pointers, including when capture is denied',()=>{
 const {VBControls}=load('controls.js')
 const target=()=>{
  const handlers={}
  return {addEventListener:(name,fn)=>(handlers[name]??=[]).push(fn),emit(name,pointerId){
   for(const fn of handlers[name]||[])fn({pointerId,button:0,preventDefault(){}})
  }}
 }
 const stick=target(),button=target(),screen=target(),events=[]
 stick.setPointerCapture=()=>{throw new Error('Denied')}
 VBControls.pointer(stick,{start:()=>events.push('move start'),move:()=>events.push('move'),end:()=>events.push('move end')},screen)
 VBControls.pointer(button,{start:()=>events.push('skill'),end:()=>events.push('skill end')},screen)
 stick.emit('pointerdown',1)
 button.emit('pointerdown',2)
 screen.emit('pointermove',1)
 button.emit('lostpointercapture',2)
 screen.emit('pointercancel',2)
 screen.emit('pointermove',1)
 screen.emit('pointerup',1)
 assert.deepEqual(events,['move start','skill','move','skill end','move','move end'])
})

test('input buffers prioritize a ready dodge, retain a waiting skill and expire only once',()=>{
 const {VBControls}=load('controls.js'),q=VBControls.actionBuffer(),executed=[]
 q.push('skill',0,.3)
 q.push('dodge',0,.22)
 q.consume(.08,action=>{executed.push(action);return 'used'})
 q.consume(.12,()=> 'wait')
 q.consume(.24,action=>{executed.push(action);return 'used'})
 q.consume(.25,()=>assert.fail('duplicate'))
 q.push('dodge',2,.22)
 q.consume(2.5,()=>assert.fail('expired'))
 assert.deepEqual(executed,['dodge','skill'])
})

test('old skill saves keep a usable assignment, and the tutorial grants only the missing budget',()=>{
 const {VBSkillLoadout:S}=load('skill-loadout.js')
 const knows=id=>id==='seismic'
 assert.equal(S.normalize({},knows).assignments.primary,'seismic')
 assert.equal(S.normalize({loadout:{primary:'charge'}},knows).assignments.primary,null)
 const tree={loadout:{primary:null},lesson:0},wallet={essence:23}
 const nodes=S.lessonPath.map((id,i)=>({id,cost:i<5?10:25}))
 assert.equal(S.startLesson(tree,wallet,()=>false,nodes),true)
 assert.equal(wallet.essence,175)
 wallet.essence=1
 assert.equal(S.startLesson(tree,wallet,()=>false,nodes),false)
 assert.equal(wallet.essence,1)
 tree.lesson=2
 assert.equal(S.equip(tree,'primary','charge',knows),false)
 assert.equal(S.equip(tree,'primary','seismic',knows),true)
 assert.equal(S.normalize(JSON.parse(JSON.stringify(tree)),knows).lesson,3)
})

test('world music persists through ordinary fights and elites, with distinct result and encounter cues',()=>{
 const {VBMusicCatalog:{cue,catalog},VBCinematics:{available,clip}}=load('chapter/music.js','chapter/cinematics.js')
 for(const floor of [3,17,40,52]){
  const state={mode:'dungeon',floor}
  const bgm=cue({...state,route:'combat',active:false})
  for(const flags of [{active:true},{clear:true},{route:'elite'},{route:'rest'}]){
   assert.equal(cue({...state,...flags}),bgm)
  }
  assert.equal(cue({...state,route:'event',clear:true}),'event')
 }
 assert.equal(cue({mode:'dungeon',floor:38,boss:'portier',clear:true}),'won')
 assert.notEqual(catalog.ash.path,catalog.portier.path)
 assert.equal(cue({mode:'dungeon',floor:67,boss:'nameless',clear:true}),null)
 for(const [floor,clear,solar] of [[1,false,false],[20,true,false],[38,false,false],[45,false,true]]){
  for(const id of available(floor,clear,solar))assert.match(clip(id).file,/chapter\/cinematics\/clip-\d\d\.mp4$/)
 }
})

test('all fourteen story films have distinct numbered sources and seen films leave the automatic queue',()=>{
 const {VBCinematics:films}=load('chapter/cinematics.js')
 const stages=[[1,false,false],[8,false,false],[15,false,false],[15,true,false],[20,false,false],[20,true,false],
  [30,false,false],[30,true,false],[38,false,false],[38,true,false],[45,false,false],[45,false,true],[45,true,true]]
 const ids=stages.flatMap(stage=>films.available(...stage))
 assert.equal(new Set(ids).size,14)
 ids.forEach((id,index)=>{
  const {file}=films.clip(id)
  assert.ok(file.endsWith('clip-'+String(index+1).padStart(2,'0')+'.mp4'))
  const video=readFileSync(new URL('../public/valebrume/ultimate/'+file,import.meta.url))
  assert.equal(video.toString('ascii',4,8),'ftyp')
 })
 assert.deepEqual([...films.unseen(films.available(1,false,false),['intro'])],['forest'])
 assert.deepEqual([...films.unseen(films.available(1,false,false),{old:true})],['intro','forest'])
 assert.equal(films.hasFloor(16),false)
 assert.equal(films.clip('constructor'),null)
})
