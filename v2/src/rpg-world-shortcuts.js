import {careerAbility,CAREER_SKILL_ID} from './rpg-world-career-mastery.js'
import {CLASSES,nodesFor} from './rpg-world-progression.js'
export const POTION_IDS=['potion'] // Only the existing healing consumable; no invented mana potion.
export function shortcutSkills(p){
 const c=CLASSES[p.classId];if(!c||!p.classConfirmed)return []
 const career=careerAbility(p);return [{id:'starter',ability:c.ability},...(career?[{id:CAREER_SKILL_ID,ability:career}]:[]),...nodesFor(p.classId).filter(n=>n.ability&&p.nodes.includes(n.id)).map(n=>({id:n.id,ability:n.ability}))]
}
export function shortcutAbility(p,id){return shortcutSkills(p).find(s=>s.id===id)?.ability||null}
export function potionCount(p,player){return player.potions+p.bag.filter(e=>e.id==='potion'&&!e.uid).reduce((n,e)=>n+(e.quantity||0),0)}
export function normalizeShortcuts(p){
 const old=p.shortcuts,skills=shortcutSkills(p).map(s=>s.id)
 const clean=(values,n,allowed)=>{const seen=new Set();return Array.from({length:n},(_,i)=>{const id=values?.[i];if(!allowed.includes(id)||seen.has(id))return null;seen.add(id);return id})}
 p.shortcuts={skills:clean(Array.isArray(old?.skills)?old.skills:[skills.includes(p.activeSkill)?p.activeSkill:'starter'],4,skills),potions:clean(Array.isArray(old?.potions)?old.potions:['potion'],2,POTION_IDS)}
 return p.shortcuts
}
export function setShortcut(p,kind,index,id){
 if(!['skills','potions'].includes(kind)||!Number.isInteger(index)||index<0||index>=(kind==='skills'?4:2))return false
 const allowed=kind==='skills'?shortcutSkills(p).map(s=>s.id):POTION_IDS
 if(id!==null&&!allowed.includes(id))return false
 const list=normalizeShortcuts(p)[kind],other=id===null?-1:list.indexOf(id)
 if(other>=0&&other!==index)list[other]=list[index]
 list[index]=id
 if(kind==='skills'&&list[0])p.activeSkill=list[0]
 return true
}
export function shortcutRemaining(ability,now,skillAt){return ability?Math.max(0,ability.cooldown-(now-skillAt)):0}
