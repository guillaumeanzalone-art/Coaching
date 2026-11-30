import test from 'node:test'
import assert from 'node:assert/strict'
import {hudPercent,hudValues,worldStatusHtml,worldRightHudHtml,createWorldHud} from '../src/rpg-world-hud.js'

test('HUD computes real ratios and per-level XP without touching stats',()=>{
 const p={hp:75,maxHp:100,sp:12,maxSp:60,xp:125},copy={...p}
 assert.deepEqual(hudValues(p),{level:2,hp:75,sp:20,xp:50,xpValue:75,xpMax:150})
 assert.deepEqual(p,copy)
 assert.equal(hudValues({...p,xp:200}).xp,0)
 assert.equal(hudPercent(-1,100),0);assert.equal(hudPercent(105,100),100);assert.equal(hudPercent(1,0),0)
})
test('HUD has unique live values, accessible gauges and hidden journal',()=>{
 const h=worldStatusHtml(),r=worldRightHudHtml('a')
 for(const name of ['hp','sp','xp','coins','kills','name','level','region','region-subtitle','quest'])assert.equal((h.match(new RegExp('data-world-'+name+'(?=[ >])','g'))||[]).length,1)
 assert.equal((h.match(/role="progressbar"/g)||[]).length,3)
 assert.match(r,/data-vb-journal-body hidden/);assert.match(r,/data-vb-world-shortcut/)
 assert.match(r,/A : attaque/)
})
test('live HUD uses equipped portrait only when needed, preserves text and journal interactions',()=>{
 const map=new Map(),listeners=new Map(),calls=[]
 function node(){const attrs=new Map(),events=new Map(),children=[];return {attrs,events,children,style:{},hidden:true,textContent:'',title:'',parentElement:{setAttribute:(k,v)=>attrs.set(k,v)},setAttribute:(k,v)=>attrs.set(k,v),addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k),append:e=>children.push(e),get firstElementChild(){return {remove:()=>children.shift()}}}}
 const query=s=>{if(!map.has(s))map.set(s,node());return map.get(s)}
 query('[data-vb-hud-portrait]').getContext=()=>({clearRect(){},drawImage(...args){calls.push(args)}})
 query('.vb-hud-journal').contains=()=>false
 const host={querySelector:query,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)}
 const old=globalThis.document
 try{
  globalThis.document={createElement:()=>node(),activeElement:null}
  const h=createWorldHud(host,{focusGame:()=>calls.push('focus')})
  for(let i=0;i<8;i++)h.message('event '+i)
  assert.equal(query('[data-world-journal]').children.length,6)
  assert.equal(query('[data-vb-journal-count]').textContent,'8')
  query('[data-vb-journal-toggle]').events.get('click')({stopPropagation(){}})
  assert.equal(h.isOpen(),true);assert.equal(query('[data-vb-journal-count]').hidden,true)
  h.message('open');assert.equal(query('[data-vb-journal-count]').hidden,true)
  assert.equal(h.close(true),true);assert.equal(calls.at(-1),'focus')
  h.dispose();assert.equal(listeners.size,0)
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})
