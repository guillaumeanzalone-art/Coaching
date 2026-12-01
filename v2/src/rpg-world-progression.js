import {petStats,normalizeCompanions} from './rpg-world-companions.js'
import {effectiveGearStats} from './rpg-world-refinement.js'
import {careerMastery,careerAbility,CAREER_SKILL_ID} from './rpg-world-career-mastery.js'
import {isNovice} from './rpg-world-careers.js'
import {ITEMS,SLOTS,DROP_TABLES} from './rpg-world-items.js'
import {worldLevel} from './rpg-world-actors.js'
const active=(name,detail,cost,cooldown,range,multiplier,color,extra={})=>({name,detail,cost,cooldown,range,multiplier,color,...extra})
const node=(id,name,desc,requires=null,stats={},ability=null)=>({id,name,desc,requires,stats,ability,cost:1})
export const CLASSES={
 warrior:{name:'Guerrier',style:'Mêlée · solide',range:1.5,hp:120,sp:60,base:14,defense:2,starter:'starter_sword',ability:active('Frappe lourde','250 % des dégâts',12,2600,1.8,2.5,'#f8ba68'),branches:[
 {name:'Garde',nodes:[node('w_guard','Peau de fer','+3 défense',null,{defense:3}),node('w_wall','Rempart','+25 PV max','w_guard',{hp:25}),node('w_stance','Garde renforcée','150 % des dégâts · +6 défense pendant 5 s après impact','w_wall',{},active('Garde renforcée','+6 défense pendant 5 s après impact',14,7000,1.8,1.5,'#b8d8ed',{guard:6,guardDuration:5000}))]},
 {name:'Assaut',nodes:[node('w_power','Force brute','+4 dégâts',null,{damage:4}),node('w_cleave','Brise-garde','320 % des dégâts · 14 PM · recharge 3 s','w_power',{},active('Brise-garde','320 % des dégâts',14,3000,1.8,3.2,'#ff9e68'))]}]},
 archer:{name:'Archer',style:'Distance · mobilité',range:4,hp:100,sp:65,base:15,defense:0,starter:'starter_bow',ability:active('Tir précis','230 % des dégâts · portée 5',12,2400,5,2.3,'#b1ed89'),branches:[
 {name:'Contrôle',nodes:[node('a_range','Œil de faucon','+1 unité de portée',null,{range:1}),node('a_snare','Flèche entravante','160 % des dégâts · immobilise 2 s · 14 PM · recharge 3 s','a_range',{},active('Flèche entravante','Immobilise 2 s',14,3000,5,1.6,'#96d7ac',{root:2000})),node('a_stride','Pas de brume','+15 % vitesse de déplacement','a_snare',{moveSpeed:.15})]},
 {name:'Précision',nodes:[node('a_speed','Tir rapide','−150 ms entre attaques normales',null,{attackDelay:-150}),node('a_double','Double tir','Deux impacts de 150 % (300 % total) · 16 PM · recharge 3 s','a_speed',{},active('Double tir','2 impacts de 150 %',16,3000,5,1.5,'#f5d489',{hits:2})),node('a_precision','Pointe affûtée','+3 dégâts à distance','a_double',{damage:3})]}]},
 mage:{name:'Mage',style:'Sorts · puissance magique',range:3.5,hp:100,sp:90,base:18,defense:0,starter:'starter_staff',ability:active('Éclair arcanique','280 % des dégâts',16,2900,5.5,2.8,'#b5a6ff',{element:'arcane'}),branches:[
 {name:'Givre',nodes:[node('m_mana','Réserve arcanique','+20 PM max',null,{sp:20}),node('m_frost','Éclat de givre','180 % des dégâts · ralentit 50 % pendant 3 s · 18 PM · recharge 3 s','m_mana',{},active('Éclat de givre','Ralentit 50 % pendant 3 s',18,3000,5.5,1.8,'#99ddff',{slow:3000,element:'frost'}))]},
 {name:'Foudre',nodes:[node('m_power','Concentration','+5 dégâts',null,{damage:5}),node('m_burst','Nova arcanique','380 % des dégâts · 24 PM · recharge 4 s','m_power',{},active('Nova arcanique','380 % des dégâts',24,4000,5.5,3.8,'#e5a5ff',{element:'arcane'}))]}]}
}
const validClass=c=>Object.hasOwn(CLASSES,c)
export const nodesFor=c=>validClass(c)?CLASSES[c].branches.flatMap(b=>b.nodes):[]
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{}
export function syncPoints(p,xp){const earned=Math.max(0,worldLevel(xp)-1);p.earned=Math.max(p.earned||0,earned);return p}
export function availablePoints(p){return Math.max(0,p.earned-nodesFor(p.classId).filter(n=>p.nodes.includes(n.id)).reduce((sum,n)=>sum+n.cost,0))}
export function migrateProgress(save={}){
 const old=object(save.valebrume),classId=validClass(old.classId)?old.classId:null
 const p={...old,...(save.fresh?{fresh:true}:{}),version:2,classId,classConfirmed:!!old.classConfirmed&&!!classId,nodes:Array.isArray(old.nodes)?[...new Set(old.nodes)]:[],earned:Math.max(0,Number(old.earned)||0),bag:Array.isArray(old.bag)?old.bag.map(x=>({...x})):Array.isArray(save.bag)?save.bag.map(x=>({...x})):Array.isArray(save.inventory)?save.inventory.map(x=>({...x})):Array.isArray(save.inventory?.bag)?save.inventory.bag.map(x=>({...x})):[],equipped:{...object(old.equipped||save.equipped||save.inventory?.equipped)},victories:{...object(old.victories)},discoveries:structuredClone(object(old.discoveries)),nextId:Math.max(1,Number(old.nextId)||1),activeSkill:old.activeSkill||'starter'}
 for(const e of [...p.bag]){if(ITEMS[e.id]?.slot){const qty=Math.max(1,Math.floor(Number(e.quantity)||1));if(!e.uid){let uid;do{uid='v-'+p.nextId++}while(p.bag.some(x=>x.uid===uid));e.uid=uid}e.quantity=1;if(qty>1)addItem(p,e.id,qty-1)}}
 for(const slot of SLOTS){const old=p.equipped[slot];if(old&&typeof old==='object'&&old.id){const found=p.bag.find(e=>e.uid&&e.id===old.id);if(found)p.equipped[slot]=found.uid;else if(ITEMS[old.id]?.slot)p.equipped[slot]=addItem(p,old.id)[0].uid;else {p.bag.push({...old});delete p.equipped[slot]}}else if(old&&!p.bag.some(e=>e.uid===old)){const found=p.bag.find(e=>e.id===old&&e.uid);if(found)p.equipped[slot]=found.uid}}
 if(p.companions)normalizeCompanions(p)
 return syncPoints(p,save.xp||0)
}
export function addItem(p,id,quantity=1){
 const item=ITEMS[id];if(!item||!Number.isInteger(quantity)||quantity<1)return []
 const result=[]
 if(!item.slot){let entry=p.bag.find(x=>x.id===id&&!x.uid);if(!entry){entry={id,quantity:0};p.bag.push(entry)}entry.quantity+=quantity;return [entry]}
 for(let i=0;i<quantity;i++){let uid;do{uid='v-'+p.nextId++}while(p.bag.some(x=>x.uid===uid));const entry={id,uid,quantity:1};p.bag.push(entry);result.push(entry)}
 return result
}
export function canEquip(p,item){return !!item?.slot&&(!item.classes.length||item.classes.includes(p.classId))}
export function equip(p,uid){const entry=p.bag.find(x=>x.uid===uid),item=ITEMS[entry?.id];if(!canEquip(p,item))return false;p.equipped[item.slot]=uid;return true}
export function unequip(p,slot){if(!SLOTS.includes(slot)||!p.equipped[slot])return false;delete p.equipped[slot];return true}
export function chooseClass(p,id){
 if(p.classConfirmed||!validClass(id))return false
 p.classId=id;p.classConfirmed=true;p.nodes=nodesFor(id).filter(n=>p.nodes.includes(n.id)).map(n=>n.id);p.activeSkill='starter'
 for(const slot of SLOTS){const e=p.bag.find(x=>x.uid===p.equipped[slot]);if(!canEquip(p,ITEMS[e?.id]))delete p.equipped[slot]}
 let starter=p.bag.find(e=>e.id===CLASSES[id].starter&&e.uid)
 if(!starter)starter=addItem(p,CLASSES[id].starter)[0]
 if(!p.equipped.weapon)equip(p,starter.uid)
 return true
}
export function unlockNode(p,id){
 const n=nodesFor(p.classId).find(n=>n.id===id)
 if(!p.classConfirmed||isNovice(p)||!n||p.nodes.includes(id)||availablePoints(p)<n.cost||n.requires&&!p.nodes.includes(n.requires))return false
 p.nodes.push(id);return true
}
export function assignSkill(p,id){if(id===CAREER_SKILL_ID){if(!careerAbility(p))return false;p.activeSkill=id;return true}if(id!=='starter'&&!nodesFor(p.classId).some(n=>n.id===id&&n.ability&&p.nodes.includes(id)))return false;p.activeSkill=id;return true}
export function selectedSkill(p){if(p.activeSkill===CAREER_SKILL_ID&&careerAbility(p))return careerAbility(p);const c=CLASSES[p.classId]||CLASSES.warrior;return nodesFor(p.classId).find(n=>n.id===p.activeSkill&&p.nodes.includes(n.id))?.ability||c.ability}
export function statsFor(p){
 const c=CLASSES[p.classId]||CLASSES.warrior,s={hp:c.hp,sp:c.sp,damage:c.base,defense:c.defense,range:c.range,attackDelay:650,healOnHit:0,regen:0,bonusRange:0,moveSpeed:0}
 const apply=o=>{for(const [k,v] of Object.entries(o||{})){if(k==='range')s.bonusRange+=v;else s[k]=(s[k]||0)+v}}
 for(const n of nodesFor(p.classId))if(p.nodes.includes(n.id))apply(n.stats)
 apply(careerMastery(p)?.stats)
 apply(petStats(p))
 for(const slot of SLOTS){const e=p.bag.find(x=>x.uid===p.equipped[slot]),item=ITEMS[e?.id];if(canEquip(p,item)&&item.slot===slot)apply(effectiveGearStats(e))}
 s.range+=s.bonusRange;s.attackDelay=Math.max(250,s.attackDelay);return s
}
export function movementSpeed(p){return 4.8*(1+statsFor(p).moveSpeed)}
export function physicalDefense(p,guard,now){return statsFor(p).defense+(guard&&now<guard.until?guard.value:0)}
export function damageFor(p,xp,ability=null,variance=0,crit=false){return Math.max(1,Math.round((statsFor(p).damage+worldLevel(xp)*2+variance)*(ability?.multiplier||1)*(crit?1.5:1)))}
export function victory(p,monster){p.victories[monster]=(p.victories[monster]||0)+1}
export function collectDrop(p,monster,drop){if(!DROP_TABLES[monster]?.some(d=>d.id===drop.id)||!addItem(p,drop.id,drop.quantity).length)return false;(p.discoveries[monster]||={})[drop.id]=true;return true}
export function revealed(p,monster,id){return p.discoveries[monster]?.[id]===true}
export function sellItem(p,key){
 const index=p.bag.findIndex(e=>e.uid===key||(!e.uid&&e.id===key));if(index<0)return 0
 const e=p.bag[index],item=ITEMS[e.id];if(!item?.price||Object.values(p.equipped).includes(e.uid))return 0
 if(e.uid||--e.quantity<=0)p.bag.splice(index,1)
 return item.price
}
