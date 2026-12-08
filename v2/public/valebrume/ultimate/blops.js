/* Royaume des Blops — local item catalogue and deterministic rules. */
(function(root){
'use strict';
const colors={
 rose:{name:'Rose',color:'#ef9d9c',row:0,type:'slime',hp:43,speed:48,r:11,damage:13},
 rouge:{name:'Rouge',color:'#e96768',row:1,type:'boss',hp:520,speed:22,r:25,damage:24},
 orange:{name:'Orange',color:'#f5a45f',row:2,type:'wolf',hp:52,speed:65,r:12,damage:16},
 ambre:{name:'Ambre',color:'#eed16c',row:3,type:'slime',hp:80,speed:34,r:14,damage:18},
 cyan:{name:'Cyan',color:'#70dce3',row:4,type:'wisp',hp:44,speed:38,r:11,damage:14},
 bleu:{name:'Bleu',color:'#789bfa',row:5,type:'wisp',hp:58,speed:40,r:12,damage:16},
 violet:{name:'Violet',color:'#b292e6',row:6,type:'boss',hp:245,speed:25,r:20,damage:18}
};
const weapons={sword:{name:'Épée',role:'warrior',range:44,period:.69,mult:1,style:'slash'},gloves:{name:'Gants de combat',role:'warrior',range:29,period:.40,mult:.65,style:'punch'},dagger:{name:'Dagues',role:'warrior',range:32,period:.43,mult:.72,style:'stab'},axe:{name:'Hache',role:'warrior',range:48,period:1.04,mult:1.4,style:'cleave'},spear:{name:'Lance',role:'warrior',range:76,period:.86,mult:1.12,style:'thrust'},bow:{name:'Arc',role:'archer',range:245,period:.72,mult:1,style:'arrow'},crossbow:{name:'Arbalète',role:'archer',range:225,period:1.06,mult:1.43,style:'bolt'},staff:{name:'Bâton',role:'mage',range:200,period:.95,mult:1,style:'orb'}};
const skills={sword:{name:'Séisme',short:'SÉISME',radius:83,cd:9,mult:2.4,limit:20},gloves:{name:'Coup de poing',short:'POING',radius:36,cd:6,mult:2,limit:1},dagger:{name:'Danse des lames',short:'DANSE',radius:48,cd:6,mult:3.1,limit:1,inv:.55},axe:{name:'Fendoir',short:'FENDOIR',radius:96,cd:9,mult:2.7,limit:20},spear:{name:'Empalement',short:'LANCE',radius:125,cd:9,mult:2.8,limit:3,line:true},bow:{name:'Salve',short:'SALVE',radius:190,cd:8,mult:1.75,limit:3},crossbow:{name:'Carreau du siège',short:'SIÈGE',radius:220,cd:10,mult:3.3,limit:2,line:true},staff:{name:'Nova',short:'NOVA',radius:115,cd:11,mult:2,limit:20}};

colors.vert = {name:'Vert',color:'#86bd72',row:0,type:'slime',hp:50,speed:45,r:11,damage:14};

const rarity = [
 {name:'Commun',color:'#c6c6bf',weight:6500,bonus:3,slots:1},
 {name:'Peu commun',color:'#9bd080',weight:2200,bonus:5,slots:1},
 {name:'Rare',color:'#83b5f9',weight:800,bonus:8,slots:2},
 {name:'Super rare',color:'#6bd4dc',weight:300,bonus:10,slots:2},
 {name:'Épique',color:'#bc92f2',weight:89,bonus:12,slots:2},
 {name:'Légendaire',color:'#f1c265',weight:100,bonus:17,slots:3},
 {name:'Mythique',color:'#f283a7',weight:10,bonus:24,slots:3},
 {name:'Abyssal',color:'#9c83ff',weight:1,bonus:32,slots:3},
];

// Each curve stores fractions for the exact value at each grade.
const curves = {
 critDamage:[.02,.04,.06,.08,.10,.12,.15,.20],
 haste:[.01,.02,.03,.04,.05,.06,.08,.10],
 hpPct:[.02,.03,.04,.05,.06,.08,.10,.12],
 speed:[.01,.02,.03,.04,.05,.06,.08,.10],
 equipmentDrop:[.02,.04,.06,.08,.10,.15,.20,.30],
 crit:[.005,.01,.015,.02,.025,.03,.04,.05],
 physicalResist:[.01,.02,.03,.04,.05,.06,.08,.10],
};
const piece = (id,name,kind,rate,attrait,icon,color) => ({id,name,kind,rate,attrait,icon,color});
const equipment = {
 rose:piece('rose-sword','Épée en mousse de Blop','sword',.004,'critDamage','🗡️','rose'),
 orange:piece('orange-gloves','Gants en gelée orange','gloves',.004,'haste','🥊','orange'),
 ambre:piece('ambre-armor','Armure d’Ambre Astruc','armor',.0035,'hpPct','🛡️','ambre'),
 cyan:piece('cyan-hat','Le Cyan-Hat','hat',.0035,'critDamage','🎩','cyan'),
 bleu:piece('bleu-boots','Bottes de gelée aquatique','boots',.004,'speed','🥾','bleu'),
 vert:piece('vert-gloves','Gants de chlorophylle','gloves',.004,'hpPct','🥊','vert'),
 violet:piece('violet-sword','Lame de la gelée maudite','sword',.003,'critDamage','⚔️','violet'),
 rouge:piece('rouge-crown','Couronne du roi Blop','hat',.005,'equipmentDrop','👑','rouge'),
 squelette:piece('bone-sword','Épée en os','sword',.004,'haste','🦴','ambre'),
 goule:piece('goule-gloves','Gants putréfiés','gloves',.004,'crit','🥊','vert'),
 spectre:piece('spectral-cape','Cape spectrale','cape',.0035,'equipmentDrop','🧥','cyan'),
 revenant:piece('revenant-armor','Armure du défunt','armor',.003,'physicalResist','🛡️','violet'),
};
const byId = new Map(Object.values(equipment).map(item=>[item.id,item]));
// Existing items keep their original definitions when an older save is loaded.
const legacyForgeGear={
 sword:{id:'hugo-bord-sword',name:'Épée du Bord de l’Eau',kind:'sword',color:'ambre',icon:'🗡️',rarity:1,attrait:'haste',ore:2,dust:10},
 armor:{id:'hugo-bord-armor',name:'Armure du Bord de l’Eau',kind:'armor',color:'bleu',icon:'🛡️',rarity:1,attrait:'physicalResist',ore:2,dust:12},
};
for(const recipe of Object.values(legacyForgeGear))byId.set(recipe.id,recipe);
const twinEquipment={
 jole:{id:'orangecoca-heirloom',name:'L’Héritage d’Orangecoca',kind:'gloves',color:'ambre',icon:'🥊',rate:.005,
  bonuses:{damagePct:.20,haste:.10,crit:.10},passive:'Fortune envolée',details:'Un avion tous les 5 coups réussis. Chaque critique a 30 % de chance de donner +5 % de puissance pendant 6 s, cumulable 3 fois.'},
 noan:{id:'demon-feast',name:'Le Festin du Roi Démon',kind:'amulet',color:'violet',icon:'📿',rate:.005,
  bonuses:{hpPct:.20,damagePct:.15,healingReceived:.25},passive:'Faim insatiable',details:'Sous 30 % de PV après un coup : récupère 18 % des PV max et gagne +30 % de dégâts pendant 7 s. Recharge : 60 s.'},
};
for(const item of Object.values(twinEquipment))byId.set(item.id,item);
const uniqueGrade={name:'Unique',color:'#f9cb6b',slots:2,bonus:0};
const grade = e => byId.get(e.templateId)?.passive ? uniqueGrade : rarity[e.rarity]||rarity[0];
const cardRate = .0005;
const card = (name,bonus) => ({name,bonus,rate:cardRate});
const cards = {
 rose:card('Sève rose',{blopDamage:.08}),
 orange:card('Frappe orange',{punchDamage:.08}),
 ambre:card('Carapace ambrée',{physicalResist:.06}),
 cyan:card('Précision cyan',{crit:.05}),
 bleu:card('Gelée aquatique',{fireResist:.08}),
 vert:card('Sève de chlorophylle',{healingReceived:.08}),
 violet:card('Cœur violet',{eliteDamage:.08}),
 rouge:card('Fureur royale',{bossDamage:.08}),
 squelette:card('Ossature',{undeadDamage:.08}),
 goule:card('Morsure putréfiée',{poisonDamage:.10}),
 spectre:card('Voile spectral',{darkResist:.08}),
 revenant:card('Cœur du revenant',{hpPct:.06}),
 jole:{name:'Joé — Le Pilote Fortuné',rate:.03,bonus:{rangedDamage:.12,essenceProc:.08},
  description:'Une fortune immense, des ambitions démesurées… et un compte bancaire entièrement contrôlé par Orangecoca.'},
 portier:{name:'Alexandre Portier — Le Pyromane fou',rate:.03,bonus:{fireResist:.08},description:'Un briquet, de la fumée et beaucoup trop de gaz.'},
 noan:{name:'Noan — Le Débiteur Affamé',rate:.03,bonus:{potionHeal:.25,potionDamage:.12},
  description:'Criblé de dettes, il affrontera même le plus puissant des guerriers pour financer le prochain repas de sa bien-aimée.'},
};
const accessorySlots = ['hat','boots','cape','amulet'];
const kinds = [...Object.keys(weapons),'armor',...accessorySlots];
const defaultWeapon = role=>role==='warrior'?'sword':role==='mage'?'staff':'bow';
const usable = (kind,role)=>kind==='armor'||accessorySlots.includes(kind)||weapons[kind]?.role===role;
function activeWeapon(s,role){
 return s.gear.find(e=>!e.legacy&&weapons[e.kind]?.role===role&&s.equipped[e.kind]===e.id)||null;
}
const floors=[
 null,
 ['rose','rose','rose'],
 ['rose','rose','rose','orange'],
 ['rose','orange','rose','orange'],
 ['rose','orange','ambre'],
 ['ambre','rose','orange'],
 ['ambre','cyan','rose'],
 ['ambre','cyan','orange','vert'],
 ['violet'],
 ['bleu','cyan','orange','vert'],
 ['bleu','ambre','cyan','vert'],
 ['ambre','bleu','vert'],
 ['ambre','cyan','orange'],
 ['ambre','vert','bleu','orange'],
 ['ambre','cyan','vert','bleu'],
 ['rouge']
];
const bossFloor = n=>root.VBChapterRoster?.bossFloor(n)??(n===8||n===15||n>15&&n%5===0);
const checkpoint = n=>root.VBChapterRoster?.checkpoint(n)??(bossFloor(n)||n===5||n===10);
function rollRarity(rng){
 const ticket = rng();
 let upper = 0;
 for(const [index,grade] of rarity.entries()){
  upper+=grade.weight;
  if(ticket<upper/10000)return index;
 }
 return rarity.length-1;
}
function equipmentRate(base,bonus,multiplier=1){
 return Math.min(1,base*(1+Math.max(0,Number(bonus)||0))*multiplier);
}
function rollEquipment(monster,rng,bonus,multiplier){
 if(!Object.hasOwn(equipment,monster))return null;
 const item=equipment[monster];
 if(rng()>=equipmentRate(item.rate,bonus,multiplier))return null;
 const grade=rollRarity(rng);
 return {templateId:item.id,kind:item.kind,color:item.color,rarity:grade,attraitStat:item.attrait,attrait:curves[item.attrait][grade]};
}
const royalSealRate=.01;
function cardForEnemy(enemy,floor){
 return (enemy.chapterKind==='portier'?'portier':null)||enemy.twin||enemy.blop||enemy.undead||(enemy.expansionKind||root.VBChapterRoster?.lava[enemy.chapterKind]?(floor<=45?'orange':'cyan'):null);
}
function rollKillLoot(enemy,floor,bonus=0,rng=Math.random,multiplier=1,equipmentMultiplier=1){
 if(!enemy||enemy.hp!==0||enemy.lootResolved||enemy.dummy||enemy.summoned||enemy.jonathanSummon||enemy.jonathan)return [];
 enemy.lootResolved=true;
 const species=enemy.twin||enemy.blop||enemy.undead;
 // Higher biomes keep the original orange/cyan card chances for expansions.
 const cardId=cardForEnemy(enemy,floor);
 const drops=[];
 if(Object.hasOwn(cards,cardId)&&rng()<Math.min(1,cards[cardId].rate*multiplier))drops.push({kind:'card',cardId});
 const unique=Object.hasOwn(twinEquipment,species)?twinEquipment[species]:null;
 const gear=unique
  ? (rng()<equipmentRate(unique.rate,bonus,multiplier*equipmentMultiplier)?{templateId:unique.id,kind:unique.kind,color:unique.color,rarity:5}:null)
  : rollEquipment(species,rng,bonus,multiplier*equipmentMultiplier);
 if(gear)drops.push(gear);
 if(species==='rouge'&&rng()<royalSealRate)drops.push({kind:'seal'});
 return drops;
}
function normalize(s){
 const inventoryCards=Object.fromEntries(Object.keys(cards).map(id=>[id,count(s?.cards?.[id])]));
 const gear=[],ids=new Set();
 for(const e of Array.isArray(s?.gear)?s.gear:[]){
  if(!e||typeof e.id!=='string'||e.id.length>80||ids.has(e.id))continue;
  ids.add(e.id);
  const template=byId.get(e.templateId);
  if(!template){
   // The old piece and its sockets stay in the bag, even if its rules no longer exist.
   gear.push({...e,legacy:true,kind:typeof e.kind==='string'?e.kind:'legacy',
    cards:Array.isArray(e.cards)?e.cards.slice():[],enchant:count(e.enchant)});
   continue;
  }
  if(!Number.isInteger(e.rarity)||!rarity[e.rarity])continue;
  if(!template.passive&&(!Number.isFinite(e.attrait)||e.attrait<=0||e.attrait>1))continue;
  gear.push({id:e.id,templateId:template.id,kind:template.kind,color:template.color,rarity:e.rarity,
   ...(e.locked===true?{locked:true}:{}),...(e.fresh===true?{fresh:true}:{}),
   ...(!template.passive&&{attraitStat:Object.hasOwn(curves,e.attraitStat)?e.attraitStat:template.attrait,attrait:e.attrait}),
   enchant:Math.min(15,count(e.enchant)),
   cards:(Array.isArray(e.cards)?e.cards:[]).filter(id=>Object.hasOwn(cards,id)).slice(0,grade(e).slots)});
 }
 const discoveredCards={};
 for(const id of Object.keys(cards)){
  if(s?.discoveredCards?.[id]===true||inventoryCards[id]>0||gear.some(item=>item.cards.includes(id)))discoveredCards[id]=true;
 }
 const state={cards:inventoryCards,discoveredCards,gear,seals:count(s?.seals),equipped:{},next:Math.max(1,Number.isSafeInteger(s?.next)?s.next:1)};
 for(const kind of kinds)state.equipped[kind]=gear.find(e=>!e.legacy&&e.id===s?.equipped?.[kind]&&e.kind===kind)?.id||null;
 for(const role of ['warrior','archer','mage']){
  const active=activeWeapon(state,role);
  for(const kind of Object.keys(weapons)){
   if(weapons[kind].role===role&&kind!==active?.kind)state.equipped[kind]=null;
  }
 }
 return state;
}
function count(value){return Math.max(0,Math.min(99999,Math.floor(Number(value)||0)))}
function makeLootGear(s,drop){
 let id;
 do{id='b'+s.next++}while(s.gear.some(e=>e.id===id));
 return {...drop,id,enchant:0,cards:[],fresh:true};
}
function collectKillLoot(s,enemy,floor,bonus,rng,multiplier,onEquipment,equipmentMultiplier=1){
 return rollKillLoot(enemy,floor,bonus,rng,multiplier,equipmentMultiplier).map(drop=>{
  if(drop.kind==='seal'){s.seals=count(s.seals+1);return drop}
  if(drop.kind==='card'){
   s.cards[drop.cardId]=count(s.cards[drop.cardId]+1);
   (s.discoveredCards||(s.discoveredCards={}))[drop.cardId]=true;
   return drop;
  }
  const item=makeLootGear(s,drop);
  if(onEquipment)onEquipment(item);
  else s.gear.push(item);
  return item;
 });
}
function equip(s,id){
 const e=s.gear.find(e=>e.id===id);
 if(!e||e.legacy)return false;
 const was=s.equipped[e.kind]===id;
 const weapon=weapons[e.kind];
 if(weapon)for(const kind of Object.keys(weapons)){
  if(weapons[kind].role===weapon.role)s.equipped[kind]=null;
 }
 s.equipped[e.kind]=was?null:id;
 return true;
}
function socket(s,id,cardId){
 const e=s.gear.find(e=>e.id===id);
 if(!e||e.legacy||!Object.hasOwn(cards,cardId)||!s.cards[cardId]||e.cards.length>=grade(e).slots)return false;
 e.cards.push(cardId);s.cards[cardId]--;return true;
}
function unsocket(s,id,index){
 const e=s.gear.find(e=>e.id===id);
 if(!e||!Number.isInteger(index)||index<0||index>=e.cards.length||!Object.hasOwn(cards,e.cards[index]))return false;
 const idOfCard=e.cards.splice(index,1)[0];s.cards[idOfCard]=count(s.cards[idOfCard]+1);return true;
}
function baseBonus(e){
 const tier=grade(e),rank=Math.min(15,count(e.enchant));
 if(weapons[e.kind])return {damage:tier.bonus+rank};
 if(e.kind==='armor')return {hp:tier.bonus*2+rank*2,armor:Math.floor(rank/3)};
 return {};
}
const statLabels={
 damage:'dégâts',hp:'PV',armor:'armure',crit:'points de chance de critique',critDamage:'% de dégâts critiques',
 haste:'% de cadence',speed:'% de déplacement',hpPct:'% de PV maximum',equipmentDrop:'% relatif de drop d’équipement',
 physicalResist:'% de résistance physique',fireResist:'% de résistance feu',darkResist:'% de résistance Ténèbres',
 healingReceived:'% de soins reçus',blopDamage:'% de dégâts contre les Blops',punchDamage:'% de dégâts de poing',
 eliteDamage:'% de dégâts contre les élites',bossDamage:'% de dégâts contre les boss',undeadDamage:'% de dégâts contre les morts-vivants',
 poisonDamage:'% de dégâts de poison',steal:'% de vol de vie',reduce:'% de réduction des dégâts',
 damagePct:'% de dégâts',rangedDamage:'% de dégâts à distance',essenceProc:'% de chance de gagner une essence par élimination',
 potionHeal:'% d’efficacité des potions de soin',potionDamage:'% de dégâts pendant 6 s après une potion de soin',
};
function stats(s,role){
 const out={...Object.fromEntries(Object.keys(statLabels).map(k=>[k,0])),heal:0,killHeal:0,skillCd:0,dodgeCd:0,set:null};
 const active=new Set();
 for(const e of s.gear){
  if(s.equipped[e.kind]!==e.id||!usable(e.kind,role))continue;
  active.add(e.templateId);
  for(const [k,n] of Object.entries(baseBonus(e)))out[k]+=n;
  for(const [k,n] of Object.entries(byId.get(e.templateId)?.bonuses||{}))out[k]+=n;
  if(Object.hasOwn(curves,e.attraitStat))out[e.attraitStat]+=e.attrait;
  for(const id of e.cards)for(const [k,n] of Object.entries(cards[id].bonus))out[k]+=n;
 }
 out.orangecoca=active.has(twinEquipment.jole.id);
 out.demonFeast=active.has(twinEquipment.noan.id);
 if(out.orangecoca&&out.demonFeast){out.set='Les Jumeaux de la Faillite';out.damagePct+=.12}
 out.crit=Math.min(.5,out.crit);
 return out;
}
function name(e){
 if(e.kind==='seal')return 'Sceau royal de sûreté';
 if(e.kind==='card')return cards[e.cardId].name;
 return (byId.get(e.templateId)?.name||(e.legacy&&typeof e.name==='string'?e.name:'Équipement ancien'))+(e.enchant?' +'+e.enchant:'');
}
function icon(e){return byId.get(e.templateId)?.icon||'✦'}
const number = new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
function bonusText(v){
 return Object.entries(v).filter(([k,n])=>n&&statLabels[k]).map(([k,n])=>{
  const value=['damage','hp','armor'].includes(k)?n:n*100;
  return '+'+number.format(value)+' '+statLabels[k];
 }).join(' · ');
}
function itemDetails(e){
 const item=byId.get(e.templateId);
 if(item?.passive)return bonusText(item.bonuses)+' · '+item.passive+' — '+item.details;
 return bonusText({[e.attraitStat]:e.attrait});
}
function gearInfo(e){return [bonusText(baseBonus(e)),itemDetails(e)].filter(Boolean).join(' · ')}
function itemInfo(e){
 const source=Object.entries(equipment).find(([,v])=>v.id===e.templateId)||
  Object.entries(twinEquipment).find(([,v])=>v.id===e.templateId);
 return {source:source?.[0]||null,template:byId.get(e.templateId),base:baseBonus(e),attrait:itemDetails(e)};
}

root.VBBlops={skills,weapons,usable,activeWeapon,defaultWeapon,colors,cards,rarity,equipment,twinEquipment,grade,curves,royalSealRate,cardForEnemy,
 accessorySlots,floors,bossFloor,checkpoint,equipmentRate,rollRarity,rollKillLoot,collectKillLoot,
 normalize,equip,socket,unsocket,stats,name,icon,bonusText,itemDetails,gearInfo,itemInfo};
})(globalThis);
