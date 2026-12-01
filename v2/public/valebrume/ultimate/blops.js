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
const floors=[null,['rose','rose','rose'],['rose','rose','rose','orange'],['rose','orange','rose','orange'],['rose','orange','orange'],['ambre','rose','orange'],['ambre','cyan','rose'],['ambre','cyan','orange'],['violet'],['bleu','cyan','orange'],['bleu','ambre','cyan'],['bleu','bleu','orange','rose'],['ambre','cyan','bleu','orange'],['ambre','bleu','cyan','rose','orange'],['bleu','orange','cyan','ambre','rose'],['rouge']];
const bossFloor=n=>n===8||n===15||n>15&&n%5===0;
const checkpoint=n=>bossFloor(n)||n===5||n===10;
function rollRarity(rng=Math.random){let n=rng()*100;for(let i=0;i<rarity.length;i++){n-=rarity[i].weight;if(n<0)return i}return rarity.length-1}
function rollDrops(color,rng=Math.random,bonus=0,weapon='sword'){if(!Object.hasOwn(colors,color))return [];const drops=[],factor=1+Math.max(0,Math.min(.5,Number(bonus)||0));if(!['sword','bow','staff'].includes(weapon))weapon='sword';if(rng()<.025*factor)drops.push({kind:weapon,color,rarity:rollRarity(rng)});if(rng()<.025*factor)drops.push({kind:'armor',color,rarity:rollRarity(rng)});if(rng()<.04*factor)drops.push({kind:'card',color});if(color==='rouge'&&rng()<.01)drops.push({kind:'seal',color});return drops}
function normalize(s){
 const cards={};for(const k of Object.keys(colors))cards[k]=Math.max(0,Math.min(99999,Math.floor(Number(s?.cards?.[k])||0)));
 const gear=[],ids=new Set();for(const e of Array.isArray(s?.gear)?s.gear:[]){if(!e||!['sword','bow','staff','armor'].includes(e.kind)||!Object.hasOwn(colors,e.color)||!Number.isInteger(e.rarity)||!rarity[e.rarity]||typeof e.id!=='string'||e.id.length>80||ids.has(e.id))continue;ids.add(e.id);gear.push({id:e.id,kind:e.kind,color:e.color,rarity:e.rarity,enchant:Math.max(0,Math.min(15,Math.floor(Number(e.enchant)||0))),cards:(Array.isArray(e.cards)?e.cards:[]).filter(k=>Object.hasOwn(colors,k)).slice(0,rarity[e.rarity].slots)})}
 return {cards,gear,seals:Math.max(0,Math.min(99999,Math.floor(Number(s?.seals)||0))),equipped:Object.fromEntries(['sword','bow','staff','armor'].map(k=>[k,gear.find(e=>e.id===s?.equipped?.[k]&&e.kind===k)?.id||null])),next:Math.max(1,Math.floor(Number(s?.next)||1),...gear.map(e=>Number(e.id.slice(1))+1||1))};
}
function grant(s,d){if(d.kind==='seal'){s.seals=Math.min(99999,(s.seals||0)+1);return d}if(d.kind==='card'){s.cards[d.color]=Math.min(99999,(s.cards[d.color]||0)+1);return d}let id;do{id='b'+s.next++}while(s.gear.some(e=>e.id===id));const e={...d,id,enchant:0,cards:[]};s.gear.push(e);return e}
function equip(s,id){const e=s.gear.find(e=>e.id===id);if(!e)return false;s.equipped[e.kind]=s.equipped[e.kind]===id?null:id;return true}
function socket(s,id,color){const e=s.gear.find(e=>e.id===id);if(!e||!Object.hasOwn(colors,color)||!s.cards[color]||e.cards.length>=rarity[e.rarity].slots)return false;e.cards.push(color);s.cards[color]--;return true}
function unsocket(s,id,index){const e=s.gear.find(e=>e.id===id);if(!e||!Number.isInteger(index)||index<0||index>=e.cards.length)return false;const k=e.cards.splice(index,1)[0];s.cards[k]=Math.min(99999,s.cards[k]+1);return true}
function stats(s,role){const v={damage:0,hp:0,armor:0,crit:0,steal:0,heal:0};for(const k of ['sword','bow','staff','armor']){if(k!=='armor'&&k!==(role==='warrior'?'sword':role==='mage'?'staff':'bow'))continue;const e=s.gear.find(e=>e.id===s.equipped[k]&&e.kind===k);if(!e)continue;const rank=Math.max(0,Math.min(15,Math.floor(Number(e.enchant)||0)));if(k!=='armor')v.damage+=rarity[e.rarity].bonus+rank;else{v.hp+=rarity[e.rarity].bonus*2+rank*2;v.armor+=Math.floor(rank/3)}for(const c of e.cards)for(const [key,n] of Object.entries(colors[c].bonus))v[key]+=n}v.crit=Math.min(.5,v.crit);v.steal=Math.min(.25,v.steal);return v}
function name(e){if(e.kind==='seal')return 'Sceau royal de sûreté';return (({card:'Carte Blop ',sword:'Épée Blop ',bow:'Arc Blop ',staff:'Bâton Blop ',armor:'Armure Blop '})[e.kind]||'Objet Blop ')+colors[e.color].name+(e.enchant?' +'+e.enchant:'')}
function bonusText(v){return Object.entries(v).filter(([,n])=>n).map(([k,n])=>({damage:'+'+n+' dégâts',hp:'+'+n+' PV',armor:'−'+n+' dégâts reçus',crit:'+'+Math.round(n*100)+' % critique',steal:Math.round(n*100)+' % vol de vie',heal:'+'+n+' PV par salle'}[k])).join(' · ')}
root.VBBlops={colors,rarity,floors,bossFloor,checkpoint,rollRarity,rollDrops,normalize,grant,equip,socket,unsocket,stats,name,bonusText};
})(globalThis);
