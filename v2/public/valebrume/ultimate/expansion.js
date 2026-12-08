/* Valebrume expansion: seeded layouts, builds, biomes and local audio. */
(function expansion(root){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},int=(n,max=1e8)=>Number.isFinite(n)?clamp(Math.floor(n),0,max):0;
const firstCryptFloor=16,lastCryptFloor=30,firstGraveyardFloor=21;
const isForestFloor=f=>f>=1&&f<firstCryptFloor;
const isUndeadFloor=f=>f>=firstCryptFloor&&f<=lastCryptFloor;
const isGraveyardFloor=f=>f>=firstGraveyardFloor&&f<=lastCryptFloor;
const biome=f=>f<firstCryptFloor?0:f<=lastCryptFloor?1:f<=45?2:3;
const biomes=[
 {name:'Forêt des Malices',floor:['#35483b','#3e5341'],line:'#293d33',wall:'#1f3029',accent:'#8ab96d',light:'#b8e889',names:['Galerie moussue','Source des Blops','Jardin de sève']},
 {name:'Crypte des morts-vivants',floor:['#373845','#3e3d4c'],line:'#2e2e38',wall:'#242430',accent:'#8d76b0',light:'#c4a4ef',names:['Ossuaire','Cloître des ombres','Autel oublié']},
 {name:'Terres de Cendre',floor:['#44302d','#50362f'],line:'#302320',wall:'#241b1b',accent:'#c95f3a',light:'#ffb05d',names:['Forges englouties','Galerie du magma','Temple calciné']},
 {name:'Le Néant',floor:['#262c44','#30364e'],line:'#1d2439',wall:'#171a2c',accent:'#8378d2',light:'#b9b3ff',names:['Faille astrale','Observatoire brisé','Sanctuaire du vide']}
];
const regionName=f=>isGraveyardFloor(f)?'Cimetière maudit':biomes[biome(f)].name;
const musicZone=f=>isGraveyardFloor(f)?4:biome(f);
const slots=[[52,148],[112,148],[180,148],[248,148],[308,148],[52,205],[308,205],[52,260],[308,260],[52,315],[308,315],[112,318],[248,318],[180,265],[180,205],[112,260],[248,260]];
const cells=[[110,205],[250,205],[110,278],[250,278],[180,235],[78,236],[282,236],[180,295]];
const patterns=[[0,1],[2,3],[0,3],[1,2],[4,7],[5,6],[0,1,7],[2,3,4],[0,3,6],[1,2,5]];
const templates=Array.from({length:30},(_,i)=>({id:i,blocks:patterns[i%10].map((k,j)=>{const [x,y]=cells[k],w=[24,32,40][Math.floor(i/10)],h=j%2?32:24;return {x:x-w/2,y:y-h/2,w,h}})}));
function spawnRng(f,seed){return seeded((seed^Math.imul(f,1597334677)^0x7f4a7c15)>>>0)}
function layout(f,seed,previous=-1){let i=Math.floor(seeded((seed+Math.imul(f,2654435761))>>>0)()*templates.length);if(i===previous)i=(i+1)%templates.length;const b=biomes[biome(f)];return {...templates[i],blocks:templates[i].blocks.map(o=>({...o})),name:b.names[i%3]}}
const biomeEvents=[
 {name:'Source de rosée',desc:'Une source lumineuse traverse les ruines des Blops.',options:[{id:'drink',name:'Boire à la source',desc:'Soigne 30 % des PV max.',heal:.30},{id:'study',name:'Étudier les runes de la source',desc:'+15 XP de run.',xp:15}]},
 {name:'Reliquaire de la crypte',desc:'Un ancien serment est gravé sur le sarcophage.',options:[{id:'offer',name:'Offrir 12 % des PV max',desc:'+6 poussières de forge.',cost:.12,dust:6},{id:'seal',name:'Refermer le reliquaire',desc:'Soigne 12 % des PV max.',heal:.12}]},
 {name:'Enclume incandescente',desc:'La chaleur permet de refondre un fragment de métal.',options:[{id:'forge',name:'Payer 10 essences',desc:'+8 poussières de forge.',essence:10,dust:8},{id:'cool',name:'Prélever une pierre froide',desc:'+4 poussières de forge.',dust:4}]},
 {name:'Miroir du Néant',desc:'Un reflet de ton héros cherche à traverser le miroir.',options:[{id:'echo',name:'Abandonner 18 % des PV max',desc:'+8 poussières de forge.',cost:.18,dust:8},{id:'shatter',name:'Briser le miroir',desc:'+25 XP de run.',xp:25}]}
];
const sideDungeons={grove:{name:'Bosquet des racines',unlock:5,biome:1,waves:[['rose','orange','rose'],['ambre','orange','cyan']],boss:'Le Sylvain pétrifié',hp:210,damage:12,art:'sentinel',color:'ambre',trait:'rootHeart',kind:'armor',rarity:4},crypt:{name:'Ossuaire des serments',unlock:20,biome:20,waves:[['squelette','goule','spectre'],['revenant','goule','spectre']],boss:'Le Gardien des serments',hp:540,damage:21,art:'king',color:'violet',trait:'oathBlade',kind:'weapon',rarity:4},rift:{name:'Faille de l’éternité',unlock:60,biome:50,waves:[['hollow','shade','prism'],['prism','shade','hollow','prism']],boss:'L’Architecte du Vide',hp:2250,damage:43,art:'watcher',color:'cyan',trait:'eternity',kind:'armor',rarity:5}};
const potions={heal:{name:'Potion de vitalité',price:5,need:0,desc:'Récupère 30 % des PV max.'},fury:{name:'Élixir de fureur',price:8,need:5,desc:'+15 % dégâts directs pendant 8 s.'},ward:{name:'Élixir du rempart',price:10,need:10,desc:'1,2 s d’invulnérabilité.'}};
function brew(s,id){const d=potions[id],a=s.expansion;if(!d||a.brewed<d.need||a.dust<brewPrice(a,d)||a.potions[id]>=10)return false;a.dust-=brewPrice(a,d);a.brewed++;a.potions[id]++;return true}
const nightmareBosses={65:{name:'Le Geôlier des songes',theme:'#de96b4',hp:1650,damage:37,art:'sentinel',pattern:'night65'},70:{name:'L’Éclipse vivante',theme:'#d2a1ff',hp:1950,damage:42,art:'watcher',pattern:'night70'},75:{name:'Le Roi des cauchemars',theme:'#efad9d',hp:2350,damage:47,art:'nameless',pattern:'night75'}};
function waveSize(f){if(f<=30)return Math.min(9,2+Math.floor(f/2));if(f<=45)return Math.min(9,5+Math.floor((f-31)/3));if(f<=60)return Math.min(9,6+Math.floor((f-46)/3));return 9}
function lateGuardianHP(f){return Math.round(1600+Math.max(0,f-60)*30)}
function nightmareScale(f){return {hp:1.28+Math.min(.5,Math.max(0,f-61)*.025),damage:1.18+Math.min(.25,Math.max(0,f-61)*.012),speed:1.08}}
const quests=[
 {id:'lou',npc:'Lou',name:'Les traces de la brume',story:'Les Blops ont dérobé les balises du pont. Explore cinq salles pour retrouver leur trace.',goal:5,metric:s=>s.paragonV3.rooms,dust:8},
 {id:'borin',npc:'Borin',name:'Le métal des morts',story:'Les gardiens de la crypte portent un alliage oublié. Élimine six morts-vivants pour que je puisse le retrouver.',goal:6,metric:s=>['squelette','goule','spectre','revenant'].reduce((n,k)=>n+(s.expansion.codex[k]?.kills||0),0),dust:14},
 {id:'lucine',npc:'Lucine',name:'Le feu sous les runes',story:'Les runes chauffent à l’approche des créatures de cendre. Vaincs huit de ces créatures pour comprendre ce phénomène.',goal:8,metric:s=>['cinder','demon','flare'].reduce((n,k)=>n+(s.expansion.codex[k]?.kills||0),0),dust:20,seals:1},
 {id:'magicarpe',npc:'Magicarpe',name:'L’autre rive du rêve',story:'Au-delà du Sans-Nom, un royaume de cauchemars t’attend. Vaincs le Geôlier des songes en mode Cauchemar.',goal:1,metric:s=>s.expansion.nightmareCleared>=65?1:0,dust:30,seals:2}
];
function questState(raw){const done=[];for(const q of quests){if(Array.isArray(raw?.done)&&raw.done.includes(q.id))done.push(q.id);else break}const next=quests[done.length],active=next&&raw?.active===next.id?next.id:null;return {done,active,baseline:active?int(raw.baseline):0}}
function questProgress(s,q){const v=s.expansion.quests;return Math.max(0,Math.min(q.goal,q.metric(s)-(v.active===q.id?v.baseline:0)))}
function acceptQuest(s,id){const v=s.expansion.quests,q=quests[v.done.length];if(!q||q.id!==id||v.active)return false;v.active=id;v.baseline=id==='magicarpe'?0:q.metric(s);return true}
function claimQuest(s,id){const v=s.expansion.quests,q=quests[v.done.length];if(!q||v.active!==id||q.id!==id||questProgress(s,q)<q.goal)return false;v.done.push(id);v.active=null;v.baseline=0;s.expansion.dust+=q.dust;s.blops.seals+=q.seals||0;return true}
const eliteAffixes={swift:{name:'Véloces',desc:'+18 % vitesse',speed:1.18,hp:1,damage:1,tone:'#a5d7e4'},bulwark:{name:'Cuirassés',desc:'+15 % PV',speed:1,hp:1.15,damage:1,tone:'#d9bb8a'},wrath:{name:'Déchaînés',desc:'+12 % dégâts',speed:1,hp:1,damage:1.12,tone:'#eb9c88'}};
function eliteAffix(f,seed){if(f<6)return null;const keys=Object.keys(eliteAffixes);return keys[Math.floor(spawnRng(f,Math.imul((seed^0x536a91ef)>>>0,2654435761)>>>0)()*keys.length)]}
const routes=[{id:'combat',name:'⚔ Combat',desc:'Rencontre standard'},{id:'elite',name:'♛ Élite',desc:'Ennemis plus puissants'},{id:'rest',name:'♥ Repos',desc:'Récupère 22 % des PV · pas de gain fictif'},{id:'treasure',name:'◆ Trésor',desc:'Poussières de forge'},{id:'event',name:'? Événement',desc:'Pacte : risque ou répit'}];
const secrets={sentinel:{name:'La Sentinelle Colon Beau oubliée',theme:'#70a9d8',color:'ambre',trait:'forgottenGuard',kind:'armor',base:145,scale:15,damage:14},oracle:{name:'L’Oracle des cendres',theme:'#d6a0d8',color:'violet',trait:'oracleEdge',kind:'weapon',base:230,scale:19,damage:20}};
const curses={frailty:{name:'Marque de fragilité',desc:'+20 % de dégâts subis pendant les 3 prochaines salles de combat.',hurt:1.2,heal:1},thirst:{name:'Soif des ombres',desc:'−30 % de soins reçus jusqu’à la fin des 3 prochaines salles de combat, repos inclus.',hurt:1,heal:.7}};
const eventRerollCap=2;
const happenings=[
 {name:'La cloche fendue',desc:'Une voix derrière la pierre te propose de racheter une décision.',choices:[
  {id:'trade',name:'Offrir 6 essences',desc:'+1 relance',spend:6,rerolls:1},
  {id:'listen',name:'Écouter la cloche',desc:'+12 % PV maximum en soins',heal:.12}
 ]},
 {name:'Le reliquaire qui respire',desc:'Des essences dansent sous le couvercle. Pour l’ouvrir, il faut lui donner un peu de toi.',choices:[
  {id:'blood',name:'Ouvrir le reliquaire',desc:'−15 % des PV max · +10 essences',cost:.15,essence:10},
  {id:'seal',name:'Sceller le reliquaire',desc:'+15 points de maîtrise',mastery:15}
 ]},
 {name:'L’encre des nuits sans lune',desc:'Un parchemin tremble sur un lutrin. Son auteur promet un savoir qu’il n’a pas su maîtriser.',choices:[
  {id:'read',name:'Lire jusqu’au bout',desc:'+22 XP · malédiction pendant 3 combats',xp:22,curse:true},
  {id:'burn',name:'Brûler la page',desc:'+8 % PV maximum en soins',heal:.08}
 ]}
];
function happening(floor,seed){
 const rng=spawnRng(floor,(seed^0x2f436e17)>>>0);
 return happenings[Math.floor(rng()*happenings.length)];
}
function secretFor(f){return f<firstCryptFloor?'sentinel':'oracle'}
function curseFor(f,seed){return ((seed>>>0)^f)&1?'frailty':'thirst'}
const pets={mousse:{name:'Mousselet',desc:'PV récupérés après une salle',stat:'heal',color:'#9cc479',unlock:1,base:1,step:1,skill:'Sève protectrice · soin de 5 % des PV max.'},braise:{name:'Braise miniature',desc:'Dégâts de base',stat:'damage',color:'#f5aa65',unlock:12,base:.02,step:.01,skill:'Étincelle · brûlure de 12 % des dégâts de base par seconde pendant 3 s.'},astre:{name:'Lueur astrale',desc:'Vitesse de déplacement',stat:'speed',color:'#c6b3f5',unlock:30,base:.02,step:.01,skill:'Voile astral · 0,7 s d’invulnérabilité.'}};
const petLevels=[0,5,15,35,70];
function petRank(xp){return petLevels.filter(n=>xp>=n).length}
function petState(raw){const xp=Object.fromEntries(Object.keys(pets).map(k=>[k,int(raw?.xp?.[k],70)]));return {xp,active:Object.hasOwn(pets,raw?.active)?raw.active:null}}
function petBonus(s){const id=s?.active,d=pets[id];if(!d)return {};return {[d.stat]:d.base+(petRank(s.xp[id])-1)*d.step}}
function petAdvance(s){if(!pets[s.active])return false;const old=petRank(s.xp[s.active]);s.xp[s.active]=Math.min(70,s.xp[s.active]+1);return petRank(s.xp[s.active])>old}
const contracts=[
{id:'blops',name:'Nettoyage du bosquet',species:['rose','orange','ambre','cyan','bleu'],goal:12,unlock:0,dust:10},
{id:'undead',name:'Les os du silence',species:['squelette','goule','spectre','revenant'],goal:15,unlock:15,dust:16},
{id:'cinder',name:'Chasse aux braises',species:['cinder','demon','flare'],goal:18,unlock:30,dust:22},
{id:'void',name:'Fragments du Néant',species:['hollow','shade','prism'],goal:20,unlock:45,dust:30},
{id:'secret',name:'Les gardiens cachés',species:['sentinel','oracle'],goal:2,unlock:5,dust:15,seals:1},
{id:'night',name:'Éveil du cauchemar',species:['night65','night70','night75'],goal:3,unlock:60,dust:35,seals:2}];
const professions={forge:{name:'Forge',counter:'crafted',need:5,choices:{frugal:{name:'Économie de matière',desc:'Ancienne spécialisation de fabrication.'},salvage:{name:'Récupération',desc:'+1 poussière au recyclage.'}}},alchemy:{name:'Alchimie',counter:'brewed',need:5,choices:{efficient:{name:'Distillation',desc:'−1 poussière par potion.'},quick:{name:'Réactivité',desc:'Recharge commune des potions : 15 s.'}}},enchant:{name:'Enchantement',counter:'enchanted',need:5,choices:{cheap:{name:'Canalisation',desc:'−10 % du coût en essences.'},precise:{name:'Précision',desc:'+5 points de réussite, maximum 100 %.'}}}};
function professionState(raw){return Object.fromEntries(Object.entries(professions).map(([k,d])=>[k,Object.hasOwn(d.choices,raw?.[k])?raw[k]:null]))}
function chooseProfession(s,k,id){const d=professions[k],a=s.expansion;if(!d||!Object.hasOwn(d.choices,id)||a.professions[k]||a[d.counter]<d.need)return false;a.professions[k]=id;return true}
function brewPrice(a,d){return d.price-(a.professions?.alchemy==='efficient'?1:0)}
function recycleValue(a,e){return 3+e.rarity*3+e.enchant+(a.professions?.forge==='salvage'?1:0)}
function contractTotal(a,d){return d.species.reduce((n,k)=>n+(a.codex[k]?.kills||0),0)}
function contractState(raw){return {done:Array.isArray(raw?.done)?[...new Set(raw.done.filter(k=>contracts.some(d=>d.id===k)))]:[],active:contracts.some(d=>d.id===raw?.active)&&!raw?.done?.includes?.(raw.active)?raw.active:null,baseline:int(raw?.baseline)}}
function contractProgress(a,d){return a.contracts.active===d.id?Math.min(d.goal,Math.max(0,contractTotal(a,d)-a.contracts.baseline)):0}
function acceptContract(s,id){const a=s.expansion,d=contracts.find(d=>d.id===id);if(!d||a.contracts.active||a.contracts.done.includes(id)||a.lifetimeCleared<d.unlock)return false;a.contracts.active=id;a.contracts.baseline=contractTotal(a,d);return true}
function claimContract(s,id){const a=s.expansion,d=contracts.find(d=>d.id===id);if(!d||a.contracts.active!==id||a.contracts.done.includes(id)||contractProgress(a,d)<d.goal)return false;a.contracts.done.push(id);a.contracts.active=null;a.contracts.baseline=0;a.dust+=d.dust;s.blops.seals+=d.seals||0;return true}
const codexMilestones=[1,10,25],codexRewards=[2,5,10];
const codex={rose:'Blop Rose',orange:'Blop Orange',ambre:'Blop Ambre',cyan:'Blop Cyan',bleu:'Blop Bleu',violet:'Blop Violet',rouge:'Roi Blop Rouge',vert:'Blop Vert',squelette:'Squelette',goule:'Goule',spectre:'Spectre',revenant:'Revenant',jole:'Joé',noan:'Noan',jonathan:'Jonathan',gwer:'Gwerotaur',cinder:'Golem de braise',demon:'Diablotin',flare:'Feu follet de cendre',hollow:'Sentinelle du vide',shade:'Ombre fracturée',prism:'Prisme astral',sentinel:'La Sentinelle Colon Beau oubliée',oracle:'Oracle des cendres',boss35:'Titan de Cendre',boss40:'Mère des Flammes',boss45:'Roi des Cendres',boss50:'Veilleur Astral',boss55:'Dévoreur du Vide',boss60:'Le Sans-Nom',guardian:'Gardien du Seuil',night65:'Geôlier des songes',night70:'Éclipse vivante',night75:'Roi des cauchemars',grove:'Sylvain pétrifié',crypt:'Gardien des serments',rift:'Architecte du Vide'};
// Modest affinities affect only the matching status, never ordinary strikes.
const affinities={goule:{burn:1.15},spectre:{poison:.8},revenant:{burn:1.15},cinder:{burn:.8,frost:1.2},demon:{burn:.8,frost:1.2},flare:{burn:.8,frost:1.2},hollow:{poison:.8},shade:{burn:1.15},prism:{frost:.8,poison:1.15}};
const elementNames={burn:'Brûlure',poison:'Poison',frost:'Ralentissement'};
function affinity(e,element,f){return affinities[codexKey(e,f)]?.[element]||1}
function affinityText(id){return Object.entries(affinities[id]||{}).map(([k,v])=>elementNames[k]+' '+(v>1?'+':'−')+Math.round(Math.abs(v-1)*100)+' %'+(k==='frost'?' durée':' dégâts')).join(' · ')}
function codexKey(e,f){if(!e||e.dummy||e.summoned||e.jonathanSummon)return null;const k=e.nightmarePattern||e.secret||e.twin||(e.jonathan?'jonathan':e.gwer?'gwer':null)||e.blop||e.undead||e.expansionKind||(e.type==='boss'?(Object.hasOwn(codex,'boss'+f)?'boss'+f:'guardian'):null);return Object.hasOwn(codex,k)?k:null}
function codexState(raw){return Object.fromEntries(Object.keys(codex).filter(k=>raw?.[k]&&typeof raw[k]==='object').map(k=>{const n=int(raw[k].kills),claimed=Math.min(int(raw[k].claimed,3),codexMilestones.filter(v=>n>=v).length);return [k,{kills:n,claimed}]}))}
function codexAdd(s,k,n=1){if(!Object.hasOwn(codex,k)||!Number.isSafeInteger(n)||n<=0)return;const v=s[k]||(s[k]={kills:0,claimed:0});v.kills=Math.min(1e8,v.kills+n)}
function codexKill(s,e,f){const k=codexKey(e,f);if(k)codexAdd(s,k);return k}
function receiptKills(raw){return Object.fromEntries(Object.keys(codex).filter(k=>Number.isSafeInteger(raw?.[k])&&raw[k]>0).map(k=>[k,int(raw[k],100000)]))}
function claimCodex(s,k){const v=s.codex[k];if(!v||v.claimed>=3||v.kills<codexMilestones[v.claimed])return 0;const n=codexRewards[v.claimed++];s.dust+=n;return n}
function activeCurse(run){return run?.curse?.remaining>0?curses[run.curse.id]||null:null}
function routeOptions(next,seed,flags={}){const r=seeded((seed+Math.imul(next,2654435761))>>>0),pool=routes.slice(1),a=pool.splice(Math.floor(r()*pool.length),1)[0],b=pool.splice(Math.floor(r()*pool.length),1)[0],out=[routes[0],a,b].map(v=>v.id==='elite'&&flags.solo&&eliteAffix(next,seed)?{...v,name:'♛ Élite · '+eliteAffixes[eliteAffix(next,seed)].name,desc:eliteAffixes[eliteAffix(next,seed)].desc+' en plus du bonus élite'+(next>=16&&!flags.challenge?' · Champion':'')}:v.id==='event'&&flags.solo&&spawnRng(next,seed)()<.5?{id:'biome-event',name:'✧ '+biomeEvents[biome(next)].name,desc:'Rencontre propre à ce biome · choix facultatif'}:v);if(flags.solo&&next>=3&&!flags.pactSeen&&r()<.20)out.push({id:'pact',name:'☽ Sanctuaire interdit',desc:'Pacte facultatif · 8 poussières après 3 combats'});if(flags.solo&&next>=6&&!flags.secretSeen&&(next===6&&!flags.challenge||r()<.12)){const variant=secretFor(next);out.push({id:'secret',variant,name:variant==='sentinel'?'Chambre de l’Oubliée':'✧ Passage dissimulé',desc:variant==='sentinel'?'Défi facultatif · essences bleues et trésors oubliés':'Gardien secret · maîtrise du Codex'})}if(flags.solo&&!flags.challenge&&root.VBCamille?.offer(next,seed,flags.lastCamilleFloor))out.push({id:'camille',name:'Chez Camille',desc:'Préparations et récupération · salle sûre'});return out}
const power=(id,name,icon,desc,mods,requires)=>({id,name,icon,desc,mods,requires});
const powers=[
power('ember','Braises voraces','✹','Brûlure : 8 % des dégâts de base par seconde.',{burn:.08}),
power('inferno','Fournaise','♨','+12 % dégâts.',{damage:.12}),
power('combust','Combustion','✷','Les ennemis vaincus explosent (18 % des dégâts).',{explode:.18}),
power('flameheart','Cœur ardent','♦','+8 points de critique.',{crit:.08}),
power('meteor','Météore','☄','+25 % dégâts de compétence active.',{active:.25}),
power('rime','Morsure blanche','❄','Ralentit les ennemis touchés 2 s.',{slow:2}),
power('shatter','Fracture du givre','◇','+18 % dégâts contre les ennemis ralentis.',{frozen:.18}),
power('icearmor','Armure de givre','⬡','+2 armure.',{armor:2}),
power('iceveil','Voile de glace','◈','−12 % dégâts reçus.',{reduce:.12}),
power('winter','Hiver éternel','✧','+0,8 s durée des altérations.',{duration:.8}),
power('surge','Surtension','ϟ','+14 % cadence.',{haste:.14}),
power('chain','Chaîne d’éclairs','↯','Frappe une cible proche à 22 % des dégâts.',{chain:.22}),
power('velocity','Flèche vive','➶','+20 % vitesse des projectiles.',{projectile:.2}),
power('blink','Pas fulgurant','➤','−12 % recharge d’esquive.',{dodge:.12}),
power('stormeye','Œil de l’orage','◎','+6 points de critique.',{crit:.06}),
power('fang','Crocs de sang','♠','+3 % vol de vie.',{steal:.03}),
power('bloodwell','Source rouge','♥','+18 % soins reçus.',{heal:.18}),
power('harvest','Moisson de vie','✚','+1 PV par ennemi vaincu.',{killHeal:1}),
power('desperate','Dernier souffle','†','+20 % dégâts sous 40 % PV.',{low:.2}),
power('vessel','Vaisseau de vie','❤','+12 % PV maximum.',{hp:.12}),
power('venom','Venin latent','☠','Poison : 6 % des dégâts de base par seconde.',{poison:.06}),
power('corrosion','Corrosion','♧','+14 % dégâts contre les cibles empoisonnées.',{toxic:.14}),
power('spores','Spores funestes','✿','Les morts propagent le poison aux voisins.',{spread:.07}),
power('acid','Acide concentré','◉','+10 % dégâts.',{damage:.1}),
power('rot','Putréfaction','☽','+1,2 s durée des altérations.',{duration:1.2}),
power('granite','Peau de granit','▣','+3 armure.',{armor:3}),
power('colossus','Colosse','⬟','+15 % PV maximum.',{hp:.15}),
power('fortress','Forteresse','⛨','−10 % dégâts reçus.',{reduce:.1}),
power('crusher','Brise-roche','⚒','+15 % dégâts à moins de 65 px.',{close:.15}),
power('quake','Résonance','⊙','+25 % portée de la compétence active.',{radius:.25}),
power('polar','Tempête polaire','❅','Fusion : impact de givre en chaîne et dégâts amplifiés.',{chain:.3,slow:3,frozen:.25},['frost','split','pierce']),
power('wildfire','Phénix de cendre','✵','Fusion : brûlures et explosions renforcées.',{burn:.16,explode:.35},['ember','combust','inferno']),
power('venomstorm','Orage toxique','☣','Fusion : poison +10 % des dégâts de base par seconde, chaîne +20 %.',{poison:.10,chain:.20},['venom','corrosion','chain']),
power('bloodstone','Cœur de pierre','◆','Fusion : +15 % PV max, +4 % vol de vie, +2 armure.',{hp:.15,steal:.04,armor:2},['fang','vessel','granite']),
power('frostfire','Flamme gelée','✺','Fusion : +10 % brûlure, ralentissement 2 s et +15 % dégâts sur cible ralentie.',{burn:.10,slow:2,frozen:.15},['ember','rime','shatter'])
];
function powerCap(p){return p.levels?.length|| (p.requires?1:5)}
function rankWeight(rank){return Math.min(2,Math.max(0,rank))+Math.max(0,Math.min(5,rank)-2)*.5}
const synergies=[{id:'kindle',name:'Brasier concentré',requires:['ember','inferno'],desc:'+6 % dégâts directs',mods:{damage:.06}},{id:'winterguard',name:'Rempart hivernal',requires:['icearmor','iceveil'],desc:'+1 armure et −4 % dégâts reçus',mods:{armor:1,reduce:.04}},{id:'bloodrush',name:'Pulsation rouge',requires:['fang','surge'],desc:'+5 % cadence et +1 % vol de vie',mods:{haste:.05,steal:.01}}];
function activeSynergies(run){return synergies.filter(s=>s.requires.every(k=>(run?.ranks?.[k]||0)>=3&&run?.powers?.has(k)))}
const evolutions=[
 {id:'infernalTrail',name:'Traînée infernale',requires:['ember','blink'],desc:'La roulade embrase les ennemis frôlés pendant 3 s. Brûlure à 12 % des dégâts de base par seconde.'},
 {id:'riposte',name:'Riposte du maître',requires:['blink','surge'],desc:'Après une esquive parfaite, la prochaine frappe réussie inflige +25 % de dégâts et rend 10 points de maîtrise.'},
 {id:'bloodCurse',name:'Chevalier maudit',requires:['fang','venom'],desc:'+2 points de vol de vie et +12 % de dégâts contre les ennemis empoisonnés.',mods:{steal:.02,toxic:.12}},
 {id:'royalGuard',name:'Gardien royal',requires:['fortress','granite'],desc:'+1 armure et −6 % de dégâts reçus.',mods:{armor:1,reduce:.06}},
 {id:'emberBerserk',name:'Berserker incandescent',requires:['ember','desperate'],desc:'+12 % de dégâts directs sous 40 % des PV.',mods:{low:.12}},
 {id:'goldenCadence',name:'Cadence du pilote',requires:['stormeye','surge'],desc:'+4 % de cadence et +2 points de critique.',mods:{haste:.04,crit:.02}}
];
function evolutionState(run){
 return evolutions.map(e=>{
  const progress=e.requires.map(id=>({id,rank:run?.powers?.has(id)?run.ranks?.[id]||0:0,cap:powerCap(powers.find(p=>p.id===id))}));
  return {...e,progress,active:progress.every(p=>p.rank>=p.cap)};
 });
}
function evolves(run,id){
 const e=evolutions.find(v=>v.id===id);
 return !!e&&e.requires.every(k=>run?.powers?.has(k)&&(run.ranks?.[k]||0)>=powerCap(powers.find(p=>p.id===k)));
}
function mods(run){const out={};for(const p of powers){const r=rankWeight(Math.min(powerCap(p),run?.ranks?.[p.id]||0));if(r)for(const [k,v] of Object.entries(p.mods))out[k]=(out[k]||0)+v*r}for(const s of activeSynergies(run))for(const [k,v] of Object.entries(s.mods))out[k]=(out[k]||0)+v;for(const e of evolutions)if(e.mods&&evolves(run,e.id))for(const [k,v] of Object.entries(e.mods))out[k]=(out[k]||0)+v;return out}
const powerSchools=[{name:'Braise',tone:'#efad70'},{name:'Givre',tone:'#9edbe6'},{name:'Tempête',tone:'#c7b7ef'},{name:'Vitalité',tone:'#a8d399'},{name:'Venin',tone:'#adc479'},{name:'Bastion',tone:'#dbc398'}];
const schools=[['ember','inferno','combust','flameheart','meteor','wildfire','frostfire'],['frost','rime','shatter','icearmor','iceveil','winter','polar'],['ricochet','split','pierce','surge','chain','velocity','blink','stormeye','polar'],['fang','bloodwell','harvest','desperate','vessel','heal','bloodstone'],['venom','corrosion','spores','acid','rot','venomstorm'],['granite','colossus','fortress','crusher','quake','shield','shock']];
const ultimatePaths={warrior:{name:'Avatar de granit',requires:['granite','fortress','crusher'],stat:'reduce',value:.10,tone:'#e9c27e',desc:'+10 points de pourcentage de réduction des dégâts reçus'},archer:{name:'Chasseur astral',requires:['surge','velocity','stormeye'],stat:'haste',value:.12,tone:'#b5e7cc',desc:'+12 % cadence'},mage:{name:'Archimage des éléments',requires:['ember','rime','acid'],stat:'damage',value:.10,tone:'#c7a8ef',desc:'+10 % dégâts directs'}};
function ultimateEvolution(run,role){const path=ultimatePaths[role];if(!path)return {tier:1,mult:1,score:0};const score=path.requires.reduce((n,k)=>n+(run?.powers?.has(k)?Math.max(0,Math.min(5,run.ranks?.[k]||0)):0),0),tier=score>=10?3:score>=6?2:1;return {...path,score,tier,mult:tier===3?1.25:tier===2?1.15:1}}
function awakenedMods(run,role,clock){const p=ultimatePaths[role];return p&&run?.awakenedRole===role&&clock<(run.awakenedUntil||0)?{[p.stat]:p.value}:{}}
function powerSchool(id){const i=schools.findIndex(s=>s.includes(id));return i>=0?powerSchools[i]:{name:'Combat',tone:'#e0d4b8'}}
function offers(all,run,rng=Math.random){const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};const eligible=all.filter(p=>(run.ranks[p.id]||0)<powerCap(p)&&(!p.requires||p.requires.every(k=>run.powers.has(k))));const fusion=shuffle(eligible.filter(p=>p.requires)),ordinary=shuffle(eligible.filter(p=>!p.requires));const activeSchools=schools.filter(s=>s.some(id=>run.powers.has(id)));const affinity=ordinary.filter(p=>activeSchools.some(s=>s.includes(p.id))&&!run.powers.has(p.id));const ranks=ordinary.filter(p=>run.powers.has(p.id));const out=[];const add=p=>{if(p&&!out.includes(p)&&out.length<3)out.push(p)};add(fusion[0]);add(affinity[0]);if(ranks.length&&rng()<.35)add(ranks[0]);for(const p of [...ordinary,...fusion])add(p);return out}
const achievements=[{id:'first',name:'Premier pas',desc:'Conquérir 1 salle de combat',goal:1,metric:s=>s.paragonV3.rooms,dust:3},{id:'veteran',name:'Vétéran de Saint Cyr',desc:'Conquérir 35 salles de combat',goal:35,metric:s=>s.paragonV3.rooms,dust:15},{id:'explorer',name:'Explorateur des profondeurs',desc:'Vaincre le palier 15',goal:15,metric:s=>Math.max(s.expansion.cleared,s.expansion.lifetimeCleared||0),dust:12},{id:'crypt',name:'Fléau de la crypte',desc:'Vaincre le palier 30',goal:30,metric:s=>Math.max(s.expansion.cleared,s.expansion.lifetimeCleared||0),dust:20,seals:1},{id:'void',name:'Au-delà du Néant',desc:'Vaincre le palier 60',goal:60,metric:s=>Math.max(s.expansion.cleared,s.expansion.lifetimeCleared||0),dust:40,seals:2},{id:'scholar',name:'Naturaliste',desc:'Découvrir 15 espèces dans le codex',goal:15,metric:s=>Object.keys(s.expansion.codex).length,dust:12},{id:'relics',name:'Chasseur de secrets',desc:'Vaincre les deux gardiens secrets',goal:2,metric:s=>s.expansion.secrets.length,dust:18,seals:1},{id:'companion',name:'Lien indéfectible',desc:'Amener un familier au rang 5',goal:70,metric:s=>Math.max(0,...Object.values(s.expansion.pets.xp)),dust:15},{id:'rebirth',name:'Nouvelle vie',desc:'Se réincarner une fois',goal:1,metric:s=>s.expansion.prestige,dust:10},{id:'master',name:'Maître des runes',desc:'Acquérir 20 points de Parangon',goal:20,metric:s=>root.VBParagon.earned(s.paragonV3),dust:25,seals:1}];
function achievementProgress(s,a){return Math.max(0,Math.min(a.goal,a.metric(s)||0))}
function claimAchievement(s,id){const a=achievements.find(v=>v.id===id);if(!a||s.expansion.achievements.includes(id)||achievementProgress(s,a)<a.goal)return false;s.expansion.achievements.push(id);s.expansion.dust+=a.dust;s.blops.seals+=a.seals||0;return true}
function normalize(raw){return {records:recordsState(raw?.records),starter:!!raw?.starter,cleared:int(raw?.cleared),lifetimeCleared:Math.max(int(raw?.cleared),int(raw?.lifetimeCleared)),prestige:int(raw?.prestige,10),dust:int(raw?.dust),crafted:int(raw?.crafted),enchanted:int(raw?.enchanted),professions:professionState(raw?.professions),contracts:contractState(raw?.contracts),brewed:int(raw?.brewed),potions:Object.fromEntries(Object.keys(potions).map(k=>[k,int(raw?.potions?.[k],10)])),sideWins:Array.isArray(raw?.sideWins)?[...new Set(raw.sideWins.filter(k=>Object.hasOwn(sideDungeons,k)))]:[],kills:int(raw?.kills),wins:int(raw?.wins),bestTime:int(raw?.bestTime),bosses:Array.isArray(raw?.bosses)?[...new Set(raw.bosses.filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,200):[],audio:raw?.audio!==false,nightmareCleared:int(raw?.nightmareCleared),quests:questState(raw?.quests),achievements:Array.isArray(raw?.achievements)?[...new Set(raw.achievements.filter(k=>achievements.some(a=>a.id===k)))]:[],pets:petState(raw?.pets),codex:codexState(raw?.codex),secrets:Array.isArray(raw?.secrets)?[...new Set(raw.secrets.filter(k=>Object.hasOwn(secrets,k)))]:[],history:Array.isArray(raw?.history)?raw.history.filter(v=>v&&Number.isSafeInteger(v.floor)&&v.floor>0).slice(-20).map(v=>({floor:int(v.floor),seconds:int(v.seconds),success:!!v.success,role:['archer','warrior','mage'].includes(v.role)?v.role:'archer',challenge:typeof v.challenge==='string'?v.challenge.slice(0,10):'',nightmare:!!v.nightmare,side:Object.hasOwn(sideDungeons,v.side)?v.side:null})):[],coopReceipts:Object.fromEntries(Object.entries(raw?.coopReceipts||{}).filter(([k,v])=>/^[a-f0-9-]{36}$/.test(k)&&v&&typeof v==='object').slice(-200).map(([k,v])=>[k,{earned:int(v.earned),loot:int(v.loot),secured:int(v.secured),rooms:int(v.rooms),kills:receiptKills(v.kills),bosses:Array.isArray(v.bosses)?v.bosses.filter(n=>Number.isSafeInteger(n)&&n>0).slice(0,200):[]}]))}}
function daily(date=new Date()){const id=date.toISOString().slice(0,10),seed=[...id].reduce((h,ch)=>(Math.imul(h,31)+ch.charCodeAt(0))>>>0,2166136261),rules=[{name:'Corps fragile',desc:'−20 % PV max au départ.',hp:.8},{name:'Lames émoussées',desc:'−15 % dégâts de base.',damage:.85},{name:'Pas entravés',desc:'−15 % vitesse de déplacement.',speed:.85}];return {id,seed,...rules[seed%3],goal:8}}
const recordModes=['normal','nightmare','grove','crypt','rift'],recordRoles=['warrior','archer','mage'];
function recordsState(raw){const out={};for(const role of recordRoles){out[role]={};for(const k of recordModes){const r=raw?.[role]?.[k];out[role][k]={runs:int(r?.runs),wins:int(r?.wins),depth:int(r?.depth),kills:int(r?.kills),rooms:int(r?.rooms),bestSeconds:int(r?.bestSeconds),bestDepth:int(r?.bestDepth),prizes:Array.isArray(r?.prizes)?[...new Set(r.prizes.filter(n=>[15,30,45,60,75].includes(n)))]:[]}}}return out}
function expeditionMode(run){return run.side|| (run.nightmare?'nightmare':'normal')}
function recordExpedition(s,run,depth,success,role,eligible){const result={dust:0,records:[],mode:expeditionMode(run)};if(!eligible||run.challenge||run.training||!recordRoles.includes(role)||!recordModes.includes(result.mode))return result;const r=s.records[role][result.mode],rooms=int(run.conquests),kills=int(run.kills),seconds=Math.max(1,Math.floor(run.seconds||0)),cleared=int(run.deepestCleared);
if(!run.torment){
 r.runs++;if(success)r.wins++;
 for(const [key,val,label] of [['depth',cleared,'Profondeur conquise'],['kills',kills,'Éliminations'],['rooms',rooms,'Salles conquises']])if(val>r[key]){r[key]=val;result.records.push(label)}
 if(success&&run.start===(result.mode==='nightmare'?61:1)&&cleared>0&&(cleared>r.bestDepth||cleared===r.bestDepth&&(!r.bestSeconds||seconds<r.bestSeconds))){r.bestDepth=cleared;r.bestSeconds=seconds;result.records.push('Temps du meilleur retour')}
}
if(success&&result.mode==='normal'&&cleared===depth&&[15,30,45,60].includes(depth)&&!r.prizes.includes(depth)){r.prizes.push(depth);result.dust=depth/3}
if(success&&result.mode==='nightmare'&&cleared===depth&&depth===75&&!r.prizes.includes(75)){r.prizes.push(75);result.dust=30}
s.dust+=result.dust;return result}
function recordRun(s,run,depth,success,role){s.history.push({floor:depth,seconds:Math.max(1,Math.floor(run.seconds||0)),success:!!success,role,challenge:run.challenge?.id||'',nightmare:!!run.nightmare,side:run.side||null});if(s.history.length>20)s.history.shift()}
const weapon=role=>role==='warrior'?'sword':role==='mage'?'staff':'bow';
const prestigeRules=Object.freeze({floor:30,essence:100,maxRank:10});
function canPrestige(s){return s.expansion.cleared>=prestigeRules.floor&&s.expansion.prestige<prestigeRules.maxRank&&s.essence>=prestigeRules.essence}
function prestige(s){if(!canPrestige(s))return false;s.essence-=prestigeRules.essence;s.expansion.prestige++;s.expansion.lifetimeCleared=Math.max(s.expansion.lifetimeCleared||0,s.expansion.cleared);s.expansion.cleared=0;s.expansion.bosses=[];return true}
function guestDelta(s,reward){if(!reward||typeof reward.id!=='string'||!/^[a-f0-9-]{36}$/.test(reward.id))return null;const earned=int(reward.earned),loot=int(reward.loot),secured=Math.min(loot,int(reward.secured)),rooms=int(reward.rooms),old=s.coopReceipts[reward.id]||{earned:0,loot:0,secured:0,rooms:0,kills:{},bosses:[]};if(earned<old.earned||loot<old.loot||secured<old.secured||rooms<(old.rooms||0))return null;const bosses=Array.isArray(reward.bosses)?[...new Set(reward.bosses.filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,200):[],fresh=bosses.filter(n=>!old.bosses.includes(n));const kills=receiptKills(reward.kills),prev=old.kills||{},newKills={...prev},deltaKills={};for(const [k,n] of Object.entries(kills)){if(n>(prev[k]||0)){deltaKills[k]=n-(prev[k]||0);newKills[k]=n}}const delta={earned:earned-old.earned,loot:loot-old.loot,secured:secured-old.secured,rooms:rooms-(old.rooms||0),bosses:fresh,kills:deltaKills};if(!delta.earned&&!delta.loot&&!delta.secured&&!delta.rooms&&!fresh.length&&!Object.keys(deltaKills).length)return null;s.coopReceipts[reward.id]={earned,loot,secured,rooms,kills:newKills,bosses:[...new Set([...old.bosses,...bosses])]};return delta}
function recycle(s,id){const e=s.blops.gear.find(e=>e.id===id);if(!e||e.legacy||e.locked||Object.values(s.blops.equipped).includes(id)||e.cards.length)return false;s.blops.gear=s.blops.gear.filter(v=>v!==e);s.expansion.dust+=recycleValue(s.expansion,e);return true}
const enemies={cinder:{name:'Golem de braise',type:'slime',hp:155,speed:30,r:17,damage:24,color:'#c85a38'},demon:{name:'Diablotin',type:'wolf',hp:110,speed:76,r:12,damage:22,color:'#e08c51'},flare:{name:'Feu follet de cendre',type:'wisp',hp:95,speed:40,r:11,damage:20,color:'#f0a76b'},hollow:{name:'Sentinelle du vide',type:'slime',hp:210,speed:36,r:17,damage:30,color:'#7979bb'},shade:{name:'Ombre fracturée',type:'wolf',hp:145,speed:70,r:13,damage:28,color:'#a997e6'},prism:{name:'Prisme astral',type:'wisp',hp:130,speed:42,r:12,damage:26,color:'#a1d0ef'}};
const bosses={35:['Titan de Cendre','#dc7950',660],40:['Mère des Flammes','#ee9754',790],45:['Roi des Cendres','#f4bd6d',950],50:['Veilleur Astral','#9990ef',1120],55:['Dévoreur du Vide','#8cc3e9',1320],60:['Le Sans-Nom','#c6a9ff',1600]};
const bossPatterns={grove:['tremor','cross','charge'],crypt:['fan','meteor','devour'],rift:['ring','cross','devour','fan'],night65:['charge','cross','devour'],night70:['ring','meteor','cross','fan'],night75:['devour','cross','ring','meteor','fan'],sentinel:['cross','tremor','charge'],oracle:['meteor','ring','fan'],
35:['tremor','cross','charge'],
40:['meteor','fan','ring'],
45:['charge','cross','meteor'],
50:['ring','cross','fan'],
55:['devour','charge','meteor'],
60:['cross','ring','devour','fan']
};
const bossAttacks={tremor:'Séisme',cross:'Croix de rupture',charge:'Percée',meteor:'Pluie de météores',fan:'Salve',ring:'Onde astrale',devour:'Gouffre'};
function bossStage(e){const ratio=e.hp/Math.max(1,e.max);return ratio<=.25?3:ratio<=.5?2:1}
function bossPlan(f,phase,e,focus,enraged){const order=bossPatterns[f];if(!order)return null;const id=order[(Math.max(1,phase)-1)%order.length],t=enraged?.95:1.35,angle=Math.atan2(focus.y-e.y,focus.x-e.x),cl=(v,a,b)=>clamp(v,a,b),zone=(x,y,radius)=>({x:cl(x,40,320),y:cl(y,135,375),radius}),line=(x,y,a,len,width)=>({kind:'line',x,y,tx:cl(x+Math.cos(a)*len,20,340),ty:cl(y+Math.sin(a)*len,110,400),width});
let q;if(id==='tremor')q={kind:'circle',...zone(e.x,e.y,enraged?83:68)};
else if(id==='cross')q={kind:'multi',zones:Array.from({length:4},(_,i)=>line(e.x,e.y,i*Math.PI/2+((phase%2)*Math.PI/4),320,enraged?16:12))};
else if(id==='charge')q={kind:'line',...line(e.x,e.y,angle,270,enraged?24:19)};
else if(id==='meteor')q={kind:'multi',zones:[zone(focus.x,focus.y,32),zone(focus.x+58,focus.y-35,25),zone(focus.x-58,focus.y+35,25)].map(z=>({...z,kind:'circle'}))};
else if(id==='fan')q={kind:'fan',x:e.x,y:e.y,angle,spread:enraged?4:3};
else if(id==='ring')q={kind:'annulus',x:e.x,y:e.y,inner:46,outer:enraged?132:115};
else q={kind:'multi',zones:[zone(focus.x,focus.y,42),zone(e.x,e.y,56)].map(z=>({...z,kind:'circle'}))};
if(bossStage(e)===3&&phase%3===0){q={kind:'multi',zones:[{kind:'annulus',x:e.x,y:e.y,inner:46,outer:100},{kind:'circle',...zone(focus.x,focus.y,25)}]};return {...q,id:'rupture',label:'Rupture finale',time:1.45,max:1.45}}return {...q,id,label:bossAttacks[id],time:t,max:t}}
function zoneHits(a,q,segmentDist){if(q.kind==='multi')return q.zones.some(z=>zoneHits(a,z,segmentDist));const d=Math.hypot(a.x-q.x,a.y-q.y),r=a.r||0;if(q.kind==='annulus')return d+r>q.inner&&d-r<q.outer;if(q.kind==='circle')return d<q.radius+r;if(q.kind==='line')return segmentDist(a,q)<q.width+r;return false}
// Decorative geometry is independent of collision geometry.
function drawFloor(g,f,room,clock,clear,staticOnly=false){const k=biome(f),b=biomes[k],r=seeded((f*6151+(room?.id||0)*137)>>>0),rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)},poly=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
g.save();rect(0,0,360,500,b.wall);rect(18,107,324,294,b.line);
for(let y=108;y<401;y+=20)for(let x=20;x<340;x+=24){const w=Math.min(24,340-x),h=Math.min(20,401-y);rect(x,y,w-1,h-1,b.floor[r()<.54?0:1]);rect(x+1,y+1,w-3,1,b.accent+'24');if(r()<.14){rect(x+5,y+9,7,1,b.line);rect(x+11,y+10,1,5,b.line)}}
for(let y=90;y<423;y+=22)for(const x of [0,340]){rect(x,y,20,20,b.line);rect(x+2,y+1,16,16,b.floor[1]);rect(x+3,y+1,14,2,b.accent+'50');rect(x+3,y+17,14,2,b.wall)}
for(const y of [86,402])for(let x=0;x<360;x+=24){rect(x,y,23,17,b.line);rect(x+1,y+1,22,12,b.floor[1]);rect(x+2,y+2,20,2,b.accent+'45')}
g.strokeStyle=b.accent+'50';g.lineWidth=1;for(const size of [51,58]){g.beginPath();g.arc(180,250,size,0,Math.PI*2);g.stroke()}for(let i=0;i<8;i++){const a=i*Math.PI/4,x=180+Math.cos(a)*63,y=250+Math.sin(a)*63;poly([[x,y-4],[x+3,y],[x,y+4],[x-3,y]],b.accent+'65')}
for(const o of room?.blocks||[]){rect(o.x+3,o.y+5,o.w,o.h,b.wall+'99');rect(o.x,o.y,o.w,o.h,b.line);rect(o.x+1,o.y+1,o.w-2,o.h-8,b.floor[1]);rect(o.x+2,o.y+2,o.w-4,2,b.accent+'90');rect(o.x+2,o.y+o.h-7,o.w-4,5,b.wall);if(k===0){for(let j=4;j<o.w-3;j+=6){rect(o.x+j,o.y+2,4,5,'#527a48');rect(o.x+j,o.y+2,2,2,'#9cc17d')}}else if(k===1){rect(o.x+o.w/2-2,o.y+5,4,o.h-12,'#8e80ab');rect(o.x+4,o.y+o.h/2-3,o.w-8,3,'#8e80ab')}else if(k===2){poly([[o.x+4,o.y+5],[o.x+o.w*.6,o.y+7],[o.x+o.w*.4,o.y+o.h-8],[o.x+o.w-5,o.y+o.h-10]],'#dc794a')}else{const x=o.x+o.w/2,y=o.y+o.h/2;poly([[x,y-10],[x+7,y],[x,y+7],[x-7,y]],'#887bd1');poly([[x,y-10],[x,y+7],[x-7,y]],'#b8b3ee')}}
g.restore();if(!staticOnly)drawLights(g,f,clock,clear)}
function drawLights(g,f,clock,clear){const b=biomes[biome(f)],rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};g.save();for(const [x,y] of [[35,130],[325,130],[35,378],[325,378]]){let rr=28+Math.sin(clock*4+x)*3;const grad=g.createRadialGradient(x,y,2,x,y,rr);grad.addColorStop(0,b.light+'65');grad.addColorStop(1,b.light+'00');rect(x-rr,y-rr,rr*2,rr*2,grad);rect(x-4,y-3,8,7,b.line);rect(x-2,y-9,4,8,b.light);rect(x-1,y-11+Math.sin(clock*6+x)*2,2,4,'#fff0c1')}
if(clear)rect(160,115,40,4,b.light);g.restore()}
function ambient(g,f,room,clock){const k=biome(f),b=biomes[k],r=seeded((f*8243+(room?.id||0)*379)>>>0),reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,t=reduced?0:clock;g.save();for(let i=0;i<18;i++){const x=28+r()*304,y=118+((r()*270-t*(k===2?13:5)+27000)%270+270)%270;const dx=Math.sin(t*.8+i)*5;if(room?.blocks?.some(o=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h))continue;g.globalAlpha=.16+.18*(1+Math.sin(t*2+i))/2;g.fillStyle=b.light;g.fillRect(Math.round(x+dx),Math.round(y),k===3?2:1,k===2?3:2)}g.restore()}
function decorDetails(g,f,room,clock){const kind=biome(f),r=seeded((f*6151+(room?.id||0)*137)>>>0);for(let i=0;i<42;i++){const x=Math.floor(26+r()*308),y=Math.floor(116+r()*280);if(room?.blocks?.some(o=>x>=o.x-5&&x<=o.x+o.w+5&&y>=o.y-5&&y<=o.y+o.h+5))continue;g.globalAlpha=.5;if(kind===0){g.fillStyle='#54744b';g.fillRect(x,y,7,3);g.fillRect(x+2,y-3,3,7);if(i%5===0){g.fillStyle='#b9da7f';g.fillRect(x+3,y-3,2,2)}}else if(kind===1){g.fillStyle='#75717c';g.fillRect(x,y,7,2);g.fillRect(x-1,y-1,2,4);g.fillRect(x+6,y-1,2,4);if(i%6===0){g.fillStyle='#a18ab7';g.fillRect(x,y-5,2,6)}}else if(kind===2){g.fillStyle='#763f32';g.fillRect(x,y,7,2);g.fillRect(x+6,y+1,5,1);if(i%3===0){g.fillStyle='#e87541';g.fillRect(x+2,y,4,1)}}else{g.fillStyle='#64658f';g.beginPath();g.moveTo(x,y-4);g.lineTo(x+3,y);g.lineTo(x,y+5);g.lineTo(x-3,y);g.closePath();g.fill();if(i%5===0){g.fillStyle='#b3b7f5';g.fillRect(x,y-2,1,3)}}}g.globalAlpha=1}
const indoorStations=[{id:'exit',name:'Sortie',x:180,y:380,symbol:'↓',color:'#e8d1a2'}];
function indoorFree(x,y){return x>=42&&x<=318&&y>=150&&y<=384}
function indoorNear(p){return indoorStations.filter(s=>Math.hypot(s.x-p.x,s.y-p.y)<=30).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]}
function drawInterior(g,clock){g.fillStyle='#201b1a';g.fillRect(0,0,360,500);g.fillStyle='#4b3529';g.fillRect(26,104,308,300);for(let y=130;y<400;y+=13){g.fillStyle=y%2?'#72513c':'#805b43';g.fillRect(28,y,304,12);for(let x=28+(y%3)*26;x<332;x+=57){g.fillStyle='#523c30';g.fillRect(x,y,1,12)}}g.fillStyle='#7d4e42';g.fillRect(136,150,88,225);g.strokeStyle='#c39862';g.strokeRect(140,154,80,217);g.fillStyle='#332624';g.fillRect(28,108,304,35);for(let x=42;x<330;x+=32){g.fillStyle='#a37c55';g.fillRect(x,108,3,30)}for(const s of indoorStations){g.fillStyle='#372821';g.fillRect(s.x-24,s.y-6,48,13);g.strokeStyle='#9b77503d';g.strokeRect(s.x-24,s.y-6,48,13)}}
const tone=(type,clock)=>root.VBGameAudio?.tone(type,clock);
root.VBExpansion={ultimatePaths,ultimateEvolution,awakenedMods,recordModes,expeditionMode,recordExpedition,affinities,affinity,affinityText,eliteAffixes,eliteAffix,synergies,activeSynergies,evolves,evolutionState,contracts,contractProgress,acceptContract,claimContract,professions,chooseProfession,brewPrice,recycleValue,sideDungeons,potions,brew,biomeEvents,nightmareBosses,waveSize,lateGuardianHP,nightmareScale,quests,questProgress,acceptQuest,claimQuest,achievements,achievementProgress,claimAchievement,pets,petLevels,petRank,petBonus,petAdvance,codex,codexMilestones,codexRewards,codexKill,codexAdd,claimCodex,secrets,curses,secretFor,curseFor,activeCurse,bossPatterns,bossStage,bossPlan,zoneHits,ambient,drawLights,decorDetails,indoorStations,indoorFree,indoorNear,drawInterior,biomes,biome,regionName,musicZone,isForestFloor,isUndeadFloor,isGraveyardFloor,templates,slots,layout,spawnRng,routes,routeOptions,happening,eventRerollCap,powers,mods,offers,powerCap,rankWeight,powerSchool,normalize,daily,recordRun,weapon,prestige,prestigeRules,canPrestige,recycle,guestDelta,enemies,bosses,drawFloor,tone};
})(globalThis);
