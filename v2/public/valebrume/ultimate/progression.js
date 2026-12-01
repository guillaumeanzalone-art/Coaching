/* Permanent progression: versioned save migration, paths and forge. */
(function(root){
'use strict';
const CAP=100000000, MAX_ENCHANT=15;
const CHANCES=[1,.75,.60,.45,.32,.24,.18,.13,.09,.06,.04,.025,.015,.008,.004];
const branches=[
 {id:'agility',name:'Agilité et critique',color:'#83cdb9',nodes:[['Pas léger',{speed:.015}],['Œil vif',{crit:.015}],['Cadence',{haste:.025}],['Précision',{crit:.02}],['Chasseur de trésors',{drop:.025}],['Instinct',{crit:.025,haste:.025}]]},
 {id:'force',name:'Force et dégâts',color:'#da967f',nodes:[['Poigne',{damage:1}],['Technique',{damage:1}],['Impact',{damage:1}],['Force maîtrisée',{damage:2}],['Lame affûtée',{damage:2}],['Puissance',{damage:2}]]},
 {id:'health',name:'Santé et résistance',color:'#9ac184',nodes:[['Vitalité',{hp:4}],['Endurance',{hp:4}],['Carapace',{armor:1}],['Récupération',{heal:1}],['Cœur solide',{hp:6}],['Résistance',{hp:6,armor:1}]]},
 {id:'magic',name:'Mana, magie et essences',color:'#b8a0df',nodes:[['Réserve',{mana:5}],['Canalisation',{magic:2}],['Âme double',{double:.015}],['Résonance',{mana:10,magic:3}],['Trésor arcanique',{drop:.025}],['Miracle des âmes',{tenfold:.001,double:.015}]]}
];
const cost=i=>[35,65,110,180,290,450][i]||Infinity;
const integer=(v,max=CAP)=>Number.isFinite(Number(v))?Math.max(0,Math.min(max,Math.floor(Number(v)))):0;
function normalize(raw){return {ranks:Object.fromEntries(branches.map(b=>[b.id,integer(raw?.ranks?.[b.id],b.nodes.length)])),intro:raw?.intro===true}}
function migrate(save,raw){
 save.paragon=normalize(raw?.paragon);
 if(raw?.progressionVersion!==2){
  // Refund the actual previous permanent upgrade prices; no duplicate legacy stats.
  const refund=n=>10*n+4*n*(n-1);
  save.essence=integer(integer(save.essence)+refund(integer(save.damage))+refund(integer(save.vitality)));
 }
 save.damage=0;save.vitality=0;save.progressionVersion=2;
}
function stats(s){const out={damage:0,hp:0,armor:0,crit:0,heal:0,speed:0,haste:0,mana:0,magic:0,drop:0,double:0,tenfold:0};for(const b of branches)for(let i=0;i<integer(s?.ranks?.[b.id],b.nodes.length);i++)for(const [k,v] of Object.entries(b.nodes[i][1]))out[k]+=v;return out}
function buyNode(save,id,expected){const b=branches.find(b=>b.id===id);if(!b)return false;const i=save.paragon.ranks[id];if(i!==expected||i>=b.nodes.length||save.essence<cost(i))return false;save.essence-=cost(i);save.paragon.ranks[id]++;return true}
function enchantLevel(e){return integer(e?.enchant,MAX_ENCHANT)}
function quote(e){const level=enchantLevel(e);if(!e||!['sword','armor'].includes(e.kind)||level>=MAX_ENCHANT)return null;return {level,next:level+1,chance:CHANCES[level],cost:15+10*(level+1)+5*(level+1)**2,safe:level>=1&&level<4}}
function enchant(save,id,expected,safe=false,rng=Math.random){const e=save.blops.gear.find(e=>e.id===id),q=quote(e);if(!q||q.level!==expected||save.essence<q.cost||safe&&(!q.safe||save.blops.seals<1))return null;save.essence-=q.cost;if(safe)save.blops.seals--;const success=safe||q.chance===1||rng()<q.chance;if(success)e.enchant=q.next;return {success,level:enchantLevel(e),cost:q.cost,safe}}
function essenceReward(boss,s,rng=Math.random){const p=stats(s),base=boss?5:1,x=rng();return base*(x<p.tenfold?10:x<p.tenfold+p.double?2:1)}
function describe(v){return Object.entries(v).map(([k,n])=>({damage:'+'+n+' dégâts',hp:'+'+n+' PV',armor:'−'+n+' dégâts reçus',crit:'+'+(n*100).toFixed(1)+' points de critique',heal:'+'+n+' PV par salle',speed:'+'+(n*100).toFixed(1)+' % déplacement',haste:'+'+(n*100).toFixed(1)+' % cadence',mana:'+'+n+' mana (futur mage)',magic:'+'+n+' magie (futur mage)',drop:'+'+(n*100).toFixed(1)+' % relatif de drop',double:'+'+(n*100).toFixed(1)+' points de chance ×2',tenfold:'+'+(n*100).toFixed(1)+' point de chance ×10'}[k])).join(' · ')}
root.VBProgression={CAP,MAX_ENCHANT,branches,cost,normalize,migrate,stats,buyNode,enchantLevel,quote,enchant,essenceReward,describe};
})(globalThis);
