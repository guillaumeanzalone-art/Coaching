import {EXPANSION_LOOT,EXPANSION_MOBS,EXPANSION_RECIPES} from './rpg-world-expansion.js'
// Original Valebrume catalogue. Rates are probabilities per kill, not weights.
export const RARITIES=['Normal','Peu commun','Rare','Épique','Légendaire','Mythique','Unique']
export const RARITY_COLORS=['#b8bfc3','#80d890','#72b8ff','#c59af7','#f2c267','#ff88ba','#ffdb83']
export const SLOTS=['weapon','armor','accessory']
export const SLOT_NAMES={weapon:'Arme',armor:'Armure',accessory:'Accessoire'}
const item=(name,rarity,icon,slot,stats={},classes=[],price=0,effect='')=>({name,rarity,icon,slot,stats,classes,price,effect})
const forged={}
for(const [id,name,role,icon,advanced] of [
 ['sword','Épée de la Prairie','warrior','⚔',false],['bow','Arc de la Prairie','archer','🏹',false],['staff','Bâton de la Prairie','mage','✦',false],
 ['royal_sword','Épée des Mousses','warrior','⚔',true],['royal_bow','Arc des Mousses','archer','🏹',true],['royal_staff','Bâton des Mousses','mage','✦',true]
]){
 for(let r=0;r<=(advanced?6:5);r++){
  const stats={damage:(advanced?8:5)+[0,2,4,7,10,14,16][r]}
  let effect=''
  if(r===6){if(role==='warrior'){stats.healOnHit=5;effect='Soin de 5 PV par impact.'}else if(role==='archer'){stats.range=1.5;effect='Portée des tirs et compétences +1,5.'}else{stats.regen=4;effect='Régénération supplémentaire de 4 PM par cycle.'}}
  forged['forge_'+id+'_'+r]=item(name+(r===6?' · Héritage royal':''),r,icon,'weapon',stats,[role],10+5*r+(advanced?15:0),effect)
 }
}
for(const [id,name,role,icon] of EXPANSION_RECIPES)for(let r=0;r<6;r++)forged['forge_'+id+'_'+r]=item(name,r,icon,'weapon',{damage:({forest_bow:8,marsh_staff:10,stone_sword:12}[id])+[0,2,4,7,10,14][r]},[role],18+5*r)
const catalogue={
  ...Object.fromEntries(EXPANSION_LOOT.map(([,name,id,,price])=>[id,item(name,0,'◆',null,{},[],price)])),
  ...forged,
  regional_insignia:item('Insigne de défenseur',3,'✦',null,{},[],0,'Trophée obtenu exclusivement lors de la réussite d’une invasion régionale.'),
  arkane_seal:item('Sceau de l’Archonte',4,'❋','accessory',{hp:18,defense:3,damage:3},[],0,'Récompense exclusive de la première victoire au Sanctuaire d’Arkane.'),
  alpha_fang:item('Croc du chef de meute',2,'◇',null,{},[],30),
  alpha_charm:item('Serment de la meute',6,'❋','accessory',{damage:5,range:.5},[],155,'Signature du Chef de meute : +5 dégâts et +0,5 portée.'),
  ancient_core:item('Noyau de mousse ancienne',2,'◆',null,{},[],35),
  king_core:item('Cœur royal des Mousses',4,'◆',null,{},[],100),
  ancient_mantle:item('Cape du bond ancien',3,'⬟','armor',{defense:5,hp:20},[],65),
  king_crown:item('Couronne des Mousses',6,'❋','accessory',{hp:30,healOnHit:4},[],200,'Soigne 4 PV à chaque impact réussi. Signature du Roi.'),
  flax_seed:item('Graine de lin',0,'•',null,{},[],0),
  root_seed:item('Graine de racine runique',1,'•',null,{},[],0),
  flax:item('Fibre de lin',0,'≋',null,{},[],2),
  rune_root:item('Racine runique',2,'✧',null,{},[],9),
  starter_sword:item('Épée de recrue',0,'⚔','weapon',{damage:3},['warrior'],0),
  starter_bow:item('Arc de recrue',0,'🏹','weapon',{damage:3},['archer'],0),
  starter_staff:item('Bâton de recrue',0,'✦','weapon',{damage:3},['mage'],0),
  potion:item('Potion de soin',0,'✚',null,{},[],5,'Restaure 45 PV'),
  gel:item('Gel de Mousselet',0,'◈',null,{},[],2),
  moss_guard:item('Gilet de mousse',1,'⬟','armor',{defense:2,hp:8},[],12),
  moss_heart:item('Cœur de Mousselet',6,'❋','accessory',{hp:12,healOnHit:2},[],90,'Récupère 2 PV à chaque attaque réussie. Signature de Mousselet.'),
  fang:item('Croc de Louvebrume',0,'◇',null,{},[],4),
  wolf_coat:item('Manteau de Louvebrume',2,'⬟','armor',{defense:3,hp:12},[],24),
  wolf_bow:item('Lune de Louvebrume',6,'🏹','weapon',{damage:7,range:.8},['archer'],110,'Allonge de 0,8 unité la portée des attaques et compétences. Signature de Louvebrume.'),
  stone:item('Éclat de Roclin',0,'◆',null,{},[],5),
  roclin_plate:item('Écu de Roclin',3,'⬟','armor',{defense:5,hp:18},['warrior'],40,'Signature de Roclin.'),
  ancient_gel:item('Gel ancien',1,'◈',null,{},[],6),
  ancient_seed:item('Graine de mousse ancienne',3,'❋','accessory',{sp:18,regen:1},[],46,'Signature de Mousselet ancien.'),
  thorn:item('Ronce acérée',1,'◇',null,{},[],7),
  thorn_ring:item('Anneau des ronces',4,'❋','accessory',{damage:5,range:.5},['archer','mage'],72,'Signature de Louve des ronces.'),
  bark:item('Écorce sylvestre',1,'◆',null,{},[],8),
  forest_mail:item('Cuirasse sylvestre',4,'⬟','armor',{defense:6,hp:24},[],85,'Signature du Gardien sylvestre.'),
  basalt:item('Fragment de basalte',1,'◆',null,{},[],9),
  basalt_staff:item('Bâton de la Sentinelle',4,'✦','weapon',{damage:10,sp:10},['mage'],95,'Signature de la Sentinelle de basalte.'),
  ash:item('Cendre spectrale',1,'◈',null,{},[],9),
  ash_charm:item('Amulette du Spectre',5,'❋','accessory',{damage:8,regen:2},[],125,'Signature du Spectre de cendre.'),
  arkane_shard:item('Fragment d’Arkane',2,'◆',null,{},[],18),
  arkane_blade:item('Lame du Colosse',6,'⚔','weapon',{damage:13,defense:3,healOnHit:3},['warrior'],200,'Récupère 3 PV par impact. Signature du Colosse d’Arkane.')
}
// Visual identity is keyed by item/model, never by rarity alone.
function itemVisual(id,i){
 if(i.slot==='weapon'){if(i.classes.includes('archer'))return id==='starter_bow'?'bow-wood':id==='wolf_bow'||id.startsWith('forge_royal_bow_')?'bow-moon':'bow-recurve';return i.classes.includes('mage')?'staff':'sword'}
 if(i.slot==='armor')return ['wolf_coat','ancient_mantle'].includes(id)?'travel-coat':'vest'
 if(i.slot==='accessory')return id==='king_crown'?'crown':'charm'
 return null
}
export const ITEMS=Object.freeze(Object.fromEntries(Object.entries(catalogue).map(([id,i])=>[id,i.slot?{...i,visual:itemVisual(id,i)}:i])))
const drop=(id,quantity,probability,signature=false)=>({id,quantity,probability,signature})
export const DROP_TABLES=Object.freeze({
  ...Object.fromEntries(EXPANSION_LOOT.map(([mob,,id,rate])=>[mob,[drop(id,1,rate,true),drop('potion',1,.20)]])),
  'wolf-chief':[drop('alpha_fang',1,.85),drop('fang',2,.50),drop('alpha_charm',1,.015,true)],
  ancient:[drop('ancient_core',1,.85),drop('ancient_mantle',1,.08,true),drop('potion',2,.30)],
  king:[drop('king_core',1,1),drop('king_crown',1,.015,true),drop('ancient_core',2,.60)],
  slime:[drop('gel',1,.65),drop('moss_guard',1,.12),drop('moss_heart',1,.002,true),drop('potion',1,.20)],
  wolf:[drop('fang',1,.35),drop('wolf_coat',1,.08),drop('wolf_bow',1,.0015,true),drop('potion',1,.20)],
  golem:[drop('stone',1,.55),drop('roclin_plate',1,.035,true),drop('potion',1,.20)],
  'forest-slime':[drop('ancient_gel',2,.48),drop('ancient_seed',1,.025,true),drop('potion',1,.20)],
  'forest-wolf':[drop('thorn',1,.45),drop('thorn_ring',1,.012,true),drop('potion',1,.20)],
  'forest-golem':[drop('bark',2,.45),drop('forest_mail',1,.01,true),drop('potion',1,.20)],
  'ruin-golem':[drop('basalt',2,.5),drop('basalt_staff',1,.008,true),drop('potion',1,.20)],
  'ruin-wolf':[drop('ash',2,.48),drop('ash_charm',1,.003,true),drop('potion',1,.20)],
  'ruin-boss':[drop('arkane_shard',3,.7),drop('arkane_blade',1,.005,true),drop('potion',1,.20)]
})
export function rollDrops(monster,rng=Math.random){return (DROP_TABLES[monster]||[]).filter(d=>rng()<d.probability).map(d=>({id:d.id,quantity:d.quantity}))}
export function dropRate(d){return new Intl.NumberFormat('fr-FR',{maximumFractionDigits:4}).format(d.probability*100)+' %'}
export const MONSTERS=Object.freeze({
 ...Object.fromEntries(Object.entries(EXPANSION_MOBS).map(([id,m])=>[id,{name:m.name,kind:id}])),
 slime:{name:'Mousselet',kind:'slime'},wolf:{name:'Louvebrume',kind:'wolf'},ancient:{name:'Mousselet Ancien',kind:'ancient'},king:{name:'Roi des Mousses',kind:'king'},'wolf-chief':{name:'Chef de meute des Louves',kind:'wolf-chief'},golem:{name:'Roclin',kind:'golem'},
 'forest-slime':{name:'Mousselet ancien',kind:'slime'},'forest-wolf':{name:'Louve des ronces',kind:'wolf'},'forest-golem':{name:'Gardien sylvestre',kind:'golem'},
 'ruin-golem':{name:'Sentinelle de basalte',kind:'golem'},'ruin-wolf':{name:'Spectre de cendre',kind:'wolf'},'ruin-boss':{name:'Colosse d’Arkane',kind:'golem'}
})
