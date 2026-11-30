import {careerFor} from './rpg-world-careers.js'
// Career mastery is earned by the existing evolution, not by spending talent points.
// Only the current career's mastery applies. Advanced careers replace, never stack, their predecessor.
const ability=(name,detail,cost,cooldown,range,multiplier,color,extra={})=>({name,detail,cost,cooldown,range,multiplier,color,...extra})
const mastery=(passive,stats,skill)=>({passive,stats,ability:skill})
const M={
 super_novice:mastery('Endurance : +12 PV, +1 défense',{hp:12,defense:1},ability('Élan du novice','180 % · récupère 8 PV sur impact',12,5000,1.8,1.8,'#e1c396',{heal:8})),
 metier_0:mastery('Discipline : maîtrise du combat de mêlée',{},ability('Riposte','170 % · +3 défense pendant 4 s',12,5000,1.8,1.7,'#efbf8d',{guard:3,guardDuration:4000})),
 metier_1:mastery('Canalisation : maîtrise des sorts',{},ability('Flux arcanique','170 % · récupère 6 PM sur impact',12,4500,5.5,1.7,'#b3a5ee',{mana:6,element:'arcane'})),
 metier_2:mastery('Robustesse : +8 PV, +1 défense',{hp:8,defense:1},ability('Coup de marteau','220 % · ralentit 2 s',12,4500,1.8,2.2,'#d7aa69',{slow:2000})),
 metier_3:mastery('Agilité : +5 % vitesse, +3 points de critique',{moveSpeed:.05,critBonus:.03},ability('Coup sournois','Deux impacts de 110 %',14,4500,1.6,1.1,'#c9b0e2',{hits:2})),
 metier_4:mastery('Adresse : maîtrise du tir à distance',{},ability('Flèche de chasse','180 % · immobilise 1,5 s',12,4500,5,1.8,'#bcda9a',{root:1500})),
 metier_5:mastery('Dévotion : +10 PM max',{sp:10},ability('Lumière bienveillante','150 % · récupère 10 PV sur impact',15,5000,4.5,1.5,'#f1d6a5',{heal:10})),
 branche_0_0:mastery('Maîtrise des armes : +4 dégâts, +10 PV',{damage:4,hp:10},ability('Charge du chevalier','300 % · +4 défense pendant 4 s',18,5000,1.8,3,'#e8b47d',{guard:4,guardDuration:4000})),
 branche_0_1:mastery('Bastion : +4 défense, +18 PV',{defense:4,hp:18},ability('Égide sacrée','180 % · +9 défense pendant 5 s',18,7000,1.8,1.8,'#abd4ed',{guard:9,guardDuration:5000})),
 branche_1_0:mastery('Puissance arcanique : +6 dégâts, +10 PM',{damage:6,sp:10},ability('Orbe destructeur','420 % des dégâts',24,5500,5.5,4.2,'#e1a3ff',{element:'fire'})),
 branche_1_1:mastery('Résonance : +20 PM, +1 régénération PM',{sp:20,regen:1},ability('Sceau du sage','220 % · ralentit 4 s · récupère 8 PM',18,5500,5.5,2.2,'#aedb9c',{slow:4000,mana:8,element:'frost'})),
 branche_2_0:mastery('Forge de guerre : +5 dégâts, +2 défense',{damage:5,defense:2},ability('Marteau runique','330 % des dégâts',20,5500,1.8,3.3,'#f1bc78')),
 branche_2_1:mastery('Vitalité : +15 PV, +2 soin par impact',{hp:15,healOnHit:2},ability('Fiole corrosive','200 % · ralentit 3 s · récupère 12 PV',18,5500,1.8,2,'#a2e8b5',{slow:3000,heal:12,element:'venom'})),
 branche_3_0:mastery('Lame vive : +6 points de critique, −70 ms entre attaques',{critBonus:.06,attackDelay:-70},ability('Lames jumelles','Deux impacts de 155 %',20,5000,1.8,1.55,'#d5a5ea',{hits:2,element:'venom'})),
 branche_3_1:mastery('Furtivité : +10 % vitesse, +3 dégâts',{moveSpeed:.10,damage:3},ability('Entrave de l’ombre','210 % · immobilise 3 s',18,5500,1.8,2.1,'#b5c3a0',{root:3000})),
 branche_4_0:mastery('Œil du chasseur : +0,6 portée, +5 points de critique',{range:.6,critBonus:.05},ability('Tir perforant','330 % des dégâts · portée 6',20,5000,6,3.3,'#c7e792',{element:'fire'})),
 branche_4_1:mastery('Cadence : +10 PM, −100 ms entre attaques',{sp:10,attackDelay:-100},ability('Ballade de vigueur','190 % · récupère 10 PV et 6 PM',18,5500,5,1.9,'#e9b9cf',{heal:10,mana:6})),
 branche_5_0:mastery('Grâce : +15 PM, +2 soin par impact',{sp:15,healOnHit:2},ability('Prière lumineuse','170 % · récupère 24 PV',22,6500,5,1.7,'#ffe2a6',{heal:24})),
 branche_5_1:mastery('Concentration : +4 dégâts, +3 points de critique',{damage:4,critBonus:.03},ability('Paume spirituelle','350 % · portée 3,5',22,5500,3.5,3.5,'#f4af80',{element:'arcane'}))
}
export const CAREER_SKILL_ID='career'
export function masteryForCareer(c){
 if(!c)return null
 const base=M[c.id]||M[c.id.replace(/_avance$/,'')]
 if(!base)return null
 if(c.rank!==3)return base
 // Every advanced career improves its existing active, without stacking passives.
 const a=base.ability,boost={...a,name:a.name+' suprême',detail:a.detail.replace(/\d+(?:[.,]\d+)? %/,String(Math.round(a.multiplier*1.12*100))+' %'),multiplier:Math.round(a.multiplier*1.12*100)/100}
 return {...base,ability:boost,advanced:true}
}
export function careerMastery(p){if(!p?.classConfirmed)return null;return masteryForCareer(careerFor(p))}
export const careerAbility=p=>careerMastery(p)?.ability||null
export const criticalChance=p=>Math.min(.5,.13+(careerMastery(p)?.stats.critBonus||0))
export function impactRecovery(ability,player){
 const heal=Math.max(0,Math.min(ability?.heal||0,player.maxHp-player.hp))
 const mana=Math.max(0,Math.min(ability?.mana||0,player.maxSp-player.sp))
 return {heal,mana}
}
