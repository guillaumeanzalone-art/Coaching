/* Royaume des Blops — local item catalogue and deterministic rules. */
(function(root){
'use strict';
const colors={
 rose:{name:'Rose',color:'#ef9d9c',row:0,type:'slime',hp:43,speed:48,r:11,damage:13,card:'Sève rose',bonus:{heal:2}},
 rouge:{name:'Rouge',color:'#e96768',row:1,type:'boss',hp:520,speed:22,r:25,damage:24,card:'Fureur royale',bonus:{damage:6}},
 orange:{name:'Orange',color:'#f5a45f',row:2,type:'wolf',hp:52,speed:65,r:12,damage:16,card:'Frappe orange',bonus:{damage:3}},
 ambre:{name:'Ambre',color:'#eed16c',row:3,type:'slime',hp:80,speed:34,r:14,damage:18,card:'Carapace ambrée',bonus:{armor:2}},
 cyan:{name:'Cyan',color:'#70dce3',row:4,type:'wisp',hp:44,speed:38,r:11,damage:14,card:'Précision cyan',bonus:{crit:.05}},
 bleu:{name:'Bleu',color:'#789bfa',row:5,type:'wisp',hp:58,speed:40,r:12,damage:16,card:'Vampirisme bleu',bonus:{steal:.03}},
 violet:{name:'Violet',color:'#b292e6',row:6,type:'boss',hp:245,speed:25,r:20,damage:18,card:'Cœur violet',bonus:{hp:15}}
};
const rarity=[
 {name:'Commun',color:'#c6c6bf',weight:60,bonus:3,slots:1},
 {name:'Peu commun',color:'#9bd080',weight:25,bonus:5,slots:1},
 {name:'Rare',color:'#83b5f9',weight:10,bonus:8,slots:2},
 {name:'Épique',color:'#bc92f2',weight:4,bonus:12,slots:2},
 {name:'Légendaire',color:'#f1c265',weight:.9,bonus:17,slots:3},
 {name:'Mythique',color:'#f283a7',weight:.1,bonus:24,slots:3}
];
const affixes={sharp:{name:'Acéré',kind:'weapon',stat:'damage',range:[2,4]},swift:{name:'Vif',kind:'weapon',stat:'haste',range:[.04,.08]},precise:{name:'Précis',kind:'weapon',stat:'crit',range:[.03,.06]},leech:{name:'Sanguin',kind:'weapon',stat:'steal',range:[.01,.025]},sturdy:{name:'Robuste',kind:'armor',stat:'hp',range:[6,12]},guard:{name:'Renforcé',kind:'armor',stat:'armor',range:[1,3]},light:{name:'Léger',kind:'armor',stat:'speed',range:[.03,.06]},renew:{name:'Vivifiant',kind:'armor',stat:'heal',range:[1,3]}};
const uniques={rootHeart:{name:'Cœur des racines',kind:'armor',exclusive:true,desc:'+10 % PV maximum.',stat:'hpPct',value:.10},oathBlade:{name:'Serment éternel',kind:'weapon',exclusive:true,desc:'+20 % dégâts contre les boss.',stat:'bossDamage',value:.20},eternity:{name:'Égide de l’éternité',kind:'armor',exclusive:true,mythic:true,desc:'Réduit de 15 % les dégâts subis.',stat:'reduce',value:.15},timebreaker:{name:'Brise-Temps',kind:'weapon',mythic:true,desc:'Technique active : recharge réduite de 25 %.',stat:'skillCd',value:.25},moonMantle:{name:'Manteau lunaire',kind:'armor',mythic:true,desc:'Esquive : recharge réduite de 20 %.',stat:'dodgeCd',value:.20},forgottenGuard:{name:'Égide de la Sentinelle',kind:'armor',exclusive:true,desc:'Réduit de 12 % les dégâts subis.',stat:'reduce',value:.12},oracleEdge:{name:'Écho de l’Oracle',kind:'weapon',exclusive:true,desc:'+12 % de cadence d’attaque.',stat:'haste',value:.12},emberOath:{name:'Serment de braise',kind:'weapon',desc:'Rend 2 PV par ennemi admissible vaincu.',stat:'killHeal',value:2},starEdge:{name:'Frappe astrale',kind:'weapon',desc:'+15 % dégâts contre les boss.',stat:'bossDamage',value:.15},watcherVeil:{name:'Voile du Veilleur',kind:'armor',desc:'Réduit de 8 % les dégâts subis.',stat:'reduce',value:.08},carapace:{name:'Carapace éternelle',kind:'armor',desc:'+8 % PV maximum.',stat:'hpPct',value:.08}};
const sets={rose:{heal:2},rouge:{bossDamage:.08},orange:{damage:3},ambre:{armor:2},cyan:{crit:.04},bleu:{steal:.02},violet:{hp:10}};
const weapons={sword:{name:'Épée',role:'warrior',range:44,period:.69,mult:1,style:'slash'},gloves:{name:'Gants de combat',role:'warrior',range:29,period:.40,mult:.65,style:'punch'},dagger:{name:'Dagues',role:'warrior',range:32,period:.43,mult:.72,style:'stab'},axe:{name:'Hache',role:'warrior',range:48,period:1.04,mult:1.4,style:'cleave'},spear:{name:'Lance',role:'warrior',range:76,period:.86,mult:1.12,style:'thrust'},bow:{name:'Arc',role:'archer',range:245,period:.72,mult:1,style:'arrow'},crossbow:{name:'Arbalète',role:'archer',range:225,period:1.06,mult:1.43,style:'bolt'},staff:{name:'Bâton',role:'mage',range:200,period:.95,mult:1,style:'orb'}};
const skills={sword:{name:'Séisme',short:'SÉISME',radius:83,cd:9,mult:2.4,limit:20},gloves:{name:'Coup de poing',short:'POING',radius:36,cd:6,mult:2,limit:1},dagger:{name:'Danse des lames',short:'DANSE',radius:48,cd:6,mult:3.1,limit:1,inv:.55},axe:{name:'Fendoir',short:'FENDOIR',radius:96,cd:9,mult:2.7,limit:20},spear:{name:'Empalement',short:'LANCE',radius:125,cd:9,mult:2.8,limit:3,line:true},bow:{name:'Salve',short:'SALVE',radius:190,cd:8,mult:1.75,limit:3},crossbow:{name:'Carreau du siège',short:'SIÈGE',radius:220,cd:10,mult:3.3,limit:2,line:true},staff:{name:'Nova',short:'NOVA',radius:115,cd:11,mult:2,limit:20}};
const kinds=[...Object.keys(weapons),'armor'],defaultWeapon=role=>role==='warrior'?'sword':role==='mage'?'staff':'bow',usable=(kind,role)=>kind==='armor'||weapons[kind]?.role===role;
function activeWeapon(s,role){return Object.keys(weapons).filter(k=>weapons[k].role===role).map(k=>s.gear.find(e=>e.kind===k&&e.id===s.equipped[k])).find(Boolean)||null}
function variant(base,rng=Math.random){const pool=Object.keys(weapons).filter(k=>weapons[k].role===weapons[base]?.role&&k!==base);return pool.length&&rng()<.35?pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))]:base}
const family=k=>k==='armor'?'armor':'weapon';
function rollAffixes(kind,rank,rng){const pool=Object.entries(affixes).filter(([,v])=>v.kind===family(kind)),out=[];const count=rank>=3?2:rank>=1?1:0;for(let i=0;i<count&&pool.length;i++){const [id,a]=pool.splice(Math.min(pool.length-1,Math.floor(rng()*pool.length)),1)[0],n=a.range[0]+rng()*(a.range[1]-a.range[0]);out.push({id,value:a.range[1]<1?Math.round(n*1000)/1000:Math.round(n)})}return out}
function validAffixes(e){const seen=new Set(),max=e.rarity>=3?2:e.rarity>=1?1:0;return (Array.isArray(e.affixes)?e.affixes:[]).filter(a=>{const v=affixes[a?.id];if(!v||v.kind!==family(e.kind)||seen.has(a.id)||!Number.isFinite(a.value)||a.value<v.range[0]||a.value>v.range[1])return false;seen.add(a.id);return true}).slice(0,max).map(a=>({id:a.id,value:a.value}))}
function validUnique(e){return e.rarity>=4&&uniques[e.unique]?.kind===family(e.kind)&&(!uniques[e.unique].mythic||e.rarity===5)?e.unique:null}
function itemBonus(e){const v={};for(const a of validAffixes(e)){const k=affixes[a.id].stat;v[k]=(v[k]||0)+a.value}const u=uniques[validUnique(e)];if(u)v[u.stat]=(v[u.stat]||0)+u.value;return v}
function itemDetails(e){const a=validAffixes(e).map(v=>affixes[v.id].name+' : '+bonusText({[affixes[v.id].stat]:v.value})),u=uniques[validUnique(e)];return [...a,...(u?[u.name+' — '+u.desc]:[])].join(' · ')}
const floors=[null,['rose','rose','rose'],['rose','rose','rose','orange'],['rose','orange','rose','orange'],['rose','orange','orange'],['ambre','rose','orange'],['ambre','cyan','rose'],['ambre','cyan','orange'],['violet'],['bleu','cyan','orange'],['bleu','ambre','cyan'],['bleu','bleu','orange','rose'],['ambre','cyan','bleu','orange'],['ambre','bleu','cyan','rose','orange'],['bleu','orange','cyan','ambre','rose'],['rouge']];
const bossFloor=n=>n===8||n===15||n>15&&n%5===0;
const checkpoint=n=>bossFloor(n)||n===5||n===10;
function rollRarity(rng=Math.random){let n=rng()*100;for(let i=0;i<rarity.length;i++){n-=rarity[i].weight;if(n<0)return i}return rarity.length-1}
// Ordinary monster loot. Percentages are absolute, not fractional percentages.
const monsterDropRates=Object.freeze({card:.0005,weapon:.0025,armor:.025});
const monsterWeaponWeights=Object.freeze([60,25,10,4,1]);
function rollMonsterWeaponRarity(rng=Math.random){let n=rng()*100;for(let i=0;i<monsterWeaponWeights.length;i++){n-=monsterWeaponWeights[i];if(n<0)return i}return 4}
function rollDrops(color,rng=Math.random,bonus=0,weapon='sword'){
 if(!Object.hasOwn(colors,color))return [];
 const drops=[],factor=1+Math.max(0,Math.min(.5,Number(bonus)||0));
 if(!weapons[weapon])weapon='sword';
 // Independent eligibility rolls; rarity is sampled only after a weapon drops.
 const card=rng()<monsterDropRates.card,weaponDrop=rng()<monsterDropRates.weapon,armor=rng()<monsterDropRates.armor*factor;
 if(card)drops.push({kind:'card',color});
 if(weaponDrop)drops.push({kind:weapons[weapon].role==='warrior'?'sword':variant(weapon,rng),color,rarity:rollMonsterWeaponRarity(rng)});
 if(armor)drops.push({kind:'armor',color,rarity:rollRarity(rng)});
 if(color==='rouge'&&rng()<.01)drops.push({kind:'seal',color});
 return drops
}
function normalize(s){
 const cards={};for(const k of Object.keys(colors))cards[k]=Math.max(0,Math.min(99999,Math.floor(Number(s?.cards?.[k])||0)));
 const gear=[],ids=new Set();for(const e of Array.isArray(s?.gear)?s.gear:[]){if(!e||!kinds.includes(e.kind)||!Object.hasOwn(colors,e.color)||!Number.isInteger(e.rarity)||!rarity[e.rarity]||typeof e.id!=='string'||e.id.length>80||ids.has(e.id))continue;ids.add(e.id);gear.push({id:e.id,kind:e.kind,color:e.color,rarity:e.rarity,enchant:Math.max(0,Math.min(15,Math.floor(Number(e.enchant)||0))),cards:(Array.isArray(e.cards)?e.cards:[]).filter(k=>Object.hasOwn(colors,k)).slice(0,rarity[e.rarity].slots),affixes:validAffixes(e),unique:validUnique(e)})}
 const equipped=Object.fromEntries(kinds.map(k=>[k,gear.find(e=>e.id===s?.equipped?.[k]&&e.kind===k)?.id||null]));for(const role of ['warrior','archer','mage']){let seen=false;for(const k of Object.keys(weapons).filter(k=>weapons[k].role===role)){if(equipped[k]){if(seen)equipped[k]=null;seen=true}}}return {cards,gear,seals:Math.max(0,Math.min(99999,Math.floor(Number(s?.seals)||0))),equipped,next:Math.max(1,Math.floor(Number(s?.next)||1),...gear.map(e=>Number(e.id.slice(1))+1||1))};
}
function grant(s,d,rng=Math.random){if(d.kind==='seal'){s.seals=Math.min(99999,(s.seals||0)+1);return d}if(d.kind==='card'){s.cards[d.color]=Math.min(99999,(s.cards[d.color]||0)+1);return d}let id;do{id='b'+s.next++}while(s.gear.some(e=>e.id===id));const e={...d,id,enchant:0,cards:[],affixes:rollAffixes(d.kind,d.rarity,rng),unique:null};if(d.rarity>=4){const pool=Object.keys(uniques).filter(k=>!uniques[k].exclusive&&uniques[k].kind===family(d.kind)&&(d.rarity===5?uniques[k].mythic:!uniques[k].mythic));e.unique=uniques[d.unique]?.exclusive&&uniques[d.unique].kind===family(d.kind)?d.unique:pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))]}s.gear.push(e);return e}
function equip(s,id){const e=s.gear.find(e=>e.id===id);if(!e)return false;const was=s.equipped[e.kind]===id;if(e.kind!=='armor')for(const k of Object.keys(weapons))if(weapons[k].role===weapons[e.kind].role)s.equipped[k]=null;s.equipped[e.kind]=was?null:id;return true}
function socket(s,id,color){const e=s.gear.find(e=>e.id===id);if(!e||!Object.hasOwn(colors,color)||!s.cards[color]||e.cards.length>=rarity[e.rarity].slots)return false;e.cards.push(color);s.cards[color]--;return true}
function unsocket(s,id,index){const e=s.gear.find(e=>e.id===id);if(!e||!Number.isInteger(index)||index<0||index>=e.cards.length)return false;const k=e.cards.splice(index,1)[0];s.cards[k]=Math.min(99999,s.cards[k]+1);return true}
function stats(s,role){const v={damage:0,hp:0,armor:0,crit:0,steal:0,heal:0,haste:0,speed:0,killHeal:0,bossDamage:0,reduce:0,hpPct:0,skillCd:0,dodgeCd:0,set:null};let weaponItem=null,armorItem=null;for(const k of [activeWeapon(s,role)?.kind||defaultWeapon(role),'armor']){const e=s.gear.find(e=>e.id===s.equipped[k]&&e.kind===k);if(!e)continue;if(k==='armor')armorItem=e;else weaponItem=e;for(const [key,n] of Object.entries(itemBonus(e)))v[key]+=n;const rank=Math.max(0,Math.min(15,Math.floor(Number(e.enchant)||0)));if(k!=='armor')v.damage+=rarity[e.rarity].bonus+rank;else{v.hp+=rarity[e.rarity].bonus*2+rank*2;v.armor+=Math.floor(rank/3)}for(const c of e.cards)for(const [key,n] of Object.entries(colors[c].bonus))v[key]+=n}if(weaponItem&&armorItem&&weaponItem.color===armorItem.color){const color=weaponItem.color;v.set=colors[color].name;for(const [k,n] of Object.entries(sets[color]||{}))v[k]+=n}v.crit=Math.min(.5,v.crit);v.steal=Math.min(.25,v.steal);return v}
function name(e){if(validUnique(e))return uniques[e.unique].name+' · '+(weapons[e.kind]?.name||'Armure')+(e.enchant?' +'+e.enchant:'');if(e.kind==='seal')return 'Sceau royal de sûreté';return (weapons[e.kind]?weapons[e.kind].name+' Blop ':e.kind==='card'?'Carte Blop ':e.kind==='armor'?'Armure Blop ':'Objet Blop ')+colors[e.color].name+(e.enchant?' +'+e.enchant:'')}
function bonusText(v){return Object.entries(v).filter(([,n])=>n).map(([k,n])=>({damage:'+'+n+' dégâts',hp:'+'+n+' PV',armor:'−'+n+' dégâts reçus',crit:'+'+Math.round(n*100)+' % critique',steal:Math.round(n*100)+' % vol de vie',heal:'+'+n+' PV par salle',haste:'+'+Math.round(n*1000)/10+' % cadence',speed:'+'+Math.round(n*1000)/10+' % vitesse',killHeal:'+'+n+' PV par élimination',bossDamage:'+'+Math.round(n*100)+' % dégâts boss',reduce:'−'+Math.round(n*100)+' % dégâts subis',hpPct:'+'+Math.round(n*100)+' % PV max',skillCd:'−'+Math.round(n*100)+' % recharge technique',dodgeCd:'−'+Math.round(n*100)+' % recharge esquive'}[k])).join(' · ')}
root.VBBlops={skills,weapons,usable,activeWeapon,defaultWeapon,variant,affixes,uniques,sets,itemBonus,itemDetails,colors,rarity,floors,bossFloor,checkpoint,rollRarity,rollDrops,monsterDropRates,monsterWeaponWeights,rollMonsterWeaponRarity,normalize,grant,equip,socket,unsocket,stats,name,bonusText};
})(globalThis);
