import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const source=name=>readFileSync(new URL('../public/valebrume/ultimate/'+name,import.meta.url),'utf8')

test('landscape projects a full physical arena with one scale and preserves the saved preferences',()=>{
 const app={};vm.runInNewContext(source('presentation.js'),app)
 const {view,preferences}=app.VBPresentation
 for(const [w,h] of [[568,320],[844,390],[932,430],[1366,768]]){
  const c=view(w,h)
  assert.ok(c.landscape&&c.x>=0)
  assert.ok(c.y+108*c.scale>=0&&c.y+400*c.scale<=h)
  assert.equal(316*c.scale,(338-22)*c.scale)
 }
 assert.equal(view(390,844).landscape,false)
 const legacy=preferences({master:150,buttons:5,quality:'unknown',sfx:true},false)
 assert.equal(legacy.music,false);assert.equal(legacy.sfx,true)
 assert.equal(legacy.master,100);assert.equal(legacy.buttons,80);assert.equal(legacy.quality,'normal')
 assert.deepEqual(JSON.parse(JSON.stringify(preferences(legacy))),JSON.parse(JSON.stringify(legacy)))
})

test('outdoor view scales uniformly, clamps to world edges and gains width in landscape',()=>{
 const app={};vm.runInNewContext(source('presentation.js'),app)
 const {worldView}=app.VBPresentation
 const world={width:1632,height:1216}
 const middle={x:704,y:570,fx:1,fy:0}
 for(const [w,h] of [[844,390],[932,430],[1280,720]]){
  const c=worldView(w,h,world,middle,{landscapeHeight:410,lookX:22})
  assert.equal(c.height,410)
  assert.ok(c.width>=728&&c.width<890)
  assert.ok(Math.abs((c.left+c.right)/2-726)<1e-8)
  const end=worldView(w,h,world,{x:world.width,y:world.height})
  assert.equal(end.right,world.width)
  assert.equal(end.bottom,world.height)
 }
 assert.equal(worldView(390,844,world,middle).landscape,false)
})

test('fixed size sprite cells align to visible feet and ignore detached animation pixels',()=>{
 const app={};vm.runInNewContext(source('sprite-feet.js'),app)
 const {measure}=app.VBFeet
 function image(shift){
  const data=new Uint8ClampedArray(32*32*4)
  for(let y=4+shift;y<17+shift;y++)for(let x=12;x<19;x++)data[(y*32+x)*4+3]=255
  for(let y=17+shift;y<20+shift;y++)for(const x of [12,13,16,17])data[(y*32+x)*4+3]=255
  data[(30*32+15)*4+3]=255
  return data
 }
 assert.deepEqual({...measure(image(0),32,32)},{x:15.5,y:20})
 assert.deepEqual({...measure(image(3),32,32)},{x:15.5,y:23})
})

test('music and effects have separate channels and muting the music stops its active notes',()=>{
 const gains=[],oscillators=[]
 class Context{
  constructor(){this.currentTime=1;this.state='running';this.destination={}}
  createGain(){
   const state={value:0,connect(){},disconnect(){}}
   state.gain={setValueAtTime:n=>{state.value=n},exponentialRampToValueAtTime(){}}
   gains.push(state)
   return state
  }
  createOscillator(){
   const state={stops:0,frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){},stop(){this.stops++}}
   oscillators.push(state)
   return state
  }
 }
 const app={AudioContext:Context};vm.runInNewContext(source('game-audio.js'),app)
 const audio=app.VBGameAudio
 audio.unlock();audio.options({master:50,musicVolume:30,sfxVolume:70})
 audio.music(0,0);audio.tone('blade',0)
 assert.equal(oscillators.length,4)
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,.3,.7])
 audio.options({music:false});audio.music(0,3);audio.tone('hit',3)
 assert.equal(oscillators.length,5)
 assert.deepEqual(oscillators.slice(0,4).map(o=>o.stops),[2,2,2,1])
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,0,.7])
 audio.options({music:true,sfx:false});audio.music(0,6);audio.tone('blade',6)
 assert.equal(oscillators.length,8)
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,.3,0])
 audio.music(1,6.1)
 assert.equal(oscillators.length,11)
 assert.deepEqual(oscillators.slice(5,8).map(o=>o.stops),[2,2,2])
 audio.music(4,6.2)
 assert.equal(oscillators.length,14)
 assert.deepEqual(oscillators.slice(8,11).map(o=>o.stops),[2,2,2])
})
