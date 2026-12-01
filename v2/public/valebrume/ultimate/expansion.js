/* Valebrume expansion: seeded layouts, builds, biomes and local audio. */
(function expansion(root){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},int=(n,max=1e8)=>Number.isFinite(n)?clamp(Math.floor(n),0,max):0;
const biome=f=>f<=15?0:f<=30?1:f<=45?2:3;
const biomes=[
 {name:'Royaume des Blops',floor:['#35483b','#3e5341'],line:'#293d33',wall:'#1f3029',accent:'#8ab96d',light:'#b8e889',names:['Galerie moussue','Source des Blops','Jardin de sève']},
 {name:'Crypte des morts-vivants',floor:['#373845','#3e3d4c'],line:'#2e2e38',wall:'#242430',accent:'#8d76b0',light:'#c4a4ef',names:['Ossuaire','Cloître des ombres','Autel oublié']},
 {name:'Terres de Cendre',floor:['#44302d','#50362f'],line:'#302320',wall:'#241b1b',accent:'#c95f3a',light:'#ffb05d',names:['Forges englouties','Galerie du magma','Temple calciné']},
 {name:'Le Néant',floor:['#262c44','#30364e'],line:'#1d2439',wall:'#171a2c',accent:'#8378d2',light:'#b9b3ff',names:['Faille astrale','Observatoire brisé','Sanctuaire du vide']}
];
const slots=[[52,148],[112,148],[180,148],[248,148],[308,148],[52,205],[308,205],[52,260],[308,260],[52,315],[308,315],[112,318],[248,318],[180,265],[180,205],[112,260],[248,260]];
const cells=[[110,205],[250,205],[110,278],[250,278],[180,235],[78,236],[282,236],[180,295]];
const patterns=[[0,1],[2,3],[0,3],[1,2],[4,7],[5,6],[0,1,7],[2,3,4],[0,3,6],[1,2,5]];
const templates=Array.from({length:30},(_,i)=>({id:i,blocks:patterns[i%10].map((k,j)=>{const [x,y]=cells[k],w=[24,32,40][Math.floor(i/10)],h=j%2?32:24;return {x:x-w/2,y:y-h/2,w,h}})}));
function layout(f,seed,previous=-1){let i=Math.floor(seeded((seed+Math.imul(f,2654435761))>>>0)()*templates.length);if(i===previous)i=(i+1)%templates.length;const b=biomes[biome(f)];return {...templates[i],blocks:templates[i].blocks.map(o=>({...o})),name:b.names[i%3]}}
const routes=[{id:'combat',name:'⚔ Combat',desc:'Rencontre standard'},{id:'elite',name:'♛ Élite',desc:'Ennemis plus puissants · coffre amélioré'},{id:'rest',name:'♥ Repos',desc:'Récupère 22 % des PV · pas de gain fictif'},{id:'treasure',name:'◆ Trésor',desc:'Un objet ou une carte · pas de gain fictif'},{id:'event',name:'? Événement',desc:'Pacte : risque ou répit'}];
const secrets={sentinel:{name:'La Sentinelle oubliée',theme:'#c5a06f',color:'ambre',trait:'forgottenGuard',kind:'armor',base:145,scale:15,damage:14},oracle:{name:'L’Oracle des cendres',theme:'#d6a0d8',color:'violet',trait:'oracleEdge',kind:'weapon',base:230,scale:19,damage:20}};
const curses={frailty:{name:'Marque de fragilité',desc:'+20 % de dégâts subis pendant les 3 prochaines salles de combat.',hurt:1.2,heal:1},thirst:{name:'Soif des ombres',desc:'−30 % de soins reçus jusqu’à la fin des 3 prochaines salles de combat, repos inclus.',hurt:1,heal:.7}};
function secretFor(f){return f<16?'sentinel':'oracle'}
function curseFor(f,seed){return ((seed>>>0)^f)&1?'frailty':'thirst'}
const pets={mousse:{name:'Mousselet',desc:'PV récupérés après une salle',stat:'heal',color:'#9cc479',unlock:1,base:1,step:1},braise:{name:'Braise miniature',desc:'Dégâts de base',stat:'damage',color:'#f5aa65',unlock:12,base:.02,step:.01},astre:{name:'Lueur astrale',desc:'Vitesse de déplacement',stat:'speed',color:'#c6b3f5',unlock:30,base:.02,step:.01}};
const petLevels=[0,5,15,35,70];
function petRank(xp){return petLevels.filter(n=>xp>=n).length}
function petState(raw){const xp=Object.fromEntries(Object.keys(pets).map(k=>[k,int(raw?.xp?.[k],70)]));return {xp,active:Object.hasOwn(pets,raw?.active)?raw.active:null}}
function petBonus(s){const id=s?.active,d=pets[id];if(!d)return {};return {[d.stat]:d.base+(petRank(s.xp[id])-1)*d.step}}
function petAdvance(s){if(!pets[s.active])return false;const old=petRank(s.xp[s.active]);s.xp[s.active]=Math.min(70,s.xp[s.active]+1);return petRank(s.xp[s.active])>old}
const codexMilestones=[1,10,25],codexRewards=[2,5,10];
const codex={rose:'Blop Rose',orange:'Blop Orange',ambre:'Blop Ambre',cyan:'Blop Cyan',bleu:'Blop Bleu',violet:'Blop Violet',rouge:'Roi Blop Rouge',vert:'Blop Vert',squelette:'Squelette',goule:'Goule',spectre:'Spectre',revenant:'Revenant',jole:'Jolé',noan:'Noan',jonathan:'Jonathan',cinder:'Golem de braise',demon:'Diablotin',flare:'Feu follet de cendre',hollow:'Sentinelle du vide',shade:'Ombre fracturée',prism:'Prisme astral',sentinel:'Sentinelle oubliée',oracle:'Oracle des cendres',boss35:'Titan de Cendre',boss40:'Mère des Flammes',boss45:'Roi des Cendres',boss50:'Veilleur Astral',boss55:'Dévoreur du Vide',boss60:'Le Sans-Nom',guardian:'Gardien du Seuil'};
function codexKey(e,f){if(!e||e.dummy||e.summoned||e.jonathanSummon)return null;const k=e.secret||e.twin||(e.jonathan?'jonathan':null)||e.blop||e.undead||e.expansionKind||(e.type==='boss'?(Object.hasOwn(codex,'boss'+f)?'boss'+f:'guardian'):null);return Object.hasOwn(codex,k)?k:null}
function codexState(raw){return Object.fromEntries(Object.keys(codex).filter(k=>raw?.[k]&&typeof raw[k]==='object').map(k=>{const n=int(raw[k].kills),claimed=Math.min(int(raw[k].claimed,3),codexMilestones.filter(v=>n>=v).length);return [k,{kills:n,claimed}]}))}
function codexKill(s,e,f){const k=codexKey(e,f);if(!k)return;const v=s[k]||(s[k]={kills:0,claimed:0});v.kills=Math.min(1e8,v.kills+1)}
function claimCodex(s,k){const v=s.codex[k];if(!v||v.claimed>=3||v.kills<codexMilestones[v.claimed])return 0;const n=codexRewards[v.claimed++];s.dust+=n;return n}
function merchantStock(f,seed){const r=seeded((seed^Math.imul(f,2246822519))>>>0),colors=['rose','orange','ambre','cyan','bleu','violet','rouge'];return [{id:'heal',name:'Baume du voyageur',desc:'Récupère 35 % des PV max.',price:8},{id:'weapon',name:'Arme rare',desc:'Une arme rare de ta classe, couleur '+colors[Math.floor(r()*colors.length)]+'.',price:18,color:null},{id:'armor',name:'Armure rare',desc:'Une armure rare, couleur '+colors[Math.floor(r()*colors.length)]+'.',price:18,color:null}].map((v,i)=>i?{...v,color:v.desc.match(/couleur (\w+)/)[1]}:v)}
function activeCurse(run){return run?.curse?.remaining>0?curses[run.curse.id]||null:null}
function routeOptions(next,seed,flags={}){const r=seeded((seed+Math.imul(next,2654435761))>>>0),pool=routes.slice(1),a=pool.splice(Math.floor(r()*pool.length),1)[0],b=pool.splice(Math.floor(r()*pool.length),1)[0],out=[routes[0],a,b];if(flags.solo&&next>=3&&!flags.pactSeen&&r()<.20)out.push({id:'pact',name:'☽ Sanctuaire interdit',desc:'Pacte facultatif · récompense épique après 3 combats'});if(flags.solo&&next>=6&&!flags.secretSeen&&r()<.12)out.push({id:'secret',name:'✧ Passage dissimulé',desc:'Gardien secret · récompense exclusive à la première victoire'});if(flags.solo&&next>=3&&!flags.merchantSeen&&r()<.18)out.push({id:'merchant',name:'¤ Marchand itinérant',desc:'Soins et équipement contre tes essences permanentes'});return out}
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
power('wildfire','Phénix de cendre','✵','Fusion : brûlures et explosions renforcées.',{burn:.16,explode:.35},['ember','combust','inferno'])
];
function mods(run){const out={};for(const p of powers){const r=run?.ranks?.[p.id]||0;if(r)for(const [k,v] of Object.entries(p.mods))out[k]=(out[k]||0)+v*r}return out}
const schools=[['ember','inferno','combust','flameheart','meteor','wildfire'],['frost','rime','shatter','icearmor','iceveil','winter','polar'],['ricochet','split','pierce','surge','chain','velocity','blink','stormeye','polar'],['fang','bloodwell','harvest','desperate','vessel','heal'],['venom','corrosion','spores','acid','rot'],['granite','colossus','fortress','crusher','quake','shield','shock']];
function offers(all,run,rng=Math.random){const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};const eligible=all.filter(p=>(run.ranks[p.id]||0)<(p.requires?1:2)&&(!p.requires||p.requires.every(k=>run.powers.has(k))));const fusion=shuffle(eligible.filter(p=>p.requires)),ordinary=shuffle(eligible.filter(p=>!p.requires));const activeSchools=schools.filter(s=>s.some(id=>run.powers.has(id)));const affinity=ordinary.filter(p=>activeSchools.some(s=>s.includes(p.id))&&!run.powers.has(p.id));const ranks=ordinary.filter(p=>run.powers.has(p.id));const out=[];const add=p=>{if(p&&!out.includes(p)&&out.length<3)out.push(p)};add(fusion[0]);add(affinity[0]);if(ranks.length&&rng()<.35)add(ranks[0]);for(const p of [...ordinary,...fusion])add(p);return out}
function normalize(raw){return {starter:!!raw?.starter,cleared:int(raw?.cleared),prestige:int(raw?.prestige,10),dust:int(raw?.dust),kills:int(raw?.kills),wins:int(raw?.wins),bestTime:int(raw?.bestTime),bosses:Array.isArray(raw?.bosses)?[...new Set(raw.bosses.filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,200):[],audio:raw?.audio!==false,pets:petState(raw?.pets),codex:codexState(raw?.codex),secrets:Array.isArray(raw?.secrets)?[...new Set(raw.secrets.filter(k=>Object.hasOwn(secrets,k)))]:[],history:Array.isArray(raw?.history)?raw.history.filter(v=>v&&Number.isSafeInteger(v.floor)&&v.floor>0).slice(-20).map(v=>({floor:int(v.floor),seconds:int(v.seconds),success:!!v.success,role:['archer','warrior','mage'].includes(v.role)?v.role:'archer',challenge:typeof v.challenge==='string'?v.challenge.slice(0,10):''})):[],coopReceipts:Object.fromEntries(Object.entries(raw?.coopReceipts||{}).filter(([k,v])=>/^[a-f0-9-]{36}$/.test(k)&&v&&typeof v==='object').slice(-200).map(([k,v])=>[k,{earned:int(v.earned),loot:int(v.loot),secured:int(v.secured),rooms:int(v.rooms),bosses:Array.isArray(v.bosses)?v.bosses.filter(n=>Number.isSafeInteger(n)&&n>0).slice(0,200):[]}]))}}
function daily(date=new Date()){const id=date.toISOString().slice(0,10),seed=[...id].reduce((h,ch)=>(Math.imul(h,31)+ch.charCodeAt(0))>>>0,2166136261),rules=[{name:'Corps fragile',desc:'−20 % PV max au départ.',hp:.8},{name:'Lames émoussées',desc:'−15 % dégâts de base.',damage:.85},{name:'Pas entravés',desc:'−15 % vitesse de déplacement.',speed:.85}];return {id,seed,...rules[seed%3],goal:8}}
function recordRun(s,run,depth,success,role){s.history.push({floor:depth,seconds:Math.max(1,Math.floor(run.seconds||0)),success:!!success,role,challenge:run.challenge?.id||''});if(s.history.length>20)s.history.shift()}
const weapon=role=>role==='warrior'?'sword':role==='mage'?'staff':'bow';
function prestige(s){if(s.expansion.cleared<30||s.expansion.prestige>=10||s.essence<100)return false;s.essence-=100;s.expansion.prestige++;s.expansion.cleared=0;s.expansion.bosses=[];return true}
function guestDelta(s,reward){if(!reward||typeof reward.id!=='string'||!/^[a-f0-9-]{36}$/.test(reward.id))return null;const earned=int(reward.earned),loot=int(reward.loot),secured=Math.min(loot,int(reward.secured)),rooms=int(reward.rooms),old=s.coopReceipts[reward.id]||{earned:0,loot:0,secured:0,rooms:0,bosses:[]};if(earned<old.earned||loot<old.loot||secured<old.secured||rooms<(old.rooms||0))return null;const bosses=Array.isArray(reward.bosses)?[...new Set(reward.bosses.filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,200):[],fresh=bosses.filter(n=>!old.bosses.includes(n));const delta={earned:earned-old.earned,loot:loot-old.loot,secured:secured-old.secured,rooms:rooms-(old.rooms||0),bosses:fresh};if(!delta.earned&&!delta.loot&&!delta.secured&&!delta.rooms&&!fresh.length)return null;s.coopReceipts[reward.id]={earned,loot,secured,rooms,bosses:[...new Set([...old.bosses,...bosses])]};return delta}
function recycle(s,id){const e=s.blops.gear.find(e=>e.id===id);if(!e||root.VBBlops?.uniques[e.unique]?.exclusive||Object.values(s.blops.equipped).includes(id)||e.cards.length)return false;s.blops.gear=s.blops.gear.filter(v=>v!==e);s.expansion.dust+=3+e.rarity*3+e.enchant;return true}
const enemies={cinder:{name:'Golem de braise',type:'slime',hp:155,speed:30,r:17,damage:24,color:'#c85a38'},demon:{name:'Diablotin',type:'wolf',hp:110,speed:76,r:12,damage:22,color:'#e08c51'},flare:{name:'Feu follet de cendre',type:'wisp',hp:95,speed:40,r:11,damage:20,color:'#f0a76b'},hollow:{name:'Sentinelle du vide',type:'slime',hp:210,speed:36,r:17,damage:30,color:'#7979bb'},shade:{name:'Ombre fracturée',type:'wolf',hp:145,speed:70,r:13,damage:28,color:'#a997e6'},prism:{name:'Prisme astral',type:'wisp',hp:130,speed:42,r:12,damage:26,color:'#a1d0ef'}};
const bosses={35:['Titan de Cendre','#dc7950',660],40:['Mère des Flammes','#ee9754',790],45:['Roi des Cendres','#f4bd6d',950],50:['Veilleur Astral','#9990ef',1120],55:['Dévoreur du Vide','#8cc3e9',1320],60:['Le Sans-Nom','#c6a9ff',1600]};
const bossPatterns={sentinel:['cross','tremor','charge'],oracle:['meteor','ring','fan'],
35:['tremor','cross','charge'],
40:['meteor','fan','ring'],
45:['charge','cross','meteor'],
50:['ring','cross','fan'],
55:['devour','charge','meteor'],
60:['cross','ring','devour','fan']
};
const bossAttacks={tremor:'Séisme',cross:'Croix de rupture',charge:'Percée',meteor:'Pluie de météores',fan:'Salve',ring:'Onde astrale',devour:'Gouffre'};
function bossPlan(f,phase,e,focus,enraged){const order=bossPatterns[f];if(!order)return null;const id=order[(Math.max(1,phase)-1)%order.length],t=enraged?.95:1.35,angle=Math.atan2(focus.y-e.y,focus.x-e.x),cl=(v,a,b)=>clamp(v,a,b),zone=(x,y,radius)=>({x:cl(x,40,320),y:cl(y,135,375),radius}),line=(x,y,a,len,width)=>({kind:'line',x,y,tx:cl(x+Math.cos(a)*len,20,340),ty:cl(y+Math.sin(a)*len,110,400),width});
let q;if(id==='tremor')q={kind:'circle',...zone(e.x,e.y,enraged?83:68)};
else if(id==='cross')q={kind:'multi',zones:Array.from({length:4},(_,i)=>line(e.x,e.y,i*Math.PI/2+((phase%2)*Math.PI/4),320,enraged?16:12))};
else if(id==='charge')q={kind:'line',...line(e.x,e.y,angle,270,enraged?24:19)};
else if(id==='meteor')q={kind:'multi',zones:[zone(focus.x,focus.y,32),zone(focus.x+58,focus.y-35,25),zone(focus.x-58,focus.y+35,25)].map(z=>({...z,kind:'circle'}))};
else if(id==='fan')q={kind:'fan',x:e.x,y:e.y,angle,spread:enraged?4:3};
else if(id==='ring')q={kind:'annulus',x:e.x,y:e.y,inner:46,outer:enraged?132:115};
else q={kind:'multi',zones:[zone(focus.x,focus.y,42),zone(e.x,e.y,56)].map(z=>({...z,kind:'circle'}))};
return {...q,id,label:bossAttacks[id],time:t,max:t}}
function zoneHits(a,q,segmentDist){if(q.kind==='multi')return q.zones.some(z=>zoneHits(a,z,segmentDist));const d=Math.hypot(a.x-q.x,a.y-q.y),r=a.r||0;if(q.kind==='annulus')return d+r>q.inner&&d-r<q.outer;if(q.kind==='circle')return d<q.radius+r;if(q.kind==='line')return segmentDist(a,q)<q.width+r;return false}
function drawFloor(g,f,room,clock,clear){const b=biomes[biome(f)];g.fillStyle=b.wall;g.fillRect(0,0,360,500);for(let y=108;y<400;y+=16)for(let x=22;x<338;x+=16){let k=((Math.imul(x+711,374761393)^Math.imul(y+57,668265263))>>>0)%97;g.fillStyle=b.floor[k%2];g.fillRect(x,y,16,16);g.fillStyle=b.line;g.fillRect(x,y,16,1);g.fillRect(x,y,1,16);if(k<11){g.fillStyle=b.accent;g.globalAlpha=.25;g.fillRect(x+4,y+7,4,2);g.globalAlpha=1}}for(const x of [10,350])for(let y=108;y<400;y+=22){g.fillStyle=b.line;g.fillRect(x-9,y,18,20);g.fillStyle=b.floor[1];g.fillRect(x-7,y+1,14,3)}for(const o of room?.blocks||[]){g.fillStyle=b.line;g.fillRect(o.x+3,o.y+5,o.w,o.h);g.fillStyle=b.floor[1];g.fillRect(o.x,o.y-5,o.w,o.h);g.fillStyle=b.accent;g.globalAlpha=.65;g.fillRect(o.x+2,o.y-3,o.w-4,2);g.globalAlpha=1}for(const [x,y] of [[35,130],[325,130],[35,378],[325,378]]){let r=26+Math.sin(clock*4+x)*3;const grad=g.createRadialGradient(x,y,2,x,y,r);grad.addColorStop(0,b.light+'75');grad.addColorStop(1,b.light+'00');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle=b.light;g.fillRect(x-2,y-8,4,10)}g.strokeStyle=b.accent+'80';g.lineWidth=1;g.beginPath();g.arc(180,250,57,0,Math.PI*2);g.stroke();if(clear){g.fillStyle=b.light;g.fillRect(160,115,40,4)}}
function decorDetails(g,f,room,clock){const kind=biome(f),r=seeded((f*6151+(room?.id||0)*137)>>>0);for(let i=0;i<42;i++){const x=Math.floor(26+r()*308),y=Math.floor(116+r()*280);if(room?.blocks?.some(o=>x>=o.x-5&&x<=o.x+o.w+5&&y>=o.y-5&&y<=o.y+o.h+5))continue;g.globalAlpha=.5;if(kind===0){g.fillStyle='#54744b';g.fillRect(x,y,7,3);g.fillRect(x+2,y-3,3,7);if(i%5===0){g.fillStyle='#b9da7f';g.fillRect(x+3,y-3,2,2)}}else if(kind===1){g.fillStyle='#75717c';g.fillRect(x,y,7,2);g.fillRect(x-1,y-1,2,4);g.fillRect(x+6,y-1,2,4);if(i%6===0){g.fillStyle='#a18ab7';g.fillRect(x,y-5,2,6)}}else if(kind===2){g.fillStyle='#763f32';g.fillRect(x,y,7,2);g.fillRect(x+6,y+1,5,1);if(i%3===0){g.fillStyle='#e87541';g.fillRect(x+2,y,4,1)}}else{g.fillStyle='#64658f';g.beginPath();g.moveTo(x,y-4);g.lineTo(x+3,y);g.lineTo(x,y+5);g.lineTo(x-3,y);g.closePath();g.fill();if(i%5===0){g.fillStyle='#b3b7f5';g.fillRect(x,y-2,1,3)}}}g.globalAlpha=1}
const indoorStations=[{id:'portal',name:'Donjon Ultime',x:180,y:170,symbol:'✦',color:'#9ccbae'},{id:'forge',name:'Borin',x:75,y:230,symbol:'⚒',color:'#dfb17a'},{id:'paragon',name:'Lucine',x:285,y:230,symbol:'✧',color:'#c3a9e3'},{id:'lou',name:'Lou',x:75,y:320,symbol:'◆',color:'#e4c08a'},{id:'magicarpe',name:'Magicarpe',x:285,y:320,symbol:'≈',color:'#93d3dc'},{id:'training',name:'Entraînement',x:180,y:275,symbol:'⚔',color:'#e7d09e'},{id:'exit',name:'Sortie',x:180,y:380,symbol:'↓',color:'#e8d1a2'}];
function indoorFree(x,y){return x>=42&&x<=318&&y>=150&&y<=384}
function indoorNear(p){return indoorStations.filter(s=>Math.hypot(s.x-p.x,s.y-p.y)<=30).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]}
function drawInterior(g,clock){g.fillStyle='#201b1a';g.fillRect(0,0,360,500);g.fillStyle='#4b3529';g.fillRect(26,104,308,300);for(let y=130;y<400;y+=13){g.fillStyle=y%2?'#72513c':'#805b43';g.fillRect(28,y,304,12);for(let x=28+(y%3)*26;x<332;x+=57){g.fillStyle='#523c30';g.fillRect(x,y,1,12)}}g.fillStyle='#7d4e42';g.fillRect(136,150,88,225);g.strokeStyle='#c39862';g.strokeRect(140,154,80,217);g.fillStyle='#332624';g.fillRect(28,108,304,35);for(let x=42;x<330;x+=32){g.fillStyle='#a37c55';g.fillRect(x,108,3,30)}for(const s of indoorStations){g.fillStyle='#372821';g.fillRect(s.x-24,s.y-6,48,13);g.strokeStyle='#9b77503d';g.strokeRect(s.x-24,s.y-6,48,13)}}
let context=null,enabled=true,lastMusic=-10,lastSound=-10;
function audioEnabled(v){enabled=v}
function tone(type,clock=0){if(!enabled)return;try{const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;if(!context)context=new AC();if(context.state==='suspended')void context.resume().catch(()=>{});if(context.state!=='running')return;const notes={hit:[210,.06,.035],crit:[520,.12,.06],kill:[130,.16,.045],dodge:[350,.11,.04],loot:[740,.22,.055],active:[420,.24,.055],death:[95,.45,.06],room:[620,.23,.05]};const [hz,dur,vol]=notes[type]||notes.hit;if(type==='hit'&&clock-lastSound<.09)return;if(type==='hit')lastSound=clock;const o=context.createOscillator(),gain=context.createGain(),t=context.currentTime;o.type=type==='hit'?'triangle':'sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*(type==='death'?.5:1.25),t+dur);gain.gain.setValueAtTime(vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(gain);gain.connect(context.destination);o.start(t);o.stop(t+dur)}catch{}}
function music(f,clock){if(!enabled||!context||context.state!=='running'||clock-lastMusic<2.8)return;lastMusic=clock;try{const notes=[[196,247,294],[146,174,220],[110,131,165],[164,196,233]][biome(f)];for(const [i,n] of notes.entries()){const o=context.createOscillator(),g=context.createGain(),t=context.currentTime+i*.14;o.type='sine';o.frequency.value=n;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.012,t+.35);g.gain.exponentialRampToValueAtTime(.0001,t+2.3);o.connect(g).connect(context.destination);o.start(t);o.stop(t+2.4)}}catch{}}
root.VBExpansion={pets,petLevels,petRank,petBonus,petAdvance,codex,codexMilestones,codexRewards,codexKill,claimCodex,merchantStock,secrets,curses,secretFor,curseFor,activeCurse,bossPatterns,bossPlan,zoneHits,decorDetails,indoorStations,indoorFree,indoorNear,drawInterior,biomes,biome,templates,slots,layout,routes,routeOptions,powers,mods,offers,normalize,daily,recordRun,weapon,prestige,recycle,guestDelta,enemies,bosses,drawFloor,audioEnabled,tone,music};
})(globalThis);
