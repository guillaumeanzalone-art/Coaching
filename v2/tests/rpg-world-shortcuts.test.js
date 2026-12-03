import test from 'node:test'
import assert from 'node:assert/strict'
import {CLASSES,migrateProgress} from '../src/rpg-world-progression.js'
import {normalizeShortcuts,setShortcut,shortcutSkills,shortcutAbility,shortcutRemaining,potionCount} from '../src/rpg-world-shortcuts.js'
import {shortcutHtml,createShortcutUI} from '../src/rpg-world-shortcut-ui.js'

const archer=()=>({classId:'archer',classConfirmed:true,nodes:['a_range','a_snare'],bag:[],activeSkill:'starter'})
test('six slots reuse Tir précis and its original definition',()=>{
 const p=archer()
 assert.deepEqual(normalizeShortcuts(p),{skills:['starter',null,null,null],potions:['potion',null]})
 assert.equal(shortcutAbility(p,'starter'),CLASSES.archer.ability)
 assert.equal(shortcutAbility(p,'starter').name,'Tir précis')
 assert.equal((shortcutHtml().match(/data-shortcut-kind="skills"/g)||[]).length,4)
 assert.equal((shortcutHtml().match(/data-shortcut-kind="potions"/g)||[]).length,2)
})
test('passive, locked and foreign talents and invented potions are rejected',()=>{
 const p=archer()
 assert.deepEqual(shortcutSkills(p).map(s=>s.id),['starter','career','a_snare'])
 for(const id of ['a_range','a_double','w_cleave'])assert.equal(setShortcut(p,'skills',1,id),false)
 assert.equal(setShortcut(p,'potions',1,'mana'),false)
 assert.equal(setShortcut(p,'skills',4,'starter'),false)
 assert.ok(shortcutAbility(p,'career'))
 assert.equal(setShortcut(p,'skills',1,'a_snare'),true)
})
test('reassign, remove, persist through migration, invalidate foreign talents',()=>{
 const p=archer()
 setShortcut(p,'skills',2,'a_snare');setShortcut(p,'skills',3,'starter');setShortcut(p,'potions',1,'potion')
 assert.deepEqual(p.shortcuts,{skills:[null,null,'a_snare','starter'],potions:[null,'potion']})
 const restored=migrateProgress({valebrume:JSON.parse(JSON.stringify(p)),xp:0})
 assert.deepEqual(normalizeShortcuts(restored),p.shortcuts)
 setShortcut(restored,'skills',3,null);assert.equal(restored.shortcuts.skills[3],null)
 restored.classId='warrior';assert.equal(normalizeShortcuts(restored).skills[2],null)
})
test('cooldown follows original ability cost and timing',()=>{
 const a=shortcutAbility(archer(),'starter')
 assert.equal(a.cost,12);assert.equal(a.range,5)
 assert.equal(shortcutRemaining(a,1000,1000),2400)
 assert.equal(shortcutRemaining(a,2000,1000),1400)
 assert.equal(shortcutRemaining(a,3400,1000),0)
})
test('quantity includes reserve and keeps the slot assigned at zero',()=>{
 const p=archer(),player={potions:2};p.bag=[{id:'potion',quantity:3},{id:'wood',quantity:20}]
 assert.equal(potionCount(p,player),5);player.potions--;assert.equal(potionCount(p,player),4)
 player.potions=0;p.bag=[];assert.equal(potionCount(p,player),0)
 normalizeShortcuts(p);assert.equal(p.shortcuts.potions[0],'potion')
 p.bag.push({id:'potion',quantity:1});assert.equal(potionCount(p,player),1)
})
function fakeHud(){
 const listeners=new Map(),el=()=>({hidden:true,style:{},dataset:{},textContent:'',setAttribute(){}})
 const picker=el(),edit=el(),msg=el(),stage={getBoundingClientRect:()=>({top:10})}
 const root={querySelector:s=>({'[data-shortcut-picker]':picker,'[data-shortcut-edit]':edit,'[data-shortcut-message]':msg}[s]),querySelectorAll:()=>[],closest:()=>stage,contains:()=>true,getBoundingClientRect:()=>({top:160}),classList:{toggle(){}},addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)}
 const fire=(attr,dataset={})=>{let stopped=false;const b={dataset,hasAttribute:k=>k===attr};listeners.get('click')({target:{closest:()=>b},stopPropagation:()=>{stopped=true}});assert.equal(stopped,true)}
 return {host:{querySelector:()=>root},picker,edit,listeners,fire}
}
test('picker fits HUD, never casts while selecting or editing, and isolates touch events',()=>{
 const p=archer(),player={potions:2,sp:65};normalizeShortcuts(p)
 const {host,picker,edit,listeners,fire}=fakeHud();let uses=0,saves=0
 const ui=createShortcutUI(host,{p,player,blocked:()=>false,onUse:()=>{uses++},onSave:()=>{saves++},focus:()=>{},skillAt:()=>-10000})
 ui.use('skills',1);assert.equal(picker.hidden,false);assert.equal(picker.style.maxHeight,'138px')
 fire('data-shortcut-kind',{shortcutKind:'skills',shortcutIndex:'0'});assert.equal(uses,0)
 fire('data-shortcut-close');ui.use('skills',0);assert.equal(uses,1)
 fire('data-shortcut-edit');assert.equal(edit.textContent,'Terminer')
 ui.use('skills',0);assert.equal(uses,1)
 fire('data-shortcut-remove');assert.equal(saves,1);assert.equal(p.shortcuts.skills[0],null)
 fire('data-shortcut-edit');assert.equal(edit.textContent,'Modifier');assert.equal(ui.isOpen(),false)
 for(const name of ['pointerdown','pointerup','pointercancel']){let stopped=false;listeners.get(name)({stopPropagation:()=>{stopped=true}});assert.equal(stopped,true)}
 ui.dispose();assert.equal(listeners.size,0)
})
