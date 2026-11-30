import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorldAudio,audioTheme,audioSettings,scoreFor,audioHtml} from '../src/rpg-world-audio.js'
test('regional scores, boss priority and safe settings',()=>{
 assert.equal(audioTheme('forest'),'forest');assert.equal(audioTheme('tide'),'ruins');assert.equal(audioTheme('town',true),'boss')
 assert.ok(scoreFor('boss').tempo>scoreFor('forest').tempo)
 assert.deepEqual(audioSettings({enabled:true,music:120,effects:-2,ambience:50}),{enabled:true,music:100,effects:0,ambience:50})
 assert.match(audioHtml(),/data-vb-audio-panel hidden/)
})
test('audio is opt-in, volume settings survive reload, voices stop on hide and disposal',async()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}})
 let made=0,stopped=0,closed=0,instance
 class Fake{
  constructor(){made++;instance=this;this.currentTime=1;this.state='suspended';this.destination={}}
  async resume(){this.state='running'}
  createGain(){return {gain:param(),connect(){},disconnect(){}}}
  createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){},stop(t){if(t===undefined){stopped++;this.onended?.()}}}}
  async close(){closed++;this.state='closed'}
 }
 const a=createWorldAudio({storage,slug:'a',AudioContext:Fake})
 a.tick('town',false);a.play('hit');assert.equal(made,0)
 assert.equal(await a.enable(),true);assert.equal(made,1)
 a.tick('forest',true);a.play('rare');assert.equal(a.status().theme,'boss');assert.ok(a.status().voices>0)
 a.volume('music',20);a.visibility(true);assert.equal(a.status().voices,0);assert.ok(stopped>0)
 a.play('hit');assert.equal(a.status().voices,0)
 a.visibility(false);instance.currentTime=2;a.tick('forest',false);assert.equal(a.status().theme,'forest')
 a.disable();assert.equal(a.status().voices,0);assert.equal(a.settings().enabled,false)
 a.dispose();assert.equal(closed,1)
 const b=createWorldAudio({storage,slug:'a',AudioContext:Fake});assert.equal(b.settings().music,20);assert.equal(b.settings().enabled,false)
 assert.equal(createWorldAudio({storage,slug:'b',AudioContext:Fake}).settings().music,35)
})
