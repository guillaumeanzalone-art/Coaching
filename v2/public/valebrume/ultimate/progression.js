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
const extensions=[
 {id:'agility-finesse',parent:'agility',requires:3,side:-1,name:'Finesse',nodes:[['Souplesse',{speed:.005}],['Visée',{crit:.005}],['Réflexe',{haste:.005}],['Foulée',{speed:.005}],['Acuité',{crit:.005}],['Danse des lames',{haste:.01}]]},
 {id:'agility-instinct',parent:'agility',requires:3,side:1,name:'Instinct du chasseur',nodes:[['Pisteur',{speed:.005}],['Concentration',{crit:.005}],['Tempo',{haste:.005}],['Vigilance',{speed:.005}],['Tir précis',{crit:.005}],['Maîtrise agile',{haste:.01}]]},
 {id:'force-impact',parent:'force',requires:3,side:-1,name:'Impact',nodes:[['Entraînement',{damage:1}],['Ancrage',{armor:1}],['Fracture',{damage:1}],['Bras solide',{hp:2}],['Percussion',{damage:1}],['Frappe lourde',{damage:1}]]},
 {id:'force-maitrise',parent:'force',requires:3,side:1,name:'Maîtrise martiale',nodes:[['Technique fine',{haste:.005}],['Tranchant',{damage:1}],['Précision martiale',{crit:.005}],['Stabilité',{hp:2}],['Puissance ciblée',{damage:1}],['Maître d’armes',{damage:1}]]},
 {id:'health-garde',parent:'health',requires:3,side:-1,name:'Garde',nodes:[['Constitution',{hp:2}],['Peau dure',{hp:2}],['Protection',{armor:1}],['Robustesse',{hp:2}],['Ténacité',{hp:3}],['Rempart',{hp:3}]]},
 {id:'health-sang',parent:'health',requires:3,side:1,name:'Souffle vital',nodes:[['Souffle',{hp:2}],['Repos réparateur',{heal:1}],['Vigueur',{hp:2}],['Endurance profonde',{hp:2}],['Renouveau',{hp:3}],['Vitalité ancienne',{hp:3}]]},
 {id:'magic-arcane',parent:'magic',requires:3,side:-1,name:'Arcanes',nodes:[['Étincelle',{mana:3}],['Fil arcanique',{magic:1}],['Réservoir',{mana:3}],['Maîtrise',{magic:1}],['Flux',{mana:4}],['Sorcellerie',{magic:2}]]},
 {id:'magic-ame',parent:'magic',requires:3,side:1,name:'Âmes anciennes',nodes:[['Lueur',{mana:2}],['Écho',{magic:1}],['Réceptacle',{mana:3}],['Savoir',{magic:1}],['Essence pure',{mana:4}],['Harmonie',{magic:2}]]}
].map(b=>({...b,color:branches.find(p=>p.id===b.parent).color}));
const paths=[...branches,...extensions];
function nodeCost(id,i){return extensions.some(b=>b.id===id)?[220,320,460,650,900,1250][i]||Infinity:cost(i)}
function unlocked(s,id){const b=paths.find(p=>p.id===id);return !!b&&(!b.parent||(s.ranks[b.parent]||0)>=b.requires)}
function layout(){
 const nodes=[],links=[],labels=[];
 const rotate=(u,v,k)=>[[600+u,600-v],[600+v,600+u],[600-u,600+v],[600-v,600-u]][k];
 branches.forEach((b,k)=>{let prev={x:600,y:600};b.nodes.forEach((_,i)=>{const [x,y]=rotate(0,90+i*70,k),node={id:b.id,i,x,y,color:b.color};nodes.push(node);links.push({from:prev,to:node});prev=node});
 const [x,y]=rotate(0,548,k);labels.push({x,y,name:['AGILITÉ','FORCE','SANTÉ','MAGIE'][k],color:b.color});
 for(const e of extensions.filter(v=>v.parent===b.id)){prev=nodes.find(n=>n.id===b.id&&n.i===e.requires-1);e.nodes.forEach((_,i)=>{const [x,y]=rotate(e.side*(88+i*28),240+i*55,k),node={id:e.id,i,x,y,color:e.color};nodes.push(node);links.push({from:prev,to:node});prev=node})}
 });return {nodes,links,labels}
}
const cost=i=>[35,65,110,180,290,450][i]||Infinity;
const integer=(v,max=CAP)=>Number.isFinite(Number(v))?Math.max(0,Math.min(max,Math.floor(Number(v)))):0;
function normalize(raw){return {ranks:Object.fromEntries(paths.map(b=>[b.id,integer(raw?.ranks?.[b.id],b.nodes.length)])),intro:raw?.intro===true}}
function migrate(save,raw){
 save.paragon=normalize(raw?.paragon);
 if(raw?.progressionVersion!==2){
  // Refund the actual previous permanent upgrade prices; no duplicate legacy stats.
  const refund=n=>10*n+4*n*(n-1);
  save.essence=integer(integer(save.essence)+refund(integer(save.damage))+refund(integer(save.vitality)));
 }
 save.damage=0;save.vitality=0;save.progressionVersion=2;
}
function stats(s){const out={damage:0,hp:0,armor:0,crit:0,heal:0,speed:0,haste:0,mana:0,magic:0,drop:0,double:0,tenfold:0};for(const b of paths)for(let i=0;i<integer(s?.ranks?.[b.id],b.nodes.length);i++)for(const [k,v] of Object.entries(b.nodes[i][1]))out[k]+=v;return out}
function buyNode(save,id,expected){const b=paths.find(b=>b.id===id);if(!b||!unlocked(save.paragon,id))return false;const i=save.paragon.ranks[id]||0,price=nodeCost(id,i);if(i!==expected||i>=b.nodes.length||save.essence<price)return false;save.essence-=price;save.paragon.ranks[id]++;return true}
function enchantLevel(e){return integer(e?.enchant,MAX_ENCHANT)}
function quote(e,save){const level=enchantLevel(e);if(!e||!(e.kind==='armor'||Object.hasOwn(root.VBBlops?.weapons||{},e.kind))||level>=MAX_ENCHANT)return null;return {level,next:level+1,chance:Math.min(1,CHANCES[level]+(save?.expansion?.professions?.enchant==='precise'?.05:0)),cost:Math.ceil((15+10*(level+1)+5*(level+1)**2)*(save?.expansion?.professions?.enchant==='cheap'?.9:1)),safe:level>=1&&level<4}}
function enchant(save,id,expected,safe=false,rng=Math.random){const e=save.blops.gear.find(e=>e.id===id),q=quote(e,save);if(!q||q.level!==expected||save.essence<q.cost||safe&&(!q.safe||save.blops.seals<1))return null;save.essence-=q.cost;if(save.expansion)save.expansion.enchanted=(save.expansion.enchanted||0)+1;if(safe)save.blops.seals--;const success=safe||q.chance===1||rng()<q.chance;if(success)e.enchant=q.next;return {success,level:enchantLevel(e),cost:q.cost,safe}}
function essenceReward(boss,s,rng=Math.random){const p=stats(s),base=boss?5:1,x=rng();return base*(x<p.tenfold?10:x<p.tenfold+p.double?2:1)}
function describe(v){return Object.entries(v).map(([k,n])=>({damage:'+'+n+' dégâts',hp:'+'+n+' PV',armor:'−'+n+' dégâts reçus',crit:'+'+(n*100).toFixed(1)+' points de critique',heal:'+'+n+' PV par salle',speed:'+'+(n*100).toFixed(1)+' % déplacement',haste:'+'+(n*100).toFixed(1)+' % cadence',mana:'+'+n+' mana (futur mage)',magic:'+'+n+' magie (futur mage)',drop:'+'+(n*100).toFixed(1)+' % relatif de drop',double:'+'+(n*100).toFixed(1)+' points de chance ×2',tenfold:'+'+(n*100).toFixed(1)+' point de chance ×10'}[k])).join(' · ')}
root.VBProgression={CAP,MAX_ENCHANT,branches,paths,layout,nodeCost,unlocked,cost,normalize,migrate,stats,buyNode,enchantLevel,quote,enchant,essenceReward,describe};
})(globalThis);
