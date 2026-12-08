import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const source=name=>readFileSync(new URL('../public/valebrume/ultimate/'+name,import.meta.url),'utf8')

test('touch protection cancels browser gestures while leaving menu scrolling and text editing available',()=>{
 const app={};vm.runInNewContext(source('presentation.js'),app)
 const handlers=new Map()
 app.VBPresentation.guard({addEventListener:(type,fn)=>handlers.set(type,fn)})
 function prevented(type,target={},touches=[]){
  let blocked=false
  handlers.get(type)({target,touches,preventDefault:()=>{blocked=true}})
  return blocked
 }
 for(const type of ['contextmenu','dblclick','dragstart','gesturestart','gesturechange','selectstart']){
  assert.equal(prevented(type),true,type)
 }
 assert.equal(prevented('selectstart',{closest:()=>({})}),false)
 assert.equal(prevented('touchstart',{id:'game'},[{}]),false)
 assert.equal(prevented('touchstart',{id:'game'},[{},{}]),true)
 assert.equal(prevented('touchstart',{closest:selector=>selector==='#stick,#basicAttack'},[{}]),true)
 assert.equal(prevented('touchstart',{closest:selector=>selector==='#stick,#basicAttack'},[{},{}]),true)
 assert.equal(prevented('touchstart',{id:'dodge'},[{}]),false)
 assert.equal(prevented('touchstart',{id:'localPanel'},[{}]),false)
})

test('native Valebrume uses SystemBars for the iOS home indicator and restores it on exit',async()=>{
 const host=readFileSync(new URL('../src/valebrume-presentation.js',import.meta.url),'utf8')
  .replace(/^import .*\n/,'').replace('export function','function')
 for(const platform of ['ios','android']){
  const calls=[],noOp=()=>{},classList={add:noOp,remove:noOp}
  const plugins={
   ValebrumeDisplay:{enter:()=>calls.push('enter'),exit:()=>calls.push('exit'),
    fullscreen:({active})=>calls.push('fullscreen '+active)},
   SystemBars:{hide:({bar})=>calls.push('hide '+bar),show:({bar})=>calls.push('show '+bar)},
  }
  const ctx={Capacitor:{isNativePlatform:()=>true,getPlatform:()=>platform},registerPlugin:id=>plugins[id],
   document:{createElement:()=>({style:{setProperty:noOp},remove:noOp}),body:{classList}},
   window:{addEventListener:noOp,removeEventListener:noOp},getComputedStyle:()=>({getPropertyValue:()=>''}),
   location:{origin:'https://localhost'}}
  const mount=vm.runInNewContext(host+'\nmountValebrumePresentation',ctx)
  const wrap={classList,append:noOp},frame={getAttribute:()=>'/game',setAttribute:noOp,contentWindow:{postMessage:noOp},
   addEventListener:noOp,removeEventListener:noOp}
  const game=mount(wrap,frame,{focus:noOp})
  game.handle('toggle');game.handle('toggle');game.handle('exit');game.dispose()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(calls,platform==='ios'?
   ['enter','hide NavigationBar','fullscreen false','show NavigationBar','fullscreen true','hide NavigationBar','exit','show NavigationBar']:
   ['enter','fullscreen false','fullscreen true','exit'])
 }
})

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

test('MP3 music crossfades on its own channel and preserves SFX and device pause',()=>{
 const gains=[],oscillators=[],tracks=[]
 class Context{
  constructor(){this.currentTime=1;this.state='running';this.destination={}}
  suspend(){this.state='suspended';return Promise.resolve()}
  resume(){this.state='running';return Promise.resolve()}
  createGain(){
   const state={value:0,connect(){},disconnect(){}}
   state.gain={setValueAtTime:n=>{state.value=n},exponentialRampToValueAtTime(){}}
   gains.push(state);return state
  }
  createMediaElementSource(){return {connect(){},disconnect(){}}}
  createOscillator(){
   const state={frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){},stop(){}}
   oscillators.push(state);return state
  }
 }
 class Media{
  constructor(){this.paused=true;tracks.push(this)}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(name){delete this[name]}
  load(){}
 }
 const app=vm.createContext({AudioContext:Context,Audio:Media});
 for(const name of ['chapter/music.js','game-audio.js'])vm.runInContext(source(name),app);
 const audio=app.VBGameAudio;
 audio.music('amore',0);assert.equal(tracks.length,0);
 audio.unlock();audio.options({master:50,musicVolume:30,sfxVolume:70});audio.tone('blade',0);
 audio.music('amore',.8);
 assert.equal(oscillators.length,1);
 assert.ok(tracks[0].src.endsWith('main-menu.mp3')&&!tracks[0].paused);
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,.3,.7]);
 audio.music('elite',1);audio.music('elite',1.33);
 assert.ok(gains[3].value>0&&gains[4].value>0);
 audio.music('elite',1.7);assert.equal(tracks[0].src,undefined);
 audio.suspend();assert.equal(tracks[1].paused,true);
 audio.resume();assert.equal(tracks[1].paused,false);
 audio.options({music:false});audio.tone('hit',2);
 assert.equal(tracks[1].src,undefined);assert.equal(oscillators.length,2);
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,0,.7]);
 audio.options({music:true,sfx:false});audio.tone('blade',3);
 assert.equal(tracks.length,3);assert.equal(oscillators.length,2);
 assert.deepEqual(gains.slice(0,3).map(g=>g.value),[.5,.3,0]);
 audio.cut();assert.equal(tracks[2].src,undefined);
})
