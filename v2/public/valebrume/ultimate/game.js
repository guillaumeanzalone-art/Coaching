(()=>{'use strict';
const Chapter=globalThis.VBChapterCombat,ChapterRoster=globalThis.VBChapterRoster,ChapterRooms=globalThis.VBChapterRooms,ChapterArt=globalThis.VBChapterArt,ChapterRender=globalThis.VBChapterRender;
const F=globalThis.VBCombatFlow,C=globalThis.VBCamille,G=globalThis.VBBlopCombat,R=globalThis.VBRescues,L=globalThis.VBEncounters,HBalance=globalThis.VBEncounterHealth,BossArt=globalThis.VBBossVisuals;
const View=globalThis.VBPresentation,Menus=globalThis.VBPresentationUI,Audio=globalThis.VBGameAudio;
const Art=globalThis.VBArt,X=globalThis.VBExpansion,Q=globalThis.VBParagon,S=globalThis.VBSaintCyr,N=globalThis.VBNewArt;let disposeParagon=null,paragonAlertUntil=0;
const J=globalThis.VBJonathan,U=globalThis.VBUndead,T=globalThis.VBTwins,P=globalThis.VBProgression,B=globalThis.VBBlops, blopAtlas=new Image();let blopReady=false;blopAtlas.onload=()=>blopReady=blopAtlas.naturalWidth===256&&blopAtlas.naturalHeight===576;blopAtlas.src='blops.png?v=clean1';
const $=id=>document.getElementById(id), canvas=$('game'),g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
const query=new URLSearchParams(location.search);
const localDebug=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&['loot','forest','amore'].includes(query.get('debug'))?query.get('debug'):null;
const lootPreview=localDebug==='loot';
const W=360,H=500, arena={x:22,y:108,w:316,h:292}, KEY='valebrume-ultimate-roguelite-v1'+(localDebug?':'+localDebug+'-preview':'')+(new URLSearchParams(location.search).get('profile')?':'+encodeURIComponent(new URLSearchParams(location.search).get('profile').slice(0,160)):''),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),rnd=(a,b)=>a+Math.random()*(b-a),unit=(x,y)=>{const d=hyp(x,y)||1;return{x:x/d,y:y/d}};
const HERO='warrior';
const End=globalThis.VBEndgame,EndArt=globalThis.VBEndgameArt;
const endgameRewardsAllowed=()=>!localDebug&&query.get('test')!=='1';
const activeTorment=()=>End.difficulty(run?.torment);
let legacyHero=false,localOpen=false;
let save={essence:0,record:0,damage:0,vitality:0,role:HERO,runs:0};try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k of ['essence','record','damage','vitality','runs'])if(Number.isFinite(s[k]))save[k]=clamp(Math.floor(s[k]),0,1e8);legacyHero=s.role==='archer'||s.role==='mage';save.options=s.options;save.expansion=X.normalize(s.expansion);save.endgame=End.normalize(s.endgame,save.expansion.lifetimeCleared);save.camilleLore=C.lore(s.camilleLore);save.rescues=s.rescues;save.louStoryVersion=s.louStoryVersion;save.forgeOre=Number.isSafeInteger(s.forgeOre)?clamp(s.forgeOre,0,9999):0;save.overshootSeen=s.overshootSeen===true||localStorage.getItem(KEY+'-overshoot-seen')==='1';save.resume=s.resume;save.blops=B.normalize(s.blops);P.migrate(save,s);Q.migrate(save,s.paragonV3)}catch{}save.blops=B.normalize(save.blops);save.camilleLore=C.lore(save.camilleLore);if(save.progressionVersion!==2)P.migrate(save,{}); if(save.paragonV3?.treeVersion!==1)Q.migrate(save,save.paragonV3);save.expansion=X.normalize(save.expansion);save.endgame=save.endgame??End.normalize(null,save.expansion.lifetimeCleared);save.rescues=R.normalize(save.rescues,save);L.migrateLou(save);save.forgeOre=save.forgeOre??0;save.options=View.preferences(save.options,save.expansion.audio);View.applyOptions(save.options);Audio.options(save.options);let storageOK=true;function persist(refresh=true){if(localDebug||run?.training){updateHUD();return}shownEssence=Math.max(0,save.essence-souls.reduce((n,s)=>n+s.amount,0));try{save.resume=mode==='dungeon'&&run&&!coop?resumeSnapshot():null;localStorage.setItem(KEY,JSON.stringify(save));storageOK=true}catch{if(storageOK)notify('Sauvegarde locale indisponible · ne ferme pas le jeu',5);storageOK=false}if(refresh)updateHUD()}
const twinProjectiles=new Image();twinProjectiles.onload=()=>{twinProjectiles.ready=twinProjectiles.naturalWidth===36&&twinProjectiles.naturalHeight===36};twinProjectiles.src='twins/projectiles.png';
const undeadAtlas=new Image();let undeadReady=false;undeadAtlas.onload=()=>undeadReady=undeadAtlas.naturalWidth===192&&undeadAtlas.naturalHeight===384;undeadAtlas.src='undead-atlas.png';
const greenBlop=new Image();let greenReady=false;
greenBlop.onload=()=>greenReady=greenBlop.naturalWidth===256&&greenBlop.naturalHeight===64;greenBlop.src='jonathan/blop-vert.png';
let jonathanDialogue=0;
const atlas=new Image();let atlasOK=false;atlas.onload=()=>atlasOK=atlas.naturalWidth===960&&atlas.naturalHeight===256;atlas.src='anzalone-clean.png';
const TEMPLATES=[{name:'Galerie des torches',blocks:[{x:105,y:208,w:27,h:28},{x:228,y:208,w:27,h:28}]},{name:'Cloître fendu',blocks:[{x:66,y:238,w:54,h:22},{x:240,y:238,w:54,h:22},{x:164,y:183,w:32,h:23}]},{name:'Jardin des pierres',blocks:[{x:75,y:160,w:27,h:28},{x:258,y:160,w:27,h:28},{x:132,y:281,w:28,h:30},{x:200,y:281,w:28,h:30}]}];
const POWERS=[{id:'ricochet',icon:'↝',name:'Écho des lames',desc:'Une lame d’énergie jaillit vers une seconde cible.'},{id:'pierce',icon:'➶',name:'Traversée',desc:'La frappe atteint un ennemi supplémentaire derrière la cible.'},{id:'shock',icon:'◎',name:'Onde d’esquive',desc:'À la fin de chaque esquive, une onde blesse les ennemis proches.'},{id:'shield',icon:'◇',name:'Bastion immobile',desc:'Reste immobile 1,8 seconde pour obtenir un bouclier. Absorbe un coup, recharge en 11 secondes.'},{id:'split',icon:'⋔',name:'Double trajectoire',desc:'Une seconde frappe à courte portée.'},{id:'frost',icon:'❄',name:'Givre mordant',desc:'Tes impacts ralentissent les ennemis de 30 % pendant 1,5 seconde.'},{id:'execute',icon:'✦',name:'Coup de grâce',desc:'Les ennemis sous 15 % de PV subissent 75 % de dégâts supplémentaires.'},{id:'heal',icon:'♥',name:'Sève du retour',desc:'Chaque salle terminée rend 5 PV ; les boss rendent 10 PV supplémentaires.'}];
const V=globalThis.VBWarrior,UI=globalThis.VBRunUI;POWERS.push(...X.powers,...V.powers);
const ENEMY={slime:{name:'Mousselet',hp:30,speed:30,r:11,damage:11},wolf:{name:'Louvebrume',hp:38,speed:53,r:12,damage:15},wisp:{name:'Veilleur',hp:26,speed:26,r:10,damage:10},boss:{name:'Gardien du Seuil',hp:280,speed:22,r:23,damage:22}};
let mode='town',floor=0,run=null,p,room=null,enemies=[],shots=[],hazards=[],effects=[],clock=0,modal=false,toastUntil=0,clear=false,interactTarget=null,last=0,uid=0,trap=null,trapAt=0;let coop=null,partner=null,partnerRole=HERO,remoteInput={x:0,y:0,dash:false},remoteAt=0,guestDash=false,guestPaused=false,remoteHost=null;
let shownEssence=save.essence,souls=[],insideHouse=false,lastCoopReward=null;
function recordConquest(n=1){if(!run?.training)Q.gain(save.paragonV3,n)}
function creditEssence(n,x,y){const bonus=(p?.paragon?.essence||0)+(save.role==='warrior'&&treeSkill('magnet')?.20:0),extra=n*bonus;n+=Math.floor(extra)+(Math.random()<extra%1?1:0);if(run?.guestReward&&partner)run.guestReward.earned+=n;const amount=Math.max(0,Math.min(n,P.CAP-save.essence));if(!amount)return 0;save.essence+=amount;if(souls.length<40)souls.push({x,y,amount,age:0});return amount}
function advanceSouls(dt){for(const s of souls)s.age+=dt;souls=souls.filter(s=>s.age<(save.role==='warrior'&&treeSkill('magnet')?.25:.65));shownEssence=Math.max(0,save.essence-souls.reduce((n,s)=>n+s.amount,0))}
const keys=new Set();const controls=globalThis.VBControls, pendingActions=controls.actionBuffer();
let stick={x:0,y:0},testMove=null;
function makePlayer(x,y,gearState=save.blops){const warrior=true;const pet=coop?{}:X.petBonus(save.expansion.pets),gear=B.stats(gearState,save.role),pg=P.stats(save.paragon),q=Q.stats(save.paragonV3),sword=B.activeWeapon(gearState,save.role),armor=gearState.gear.find(e=>e.id===gearState.equipped.armor);const relics=End.bonuses(save.endgame),max=Math.round((115+gear.hp+pg.hp)*(1+q.hp+gear.hpPct+relics.hp));const masteryMax=Math.round(F.tuning.max*(1+relics.mastery));return {x,y,r:9,role:HERO,hp:max,max,mastery:masteryMax,masteryMax,statueMastery:relics.mastery,statueHeal:relics.heal,statueUltimate:relics.ultimate,overshoot:false,weaponEquipped:!!sword,speed:111*(1+pg.speed+q.speed+gear.speed+(pet.speed||0)),damage:(19+gear.damage+pg.damage)*(1+q.damage+(pet.damage||0)+gear.damagePct+relics.damage),weaponKind:sword?.kind||(warrior?'gloves':B.defaultWeapon(save.role)),weaponRarity:sword?.rarity??0,armorRarity:armor?.rarity??0,skillCd:gear.skillCd,dodgeCd:gear.dodgeCd,pet:coop?null:save.expansion.pets.active,petRank:!coop&&save.expansion.pets.active?X.petRank(save.expansion.pets.xp[save.expansion.pets.active]):0,petReadyAt:0,paragon:q,rempartUsed:false,counterArmed:false,counterReadyAt:0,ghostUntil:0,ghostReadyAt:0,armor:gear.armor+pg.armor+q.armor,crit:Math.min(.5,gear.crit+pg.crit+q.crit+relics.crit),steal:Math.min(.25,gear.steal+q.steal),heal:gear.heal+pg.heal+(pet.heal||0),haste:pg.haste+gear.haste+q.haste,killHeal:gear.killHeal,bossDamage:gear.bossDamage,reduce:gear.reduce+q.reduce,gearSet:gear.set,equipmentDrop:gear.equipmentDrop,gearBonuses:gear,gearVersion:2,mana:pg.mana,magic:pg.magic,weaponArt:warrior&&sword?.kind==='sword'?{color:sword.color,rank:P.enchantLevel(sword)}:null,armorId:armor?.templateId||null,face:0,fx:0,fy:1,attack:0,dodge:0,inv:0,hit:0,still:0,shield:false,shieldAt:0,walk:0,moving:false}}
function resumeSnapshot(){return {version:1,floor,clock,p:{...p},room,clear,trap,trapAt,uid,enemies:enemies.map(e=>({...e})),shots:shots.filter(s=>s.ttl>0).map(s=>({...s,hit:[...(s.hit||[])]})),hazards,run:{...run,powers:[...run.powers]},jonathanDialogue}}
function validResume(s){
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),finite=(v,keys)=>obj(v)&&keys.every(k=>Number.isFinite(v[k])),list=(v,fn)=>Array.isArray(v)&&v.every(fn);
if(!obj(s)||!obj(s.run)||s.run.training||s.run.side&&(!Object.hasOwn(X.sideDungeons,s.run.side)||s.floor>3)||s.version!==1||!Number.isInteger(s.floor)||s.floor<1||s.floor>100000)return false;
if(!finite(s.p,['x','y','r','hp','max','speed','damage'])||s.p.hp<=0||s.p.max<=0||s.p.r<=0)return false;
if(!obj(s.room)||!list(s.room.blocks,b=>finite(b,['x','y','w','h']))||!list(s.enemies,e=>finite(e,['x','y','r','hp','max'])&&e.r>0&&e.max>0)||!list(s.shots,q=>finite(q,['x','y','vx','vy','ttl','d'])&&(q.hit==null||Array.isArray(q.hit)))||s.hazards!=null&&!list(s.hazards,obj))return false;
return list(s.run.powers,id=>typeof id==='string')&&finite(s.run,['level','xp','next','loot','earned','pending'])&&s.run.next>0&&(!s.run.ranks||obj(s.run.ranks));
}
function restoreRun(s){if(!validResume(s))return false;mode='dungeon';floor=s.floor;clock=Number(s.clock)||0;p={...s.p};const outdatedHero=legacyHero||p.role&&p.role!==HERO||['bow','crossbow','staff'].includes(p.weaponKind);F.normalize(p);const fresh=makePlayer(p.x,p.y),ratio=p.hp/Math.max(1,p.max);if(outdatedHero||!s.run.treeVersion||p.gearVersion!==fresh.gearVersion){const restoredRun={...s.run,powers:new Set(s.run.powers)},mods={...X.mods(restoredRun)},warriorMods=V.mods(restoredRun,save.role,clock);for(const [k,v] of Object.entries(warriorMods))mods[k]=(mods[k]||0)+v;const max=Math.max(1,Math.round(fresh.max*(1+(mods.hp||0))));const facing=p.face,mastery=p.mastery,overshoot=p.overshoot;Object.assign(p,fresh,{baseMax:fresh.max,max,hp:Math.max(1,Math.min(max,Math.round(max*ratio))),combo:null,skillArt:null,armorArt:null,face:facing,mastery,overshoot,role:HERO,flowSwing:null,flowChain:null,flowQueue:null,animAttack:null});if(outdatedHero&&s.run.challenge){p.damage*=s.run.challenge.damage||1;p.speed*=s.run.challenge.speed||1;p.baseMax=Math.round(p.baseMax*(s.run.challenge.hp||1));p.max=Math.round(p.max*(s.run.challenge.hp||1));p.hp=Math.max(1,Math.round(p.max*ratio))}}legacyHero=false;if(!Object.hasOwn(p,'weaponEquipped')){p.weaponEquipped=fresh.weaponEquipped;p.weaponKind=fresh.weaponKind;if(!fresh.weaponEquipped)p.weaponArt=null}room=s.room;clear=!!s.clear;trap=s.trap||null;trapAt=s.trapAt||clock+5;uid=s.uid||0;enemies=s.enemies;for(const e of enemies)if(e.jonathan)e.r=J.CONFIG.radius;shots=s.shots.map(q=>({...q,hit:new Set(q.hit||[])}));hazards=s.hazards||[];run={...s.run,treeVersion:1,powers:new Set(s.run.powers.filter(id=>POWERS.some(v=>v.id===id)))};effects=[];if(!run.side&&!run.nightmare&&ChapterRoster.oldBossFloors.includes(floor)){
 const legacy=enemies.find(e=>e.type==='boss'&&!e.chapterKind&&!e.secret);
 if(legacy){legacy.legacyChapter=true;run.legacyBossFloor=floor;run.legacyBossName=legacy.name;}
}migrateForestResume();preloadFloor(floor);if(room.chapter)ChapterRooms.preloadRoom(room);warmNextRoom(floor);if(floor===25&&!run.side)for(const e of enemies)if(e.type==='boss')e.gwer=true;repairEliteRoom();if(run.encounterHealthVersion!==HBalance.version&&run.route!=='camille'&&run.route!=='merchant')balanceEncounter(true);if(floor===T.FLOOR&&!run.side&&!room.chapter&&room.mapArt!=='twins-crypt'){room={...room,mapArt:'twins-crypt',blocks:[]};p.x=clamp(p.x,arena.x+p.r,arena.x+arena.w-p.r);p.y=clamp(p.y,arena.y+p.r,arena.y+arena.h-p.r);for(const e of enemies)if(T.isTwin(e))e.cast=null}for(const e of enemies)if(e.blop&&!e.cast?.gel&&!e.gelMove){e.rush=null;e.cast=null}
 globalThis.VBGroundLoot.restore(run,floor,save.blops);C.normalizeRun(run);syncCamilleBuffs();if(run.route==='merchant'||run.route==='camille'){enterCamilleRoom(true);return true}
if(run.route==='secret'&&X.secretFor(floor)==='sentinel'){
 if(!['waiting','fighting','won'].includes(run.sentinelState))run.sentinelState=clear?'won':'fighting';
 enterSentinelRoom(true);if(run.pending)choosePower();return true;
}
if(floor===T.FLOOR){if(!run.twinFallen)run.twinFallen={};for(const e of enemies)if(T.isTwin(e)){if(e.hp<=0){if(!run.twinFallen[e.twin])run.twinFallen[e.twin]={x:e.x,y:e.y}}else if(e.enraged){const twin=e.twin==='jole'?'noan':'jole';if(!run.twinFallen[twin])run.twinFallen[twin]={x:twin==='jole'?104:256,y:181}}}}closeModal();if(run.rescueId&&save.rescues[run.rescueId]&&!R.unlocked(save.rescues,run.rescueId)){startRescue(run.rescueId);return true}if(s.jonathanDialogue||enemies.some(e=>e.jonathan&&e.hp>0&&!e.active)){const e=enemies.find(e=>e.jonathan&&e.hp>0);if(e){openJonathanDialogue(e,s.jonathanDialogue||(e.stage===2?2:1));return true}}if(!clear&&enemies.length&&enemies.every(e=>e.hp<=0)){roomCleared();if(modal)return true}if(floor===T.FLOOR&&!run.side&&!clear&&Number.isInteger(run.twinIntroProgress)&&run.twinIntroProgress<T.dialogue.length){openTwinIntro();return true}if(run.pending&&choosePower())return true;if(clear&&['rest','treasure','event','pact','biome-event'].includes(run.route)&&run.specialResolved!==floor){specialRoom();return true}if(clear&&(bossFloor(floor)&&!run.side||((run.side||checkpoint(floor))&&!physicalDoors()))){afterClear();return true}showModal('Expédition retrouvée','Ta dernière progression locale est restaurée. Les récompenses déjà obtenues ne sont pas redistribuées.',[{title:'Reprendre la run',fn:closeModal},{title:'Abandonner',secondary:true,fn:()=>{if(confirmLeavingLoot())finish(false)}}]);return true}
function town(){nextRooms=null;guestTwinLine=-1;lootReveals.length=0;$('roomEntrance').hidden=true;$('roomEntrance').replaceChildren();$('lootReveal').hidden=true;$('lootReveal').replaceChildren();const returning=mode==='result';insideHouse=false;mode='town';floor=0;run=null;const pos=returning?S.houseExit():S.spawn();p=makePlayer(pos.x,pos.y);if(partner){Object.assign(partner,S.allySpawn(p));partner.hp=partner.max;partner.dash=0;partner.inv=0}room=null;enemies=[];shots=[];hazards=[];effects=[];trap=null;clear=false;closeModal();updateHUD();notify('Town of Amore · Portail du Donjon Ultime au nord',2)}
function begin(start=1,challenge=null,nightmare=false,side=null){if(side&&(!Object.hasOwn(X.sideDungeons,side)||coop||nightmare||challenge||start!==1||Math.max(save.expansion.cleared,save.expansion.lifetimeCleared)<X.sideDungeons[side].unlock))return;if(nightmare&&(coop||start!==61||Math.max(save.expansion.cleared,save.expansion.lifetimeCleared)<60))return;if(coop?.role==='guest'||mode!=='town')return;if(!Number.isInteger(start)||start<1||start>61||start>1&&!nightmare&&(coop||!checkpoint(start-1)||save.expansion.cleared<start-1))return;if(start>1&&!nightmare&&!L.shortcutAllowed(save,start))return;const skipCost=start>1&&!nightmare?L.price(start):0;if(skipCost===null||skipCost&&save.essence<skipCost)return;const beforeSkip=skipCost?{essence:save.essence,record:save.record,runs:save.runs,resume:save.resume,insideHouse,x:p.x,y:p.y}:null;if(skipCost)save.essence-=skipCost;lastCoopReward=null;const selected=save.endgame.selected,torment=!side&&!challenge&&!nightmare&&End.unlocked(save.endgame,selected)?selected:0;
run={torment,treeVersion:1,level:1,xp:0,next:24,powers:new Set(),ranks:{},loot:0,earned:0,streak:0,pending:0,rerolls:1,offerIds:null,guestReward:coop?.role==='host'&&globalThis.crypto?.randomUUID?{id:globalThis.crypto.randomUUID(),earned:0,loot:0,secured:0,rooms:0,bosses:[]}:null,seed:challenge?.seed??Math.floor(Math.random()*4294967296),challenge,nightmare:!!nightmare,side,start,seconds:0,kills:0,bossesDefeated:0,route:'combat'};p=makePlayer(180,365);if(challenge){p.max=Math.round(p.max*(challenge.hp||1));p.hp=p.max;p.damage*=challenge.damage||1;p.speed*=challenge.speed||1}p.baseMax=p.max;insideHouse=false;mode='dungeon';save.runs++;X.tone('active',clock);loadFloor(start);if(!modal)focusGame();if(beforeSkip&&!storageOK){Object.assign(save,{essence:beforeSkip.essence,record:beforeSkip.record,runs:beforeSkip.runs,resume:beforeSkip.resume});shownEssence=save.essence;town();if(beforeSkip.insideHouse)enterHouse();p.x=beforeSkip.x;p.y=beforeSkip.y;updateHUD();louShortcuts();notify('Passage annulé · sauvegarde indisponible. Aucune essence dépensée.',5);return}if(nightmare){run.level=4;run.pending=3;run.next=65;choosePower();persist()}}
const bossFloor=n=>ChapterRoster.bossFloor(n,!!run?.nightmare)||run?.legacyBossFloor===n;
const checkpoint=n=>ChapterRoster.checkpoint(n,!!run?.nightmare)||run?.legacyBossFloor===n;
function showEntrance(label,subtitle,appearance=UI.room(run?.route)){
 const host=$('roomEntrance'),banner=document.createElement('div'),name=document.createElement('strong'),sub=document.createElement('small');
 const duration=appearance.feedback?1650:800;
 banner.className='room-entrance-card';
 banner.style.setProperty('--room-arrival-duration',duration+'ms');
 if(appearance.feedback)banner.dataset.feedback='true';
 if(floor===T.FLOOR&&!appearance.feedback)banner.dataset.twins='true';
 if(appearance.color)banner.style.setProperty('--entrance-tone',appearance.color);
 name.textContent=label;sub.textContent=subtitle;
 banner.append(appearance.art||UI.icon(appearance.icon),name,sub);
 host.classList.add('run-entrance');host.replaceChildren(banner);host.hidden=false;
 setTimeout(()=>{
  if(host.children[0]!==banner)return;
  host.hidden=true;host.replaceChildren();advanceLootReveal();
 },duration+90);
}
function balanceEncounter(preserve=false){
 const side=run.side||null,depth=side?X.sideDungeons[side].biome+floor-1:floor;
 const coopRun=coop?.role==='host'&&!!partner;
 if(run.route==='elite'&&!enemies.some(e=>e.champion)){
  const candidates=enemies.filter(e=>e.hp>0&&e.type!=='boss'&&!e.summoned);
  if(candidates.length){
   const pick=X.spawnRng(depth,(run.seed^0x29f84ac3)>>>0)();
   candidates[Math.floor(pick*candidates.length)].champion=true;
  }
 }
 const options={side,coop:coopRun,nightmare:!!run.nightmare,eliteAffix:X.eliteAffixes[run.eliteAffix]?.hp||1,tormentHealth:activeTorment().hp};
 for(const e of enemies)HBalance.apply(e,depth,options,preserve);
 run.encounterHealthVersion=HBalance.version;
}
function tormentAffix(n){
 const seed=run.seed||0;
 const affix=!coop?X.eliteAffix(n,seed):null;
 if(affix||!activeTorment().eliteAffix)return affix;
 const ids=Object.keys(X.eliteAffixes);
 return ids[Math.floor(X.spawnRng(n,seed^0x47ac38d)()*ids.length)];
}
function populateTormentRoom(takeSlot,spawnSlots){
 if(run.side||bossFloor(floor)||!['combat','elite'].includes(run.route))return;
 const difficulty=activeTorment(),elite=run.route==='elite';
 const pressure=run.clemence?.remaining>0&&floor>run.clemence.floor;
 const count=(elite?difficulty.eliteExtra:difficulty.extra)+(pressure?End.clemence.extra:0);
 if(!count)return;
 const wave=enemies.filter(e=>e.type!=='boss'),slots=spawnSlots.slice();
 const points=slots.filter(([x,y])=>dist({x,y},p)>48);
 for(let i=0;i<count&&wave.length;i++){
  const enemy=wave[i%wave.length];
  const valid=points.filter(([x,y])=>free(x,y,enemy.r)&&enemies.every(e=>dist(e,{x,y})>=e.r+enemy.r+3));
  if(!valid.length)break;
  const pos=takeSlot(valid,enemy.r);
  if(enemy.blop)spawnBlop(enemy.blop,...pos);
  else if(enemy.undead)spawnUndead(enemy.undead,...pos,floor);
  else if(enemy.chapterKind)spawnChapter(ChapterRoster.lava[enemy.chapterKind],...pos);
  else if(enemy.expansionKind)spawnExpansion(enemy.expansionKind,...pos,floor);
  else spawn(enemy.type,...pos,floor);
 }
 if(pressure)run.clemence.remaining--;
}
let nextRooms;
function dungeonRoom(n,previous,route=run.route){
 const seed=run.seed||0,elite=route==='elite';
 if(X.isForestFloor(n)&&route!=='secret'&&!lootPreview){
  return globalThis.VBForestLayout.layout(n,seed,previous?.layout,elite);
 }
 if(ChapterRooms.enabled(n)&&route!=='secret')return ChapterRooms.layout(n,seed,previous?.layout,elite);
 if(bossFloor(n)){
  const names={8:'Sanctuaire violet',15:'Trône du Roi Blop',[T.FLOOR]:'Crypte des Jumeaux',25:'Autel du Gwerotaur',[J.CONFIG.floor]:'Mausolée de Jonathan'};
  return {name:names[n]||ChapterRoster.custom(n)?.name||'Sanctuaire du Seuil',blocks:[]};
 }
 const layout=route==='secret'
  ?X.layout(n,seed,previous?.id)
  :globalThis.VBDungeonLayouts.layout(n,seed,previous?.layout,elite);
 return {...layout,name:X.regionName(n)+' · '+layout.name};
}
function warmNextRoom(n){
 const next=n+1;
 nextRooms=null;
 if(manual||run.side||run.training||(!X.isForestFloor(next)&&!ChapterRooms.enabled(next)))return;
 const prepared={run,source:room,floor:next,seed:run.seed,layouts:new Map()};
 nextRooms=prepared;
 const variants=bossFloor(next)||checkpoint(next)||!roomRouteOptions(next).some(d=>d.id==='elite')?['combat']:['combat','elite'];
 const active=()=>nextRooms===prepared&&run===prepared.run&&room===prepared.source&&floor===n&&!document.hidden;
 const idle=(fn,delay=0)=>setTimeout(()=>{
  if(!active())return;
  if(window.requestIdleCallback)window.requestIdleCallback(d=>{if(active())fn(d)}, {timeout:140});
  else fn({timeRemaining:()=>0});
 },delay);
 const prepare=()=>{
  const route=variants.shift(),layout=dungeonRoom(next,prepared.source,route);
  const art=layout.forest?globalThis.VBForestArt:ChapterRooms;
  (layout.forest?art.preload:art.preloadRoom)(layout);
  prepared.layouts.set(route,layout);
  const expiry=performance.now()+3500;
  const build=deadline=>{
   if(!art.warm(layout,deadline)&&performance.now()<expiry)idle(build,16);
  };
  idle(build);
  if(variants.length)idle(prepare);
 };
 idle(()=>{preloadFloor(next);idle(prepare);});
}
function roomForEntry(n,previous){
 if(run.route!=='secret'&&nextRooms?.run===run&&nextRooms.source===previous&&nextRooms.floor===n&&nextRooms.seed===run.seed){
  const cached=nextRooms.layouts.get(run.route==='elite'?'elite':'combat');
  if(cached)return cached;
 }
 return dungeonRoom(n,previous);
}
function preloadFloor(n){
 const depth=run?.side?X.sideDungeons[run.side].biome:n;
 if(X.isUndeadFloor(depth)||X.biome(depth)===2)monsterMotion.preload(depth);
 if(!run?.side){
  ChapterRooms.preload(n);
  const def=ChapterRoster.custom(n);
  if(def){ChapterArt.preload(def.id);ChapterArt.preloadEffects();if(def.id==='yannick')ChapterArt.preload('solar');if(def.id==='portier')ChapterArt.preload('magmablob');}
  else if(n>=31&&n<=45){for(const id of new Set([...ChapterRoster.wave(n,false,run?.seed||0),...ChapterRoster.wave(n,true,run?.seed||0)]))ChapterArt.preload(id);ChapterArt.preloadEffects();}
  if(n===15){for(const id of ['king','jester'])ChapterArt.preload(id);ChapterArt.preloadEffects();}
 }
}
function empowerElite(e,affix){
 const mod=X.eliteAffixes[affix];
 e.damage=Math.round(e.damage*1.15*(mod?.damage||1));
 e.speed*=mod?.speed||1;
 e.elite=true;
}
function loadSideFloor(n){const d=X.sideDungeons[run.side];if(!d||n<1||n>3)return;delete p.chapterBurn;delete p.chapterChill;floor=n;preloadFloor(n);warriorRoomReset();run.route='combat';clear=false;trap=null;shots=[];hazards=[];effects=[];room={...X.layout(d.biome+n,run.seed,room?.id),name:d.name+' · Salle '+n,blocks:[]};p.x=180;p.y=365;p.inv=1;p.dash=0;p.dodge=0;p.attack=0;p.rempartUsed=false;p.counterArmed=false;p.perfectDodgeUntil=0;p.combatHintUntil=0;p.attackTargetUntil=0;p.combo=null;p.skillArt=null;enemies=[];if(n===3){spawn('boss',180,190,d.biome);Object.assign(enemies[0],{name:d.boss,damage:d.damage,speed:30,r:22,nightmarePattern:run.side,nightmareArt:d.art,theme:B.colors[d.color].color});room.name=d.boss}else{d.waves[n-1].forEach((kind,i)=>{const [x,y]=[[80,165],[180,205],[280,165],[180,285]][i];if(B.colors[kind])spawnBlop(kind,x,y);else if(X.enemies[kind])spawnExpansion(kind,x,y,d.biome);else spawnUndead(kind,x,y,d.biome)})}balanceEncounter();closeModal();persist();showEntrance(room.name,'Donjon secondaire · '+n+'/3');notify(room.name,2)}
function loadFloor(n,route='combat',confirmed=false){if(!confirmed&&n!==floor&&!confirmLeavingLoot())return;delete run.groundLoot;delete p.chapterBurn;delete p.chapterChill;delete run.happening;delete run.biomeEventIndex;delete run.roomThreat;groundRetryAt=0;const previousRoom=room;delete run.legacyBossFloor;delete run.legacyBossName;delete run.crownScene;if(run?.side){loadSideFloor(n);return}floor=n;delete run.gwerFallen;preloadFloor(n);warriorRoomReset();run.route=checkpoint(n)||route==='camille'&&(coop||run.challenge)||(['pact','secret','biome-event'].includes(route)&&(coop||route==='pact'&&run.pactSeen||route==='secret'&&run.secretSeen))?'combat':route==='merchant'?'camille':route;if(run.route==='camille'){enterCamilleRoom();return}if(run.route==='secret'&&X.secretFor(n)==='sentinel'){enterSentinelRoom();return}run.eliteAffix=run.route==='elite'?tormentAffix(n):null;if(run.route==='pact')run.pactSeen=true;if(run.route==='secret')run.secretSeen=true;trap=null;trapAt=clock+5;if(!run.training)save.record=Math.max(save.record,n);clear=false;shots=[];hazards=[];effects=[];room=roomForEntry(n,previousRoom);if(room.chapter)ChapterRooms.preloadRoom(room);warmNextRoom(n);if(n===T.FLOOR){twinAnimation.preload();if(!room.chapter)room={...room,mapArt:'twins-crypt'};run.twinIntroProgress=0;run.twinTurns=0;run.twinRestUntil=0;run.lastTwinCaster=null;run.twinFallen={}}else if(N&&!room.layout)room=N.caveRoom(room);[p.x,p.y]=room.forest?.entry||room.chapter?.entry||[180,365];p.rempartUsed=false;p.counterArmed=false;p.perfectDodgeUntil=0;p.combatHintUntil=0;p.attackTargetUntil=0;p.combo=null;p.skillArt=null;run.guestRevived=false;run.hostRescued=false;run.reviveProgress=0;if(coop?.role==='host'&&partner){partner={...partner,x:p.x+25,y:p.y,hp:partner.hp>0?partner.hp:Math.ceil(partner.max*.35),inv:1,attack:0,dash:0,dodge:0,combo:null};}p.inv=1;p.dodge=0;p.dash=0;p.attack=0;p.still=0;p.shield=false;enemies=[];let tier=Math.floor((n-1)/5),rng=X.spawnRng(n,run.seed||0);const spawnSlots=room.spawn||(room?.mapArt==='cave-v1'?[...X.slots,...N.caveSlots.filter(([x,y])=>!X.slots.some(([a,b])=>a===x&&b===y))]:X.slots);const takeSlot=(slots,r)=>{const valid=([x,y])=>free(x,y,r)&&enemies.every(e=>Math.hypot(e.x-x,e.y-y)>=e.r+r+3);let eligible=slots.filter(valid);if(!eligible.length&&room?.mapArt==='cave-v1'&&!room.layout)eligible=N.caveSlots.filter(valid);if(!eligible.length){if(room.layout)throw Error('Le plan validé a épuisé ses emplacements');return null;}if(room.chapter?.format==='ambush'&&enemies.length<2){const flank=eligible.filter(([x,y])=>y>260&&(enemies.length===0?x<150:x>210));if(flank.length)eligible=flank;}const pos=eligible[Math.floor(rng()*eligible.length)];const idx=slots.indexOf(pos);if(idx>=0)slots.splice(idx,1);return pos};if(run.route==='secret'){const id=X.secretFor(n),d=X.secrets[id];room={name:d.name+' · Chambre secrète',blocks:[]};if(N)room=N.caveRoom(room);spawn('boss',180,190,n);const e=enemies[0];Object.assign(e,{secret:id,name:d.name,theme:d.theme,damage:d.damage+Math.min(15,Math.floor(n/5)*2),speed:30,r:22})}else if(X.isForestFloor(n)){const list=B.floors[n],slots=spawnSlots.slice();if(bossFloor(n))spawnBlop(list[0],180,177);else for(const color of list){const pos=takeSlot(slots,B.colors[color].r);if(pos)spawnBlop(color,...pos)}}else if(ChapterRoster.custom(n)){spawnChapter(ChapterRoster.custom(n),180,240);if(n===30&&!run.training)C.noteGwer(save.camilleLore,'met')}else if(n===T.FLOOR){enemies.push(T.create('jole',++uid,104,181),T.create('noan',++uid,256,181))}else if(bossFloor(n)){spawn('boss',180,177,n);if(n>60&&!run.nightmare){const e=enemies.find(v=>v.type==='boss');e.damage=24+Math.floor(n/10)*2}if(X.isUndeadFloor(n)){spawnUndead('spectre',76,160,n);spawnUndead('revenant',283,160,n)}else if(tier>=1){spawnExpansion(n<=45?'flare':'prism',76,160,n);spawnExpansion(n<=45?'cinder':'hollow',283,160,n)}}else if(n>=31&&n<=45){const slots=spawnSlots.slice();for(const kind of ChapterRoster.wave(n,run.route==='elite',run.seed||0)){const data=ChapterRoster.lava[kind],pos=takeSlot(slots,data.r);if(pos)spawnChapter(data,...pos)}}else if(U.waves[n]){const slots=spawnSlots.filter(([x,y])=>free(x,y,16));for(const kind of U.waves[n]){const pos=takeSlot(slots,U.catalogue[kind].r);if(pos)spawnUndead(kind,...pos,n)}}else{let count=X.waveSize(n);let types=n===1?['slime']:n===2?['slime','wolf']:['slime','wolf','wisp'];let slots=spawnSlots.slice();slots=slots.filter(([x,y])=>free(x,y,n>30?18:15));for(let i=0;i<count&&slots.length;i++){const kind=n>30?(n<=45?['cinder','demon','flare']:['hollow','shade','prism'])[(i+n)%3]:types[(i+n)%types.length],r=n>30?X.enemies[kind].r:ENEMY[kind].r,pos=takeSlot(slots,r);if(!pos)continue;if(n>30)spawnExpansion(kind,...pos,n);else spawn(kind,...pos,n)}}if(room?.mapArt==='cave-v1'&&!room.layout){for(const e of enemies){if(!free(e.x,e.y,e.r)){const pos=N.caveSlots.filter(([x,y])=>free(x,y,e.r)&&enemies.every(v=>v===e||Math.hypot(v.x-x,v.y-y)>=v.r+e.r+3)).sort((a,b)=>Math.hypot(a[0]-e.x,a[1]-e.y)-Math.hypot(b[0]-e.x,b[1]-e.y))[0];if(pos){[e.x,e.y]=pos}}}}if(run.nightmare){const d=X.nightmareBosses[n];if(d&&bossFloor(n)){const e=enemies.find(v=>v.type==='boss');Object.assign(e,{name:d.name,theme:d.theme,damage:d.damage,nightmarePattern:d.pattern,nightmareArt:d.art});room.name=d.name}const m=X.nightmareScale(n);for(const e of enemies){e.damage=Math.round(e.damage*m.damage);e.speed*=m.speed;e.nightmare=true}}populateTormentRoom(takeSlot,spawnSlots);if(n<=3&&!coop&&!run.challenge&&run.route==='combat'){for(const e of enemies)e.damage=Math.max(1,Math.round(e.damage*.85))}if(run.route==='elite'){const a=X.eliteAffixes[run.eliteAffix];for(const e of enemies){empowerElite(e,run.eliteAffix);e.speed*=activeTorment().eliteSpeed;}if(a)room.name+=' · '+a.name;if(!run.challenge&&!X.isForestFloor(n))room.name+=' · Champion'}balanceEncounter();if(modal)closeModal();if(['rest','treasure','event','pact','biome-event'].includes(run.route)){if(run.route==='biome-event')run.biomeEventIndex=X.biome(n);enemies=[];clear=true;persist();specialRoom();return}persist();showEntrance(room.name,(run.nightmare?'Cauchemar · ':'')+'Étage '+n,UI.room(bossFloor(n)?'boss':checkpoint(n)?'checkpoint':run.route));notify(bossFloor(n)?(n===T.FLOOR?'DEMI-BOSS · Joé et Noan':n===8?'MINI-BOSS · Blop Violet':n===15?'BOSS · Roi Blop Rouge':'BOSS · Observe les zones rouges'):'Étage '+n+' · '+room.name,2);updateHUD();if(n===T.FLOOR)openTwinIntro()}
function spawn(type,x,y,n){const d=ENEMY[type],tier=Math.floor((n-1)/5);enemies.push({id:++uid,type,x,y,r:d.r,hp:d.hp,max:d.hp,speed:d.speed*(1+Math.min(tier,12)*.035),damage:d.damage+Math.min(16,tier*2),cd:rnd(.4,1.3),slow:0,cast:null,phase:0,flash:0})}
function spawnChapter(data,x,y,options){const e=Chapter.make(data,++uid,x,y,clock,options);enemies.push(e);return e;}
function spawnExpansion(kind,x,y,n){const d=X.enemies[kind];spawn(d.type,x,y,n);const e=enemies.at(-1);Object.assign(e,{name:d.name,theme:d.color,r:d.r,speed:d.speed,damage:d.damage,expansionKind:kind})}
function spawnUndead(kind,x,y,n){enemies.push(U.create(kind,++uid,x,y,n,!!(coop?.role==='host'&&partner)))}
function createBlop(color,id,x,y,summoned=false){
 const d=B.colors[color];
 const scale=(summoned?.65:1)*(coop?.role==='host'&&partner?1.35:1);
 const max=Math.round(d.hp*scale);
 return {id,type:d.type,blop:color,x,y,r:d.r,hp:max,max,speed:d.speed,damage:d.damage,summoned,phase:0,cd:1.1,slow:0,cast:null,flash:0};
}
function spawnBlop(color,x,y,summoned=false){
 const d=B.colors[color];if(!d||!free(x,y,d.r))return null;
 const e=createBlop(color,++uid,x,y,summoned);
 if(summoned)HBalance.apply(e,floor,{coop:coop?.role==='host'&&!!partner,tormentHealth:activeTorment().hp});
 enemies.push(e);return e
}
function migrateForestResume(){
 if(!X.isForestFloor(floor)||run.side||['camille','merchant','secret'].includes(run.route))return;
 // An offered event keeps the choices and rewards it had when the run was saved.
 if(floor>=11&&floor<=14&&run.route==='biome-event'&&run.specialResolved!==floor&&run.biomeEventIndex==null)run.biomeEventIndex=1;
 const rebuild=!room.forest,replaceUndead=enemies.some(e=>e.undead);
 if(!rebuild&&!replaceUndead)return;
 if(rebuild){
  room=dungeonRoom(floor,null);
  const affix=X.eliteAffixes[run.eliteAffix];
  if(affix&&run.route==='elite')room.name+=' · '+affix.name;
 }
 if(replaceUndead){
  const lineup=B.floors[floor],eliteAffix=X.eliteAffixes[run.eliteAffix]?.hp||1;
  // Dead enemies may already have been removed from the snapshot.
  let slot=Math.max(0,lineup.length-enemies.filter(e=>!e.summoned).length);
  enemies=enemies.map(e=>{
   if(!e.undead)return e;
   const blop=createBlop(lineup[slot++%lineup.length],e.id,e.x,e.y,e.summoned===true);
   if(run.route==='elite'||e.elite)empowerElite(blop,run.eliteAffix);
   Object.assign(blop,{hp:e.hp,max:e.max,champion:e.champion,lootResolved:e.lootResolved,
    burnUntil:e.burnUntil,burnDamage:e.burnDamage,poisonUntil:e.poisonUntil,poisonDamage:e.poisonDamage,dotAt:e.dotAt,slow:e.slow||0});
   HBalance.apply(blop,floor,{eliteAffix},true);
   return blop;
  });
  shots=shots.filter(s=>!s.enemy);
  hazards=hazards.filter(h=>h.kind!=='crypt-miasma');
 }
 if(!rebuild)return;
 const forest=globalThis.VBForestLayout,reachable=forest.survey(room,p.r);
 const walkable=(a,r)=>free(a.x,a.y,r)&&reachable?.has(a.x,a.y);
 if(!walkable(p,p.r))[p.x,p.y]=room.forest.entry;
 for(const enemy of enemies){
  if(enemy.hp<=0||walkable(enemy,enemy.r))continue;
  const position=room.spawn.find(([x,y])=>free(x,y,enemy.r)&&enemies.every(e=>e===enemy||e.hp<=0||Math.hypot(x-e.x,y-e.y)>=enemy.r+e.r+3));
  if(position){
   [enemy.x,enemy.y]=position;
   enemy.path=null;enemy.cast=null;enemy.rush=null;enemy.gelMove=null;
  }
 }
 for(const drop of pendingGroundLoot())if(drop&&!walkable(drop,p.r)){
  const [x,y]=room.spawn.reduce((a,b)=>Math.hypot(b[0]-drop.x,b[1]-drop.y)<Math.hypot(a[0]-drop.x,a[1]-drop.y)?b:a);
  drop.x=x;drop.y=y;
 }
}
function notify(s,t=2){$('toast').textContent=s;toastUntil=clock+t}
function owned(id){return !!run?.powers.has(id)}
function rank(id){return run?.ranks[id]||0}
const upgradeDesc={ricochet:'Rebond plus puissant (+10 % de dégâts de base).',pierce:'Une cible supplémentaire traversée / frappée.',shock:'Onde plus large de 8 px et plus puissante.',shield:'Recharge du bouclier réduite de 2 s.',split:'Projectiles ou frappes secondaires plus puissants.',frost:'Ralentissement plus long de 0,5 s.',execute:'Seuil d’exécution augmenté de 2,5 points.',heal:'Récupère 2 PV de plus après chaque salle.'}
let modalEpoch=0;
function showModal(title,desc,buttons){if(localOpen)closeLocal();const epoch=++modalEpoch;disposeParagon?.();disposeParagon=null;jonathanDialogue=0;$('jonathan-dialogue').hidden=true;$('paragonPage').hidden=true;modal=true;resetInput();$('overlay').hidden=false;$('overlay').classList.remove('npc-overlay');const m=$('modal');m.classList.remove('camille-dialogue','camille-counter','refuge-menu','expedition-result','power-map-modal','build-pixel-panel','synergy-pixel-panel','lou-dialogue','npc-dialogue','fountain-dialogue','augment-panel','forge-panel','portal-selection','rescue-dialogue','lou-shortcuts','run-choices','power-panel','route-panel','run-event','endgame-panel','vb-workshop','vb-torment','arsenal-panel','victory-panel','vb-portal-panel','vb-codex','vb-collection-panel','skill-manager');$('interaction').hidden=true;m.replaceChildren();let h=document.createElement('h2');h.textContent=title;m.append(h);let d=document.createElement('p');d.textContent=desc;m.append(d);for(const b of buttons){let btn=document.createElement('button');if(b.id)btn.dataset.action=b.id;btn.disabled=!!b.disabled;if(b.tone){btn.style.borderLeft='4px solid '+b.tone;btn.style.setProperty('--rarity',b.tone)}if(b.secondary)btn.className='secondary';if(b.illustration){const img=document.createElement('img');img.className='vb-gear-choice-icon';img.src=b.illustration;img.alt='';img.width=32;img.height=32;btn.classList.add('vb-gear-choice');btn.append(img)}let strong=document.createElement('strong');strong.textContent=b.title;btn.append(strong);if(b.desc){let small=document.createElement('small');small.textContent=b.desc;btn.append(small)}btn.onclick=()=>{if(!btn.disabled&&modal&&epoch===modalEpoch)b.fn()};m.append(btn)}}
function closeModal(){modalEpoch++;disposeParagon?.();disposeParagon=null;jonathanDialogue=0;$('jonathan-dialogue').hidden=true;$('paragonPage').hidden=true;modal=false;$('overlay').hidden=true;$('overlay').classList.remove('npc-overlay');resetInput();focusGame()}
let guestTwinLine=-1;
function openTwinIntro(guest=false){
 const [id,line]=T.dialogue[run.twinIntroProgress]||[];
 if(guest)guestTwinLine=run.twinIntroProgress;
 if(!id)return;
 const last=run.twinIntroProgress===T.dialogue.length-1;
 npcDialogue({title:T.CONFIG[id].name,description:'« '+line+' »',portraitSrc:BossArt.portrait(id),
  portraitClass:'twin-dialogue-portrait',buttons:guest?[]:[{title:last?'Engager le combat':'Continuer',fn:()=>{
   run.twinIntroProgress++;
   if(last)closeModal();else openTwinIntro();
   persist();
  }}]});
 twinAnimation.preload();
 const frame=$('modal').querySelector('.twin-dialogue-portrait');
 const canvas=document.createElement('canvas');
 canvas.width=88;canvas.height=88;canvas.className='twin-speech';canvas.hidden=true;
 canvas.setAttribute('aria-hidden','true');
 frame?.append(canvas);
 twinSpeech={id,canvas,last:-1};
}
function openJonathanDialogue(e,stage,guest=false){
 jonathanDialogue=stage;modal=true;resetInput();$('overlay').hidden=true;$('paragonPage').hidden=true;
 const box=$('jonathan-dialogue');box.hidden=false;$('jonathan-portrait').src=BossArt.portrait('jonathan');$('jonathan-line').textContent=J.DIALOGUES[stage-1];
 const btn=$('jonathan-continue');btn.disabled=guest;btn.textContent=guest?'En attente du chef…':'Continuer';btn.onclick=()=>{if(guest||e.hp<=0||mode!=='dungeon'||floor!==J.CONFIG.floor||jonathanDialogue!==stage)return;e.active=true;closeModal();persist();updateHUD()};updateHUD()
}
function runMods(){const m=X.mods(run);if(p?.camilleHaste)m.haste=(m.haste||0)+p.camilleHaste;if(run)for(const [k,v] of Object.entries(V.mods(run,save.role,clock)))m[k]=(m[k]||0)+v;if(!coop)for(const [k,v] of Object.entries(X.awakenedMods(run,save.role,clock)))m[k]=(m[k]||0)+v;if(run?.altarBlessing>0)m.damage=(m.damage||0)+.12;return m}
function alchemyPanel(){if(mode!=='town'||coop)return;const s=save.expansion;showModal('Atelier d’alchimie','Poussières : '+s.dust+' · Potions fabriquées : '+s.brewed+' · 10 unités maximum par type.',[...Object.entries(X.potions).map(([id,d])=>({id:'brew-'+id,title:d.name+' · '+s.potions[id]+'/10',desc:d.desc+' · '+X.brewPrice(s,d)+' poussières'+(s.brewed<d.need?' · Débloqué après '+d.need+' fabrications':''),disabled:s.brewed<d.need||s.dust<X.brewPrice(s,d)||s.potions[id]>=10,fn:()=>{if(mode==='town'&&!coop&&X.brew(save,id)){persist();alchemyPanel()}}})),{title:'Retour',secondary:true,fn:heroHub}])}
function potionPanel(){if(mode!=='dungeon'||clear||modal||coop||run?.training||run?.challenge||clock<(run.potionAt||0))return;showModal('Potions','Recharge partagée : '+(save.expansion.professions.alchemy==='quick'?15:18)+' s. Les potions consommées sont définitivement retirées du sac.',[...Object.entries(X.potions).map(([id,d])=>({id:'drink-'+id,title:d.name+' ×'+save.expansion.potions[id],desc:d.desc,disabled:!save.expansion.potions[id]||id==='heal'&&p.hp>=p.max,fn:()=>{if(usePotion(id))closeModal()}})),{title:'Annuler',secondary:true,fn:closeModal}])}
function usePotion(id){if(mode!=='dungeon'||clear||coop||run?.training||run?.challenge||!X.potions[id]||!save.expansion.potions[id]||clock<(run.potionAt||0)||id==='heal'&&p.hp>=p.max)return false;save.expansion.potions[id]--;run.potionAt=clock+(save.expansion.professions.alchemy==='quick'?15:18);if(id==='heal')healPlayer(p.max*.3*(1+(p.gearBonuses?.potionHeal||0)));if(id==='heal'&&p.gearBonuses?.potionDamage)p.potionOffenseUntil=clock+6;if(id==='fury')run.furyUntil=clock+8;if(id==='ward')p.inv=Math.max(p.inv,1.2);persist();return true}
function healPlayer(n){const m=runMods();p.hp=Math.min(p.max,p.hp+n*(1+(p.paragon?.heal||0)+(m.heal||0)+(p.gearBonuses?.healingReceived||0)+(p.camilleHeal||0)+(p.statueHeal||0))*(X.activeCurse(run)?.heal||1))}
function formatRunChoices(className){
 const m=$('modal');
 m.classList.add('run-choices',className);
 // Focus the heading for sequential keyboard navigation without preselecting a power.
 m.children[0].tabIndex=-1;
 m.children[0].focus?.({preventScroll:true});
 return m;
}
function powerMilestone(v){
 const next=rank(v.id)+1;
 return X.synergies.find(s=>!X.activeSynergies(run).includes(s)&&
  s.requires.includes(v.id)&&s.requires.every(id=>id===v.id?next>=3:owned(id)&&rank(id)>=3))?.name||
  X.evolutionState(run).find(e=>!e.active&&e.requires.includes(v.id)&&
   e.progress.every(step=>(step.id===v.id?next:step.rank)>=step.cap))?.name||
  (next===X.powerCap(v)&&next>1?'Rang maximal':'');
}
function renderPowerArt(power){return UI.powerArt(power,X.powerSchool(power.id).name,p.weaponKind)}
function styleAugmentChoices(options,awakening){
 const m=$('modal'),[heading,description,...buttons]=Array.from(m.children);
 const crest=UI.art('level-crest','run-level-crest');
 heading.append(crest);
 const cards=document.createElement('div');cards.className='run-choice-grid';
 const footer=document.createElement('div');footer.className='run-choice-footer';
 for(const btn of buttons){
  const v=options.find(o=>'power-'+o.id===btn.dataset.action);
  if(!v){
   const count=document.createElement('b');
   count.textContent='×'+(run.rerolls||0);
   btn.classList.add('run-reroll');
   btn.setAttribute('aria-label','Relancer les choix · '+(run.rerolls||0)+' disponible(s)');
   btn.replaceChildren(UI.art('reroll'),count);
   footer.append(btn);
   continue;
  }
  const school=X.powerSchool(v.id),current=rank(v.id),cap=X.powerCap(v);
  btn.classList.add('run-choice','power-choice');btn.style.borderLeft='';
  btn.dataset.powerType=UI.cardType(v);
  btn.dataset.school=school.name;
  if(Number.isInteger(v.rarity))btn.dataset.rarity=v.rarity;
  const [name,desc]=Array.from(btn.children);
  const medal=document.createElement('span');medal.className='run-medallion';
  medal.append(renderPowerArt(v));
  const copy=document.createElement('span');copy.className='run-choice-copy';
  const tag=document.createElement('small');tag.className='run-tag';
  tag.textContent=v.awakening?'Éveil':v.requires?'Fusion'+(v.role?' · '+V.names[v.rarity]:''):v.role?V.names[v.rarity]:school.name;
  copy.append(tag,name,desc);
  const meter=document.createElement('span');meter.className='power-progression';
  const ranks=document.createElement('span');ranks.className='power-ranks';ranks.textContent='Rang '+current+' / '+cap+' → '+(current+1);
  meter.append(UI.progress(current,cap),ranks);
  const milestone=powerMilestone(v);
  if(milestone){
   btn.dataset.milestone='true';
   const mark=document.createElement('span');mark.className='power-milestone';mark.textContent=milestone;
   meter.append(mark);
  }
  btn.replaceChildren(medal,copy,meter);cards.append(btn);
 }
 m.replaceChildren(heading,description,cards,...(awakening?[]:[footer]));
 formatRunChoices('power-panel');
}
function choosePower(){if(!run||!run.pending||run.training)return false;
 const awakening=V.isAwakening(run,save.role);const valid=v=>v&&(v.role?V.valid(v,run,save.role,awakening):!awakening&&(rank(v.id)<X.powerCap(v))&&(!v.requires||v.requires.every(owned)));
 let options=(Array.isArray(run.offerIds)?run.offerIds.map(id=>POWERS.find(v=>v.id===id)).filter(valid):[]);
 if(!options.length){options=V.offers(POWERS,run,save.role,floor,awakening,X.offers);run.offerIds=options.map(v=>v.id)}
 if(!options.length){run.pending=0;run.offerIds=null;persist();return false}
 const current=run,offers=run.offerIds;persist();
 const alternatives=POWERS.filter(v=>!offers.includes(v.id)&&valid(v));
 showModal(awakening?'Éveil du guerrier':'Niveau supérieur','Niv. '+(run.level-run.pending+1)+' · Choisis un pouvoir',[
  ...options.map(v=>({
   id:'power-'+v.id,tone:v.role?V.colors[v.rarity]:v.requires?'#edc77a':X.powerSchool(v.id).tone,title:v.name,
   desc:v.role?v.levels[rank(v.id)]:rank(v.id)&&upgradeDesc[v.id]?upgradeDesc[v.id]:v.desc+(rank(v.id)&&v.mods?(rank(v.id)>=2?' · Demi-effet à ce rang':' · Effet cumulé'):''),
   fn:()=>{
    if(run!==current||run.offerIds!==offers||!run.pending||!valid(v))return;
    const before=runMods().hp||0,milestone=powerMilestone(v);
    run.powers.add(v.id);run.ranks[v.id]=rank(v.id)+1;
    const after=runMods().hp||0;
    if(after!==before){
     const old=p.max,hpFactor=p.camilleFactors?.hp||1;
     p.max=Math.round((p.baseMax||old/(1+before)/hpFactor)*(1+after)*hpFactor);
     p.hp=Math.min(p.max,p.hp+p.max-old);
    }
    run.pending--;run.offerIds=null;closeModal();persist();
    X.tone(milestone||v.requires?'room':'active',clock);
    const school=X.powerSchool(v.id);
    showEntrance(v.name,milestone||'Rang '+rank(v.id)+' / '+X.powerCap(v),{art:renderPowerArt(v),color:school.tone,feedback:true});
    if(v.requires)emitRunArt('fusion',p.x,p.y-8);
    if(!choosePower()&&clear)afterClear();
   }
  })),
  ...(awakening?[]:[{id:'reroll',title:'Relancer',disabled:!run.rerolls||!alternatives.length,fn:()=>{
   if(run!==current||run.offerIds!==offers||!run.rerolls)return;
   const next=V.offers(alternatives,run,save.role,floor,false,X.offers);
   if(!next.length)return;
   run.rerolls--;run.offerIds=next.map(v=>v.id);persist();choosePower();
  }}])
 ]);
 styleAugmentChoices(options,awakening);return true;
}
function powerById(id){return POWERS.find(power=>power.id===id)}
function powerName(id){return powerById(id)?.name||id}
function buildCombinations(){
 const activeSynergies=X.activeSynergies(run);
 return [
  ...X.synergies.map(entry=>({...entry,category:'synergy',active:activeSynergies.includes(entry),requirements:entry.requires.map(id=>({id,rank:rank(id),cap:3}))})),
  ...POWERS.filter(power=>power.requires).map(entry=>({...entry,category:'fusion',active:owned(entry.id),requirements:entry.requires.map(id=>({id,rank:rank(id),cap:entry.requireRank||1}))})),
  ...X.evolutionState(run).map(entry=>({...entry,category:'evolution',requirements:entry.progress})),
 ];
}
function decorateBuildRows(panel,rows){
 rows.forEach((row,index)=>{
  const button=panel.children[index+2];
  if(!button)return;
  button.classList.add('build-art-row');
  if(row.power)button.prepend(renderPowerArt(row.power));
  else if(row.art)button.prepend(UI.art(row.art));
 });
}
function synergyPanel(){
 if(mode!=='dungeon'||!run||coop?.role==='guest')return;
 const entries=buildCombinations(),labels={synergy:'Synergie',fusion:'Fusion',evolution:'Évolution'};
 showModal('Synergies et fusions','Les synergies et évolutions s’activent automatiquement. Les fusions se choisissent au niveau supérieur.',[
  ...entries.map(entry=>({title:entry.name,desc:labels[entry.category]+' · '+entry.desc.replace(/^Fusion\s*:\s*/,''),disabled:true,fn:()=>{}})),
  {title:'Retour au build',secondary:true,fn:()=>{closeModal();buildPanel()}},
 ]);
 const panel=$('modal');panel.classList.add('build-pixel-panel','synergy-pixel-panel');
 const grid=document.createElement('div');grid.className='synergy-pixel-list';
 const back=panel.lastElementChild;
 entries.forEach(entry=>{
  const source=panel.children[2],card=document.createElement('article');
  card.className='synergy-card';card.dataset.active=entry.active?'yes':'no';card.dataset.category=entry.category;
  const header=document.createElement('header');
  header.append(renderPowerArt(entry),...source.children);
  source.remove();
  const graph=document.createElement('div');graph.className='synergy-graph';
  graph.style.setProperty('--parts',String(entry.requirements.length));
  for(const step of entry.requirements){
   const cell=document.createElement('div'),label=document.createElement('strong'),level=document.createElement('small');
   cell.className='synergy-node';cell.dataset.ready=step.rank>=step.cap?'yes':'no';
   label.textContent=powerName(step.id);level.textContent=step.rank+'/'+step.cap+' requis';
   cell.append(renderPowerArt({id:step.id}),label,level);graph.append(cell);
  }
  const result=document.createElement('p');result.className='synergy-result';
  const eligible=entry.requirements.every(step=>step.rank>=step.cap);
  result.textContent=entry.active?'Activée':eligible&&entry.category==='fusion'?'Disponible à la montée de niveau':'Prérequis manquants';
  card.append(header,graph,result);grid.append(card);
 });
 panel.insertBefore(grid,back);
}
function ultimatePanel(){
 const path=X.ultimateEvolution(run,save.role);
 showModal('Évolution de l’ultime',coop?'Évolution réservée au solo.':'Rang '+path.tier+'/3 · '+path.score+' rangs cumulés sur les trois pouvoirs.',[
  {title:path.requires.map(id=>powerName(id)+' '+rank(id)+'/5').join(' · '),desc:'Rang II à 6 : +15 % dégâts. Rang III à 10 : +25 % dégâts et '+path.name+' (6 s) · '+path.desc,disabled:true,fn:()=>{}},
  {title:'Retour au build',secondary:true,fn:()=>{closeModal();buildPanel()}},
 ]);
 const panel=$('modal');panel.classList.add('build-pixel-panel');
 decorateBuildRows(panel,[{art:'bastion'}]);
 panel.querySelector('.build-art-row').append(UI.progress(path.tier,3));
}
function powerMap(){
 if(!run||mode!=='dungeon'||coop?.role==='guest')return;
 showModal('Constellation des pouvoirs','Déplace la carte, zoome et touche un nœud pour consulter ses effets.',[{id:'map-back',title:'Retour au build',secondary:true,fn:()=>{closeModal();buildPanel()}}]);
 const panel=$('modal'),bar=document.createElement('div'),detail=document.createElement('p'),viewport=document.createElement('div'),surface=document.createElement('div'),board=document.createElement('div'),links=document.createElement('div');
 panel.classList.add('power-map-modal','build-pixel-panel');
 bar.className='power-map-tools';detail.className='power-map-detail';detail.textContent='Choisis un pouvoir ou une combinaison.';
 detail.setAttribute('role','status');viewport.className='power-map-viewport';surface.className='power-map-surface';board.className='power-map-board';links.className='power-map-links';
 links.setAttribute('aria-hidden','true');viewport.append(surface);surface.append(board);board.append(links);
 const schools=['Braise','Givre','Tempête','Vitalité','Venin','Bastion','Combat'],positions=new Map();
 const groups=schools.map(name=>POWERS.filter(v=>!v.requires&&X.powerSchool(v.id).name===name));
 const combos=buildCombinations(),pitch=152,stepY=72,comboY=65+Math.max(...groups.map(group=>group.length))*stepY;
 const width=pitch*schools.length+12,height=comboY+Math.ceil(combos.length/schools.length)*stepY+15;
 board.style.width=width+'px';board.style.height=height+'px';
 function addNode(v,x,y){
  positions.set(v.id,{x:x+68,y:y+27});
  const btn=document.createElement('button'),title=document.createElement('strong'),sub=document.createElement('small');
  btn.className='power-map-node';btn.dataset.power=v.id;btn.dataset.active=(v.active??owned(v.id))?'yes':'no';
  btn.style.setProperty('--x',x+'px');btn.style.setProperty('--node-tone',X.powerSchool(v.id).tone);
  btn.style.setProperty('--y',y+'px');title.textContent=v.name;
  sub.textContent=v.category?(v.active?'Activée':{synergy:'Synergie',fusion:'Fusion',evolution:'Évolution'}[v.category]):rank(v.id)+'/'+X.powerCap(v);
  btn.append(renderPowerArt(v),title,sub);
  btn.onclick=()=>{detail.textContent=v.name+' · '+v.desc+(v.requirements?' · '+v.requirements.map(p=>powerName(p.id)+' '+p.rank+'/'+p.cap).join(' + '):' · Rang '+rank(v.id)+'/'+X.powerCap(v))};
  board.append(btn);
 }
 groups.forEach((list,col)=>{
  const head=document.createElement('strong');head.className='power-map-school';head.style.setProperty('--x',(8+col*pitch)+'px');head.textContent=schools[col];board.append(head);
  list.forEach((v,row)=>addNode(v,8+col*pitch,40+row*stepY));
 });
 combos.forEach((v,index)=>addNode(v,8+(index%schools.length)*pitch,comboY+Math.floor(index/schools.length)*stepY));
 for(const combo of combos)for(const step of combo.requirements){
  const a=positions.get(step.id),b=positions.get(combo.id);if(!a||!b)continue;
  const line=document.createElement('i');line.style.left=a.x+'px';line.style.top=a.y+'px';
  line.style.width=Math.hypot(b.x-a.x,b.y-a.y)+'px';line.style.rotate=Math.atan2(b.y-a.y,b.x-a.x)+'rad';
  line.dataset.ready=step.rank>=step.cap?'yes':'no';links.append(line);
 }
 let zoom=.8;const resize=()=>{surface.style.width=width*zoom+'px';surface.style.height=height*zoom+'px';board.style.transform='scale('+zoom+')'};
 for(const [label,delta] of [['−',-.15],['+',.15],['Recentrer',0]]){
  const button=document.createElement('button');button.textContent=label;
  button.onclick=()=>{zoom=delta?Math.max(.5,Math.min(1.5,zoom+delta)):.8;resize();if(!delta){viewport.scrollLeft=0;viewport.scrollTop=0}};bar.append(button);
 }
 resize();
 let drag=null;
 viewport.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,moved:false}});
 viewport.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<8)return;drag.moved=true;viewport.setPointerCapture?.(e.pointerId);viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;e.preventDefault();
 });
 viewport.addEventListener('pointerup',()=>{drag=null});viewport.addEventListener('pointercancel',()=>{drag=null});
 panel.lastElementChild.before(bar,viewport,detail);
}
function buildPanel(){
 if(mode!=='dungeon'||modal||!run||coop?.role==='guest')return;
 const mods=runMods();
 const stats=[['Dégâts',mods.damage],['Cadence',mods.haste],['PV max',mods.hp],['Soins reçus',mods.heal],['Réduction des dégâts',mods.reduce],['Critique',mods.crit],['Vol de vie',mods.steal]]
  .filter(([,value])=>value).map(([label,value])=>label+' '+(value>0?'+':'')+Math.round(value*100)+' %');
 const rows=[
  {id:'build-ultimate',title:'Évolution de l’ultime',desc:'Rang '+(coop?1:X.ultimateEvolution(run,save.role).tier)+'/3',art:'bastion',fn:ultimatePanel},
  {id:'build-map',title:'Constellation des pouvoirs',desc:POWERS.length+' pouvoirs · prérequis et synergies',art:'level-crest',fn:powerMap},
  {id:'build-synergies',title:'Synergies et fusions',desc:X.activeSynergies(run).length+'/'+X.synergies.length+' synergies actives · '+POWERS.filter(v=>v.requires&&owned(v.id)).length+' fusions acquises',art:'synergy',fn:synergyPanel},
  ...Array.from(run.powers).map(powerById).filter(Boolean).map(power=>({
   power,title:power.name+' · Rang '+rank(power.id)+'/'+X.powerCap(power),
   desc:power.role?power.levels.slice(0,rank(power.id)).join(' · '):power.desc+(rank(power.id)>1?' · '+(upgradeDesc[power.id]||'Effet cumulé'):''),
   disabled:true,fn:()=>{},
  })),
 ];
 const curse=X.activeCurse(run);
 showModal('Build de l’expédition · Niv. '+run.level,[stats.join(' · ')||'Aucun bonus temporaire',curse?curse.name+' ('+run.curse.remaining+' combats restants)':''].filter(Boolean).join(' · '),[
  ...rows,{title:'Reprendre',secondary:true,fn:closeModal},
 ]);
 const panel=$('modal');panel.classList.add('build-pixel-panel');decorateBuildRows(panel,rows);
 const buttons=Array.from(panel.children).slice(2,-1);
 const resume=panel.lastElementChild;
 const destinations=document.createElement('div');destinations.className='build-destinations';
 destinations.append(...buttons.slice(0,3));
 const learned=document.createElement('section');learned.className='build-learned';
 const heading=document.createElement('h3');heading.textContent='Pouvoirs acquis';learned.append(heading);
 const collection=document.createElement('div');collection.className='build-power-grid';
 for(const button of buttons.slice(3)){
  const entry=document.createElement('article');entry.className='build-power-entry';
  entry.append(...button.children);collection.append(entry);button.remove();
 }
 if(collection.children.length)learned.append(collection);
 else {const empty=document.createElement('p');empty.textContent='Aucun pouvoir pour cette expédition.';learned.append(empty)}
 resume.classList.add('build-resume');
 panel.insertBefore(destinations,resume);panel.insertBefore(learned,resume);
}
function trackFind(item){if(!run||run.training||mode!=='dungeon'||coop?.role==='guest')return;run.findCount=(run.findCount||0)+1;const list=run.finds||(run.finds=[]);list.push({name:B.name(item),kind:item.kind,templateId:item.templateId,rarity:Number.isInteger(item.rarity)?item.rarity:-1});if(list.length>24)list.shift()}
const lootReveals=[];
function revealEquipment(item){lootReveals.push(item);advanceLootReveal()}
function advanceLootReveal(){
 const host=$('lootReveal');
 if(!host.hidden||!lootReveals.length||rescueScene||run?.rescueId||enemies.some(e=>R.people.lucine.floor===floor&&e.blop==='violet'&&!e.hp&&!save.rescues.lucine||R.people.hugo.floor===floor&&e.blop==='rouge'&&!e.hp&&!save.rescues.hugo))return;
 const item=lootReveals.shift(),data=B.cards[item.cardId],grade=!data&&B.grade(item);
 const card=document.createElement(data?'button':'div');
 card.className='loot-reveal-card'+(data?' vb-loot-card':'');
 card.dataset.rarity=String(item.rarity);
 card.style.setProperty('--loot-color',grade?.color||'#bc92f2');
 const name=document.createElement('strong');name.textContent=B.name(item);
 const label=document.createElement('small');label.textContent=data?B.bonusText(data.bonus):grade.name;
 if(data){
  card.type='button';
  card.setAttribute('aria-label',data.name+' · Passer la révélation');
  const more=document.createElement('em');more.textContent=data.description||'Carte découverte';
  card.append(globalThis.VBCollection.picture(item.cardId),name,label,more);
 }else{
  const chest=document.createElement('span');chest.className='loot-item-icon';chest.setAttribute('aria-hidden','true');
  const src=globalThis.VBGroundLoot.artPath(item);
  if(src){const img=document.createElement('img');img.src=src;img.alt='';img.width=40;img.height=40;img.style.imageRendering='pixelated';chest.append(img)}
  else chest.textContent=B.icon(item);
  card.append(chest,name,label);
 }
 host.replaceChildren(card);host.hidden=false;
 const close=()=>{if(host.children[0]===card){host.hidden=true;host.replaceChildren()}};
 if(data)card.onclick=close;
 card.addEventListener('animationend',e=>{if(e.target===card)close()});
 setTimeout(close,data?5200:3900);
}
function physicalDoors(){return !!N&&['cave-v1','forest','chapter'].includes(room?.mapArt)&&!!run&&!run.side&&!run.training}
function routesReady(){
 if(isLucineLesson())return false;
 if(mode!=='dungeon'||!run||!clear||run.side||run.training||rescueScene||run.rescueId||run.pending||sentinelRoom()||camilleRoom())return false;
 if(bossFloor(floor)&&run.victoryDecision!==floor)return false;
 return !['rest','treasure','event','pact','biome-event'].includes(run.route)||run.specialResolved===floor;
}
let doorCache;
function roomRouteOptions(next){
 return X.routeOptions(next,run.seed||0,{solo:!coop,challenge:!!run.challenge,pactSeen:run.pactSeen,secretSeen:run.secretSeen,lastCamilleFloor:run.lastCamilleFloor});
}
function plannedRoutes(){
 if(!routesReady())return [];
 if(doorCache?.run===run&&doorCache.room===room&&doorCache.floor===floor)return doorCache.doors;
 const next=floor+1,required=bossFloor(next)?'boss':checkpoint(next)?'checkpoint':null;
 const options=required?[{id:required}]:roomRouteOptions(next);
 const onMap=physicalDoors();
 const canReturn=checkpoint(floor)&&floor!==8&&(onMap||!bossFloor(floor));
 const doors=onMap?N.chooseDoors(options,run.seed||0,floor,required,canReturn):
  [...options,...(canReturn?[{id:'return'}]:[])].map(d=>({...d,route:required&&d.id===required?'combat':d.id}));
 doorCache={run,room,floor,doors:Object.freeze(doors.map(d=>Object.freeze(d)))};
 return doorCache.doors;
}
function exitDoors(){return physicalDoors()?plannedRoutes():[]}
function commitRoute(choice){
 if(coop?.role==='guest'||p.hp<=0||!plannedRoutes().includes(choice))return false;
 if(choice.id==='return'){finish(true);return mode!=='dungeon';}
 if(!confirmLeavingLoot())return false;
 if(checkpoint(floor)&&(room.forest||run.victoryDecision!==floor))run.streak++;
 loadFloor(floor+1,choice.route,true);
 return true;
}
function enterDoor(d){
 if(!d||modal||isLucineLesson()||!physicalDoors())return false;
 const live=exitDoors().find(v=>v.x===d.x&&v.id===d.id);
 return !!live&&Math.abs(p.x-live.x)<=16&&p.y<=143&&commitRoute(live);
}
function walkThroughDoor(d){if(isLucineLesson()||!physicalDoors()||!clear||modal||!d||d.y>=-.15||pendingGroundLoot().length)return false;return enterDoor(N.doorAt(exitDoors(),p))}
function victoryPanel(){
 const current=run,n=floor;
 const names={8:'Blop Violet',15:'Roi Blop Rouge',20:'Les Jumeaux de la Crypte',25:'Gwerotaur',30:'Jonathan, Le vrai Gwerotaur'};
 const risk=run.loot,streak=run.streak||0;
 showModal('Victoire','',[]);
 const m=$('modal');m.classList.add('victory-panel');
 globalThis.VBArsenalUI.victory(m,{
  name:run.legacyBossName||names[n]||ChapterRoster.custom(n)?.name||room.name,floor:n,secured:run.earned,risk,streak,yield:100+streak*15,
  deposit:Math.max(0,Math.min(risk,P.CAP-save.essence)),
  collect:pendingGroundLoot().length?returnForGroundLoot:null,
  return:n===8?null:()=>{
   if(run!==current||floor!==n||!clear||!modal)return;
   if(room.forest){
    run.victoryDecision=n;closeModal();persist();
    notify('Traverse le passage d’Amore pour sécuriser le butin.',4);
   }else finish(true);
  },
  descend:()=>{
   if(run!==current||floor!==n||!clear||!modal||run.victoryDecision===n)return;
   run.victoryDecision=n;if(!room.forest)run.streak=streak+1;closeModal();persist();
   if(!physicalDoors())routePanel();
  }
 });
}
function repairEliteRoom(){
 if(clear||run.side||run.route!=='elite')return;
 if(room.chapter){
  if(room.layout&&enemies.every(e=>e.hp<=0||free(e.x,e.y,e.r)))return;
  room=ChapterRooms.layout(floor,run.seed||0,null,true);
  for(const [i,e] of enemies.filter(e=>e.hp>0).entries()){
   [e.x,e.y]=room.spawn[i];e.path=null;e.cast=null;
   if(e.chapter){delete e.chapter.action;delete e.chapter.dash;delete e.chapter.wells;}
  }
  if(!free(p.x,p.y,p.r))[p.x,p.y]=room.chapter.entry;
  shots=[];hazards=[];trap=null;return;
 }
 const forest=room.forest,layouts=forest?globalThis.VBForestLayout:globalThis.VBDungeonLayouts;
 const reachable=layouts.survey(forest?room:room.blocks);
 const invalid=e=>e.hp>0&&(!free(e.x,e.y,e.r)||!forest&&!reachable?.seen.has(Math.round(e.y/12)*30+Math.round(e.x/12)));
 if(room.layout&&reachable&&!enemies.some(invalid))return;
 const replacement=layouts.layout(floor,run.seed||0,null,true);
 room={...replacement,name:room.name};
 const living=enemies.filter(e=>e.hp>0);
 for(const [i,e] of living.entries()){
  const [x,y]=room.spawn[i];
  e.x=x;e.y=y;e.path=null;e.cast=null;
 }
 if(!free(p.x,p.y,p.r))[p.x,p.y]=room.forest?.entry||[180,365]
 shots=[];hazards=[];trap=null;
}
function routePanel(){
 if(coop?.role==='guest'||p.hp<=0)return;
 const routes=plannedRoutes();
 if(!routes.length)return;
 const current=run,n=floor,next=n+1;
 showModal('Choisis ta prochaine porte','',[]);
 const panel=$('modal'),epoch=modalEpoch;
 const active=()=>modal&&epoch===modalEpoch&&run===current&&floor===n;
 globalThis.VBDoorUI.render(panel,{
  floor:n,routes,affix:routes.some(r=>r.id==='elite')?X.eliteAffixes[tormentAffix(next)]:null,
  extraElite:activeTorment().eliteExtra,
  curse:routes.some(r=>r.id==='pact')?X.curses[X.curseFor(next,run.seed||0)]:null,
  deposit:Math.max(0,Math.min(run.loot,P.CAP-save.essence)),
  pendingLoot:pendingGroundLoot().length,
  select:route=>{if(active())commitRoute(route)},
  close:()=>{if(active())closeRoutePanel()}
 });
}
function closeRoutePanel(){closeModal();interaction()}
function happeningRoom(resolve,talking){
 if(clemenceRoom()||!run.clemence&&End.clemenceOffered(floor,run.seed)){openClemence(resolve,talking);return}
 const variant=X.isForestFloor(floor)&&room.forest&&!coop?globalThis.VBHappenings.select(floor,run.seed||0):null;
 if(variant){forestHappening(variant,resolve);return}
 const event=X.happening(floor,run.seed||0);
 const allowed=v=>(!v.cost||p.hp>p.max*v.cost)&&(!v.spend||save.essence>=v.spend)&&
  (!v.rerolls||(run.rerolls||0)<X.eventRerollCap)&&(!v.curse||!X.activeCurse(run));
 showModal(event.name,event.desc,[
  ...event.choices.map(v=>({
   id:'event-'+v.id,title:v.name,desc:v.desc,disabled:!allowed(v),
   fn:()=>{
    if(!allowed(v))return;
    resolve(()=>{
     if(v.spend){save.essence-=v.spend;advanceSouls(0)}
     if(v.cost)p.hp-=p.max*v.cost;
     if(v.essence)run.earned+=creditEssence(v.essence,p.x,p.y);
     if(v.heal)healPlayer(p.max*v.heal);
     if(v.mastery)F.restore(p,v.mastery);
     if(v.rerolls)run.rerolls=Math.min(X.eventRerollCap,(run.rerolls||0)+v.rerolls);
     if(v.curse)run.curse={id:X.curseFor(floor,run.seed||0),remaining:3};
     if(v.xp)gainXP(v.xp);
     X.tone(v.cost||v.curse?'active':'room',clock);
     notify(v.desc,2.5);
    });
   }
  })),
  {id:'event-leave',title:'Poursuivre sans intervenir',secondary:true,fn:()=>resolve(()=>{})}
 ]);
 styleSpecialRoom('event');
}
function clemenceRoom(){return mode==='dungeon'&&run?.route==='event'&&run.clemence?.floor===floor}
function clemenceSpot(){
 if(run.clemence?.position)return run.clemence.position;
 const center={x:180,y:238};
 const spots=(room.spawn||X.slots).map(([x,y])=>({x,y})).filter(a=>free(a.x,a.y,12));
 return spots.sort((a,b)=>dist(a,center)-dist(b,center))[0]||center;
}
function openClemence(resolve,talking){
 if(!clemenceRoom()){
  run.clemence={floor,position:clemenceSpot(),answer:null,remaining:0};
  closeModal();persist();
  showEntrance('Des sanglots dans la salle','Approche-toi de Clémence',UI.room('event'));
 }
 EndArt.prepareNpc('clemence');
 if(!talking){closeModal();interaction();return;}
 const answer=yes=>resolve(()=>{
  run.clemence.answer=yes;
  run.clemence.remaining=yes?End.clemence.rooms:0;
  notify(yes?'Deux monstres supplémentaires pendant les trois prochains combats ordinaires ou élite.':'Clémence essuie ses larmes et te laisse poursuivre.',4);
 });
 npcDialogue({title:'Clémence',description:'« Je… je te rends la vie dure ? »',portraitSrc:EndArt.path('clemence'),portraitClass:'clemence-cry',buttons:[
  {id:'clemence-yes',title:'Oui, tu me rends la vie dure.',fn:()=>answer(true)},
  {id:'clemence-no',title:'Non, ça va. Prends ton temps.',fn:()=>answer(false)},
 ]});
}
function forestHappening(d,resolve){
 const H=globalThis.VBHappenings;
 const quote=d.id==='well'?H.risk(run.loot,run.seed||0,floor):null;
 const play=()=>{
  if(d.cost){if(p.hp<=p.max*d.cost)return;resolve(()=>{p.hp-=p.max*d.cost;run.altarBlessing=3});return}
  if(quote){
   if(!quote.cost)return;
   resolve(()=>{
    run.loot+=quote.payout-quote.cost;
    if(quote.success)healPlayer(p.max*.16);
    notify(quote.success?'Le puits te rend ton offrande, avec un bonus.':'Le puits a englouti ton offrande.',4);
   });return;
  }
  const b=room.forest.bounds;
  const points=d.id==='agility'?[.77,.59,.39,.2].map((t,i)=>{
   const y=b.y+b.h*t,x=180+(i%2===0?36:-36);
   return room.spawn.slice().sort((a,c)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(c[0]-x,c[1]-y))[0];
  }).map(([x,y])=>({x,y})):[];
  run.happening=H.start(d.id,floor,clock,points);
  clear=false;closeModal();
  if(d.waves)advanceHappening();
  else persist();
 };
 showModal(d.name,d.desc,[
  {id:'happening-play',title:d.cost?'Toucher l’autel':quote?'Risquer '+quote.cost+' essences':'Commencer',disabled:!!(d.cost&&p.hp<=p.max*d.cost||quote&&!quote.cost),fn:play},
  {id:'event-leave',title:'Poursuivre',secondary:true,fn:()=>resolve(()=>{})}
 ]);
 styleSpecialRoom('event');
}
function advanceHappening(){
 const H=globalThis.VBHappenings,state=run?.happening;
 if(!state||state.floor!==floor)return;
 const d=H.byId[state.id],done=H.finished(state,clock);
 if(done!==null){finishHappening(done);return}
 const wave=d.waves?.[state.turn];
 if(!wave||enemies.some(e=>e.hp>0))return;
 enemies=[];shots=[];hazards=[];
 const picks=room.spawn.slice().filter(([x,y])=>free(x,y,18));
 picks.sort((a,b)=>Math.abs(dist({x:a[0],y:a[1]},p)-130)-Math.abs(dist({x:b[0],y:b[1]},p)-130));
 for(const [index,color] of wave.entries()){
  const [x,y]=picks[index];
  if(color==='mirror'){
   spawn('wolf',x,y,floor);
   const e=enemies.at(-1),sword=p.weaponEquipped;
   Object.assign(e,{mirror:true,summoned:true,max:Math.round(115+floor*9),hp:Math.round(115+floor*9),
    damage:sword?19:14,style:sword?'sword':'gloves',weaponArt:sword?p.weaponArt:null,weaponEquipped:sword,weaponKind:p.weaponKind,
    role:HERO,face:0,walk:0,fx:0,fy:1,speed:83,name:'Reflet d’Anzalone'});
  }else if(color==='golden'){
   spawnBlop('ambre',x,y,true);
   const e=enemies.at(-1);e.golden=true;e.speed=102;e.hp=e.max=64;e.name='Blop doré';
  }else spawnBlop(color,x,y,true);
 }
 state.turn++;
 persist();
}
function finishHappening(won){
 const state=run?.happening;
 if(!state||run.specialResolved===floor)return;
 const d=globalThis.VBHappenings.byId[state.id];
 delete run.happening;
 run.specialResolved=floor;clear=true;shots=[];hazards=[];enemies=[];trap=null;
 if(won)run.earned+=creditEssence(d.reward,p.x,p.y);
 notify(won?'Épreuve réussie · +'+d.reward+' essences':'Épreuve terminée · la sortie est libre',4);
 persist();afterClear();
}
function tickHappening(){
 const state=run?.happening;
 if(!state)return;
 if(state.id==='agility'){
  const target=state.points[state.index];
  if(target&&dist(target,p)<17)state.index++;
  if(clock>=state.pulseAt){
   state.pulseAt=clock+1.6;
   const point={x:p.x,y:p.y,radius:23,end:clock+.77};
   state.hazards.push(point);
  }
  state.hazards=state.hazards.filter(h=>{
   if(clock<h.end)return true;
   if(dist(h,p)<h.radius+p.r&&p.inv<=0&&p.dash<=0){state.hits++;dmgPlayer(8)}
   effects.push({kind:'ring',x:h.x,y:h.y,r:h.radius,t:.25,max:.25,color:'#f7a16b'});
   return false;
  });
  if(mode!=='dungeon'||modal)return;
 }
 if(globalThis.VBHappenings.finished(state,clock)===false||state.id==='agility')advanceHappening();
}
function thinkHappeningEnemy(e,dt){
 if(!e.mirror&&!e.golden)return false;
 e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);e.cd-=dt;
 if(e.golden){
  const viable=room.spawn.filter(([x,y])=>Math.hypot(x-e.x,y-e.y)>64&&free(x,y,e.r));
  if(!e.goal||dist(e,e.goal)<22||clock>e.goalUntil){
   const [x,y]=viable.sort((a,b)=>Math.hypot(b[0]-p.x,b[1]-p.y)-Math.hypot(a[0]-p.x,a[1]-p.y))[0]||[e.x,e.y];
   e.goal={x,y};e.goalUntil=clock+2;
  }
  const v=unit(e.goal.x-e.x,e.goal.y-e.y);
  e.blopFace=globalThis.VBBlopArt.facing(v.x,v.y,e.blopFace);
  e.blopMoving=true;e.blopWalk=(e.blopWalk||0)+dt*3;
  pursuit(e,v,e.speed,dt,e.goal);return true;
 }
 const v=unit(p.x-e.x,p.y-e.y),reach=e.style==='sword'?67:47;
 e.attackAnim=Math.max(0,(e.attackAnim||0)-dt);
 if(e.cast){
  e.cast.time-=dt;if(e.cast.time>0)return true;
  const h=e.cast;e.cast=null;e.attackAnim=.28;e.cd=.62;
  effects.push({kind:'slash',x:e.x,y:e.y,a:Math.atan2(e.fy,e.fx),r:reach,t:.2,max:.2,color:'#cb8bc7'});
  if(segmentDist(p,h)<h.width+p.r)dmgPlayer(e.damage);
  return true;
 }
 e.fx=v.x;e.fy=v.y;e.face=(Math.round(Math.atan2(-v.x,v.y)/(Math.PI/4))+8)%8;
 e.moving=dist(e,p)>reach-8;
 if(e.cd<=0&&dist(e,p)<reach+9){e.cast=attackLine(e,v,reach,13,.52);return true}
 if(e.moving){pursuit(e,v,e.speed,dt);e.walk+=dt*8}
 return true;
}
function drawHappening(){
 const state=run?.happening;
 if(!state)return;
 const goal=state.points[state.index];
 if(goal){ellipse(goal.x,goal.y,16,8,'#75dac246');text((state.index+1)+'/'+state.points.length,goal.x,goal.y-12,'#bbf5df',10)}
 for(const h of state.hazards)telegraph({kind:'circle',x:h.x,y:h.y,radius:h.radius,time:h.end-clock,max:.77});
}
function styleSpecialRoom(route){
 const m=formatRunChoices('run-event'),heading=m.children[0];
 heading.classList.add('run-event-heading');heading.prepend(UI.icon(UI.room(route).icon));
}
function specialRoom(talking=false){
 const current=run,n=floor,route=run.route;
 if(run.specialResolved===n){afterClear();return}
 const resolve=fn=>{
  if(run!==current||floor!==n||run.specialResolved===n)return;
  run.specialResolved=n;fn();closeModal();persist();updateHUD();
  if(!choosePower())afterClear();
 };
 const leave={title:'Poursuivre',secondary:true,fn:()=>resolve(()=>{})};
 if(route==='event'){happeningRoom(resolve,talking);return}
 if(route==='biome-event'){
  const index=run.biomeEventIndex??X.biome(n);
  const d=X.biomeEvents[index];
  const forestRelic=index===1&&X.isForestFloor(n);
  const allowed=v=>(!v.cost||p.hp>p.max*v.cost)&&(!v.essence||save.essence>=v.essence);
  showModal(forestRelic?'Reliquaire des ruines forestières':d.name,forestRelic?'Un ancien serment est gravé sur la pierre, au milieu des racines.':d.desc,[...d.options.map(v=>({id:'biome-'+v.id,title:v.name,desc:v.desc,disabled:!allowed(v),fn:()=>{
   if(!allowed(v))return;
   resolve(()=>{
    if(v.cost)p.hp-=p.max*v.cost;
    if(v.essence){save.essence-=v.essence;advanceSouls(0)}
    if(v.heal)healPlayer(p.max*v.heal);
    if(v.xp)gainXP(v.xp);
    if(v.dust)save.expansion.dust+=v.dust;
   });
  }})),{...leave,title:'Repartir sans intervenir'}]);
 }else if(route==='rest'){
  showModal('Fontaine de soin','Un instant de répit.',[{title:'Se reposer · +22 % PV',fn:()=>resolve(()=>healPlayer(p.max*.22))}]);
 }else if(route==='pact'){
  const id=X.curseFor(n,run.seed||0),d=X.curses[id];
  showModal('Sanctuaire interdit',d.desc+' Survis à ces trois combats pour recevoir 8 poussières de forge.',[
   {id:'accept-pact',title:'Accepter · '+d.name,fn:()=>resolve(()=>{run.curse={id,remaining:3};notify('Pacte scellé · 3 combats',3)})},
   {...leave,id:'decline-pact',title:'Refuser et repartir'}
  ]);
 }else if(route==='treasure'){
  showModal('Cache de forge','Des restes de minerai réduit en poussière.',[{title:'Ouvrir · +3 poussières',fn:()=>resolve(()=>{save.expansion.dust+=3})}]);
 }
 styleSpecialRoom(route);
}
function gainXP(v){run.xp+=Math.round(v*(1+save.expansion.prestige*.05));while(run.xp>=run.next){run.xp-=run.next;run.level++;Audio.tone('level',clock);run.next=Math.min(500,Math.round(run.next*1.30+9));run.pending++}}
function roomCleared(){if(run?.practiceBoss){practiceBossCleared();return}if(run?.rushIndex!=null){rushClear();return}if(run?.happening){advanceHappening();return}if(run?.training||clear||!run||!['combat','elite','secret',undefined].includes(run.route)||enemies.some(e=>e.hp>0||Chapter.kept(e,clock))||run.crownScene?.until>clock)return;if(run.side){sideCleared();return}if(floor===T.FLOOR&&Object.values(run.twinFallen||{}).some(e=>e.end>clock)||floor===25&&run.gwerFallen?.deathAt+.9>clock)return;const rescued=R.discover(save.rescues,floor,enemies.find(e=>e.type==='boss'&&!e.hp))||R.discoverLou(save.rescues,floor,run.twinFallen);if(rescued)run.rescueId=rescued;delete run.roomThreat;clear=true;run.deepestCleared=Math.max(run.deepestCleared||0,floor);if(floor===T.FLOOR){const amount=P.essenceReward(true,save.paragon)+P.essenceReward(true,save.paragon);run.earned+=creditEssence(amount,180,180);gainXP(54);notify('Les Jumeaux de la Crypte sont vaincus !',3)}trap=null;shots=[];hazards=[];let boss=bossFloor(floor)||run.route==='secret';const roomLoot=Math.round((boss?12:2+Math.floor(floor/2))*(1+run.streak*.15));run.loot+=roomLoot;run.conquests=(run.conquests||0)+1;recordConquest();if(run.altarBlessing>0)run.altarBlessing--;if(!coop&&p.pet&&p.pet===save.expansion.pets.active&&X.petAdvance(save.expansion.pets))notify('Familier · rang '+X.petRank(save.expansion.pets.xp[p.pet])+' ! Bonus actualisé à la prochaine expédition.',4);if(run.guestReward&&partner){run.guestReward.loot+=roomLoot;run.guestReward.rooms=(run.guestReward.rooms||0)+1;if(checkpoint(floor)&&!run.guestReward.bosses.includes(floor))run.guestReward.bosses.push(floor)}if(checkpoint(floor)){save.expansion.cleared=Math.max(save.expansion.cleared,floor);save.expansion.lifetimeCleared=Math.max(save.expansion.lifetimeCleared||0,floor)}if(run.nightmare&&X.nightmareBosses[floor]&&run.route==='combat'&&save.expansion.nightmareCleared<floor){save.expansion.nightmareCleared=floor;notify('Cauchemar vaincu',4)}if(run.route==='secret'){const id=X.secretFor(floor);if(!save.expansion.secrets.includes(id))save.expansion.secrets.push(id);if(sentinelRoom()){run.sentinelState='won';if(run.sentinelBlessing!==true){run.sentinelBlessing=true;run.earned+=creditEssence(L.sentinel.reward,180,200);notify(L.sentinel.blessing+' · +'+L.sentinel.reward+' essences',4)}}}else if(boss&&!save.expansion.bosses.includes(floor)){save.expansion.bosses.push(floor);if(floor===8||floor===15||floor%10===0)save.blops.seals++}X.tone('room',clock);save.record=Math.max(save.record,floor);healPlayer((floor<=5&&!coop&&!run.challenge?5:2)+(p.heal||0)+(owned('heal')?5+2*(rank('heal')-1)+(boss?10:0):0)+(p.paragon?.rest?p.max*.03:0));if(coop?.role==='host'&&partner?.hp>0)partner.hp=Math.min(partner.max,partner.hp+Math.ceil(partner.max*.05));gainXP(boss?30:8);if(X.activeCurse(run)){run.curse.remaining--;if(run.curse.remaining===0){save.expansion.dust+=8;notify('Pacte accompli · +8 poussières de forge',4)}}persist();if(rescued){startRescue(rescued);return}if(!choosePower())afterClear()}
function sideCleared(){const d=X.sideDungeons[run.side];if(!d||clear)return;clear=true;run.deepestCleared=Math.max(run.deepestCleared||0,floor);shots=[];hazards=[];trap=null;run.conquests=(run.conquests||0)+1;recordConquest();run.loot+=floor===3?12:3;if(p.pet&&p.pet===save.expansion.pets.active)X.petAdvance(save.expansion.pets);healPlayer(2+(p.heal||0));gainXP(floor===3?30:8);if(floor===3&&!save.expansion.sideWins.includes(run.side))save.expansion.sideWins.push(run.side);persist();if(!choosePower())afterClear()}
function afterClear(){if(isLucineLesson()){lucineLessonPanel();return}if(sentinelRoom()){sentinelInteraction();return}if(!run.side&&bossFloor(floor)){if(run.victoryDecision!==floor)victoryPanel();else if(!physicalDoors())routePanel();return}if(physicalDoors())return;if(run?.side){const d=X.sideDungeons[run.side];showModal(floor===3?'Donjon conquis · '+d.name:'Salle '+floor+'/3 terminée',floor===3?'Le gardien est vaincu. Rentre au refuge.':'Poursuis vers le gardien.',[{id:'side-next',title:floor===3?'Retour victorieux':'Salle suivante',fn:()=>floor===3?finish(true):loadFloor(floor+1)},...lootReviewChoice()]);return}if(checkpoint(floor))routePanel();else notify('Salle nettoy\u00e9e \u00b7 consulte les portes',3)}
function finish(success){
 if(run)run.resultSuccess=!!success;
 if(mode!=='dungeon'||!run)return;
 if(run.side&&success&&(!clear||floor!==3))return;
 if(success&&!confirmLeavingLoot())return;
 delete run.groundLoot;
 $('roomEntrance').hidden=true;$('roomEntrance').replaceChildren();
 if(run.training){endTraining();return}
 delete run.sentinelBlessing;
 const depth=floor,loot=run.loot,secured=success?loot:Math.floor(loot*.25),earned=run.earned;
 const result=X.recordExpedition(save.expansion,run,depth,success,save.role,!coop);
 if(!coop&&endgameRewardsAllowed()&&End.record(save.endgame,run)&&run.torment)result.records.push(activeTorment().name);
 if(run.guestReward){
  run.guestReward.secured=success?run.guestReward.loot:Math.floor(run.guestReward.loot*.25);
  lastCoopReward={...run.guestReward,bosses:[...run.guestReward.bosses]};
 }
 const deposited=Math.max(0,Math.min(secured,P.CAP-save.essence));
 save.essence+=deposited;shownEssence=save.essence;souls=[];mode='result';
 X.recordRun(save.expansion,run,depth,success,save.role);
 if(success)save.expansion.wins++;
 save.expansion.kills+=run.kills||0;
 if(success&&(!save.expansion.bestTime||run.seconds<save.expansion.bestTime))save.expansion.bestTime=Math.max(1,Math.floor(run.seconds));
 X.tone(success?'room':'death',clock);
 persist();shots=[];hazards=[];
 showModal(success?'Retour victorieux':'Le donjon t’a vaincu','',[{id:'town',title:'Retour à Amore',fn:town}]);
 const panel=$('modal');panel.classList.add('expedition-result');
 UI.result(panel,{
  success,depth,loot,secured,earned,deposited,seconds:run.seconds,torment:activeTorment().name,
  rooms:run.conquests||0,kills:run.kills||0,bosses:Number.isSafeInteger(run.bossesDefeated)?run.bossesDefeated:null,
  combos:run.combos,champions:run.champions,records:result.records,dust:result.dust,findCount:run.findCount||0,
  finds:(run.finds||[]).slice().reverse().map(v=>({
   name:v.name,image:globalThis.VBGroundLoot.artPath(v),grade:v.rarity>=0?B.grade(v).name:'Récompense permanente',
  })),
 });
}
let forgeBusy=false;
const forgeIcons={sword:'⚔',gloves:'✊',dagger:'†',axe:'⚒',spear:'↟',bow:'➶',crossbow:'➶',staff:'✦',armor:'⛨'};
function forge(selectedId=null,outcome=null,filter='weapons'){
 if(mode!=='town'||coop?.role==='guest'||forgeBusy||!R.unlocked(save.rescues,'hugo'))return;
 const s=save.blops,selected=s.gear.find(e=>!e.legacy&&e.id===selectedId),quote=selected?P.quote(selected,save):null;
 if(!['weapons','armor','all'].includes(filter))filter='weapons';
 showModal('Forge de Hugo','',[]);const m=$('modal'),epoch=modalEpoch;m.classList.add('forge-panel');
 const el=(tag,cls='',value='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
 const btn=(label,fn,cls='',disabled=false)=>{const n=el('button',cls,label);n.type='button';n.disabled=!!disabled;n.onclick=()=>{if(!forgeBusy&&modal&&modalEpoch===epoch&&!n.disabled)fn()};return n};
 const header=el('div','forge-header'),portrait=el('img','forge-hugo');portrait.src='town/hugo-town.png';portrait.alt='Hugo';const title=el('div','forge-title');title.append(el('h2','','Forge de Hugo'),el('small','','Enchantement d’équipement'));const wallet=el('div','forge-wallet');wallet.append(el('strong','','◆ '+save.essence),el('small','','Essences · '+s.seals+' sceau(x)'));const close=btn('×',closeModal,'forge-close');close.setAttribute('aria-label','Quitter la forge');header.append(portrait,title,wallet,close);
 const body=el('div','forge-body'),station=el('section','forge-station'),bag=el('section','forge-bag');
 const itemSlot=el('div','forge-slot'),slotIcon=el('span','forge-item-icon',selected?B.icon(selected):'+');if(selected)slotIcon.style.color=B.grade(selected).color;
 itemSlot.append(slotIcon,el('strong','',selected?B.name(selected):'Choisis un équipement'),el('small','',selected?B.grade(selected).name:'Depuis ton inventaire'));
 if(selected)itemSlot.append(btn('Retirer',()=>forge(null,null,filter),'forge-remove'));
 const scene=el('div','forge-scene');scene.setAttribute('aria-hidden','true');
 scene.innerHTML='<svg viewBox="0 0 240 126" class="forge-anvil" xmlns="http://www.w3.org/2000/svg"><path d="M37 78h167l-19 14h-49v17h24v10H80v-10h24V92H70z" fill="#26313b" stroke="#718291" stroke-width="2"/><path d="M37 78h167l-19 14H70z" fill="#6a7987"/><path d="M83 69h72l17 5-17 5H83z" fill="#c6d4da" stroke="#586b7a"/><path d="M80 65v17m-17-8h17" stroke="#b48b51" stroke-width="5"/><path d="M24 120h192" stroke="#75553c" stroke-width="3"/></svg><div class="forge-hammer"><svg viewBox="0 0 90 100" xmlns="http://www.w3.org/2000/svg"><path d="M48 30L15 91l10 5 35-61z" fill="#8f5c38" stroke="#452e24" stroke-width="3"/><path d="M36 8l43 20-10 23-45-21z" fill="#80909f" stroke="#354250" stroke-width="3"/><path d="M36 8l43 20-8 5-44-20z" fill="#c3cdd6"/><path d="M24 30l45 21 3-8-45-21z" fill="#475662"/></svg></div><div class="forge-sparks">'+Array.from({length:7},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div>';
 const costs=el('div','forge-costs'),ess=el('div','forge-material');ess.append(el('span','forge-material-icon','◆'),el('div','','Essences'),el('strong','',quote?quote.cost+' / '+save.essence:'—'));costs.append(ess);
 const chance=el('div','forge-chance',quote?'+'+quote.level+' → +'+quote.next+'  ·  '+Math.round(quote.chance*1000)/10+' % de réussite':selected?'Rang maximal atteint':'Sélectionne un objet pour voir le coût.');
 const status=el('div','forge-status',outcome?(outcome.success?'SUCCÈS !  +'+outcome.level:'ÉCHEC · Rang +'+outcome.level+' conservé'): 'Prêt à forger');status.setAttribute('role','status');status.setAttribute('aria-live','polite');if(outcome)status.dataset.result=outcome.success?'success':'failure';
 const controls=el('div','forge-actions');
 const attempt=safe=>{
  if(forgeBusy||mode!=='town'||coop?.role==='guest'||!R.unlocked(save.rescues,'hugo')||!selected||!quote||modalEpoch!==epoch)return;
  // Resolve exactly once against the live inventory; animation never awards or debits a second time.
  const result=P.enchant(save,selected.id,quote.level,safe);if(!result){forge(selected.id,null,filter);return}
  forgeBusy=true;scene.classList.add('striking');status.textContent='Hugo forge ton équipement…';status.removeAttribute('data-result');for(const button of m.querySelectorAll('button'))button.disabled=true;
  p=makePlayer(p.x,p.y);persist();wallet.firstChild.textContent='◆ '+save.essence;wallet.lastChild.textContent='Essences · '+s.seals+' sceau(x)';ess.lastChild.textContent=result.cost+' / '+save.essence;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  for(const ms of (reduced?[0]:[220,740,1260]))setTimeout(()=>{if(modalEpoch===epoch&&forgeBusy)X.tone('hit',clock+ms/1000)},ms);
  setTimeout(()=>{forgeBusy=false;if(modal&&modalEpoch===epoch&&mode==='town'){X.tone(result.success?'loot':'hit',clock);forge(selected.id,result,filter)}},reduced?150:1700);
 };
 controls.append(btn('Forger',()=>attempt(false),'forge-primary',!quote||save.essence<quote.cost));
 if(quote?.safe)controls.append(btn('Garantir · 1 sceau',()=>attempt(true),'forge-safe',!s.seals||save.essence<quote.cost));
 station.append(itemSlot,scene,costs,chance,status,controls,el('small','forge-note','En cas d’échec, les essences sont consommées mais l’objet et son rang sont conservés.'));
 const bagHead=el('div','forge-bag-header');bagHead.append(el('h3','','Inventaire'),el('small','',''+s.gear.length+' objets'));const tabs=el('div','forge-tabs');for(const [id,label] of [['weapons','Armes'],['armor','Armures'],['all','Tout']]){const n=btn(label,()=>forge(selected?.id,null,id));n.setAttribute('aria-pressed',String(filter===id));tabs.append(n)}
 const list=el('div','forge-inventory');const items=s.gear.filter(e=>!e.legacy&&(P.quote(e,save)||e.enchant>=15)&&(filter==='all'||(filter==='armor'?e.kind==='armor':e.kind!=='armor'))).slice().sort((a,b)=>Number(Object.values(s.equipped).includes(b.id))-Number(Object.values(s.equipped).includes(a.id))||b.rarity-a.rarity||P.enchantLevel(b)-P.enchantLevel(a));
 for(const item of items){const tile=btn('',()=>forge(item.id,null,filter),'forge-inventory-item');tile.style.setProperty('--item-color',B.grade(item).color);tile.setAttribute('aria-pressed',String(item.id===selected?.id));tile.setAttribute('aria-label',B.name(item)+' · '+B.grade(item).name);tile.append(el('span','forge-inventory-icon',B.icon(item)),el('strong','',B.name(item)),el('small','',B.grade(item).name+(Object.values(s.equipped).includes(item.id)?' · Équipé':'')));if(!P.quote(item,save))tile.append(el('small','','MAX'));list.append(tile)}
 if(!items.length)list.append(el('p','forge-empty','Aucun équipement dans cette catégorie.'));
 bag.append(bagHead,tabs,list);body.append(station,bag);m.replaceChildren(header,body);
}
function lucine(){if(mode==='town'&&coop?.role!=='guest'&&R.unlocked(save.rescues,'lucine'))lucineChoices()}
function treeSkill(id){return save.role!=='warrior'||Q.has(save.paragonV3,id)}
function treeCombo(){return save.role==='warrior'?Q.comboLength(save.paragonV3):3}
function lessonStage(){return save.paragonV3.lesson||0}
function isLucineLesson(){
 return mode==='dungeon'&&floor===R.people.lucine.floor&&clear&&!coop&&!localDebug&&!run?.training
  &&lessonStage()>0&&lessonStage()<4;
}
function nextLessonNode(){return SkillLoadout.lessonPath.find(id=>!save.paragonV3.owned.includes(id))}
function lucineLessonPanel(){
 const step=lessonStage();
 if(!isLucineLesson())return;
 if(step===3&&run.lessonPractice){closeModal();return}
 rescueDialogue('lucine',step===1
  ?'Le Parangon conserve tes progrès entre les expéditions. Je t’ai réservé les essences nécessaires pour suivre la voie Force. Débloque les runes indiquées jusqu’à la Frappe sismique.'
  :step===2?'Tu as appris la Frappe sismique. Assigne-la à ton emplacement de technique pour l’utiliser en combat.'
   :'Essaie maintenant la Frappe sismique. Approche-toi du mannequin et utilise la technique en te déplaçant.',[
  {title:step===1?'Ouvrir le Parangon':step===2?'Gérer les compétences':'Commencer l’exercice',fn:()=>{
   closeModal();if(step===1)paragon();else if(step===2)skillManager(lucineLessonPanel);else startLucinePractice();
  }},
 ]);
}
function startLucinePractice(){
 const pos=[[p.x+38,p.y],[p.x-38,p.y],[p.x,p.y-38],[p.x,p.y+38],...(room.spawn||[])]
  .find(([x,y])=>free(x,y,13)&&lineClear(p,{x,y}));
 if(!pos){notify('Avance vers le centre de la salle pour placer le mannequin.',4);return}
 enemies.push({id:++uid,x:pos[0],y:pos[1],type:'slime',dummy:true,lessonDummy:true,name:'Mannequin',r:13,hp:1e9,max:1e9,flash:0,slow:0,speed:0,cd:99});
 run.lessonPractice=true;
 notify('Frappe sismique · appuie sur la technique près du mannequin.',6);persist();
}
function finishLucinePractice(){
 save.paragonV3.lesson=4;delete run.lessonPractice;
 enemies=enemies.filter(e=>!e.lessonDummy);
 persist();rescueDialogue('lucine','Bien joué ! Déplace-toi pendant tes techniques et change-les au besoin depuis le gestionnaire.',[
  {title:'Reprendre l’expédition',fn:()=>{closeModal();afterClear()}},
 ]);
}
function paragon(){
 if(modal||coop?.role==='guest'||!R.unlocked(save.rescues,'lucine'))return;
 const lesson=lessonStage()===1,editable=mode==='town'||isLucineLesson()&&lesson;
 modal=true;resetInput();$('overlay').hidden=true;const page=$('paragonPage');page.hidden=false;
 disposeParagon=Q.mount(page,save.paragonV3,{wallet:save,editable,guide:lesson?nextLessonNode:null,
  onClose:()=>{closeModal();if(isLucineLesson())lucineLessonPanel()},
  onSkills:()=>{closeModal();skillManager()},
  onBuy:id=>{
   if(!editable||lesson&&id!==nextLessonNode()||!Q.buy(save.paragonV3,id,save))return false;
   if(lesson&&treeSkill('seismic')){save.paragonV3.lesson=2;persist();closeModal();if(isLucineLesson())lucineLessonPanel();else skillManager();return false}
   if(mode==='town')p=makePlayer(p.x,p.y);
   persist();return true;
  },
  onReset:()=>{if(!editable||lesson||!Q.canReset(save.paragonV3,save))return false;const cost=Q.resetCost(save.paragonV3);if(!window.confirm('Rembourser '+Q.spent(save.paragonV3)+' essences ? '+(cost?'Frais : '+cost+' essences.':'Premier reset gratuit.')))return false;if(!Q.reset(save.paragonV3,save))return false;p=makePlayer(p.x,p.y);persist();return true}});
}
function hubMenu(){
 if(mode!=='town'||coop?.role==='guest'||modal)return;
 const available=X.achievements.filter(a=>!save.expansion.achievements.includes(a.id)&&X.achievementProgress(save,a)>=a.goal).length;
 showModal('Services du village · Saint Cyr','Retrouve les fonctions complémentaires de ton aventure.',[
 {id:'hub-start',title:'⚔ Entrer dans le Donjon Ultime',desc:'Commencer une nouvelle expédition',fn:()=>{closeModal();begin()}},
 {id:'hub-hero',title:'✦ Héros et équipement',desc:'Parangon, forge et familiers',fn:heroHub},
 {id:'hub-adventure',title:'◆ Expéditions et défis',desc:'Lou, défi du jour et entraînement',fn:adventureHub},
 {id:'hub-collection',title:'▤ Collection et succès',desc:'Codex et journal'+(available?' · '+available+' récompense(s) disponible(s)':''),fn:collectionHub},
 {id:'hub-settings',title:'⚙ Progression et sauvegarde',desc:'Magicarpe, sauvegarde cloud',fn:settingsHub},
 {title:'Retour au parc',secondary:true,fn:closeModal}]);
 $('modal').classList.add('refuge-menu');
}
function professionPanel(){if(mode!=='town'||coop?.role==='guest')return;const a=save.expansion;showModal('Métiers de Saint Cyr','Une spécialisation permanente au choix dans chacun des trois métiers. Les anciennes fabrications vérifiables sont conservées.',[...Object.entries(X.professions).map(([k,d])=>({id:'profession-'+k,title:d.name+' · '+a[d.counter]+' opérations',desc:a.professions[k]?d.choices[a.professions[k]].name+' · '+d.choices[a.professions[k]].desc:a[d.counter]<d.need?'Spécialisation après '+d.need+' opérations':'Choisir une spécialisation',disabled:!!a.professions[k]||a[d.counter]<d.need,fn:()=>professionChoices(k)})),{title:'Retour',secondary:true,fn:heroHub}])}
function professionChoices(k){const d=X.professions[k];if(!d)return;showModal(d.name,'Choisis une spécialisation permanente. Les deux options sont exclusives.',[...Object.entries(d.choices).map(([id,v])=>({id:'spec-'+id,title:v.name,desc:v.desc,fn:()=>{if(mode==='town'&&coop?.role!=='guest'&&window.confirm('Confirmer définitivement '+v.name+' ?')&&X.chooseProfession(save,k,id)){persist();professionPanel()}}})),{title:'Retour',secondary:true,fn:professionPanel}])}
function contractPanel(){if(mode!=='town'||coop?.role==='guest')return;const a=save.expansion,v=a.contracts;showModal('Tableau des contrats','Un contrat actif à la fois. Seules les éliminations après acceptation comptent. Chaque prime est unique.',[...X.contracts.map(d=>{const done=v.done.includes(d.id),active=v.active===d.id,n=X.contractProgress(a,d);return {id:'contract-'+d.id,title:(done?'✓ ':'')+d.name,desc:d.species.map(k=>X.codex[k]).join(', ')+' · '+(done?'Terminé':n+'/'+d.goal)+' · '+d.dust+' poussières'+(d.seals?' + '+d.seals+' sceau(x)':'')+(a.lifetimeCleared<d.unlock?' · Palier '+d.unlock+' requis':active&&n>=d.goal?' · Réclamer':active?' · En cours':''),disabled:done||a.lifetimeCleared<d.unlock||!!v.active&&!active||active&&n<d.goal,fn:()=>{if(mode==='town'&&coop?.role!=='guest'&&(active?X.claimContract(save,d.id):X.acceptContract(save,d.id))){persist();contractPanel()}}}}),...(v.active?[{title:'Abandonner le contrat actif',secondary:true,fn:()=>{if(window.confirm('Abandonner ce contrat et sa progression ?')){v.active=null;v.baseline=0;persist();contractPanel()}}}]:[]),{title:'Retour',secondary:true,fn:adventureHub}])}
function heroHub(){showModal('Héros et équipement','Améliore ton personnage avant de repartir.',[
 {id:'hub-paragon',title:'Lucine Béthune · Parangon',desc:R.unlocked(save.rescues,'lucine')?'Parler à Lucine':'Maison silencieuse',disabled:!R.unlocked(save.rescues,'lucine'),fn:()=>{closeModal();lucine()}},
 {title:'Forge de Hugo',desc:R.unlocked(save.rescues,'hugo')?'Parler à Hugo':'Forge fermée',disabled:!R.unlocked(save.rescues,'hugo'),fn:hugoTalk},{title:'Sac d’équipement',fn:gearPanel},
 {title:'Métiers',desc:'Forge, alchimie et enchantement · spécialisations',fn:professionPanel},{title:'Alchimie',desc:'Fabrique et prépare des potions',disabled:!!coop,fn:alchemyPanel},{title:'Familiers',desc:'Compagnon évolutif',disabled:!!coop,fn:petPanel},{title:'Retour',secondary:true,fn:backHub}]);$('modal').classList.add('refuge-menu')}
function nightmarePanel(){if(mode!=='town'||coop)return;showModal('Mode Cauchemar','Après avoir vaincu l’étage 60 : départ à l’étage 61 avec trois pouvoirs à choisir. Ennemis renforcés et trois nouveaux gardiens aux étages 65, 70 et 75. Record de conquête : '+save.expansion.nightmareCleared,[{id:'nightmare-start',title:'Entrer dans le Cauchemar',disabled:Math.max(save.expansion.cleared,save.expansion.lifetimeCleared)<60,fn:()=>{closeModal();begin(61,null,true)}},{title:'Retour',secondary:true,fn:adventureHub}])}
function questPanel(){if(mode!=='town'||coop?.role==='guest')return;const s=save.expansion.quests,q=X.quests[s.done.length];if(!q){showModal('Chroniques de Saint Cyr','Tu as terminé les quatre chapitres.',[{title:'Retour',secondary:true,fn:collectionHub}]);return}const active=s.active===q.id,n=active?X.questProgress(save,q):0;showModal(q.npc+' · '+q.name,q.story+' · Chapitre '+(s.done.length+1)+'/4 · '+n+'/'+q.goal+' · Récompense : '+q.dust+' poussières'+(q.seals?' + '+q.seals+' sceau(x)':''),[{id:active?'quest-claim':'quest-accept',title:active?'Réclamer la récompense':'Accepter la quête',disabled:active&&n<q.goal,fn:()=>{if(mode!=='town'||coop?.role==='guest')return;if(active?X.claimQuest(save,q.id):X.acceptQuest(save,q.id)){persist();questPanel()}}},{title:'Retour',secondary:true,fn:collectionHub}])}
function sidePanel(){if(mode!=='town'||coop)return;showModal('Donjons secondaires','Trois salles de combat par donjon, sans modifier les paliers du Donjon Ultime. Consulte le Codex pour les butins des monstres.',[...Object.entries(X.sideDungeons).map(([id,d])=>({id:'side-'+id,title:d.name+(save.expansion.sideWins.includes(id)?' ✓':''),desc:'Palier '+d.unlock+' requis · '+d.boss,disabled:Math.max(save.expansion.cleared,save.expansion.lifetimeCleared)<d.unlock,fn:()=>{closeModal();begin(1,null,false,id)}})),{title:'Retour',secondary:true,fn:adventureHub}])}
function adventureHub(){portalSelection(true)}
function collectionHub(){showModal('Collection et succès','Des objectifs permanents à accomplir à ton rythme.',[{title:'Codex des monstres',desc:Object.keys(save.expansion.codex).length+'/'+Object.keys(X.codex).length+' découverts',fn:codexPanel},{title:'Chroniques de Saint Cyr',desc:save.expansion.quests.done.length+'/4 chapitres',fn:questPanel},{title:'Succès permanents',desc:save.expansion.achievements.length+'/'+X.achievements.length+' récompenses réclamées',fn:achievementPanel},{title:'Journal des expéditions',fn:journalPanel},{title:'Retour',secondary:true,fn:backHub}]);$('modal').classList.add('refuge-menu')}
function settingsHub(){showModal('Progression et sauvegarde','Gère ta progression permanente.',[{title:'Magicarpe · Réincarnation',desc:'Rang '+save.expansion.prestige+'/10',fn:magicarpePanel},{title:'Sauvegarde cloud',desc:'Envoyer ou restaurer une sauvegarde privée',fn:cloudPanel},{title:'Retour',secondary:true,fn:backHub}]);$('modal').classList.add('refuge-menu')}
function achievementPanel(){if(mode!=='town'||coop?.role==='guest')return;const s=save.expansion;showModal('Succès permanents · '+s.achievements.length+'/'+X.achievements.length,'Les récompenses de succès ne peuvent être réclamées qu’une fois, même après réincarnation.',[...X.achievements.map(a=>{const progress=X.achievementProgress(save,a),done=s.achievements.includes(a.id);return {id:'achievement-'+a.id,title:(done?'✓ ':progress===a.goal?'✦ ':'')+a.name,desc:a.desc+' · '+progress+'/'+a.goal+' · '+a.dust+' poussières'+(a.seals?' + '+a.seals+' sceau(x)':'')+(done?' · Réclamé':progress===a.goal?' · Réclamer':''),disabled:done||progress<a.goal,tone:done?'#80a88b':progress===a.goal?'#e4bc75':undefined,fn:()=>{if(mode==='town'&&coop?.role!=='guest'&&X.claimAchievement(save,a.id)){persist();achievementPanel()}}}}),{title:'Retour',secondary:true,fn:collectionHub}])}
let houseReturn=null;
let indoorName='Maison de Lou';
function enterHouse(id='lou-home'){if(mode!=='town'||coop)return;houseReturn={x:p.x,y:p.y};indoorName=id==='anzalone-home'?'Maison d?Anzalone':'Maison de Lou';insideHouse=true;p.x=180;p.y=350;closeModal();updateHUD()}
function leaveHouse(){insideHouse=false;Object.assign(p,houseReturn&&S.free(houseReturn.x,houseReturn.y,p.r,save.rescues)?houseReturn:S.houseExit());houseReturn=null;closeModal();updateHUD()}
function backHub(){closeModal();if(!insideHouse)hubMenu()}
// Shared cinematic dialogue: keep the actual world visible, preserve guarded button actions.
let rescueScene=null;
function rescueDialogue(id,line,buttons){
 const actor=R.people[id];
 npcDialogue({title:actor.name,description:'« '+line+' »',portraitSrc:actor.portrait,portraitClass:id==='lou'?'lou-portrait':'pixel-portrait rescue-portrait',buttons});
 $('modal').classList.add('rescue-dialogue');
}
function startRescue(id){
 const saved=save.rescues[id];
 if(!saved||saved.done||!run)return;
 closeModal();resetInput();p.moving=false;p.dash=0;p.hitPause=0;F.cancel(p);effects=[];
 $('interaction').hidden=true;$('roomEntrance').hidden=true;$('roomEntrance').replaceChildren();
 const step=saved.step,scene=rescueScene={...saved,id,start:performance.now()};
 updateHUD();
 const play=()=>{if(scene===rescueScene)rescueLine(scene)};
 if(step===0)setTimeout(play,id==='lou'?3200:900);else play();
}
function rescueLine(scene){
 const {id,step}=scene,person=R.people[id],saved=save.rescues[id];
 if(step>=person.lines.length){
  const finish=()=>{
   if(rescueScene!==scene)return;
   R.complete(save,id);
   if(id==='lucine'&&!coop&&!run.training&&!localDebug&&!treeTechs.some(([key])=>treeSkill(key))){
    SkillLoadout.startLesson(save.paragonV3,save,key=>save.paragonV3.owned.includes(key),Q.nodes);
   }
   delete run.rescueId;rescueScene=null;closeModal();persist();
   if(id==='lucine'){X.tone('loot',clock);notify('Aria Sun : miaou !',2.4)}
   else notify(id==='lou'?'Lou est rentrée en ville.':'Forge de Hugo ouverte · +4 minerais',3);
   advanceLootReveal();if(!choosePower())afterClear();
  };
  if(id==='lou'){closeModal();setTimeout(finish,1750)}else finish();
  return;
 }
 const advance=()=>{
  if(rescueScene!==scene)return;
  saved.step=++scene.step;scene.start=performance.now();persist();rescueLine(scene);
 };
 if(id==='lou'&&step===5){
  rescueDialogue(id,person.lines[step],Object.entries(person.answers).map(([answer,choice])=>({
   id:'lou-answer-'+answer,title:choice.option,fn:()=>{saved.answer=answer;advance()},
  })));return;
 }
 if(id==='lou'&&step===6){
  rescueDialogue(id,person.answers[saved.answer].line,[{id:'rescue-continue',title:'Continuer',fn:advance}]);return;
 }
 if(person.lines[step]===null){closeModal();setTimeout(advance,3650);return}
 rescueDialogue(id,person.lines[step],[{id:'rescue-continue',title:step===person.lines.length-1?'Reprendre l’expédition':'Continuer',fn:advance}]);
}
function lucineChoices(line){
 const talent=Q.has(save.paragonV3,'reverse')?'Ton revers est plus précis. Travaille ton souffle entre deux enchaînements.'
  :Q.has(save.paragonV3,'roll')?'Tu sais déjà sortir d’une mauvaise position. Apprends à reprendre ton souffle juste après.'
  :'Ah, te voilà ! Aria Sun est avec moi. Tu viens t’entraîner ou tu viens pour le thé ?';
 const again=text=>rescueDialogue('lucine',text,[{title:'Revenir à la conversation',fn:()=>lucineChoices()}]);
 const ready=!!Q.earned(save.paragonV3);
 rescueDialogue('lucine',line||talent,[
  {id:'lucine-learn',title:'Apprends-moi de nouvelles compétences.',disabled:!ready,fn:()=>{closeModal();paragon()}},
  {id:'lucine-skill-manager',title:'Gérer mes compétences actives.',fn:()=>{closeModal();skillManager(lucineChoices)}},
  {title:'On boit un thé ?',fn:()=>again('Avec plaisir. Pose ton arme dans l’entrée, Aria Sun aime bien jouer avec tout ce qui dépasse.')},
  {title:'Je suis venu pour notre date.',fn:()=>again('Tu t’en souvenais ! Assieds-toi. Cette fois, la seule chose qui risque de nous attaquer, c’est Aria Sun.')},
  {title:'Comment va Aria Sun ?',fn:()=>again('Il va très bien. Il a même essayé de se coucher dans le bol de gelée. On va dire qu’il est courageux.')},
  {title:'Je dois retourner m’entraîner.',secondary:true,fn:closeModal},
 ]);
}
function hugoTalk(){
 if(mode!=='town'||coop?.role==='guest')return;
 if(!R.unlocked(save.rescues,'hugo')){notify('La forge est fermée. Le foyer est froid.');return}
 const service=(line,fn)=>rescueDialogue('hugo',line,[{title:'Passer à l’établi',fn},{title:'Retour',secondary:true,fn:hugoTalk}]);
 rescueDialogue('hugo','Fais-moi voir ton équipement. Qu’est-ce que tu veux que j’en fasse ?',[
  {id:'hugo-enhance',title:'Améliorer mon équipement.',fn:()=>service('Tu veux améliorer ça ? Pose-le sur l’enclume.',()=>forge())},
  {id:'hugo-recycle',title:'Recycler du matériel.',fn:()=>service('Ramène-moi des matériaux intéressants plutôt que toute cette gelée.',()=>hugoRecycle())},
  {title:'À bientôt, Hugo.',secondary:true,fn:closeModal},
 ]);
}
function hugoRecycle(){
 if(mode!=='town'||!R.unlocked(save.rescues,'hugo')||coop?.role==='guest')return;
 const items=save.blops.gear.filter(e=>!e.locked&&!e.cards.length&&!Object.values(save.blops.equipped).includes(e.id));
 rescueDialogue('hugo',items.length?'Choisis les pièces que tu veux sacrifier. Je récupère les matériaux.':'Pose une pièce non équipée sur l’établi.',[
  ...items.map(e=>({title:B.name(e),desc:'Recycler · +'+X.recycleValue(save.expansion,e)+' poussières',fn:()=>{
   if(window.confirm('Recycler définitivement '+B.name(e)+' ?')&&X.recycle(save,e.id)){
    save.forgeOre=Math.min(9999,save.forgeOre+1);persist();hugoRecycle();
   }
  }})),{title:'Retour',secondary:true,fn:hugoTalk},
 ]);
}
function sentinelRoom(){return mode==='dungeon'&&room?.mapArt==='sentinel-ruins'}
function enterSentinelRoom(restore=false){
 const {sentinel}=L;
 room={name:sentinel.room,mapArt:'sentinel-ruins',blocks:sentinel.blocks};
 run.secretSeen=true;trap=null;
 if(!restore){
  run.sentinelState='waiting';
  enemies=[];p.x=180;p.y=365;p.moving=false;p.dash=0;F.cancel(p);hazards=[];shots=[];effects=[];
  spawn('boss',sentinel.mark.x,sentinel.mark.y,floor);
  const d=X.secrets.sentinel,e=enemies.at(-1);
  Object.assign(e,{secret:'sentinel',name:sentinel.name,theme:d.theme,damage:d.damage+Math.min(15,Math.floor(floor/5)*2),speed:30,r:22,dormant:true,sentinelFace:0});
 }
 clear=run.sentinelState!=='fighting';
 for(const e of enemies)if(e.secret==='sentinel'){e.name=sentinel.name;e.dormant=run.sentinelState==='waiting'}
 if(!restore||run.encounterHealthVersion!==HBalance.version)balanceEncounter(restore);
 closeModal();sentinelInteraction();persist();
 if(!restore)showEntrance(sentinel.room,'Une présence derrière les chaînes',UI.room('secret','sentinel'));
}
function sentinelInteraction(){
 const {sentinel}=L;
 interactTarget=run.sentinelState==='waiting'&&dist(p,sentinel.mark)<54?'sentinel-talk':run.sentinelState!=='fighting'&&dist(p,sentinel.exit)<24?'sentinel-exit':null;
 $('interaction').hidden=!interactTarget||modal;
 $('interact').textContent=interactTarget==='sentinel-talk'?'Défier la Sentinelle':'Poursuivre · étage '+(floor+1);
}
function interactSentinel(){
 if(!sentinelRoom()||modal||run.sentinelState==='fighting')return;
 if(interactTarget==='sentinel-exit'&&dist(p,L.sentinel.exit)<24){loadFloor(floor+1);return}
 if(interactTarget!=='sentinel-talk'||run.sentinelState!=='waiting'||dist(p,L.sentinel.mark)>=54)return;
 const e=enemies.find(v=>v.secret==='sentinel'&&v.hp>0);if(!e)return;
 e.dormant=false;e.cd=1.1;run.sentinelState='fighting';clear=false;
 sentinelInteraction();notify('Les chaînes cèdent.',2);persist();
}
function camilleRoom(){return mode==='dungeon'&&run?.route==='camille'}
function syncCamilleBuffs(addHealth=false){
 const bonuses=C.modifiers(run);
 C.apply(p,{...bonuses,powerHP:runMods().hp||0},{addHealth});
}
function enterCamilleRoom(restore=false){
 run.route='camille';
 C.normalizeRun(run);
 const shop=C.getShop(run,floor);
 run.lastCamilleFloor=Math.max(floor,run.lastCamilleFloor||0);
 room={name:'Chez Camille · Atelier des performances',mapArt:'camille',blocks:C.geometry.blocks};
 enemies=[];shots=[];hazards=[];trap=null;effects=[];clear=true;
 p.dash=0;p.attack=0;p.moving=false;F.cancel(p);
 if(!restore||!free(p.x,p.y,p.r))Object.assign(p,C.geometry.spawn);
 if(!restore||shop.massage!=='pending')p.camilleScene=null;
 if(shop.massage==='pending'&&(!p.camilleScene||!['at','x','y'].every(key=>Number.isFinite(p.camilleScene[key]))))p.camilleScene={at:clock,x:p.x,y:p.y};
 syncCamilleBuffs();
 closeModal();camilleInteraction();persist();
 if(!restore)showEntrance('Chez Camille','Atelier des performances',UI.room('camille'));
}
function camilleInteraction(){
 const target=dist(p,C.geometry.talk)<34?'camille-talk':dist(p,C.geometry.exit)<24?'camille-exit':null;
 interactTarget=p.camilleScene?null:target;
 $('interaction').hidden=!interactTarget||modal;
 $('interact').textContent=interactTarget==='camille-talk'?'Parler à Camille':'Sortir · étage '+(floor+1);
}
function leaveCamille(){
 if(!camilleRoom()||p.camilleScene||dist(p,C.geometry.exit)>=24)return false;
 loadFloor(floor+1);return true;
}
function camilleDialogue(line,buttons){
 npcDialogue({title:'Camille · Marchande des performances',description:'« '+line+' »',
  portraitSrc:'camille/portrait.png',portraitClass:'pixel-portrait camille-portrait',buttons});
 $('modal').classList.add('camille-dialogue');
}
function camilleTalk(){
 if(!camilleRoom()||p.camilleScene||dist(p,C.geometry.talk)>=34)return;
 const shop=C.getShop(run,floor),lore=save.camilleLore;
 if(!shop.greeted){shop.greeted=true;lore.visits++;persist()}
 if(lore.intro<C.dialogue.intro.length){
  if(lore.intro===C.dialogue.intro.length-1){
   lore.intro++;persist();camilleChoices(C.dialogue.intro.at(-1));return;
  }
  camilleDialogue(C.dialogue.intro[lore.intro],[{title:'Continuer',fn:()=>{lore.intro++;persist();camilleTalk()}}]);
 }else camilleChoices(C.dialogue.greetings[(lore.visits-1+C.dialogue.greetings.length)%C.dialogue.greetings.length]);
}
function camilleChoices(line){
 camilleDialogue(line,[
  {id:'camille-products',title:'Montre-moi tes préparations.',fn:()=>camilleProducts()},
  {id:'camille-recover',title:"J'aurais besoin de récupérer.",fn:camilleRecovery},
  {id:'camille-gwer',title:'Parle-moi de Gwer.',fn:()=>camilleStory()},
  {title:'Je vais continuer mon expédition.',secondary:true,fn:closeModal},
 ]);
}
function camilleStory(index=0){
 const status=save.camilleLore.gwer||((save.expansion.codex?.gwer?.kills||0)>0?'beaten':'');
 const lines=status==='beaten'?C.dialogue.beaten:status==='met'?C.dialogue.met:C.dialogue.gwer;
 camilleDialogue(lines[index],index+1<lines.length
  ?[{title:'Continuer',fn:()=>camilleStory(index+1)},{title:'Retour',secondary:true,fn:camilleTalk}]
  :[{title:'Revenir au comptoir',fn:camilleTalk}]);
}
function camilleProducts(line='Regarde mes préparations. Je te dirai ce que chacune peut faire.'){
 if(!camilleRoom())return;
 const shop=C.getShop(run,floor),stock=C.stock(run.seed,floor);
 const cards=stock.map(id=>{
  const product=C.products[id],sold=shop.bought.includes(id),capped=C.purchased(run,id)>=product.cap;
  return {id:'camille-buy-'+id,title:product.name,
   desc:product.label+' · '+(sold?'Déjà achetée':capped?'Limite de la run atteinte':product.price+' essences'),
   disabled:sold||capped,fn:()=>camillePurchase(id)};
 });
 camilleDialogue(line,cards.concat([{title:'Retour',secondary:true,fn:camilleTalk}]));
 const modal=$('modal'),choices=modal.querySelector('.npc-choices');
 modal.classList.add('camille-counter');
 const purse=document.createElement('span');purse.className='camille-purse';purse.textContent='Bourse · '+save.essence+' essences';
 modal.querySelector('.npc-dialogue-copy')?.append(purse);
 for(const id of stock){
  const button=choices?.querySelector?.('[data-action="camille-buy-'+id+'"]');
  if(button)button.insertBefore(camilleIcon(id),button.firstChild);
 }
}
function camilleIcon(id){
 const img=document.createElement('img');img.src='camille/'+id+'.png';img.alt='';img.className='camille-product-icon';
 return img;
}
function camillePurchase(id){
 if(!camilleRoom()||!modal||p.camilleScene||dist(p,C.geometry.talk)>=34)return;
 const result=C.buy(save,run,floor,id);
 if(result==='poor'){camilleProducts(C.dialogue.poor);return}
 if(result!=='ok')return;
 syncCamilleBuffs(true);persist();
 X.tone('loot',clock);
 const hud=$('camillePickup');
 hud.replaceChildren(camilleIcon(id),Object.assign(document.createElement('b'),{textContent:C.products[id].name}));
 hud.hidden=false;
 const notice=++camilleNotice;
 setTimeout(()=>{if(notice===camilleNotice)hud.hidden=true},2600);
 camilleProducts(C.products[id].quote);
}
let camilleNotice=0;
function camilleRecovery(index=0){
 const shop=C.getShop(run,floor);
 if(shop.massage){
  camilleDialogue('Un massage par visite, grand gaillard.',[{title:'Retour',fn:camilleTalk}]);return;
 }
 const last=index===C.dialogue.massage.length-1;
 camilleDialogue(C.dialogue.massage[index],[
  last?{id:'camille-massage',title:'Prendre le massage · '+C.rules.massage.price+' essences',desc:'+50 % PV max · +30 % de maîtrise max',fn:startCamilleMassage}
   :{title:'Continuer',fn:()=>camilleRecovery(index+1)},
  {title:'Retour',secondary:true,fn:camilleTalk},
 ]);
}
function startCamilleMassage(){
 if(!camilleRoom()||!modal||p.camilleScene||dist(p,C.geometry.talk)>=34)return;
 const status=C.bookMassage(save,C.getShop(run,floor));
 if(status==='poor'){camilleDialogue(C.dialogue.poor,[{title:'Retour',fn:camilleTalk}]);return}
 if(status!=='ok')return;
 p.camilleScene={at:clock,x:p.x,y:p.y};
 closeModal();camilleInteraction();persist();
}
function advanceCamilleMassage(){
 const scene=p.camilleScene,chair=C.geometry.chair,elapsed=clock-scene.at;
 const move=Math.min(1,Math.max(0,elapsed/.55));
 p.x=scene.x+(chair.x-scene.x)*move;p.y=scene.y+(chair.y-scene.y)*move;
 p.moving=move<1;p.face=0;p.walk+=.12;
 if(elapsed<C.rules.massage.duration)return;
 p.camilleScene=null;p.moving=false;p.x=chair.x-27;p.y=chair.y+12;
 if(C.completeMassage(p,C.getShop(run,floor))){
  X.tone('loot',clock);notify(C.dialogue.afterMassage,4.5);persist();
 }
 camilleInteraction();
}
function npcDialogue({title,description,portraitSrc,portraitAlt=title,portraitClass='',portraitSymbol='✦',buttons}){
 showModal(title,description,buttons);const m=$('modal'),overlay=$('overlay');
 const [heading,line,...actions]=Array.from(m.children);
 const choices=document.createElement('div');choices.className='npc-choices';choices.dataset.count=String(actions.length);
 const scene=document.createElement('div');scene.className='npc-dialogue-scene';
 const frame=document.createElement('div');frame.className='npc-portrait-frame '+portraitClass;
 const fallback=document.createElement('span');fallback.className='npc-portrait-fallback';fallback.textContent=portraitSymbol;fallback.setAttribute('aria-hidden','true');frame.append(fallback);
 if(portraitSrc){const portrait=document.createElement('img');portrait.className='npc-portrait';portrait.alt=portraitAlt;portrait.onload=()=>{fallback.hidden=true};portrait.onerror=()=>{portrait.hidden=true;fallback.hidden=false};frame.append(portrait);portrait.src=portraitSrc}
 const copy=document.createElement('div');copy.className='npc-dialogue-copy';heading.className='npc-name';line.className='npc-line';copy.append(heading,line);
 choices.append(...actions);choices.hidden=!actions.length;
 scene.append(frame,copy);m.replaceChildren(scene,choices);m.classList.add('npc-dialogue');overlay.classList.add('npc-overlay');choices.scrollTop=0;copy.scrollTop=0;
}
function louDialogue(line,buttons){rescueDialogue('lou',line,buttons)}
function workshopPanel(){
 if(mode!=='town'||coop?.role==='guest')return;
 showModal('Atelier des briques','',[]);
 const panel=$('modal');
 EndArt.workshop(panel,save.endgame,(id,index)=>{
  if(mode!=='town'||!modal||!panel.classList.contains('vb-workshop')||!End.place(save.endgame,id,index))return false;
  const finished=End.complete(save.endgame,id);
  if(finished){
   const next=makePlayer(p.x,p.y);
   Object.assign(p,{...next,face:p.face,fx:p.fx,fy:p.fy});
  }
  Audio.tone(finished?'level':'loot',clock);
  persist();return true;
 },()=>magicarpePanel());
}
function marvinPanel(){
 if(mode!=='town'||coop?.role==='guest')return;
 showModal('Marvin · Tourments','',[]);
 const panel=$('modal');
 EndArt.torment(panel,save.endgame,rank=>{
  if(mode!=='town'||!modal||!panel.classList.contains('vb-torment')||!End.unlocked(save.endgame,rank))return false;
  save.endgame.selected=rank;Audio.tone('loot',clock);persist();return true;
 },closeModal);
}
function magicarpePanel(confirm=false){
 if(mode!=='town'||coop?.role==='guest')return;
 const {floor:requiredFloor,essence:cost,maxRank}=X.prestigeRules;
 const {prestige:rank,cleared}=save.expansion;
 const ready=X.canPrestige(save);
 const reason=rank>=maxRank?'Tu as atteint le dernier rang.':
  cleared<requiredFloor?'Reviens après avoir vaincu l’étage '+requiredFloor+'.':
  'La source demande '+cost+' essences. Tu en as '+save.essence+'.';
 const line=confirm&&ready
  ?'Tu dépenses '+cost+' essences et recommences la conquête du donjon. Tu gardes tes objets, tes compétences, les sauvetages et tes records.'
  :'Rang '+rank+'/'+maxRank+' · Chaque renaissance ajoute 5 % d’expérience dans le donjon. '+(ready?'Les eaux sont prêtes.':reason);
 npcDialogue({title:'Clara Magicarpe',description:line,portraitSrc:EndArt.path('clara'),buttons:[
  {id:confirm?'magicarpe-confirm':'magicarpe-offer',title:confirm?'Confirmer la renaissance':'Se renseigner sur la renaissance',disabled:!ready,fn:()=>{
   if(mode!=='town'||coop?.role==='guest')return;
   if(!confirm){magicarpePanel(true);return}
   if(!X.prestige(save)){magicarpePanel();return}
   persist();updateHUD();closeModal();notify('Renaissance · rang '+save.expansion.prestige,3);
  }},
  ...(!confirm?[{id:'magicarpe-workshop',title:'Atelier des briques',fn:workshopPanel}]:[]),
  {title:confirm?'Revenir au bassin':'Quitter le bassin',secondary:true,fn:confirm?()=>magicarpePanel():closeModal},
 ]});
}
function louAvailable(){return mode==='town'&&coop?.role!=='guest'&&R.unlocked(save.rescues,'lou')}
function louTalk(index=0){
 if(!louAvailable())return;
 const lines=L.lou.greeting;
 if(index<lines.length-1){louDialogue(lines[index],[{id:'lou-next',title:'Continuer',fn:()=>louTalk(index+1)},{title:'À plus tard.',secondary:true,fn:closeModal}]);return}
 louChoices(lines.at(-1));
}
function louChoices(){
 if(!louAvailable())return;
 louDialogue(L.lou.greeting.at(-1),[
  {id:'lou-offers',title:'Montre-moi tes raccourcis.',fn:louShortcuts},
  {id:'lou-knows',title:'Pourquoi tu connais aussi bien le donjon ?',fn:()=>louTopic('know')},
  {id:'lou-twins',title:'Comment vont Joé et Noan ?',fn:()=>louTopic('twins')},
  {id:'lou-visit',title:'Je passais juste te voir.',fn:()=>louTopic('visit')},
  {title:'À plus tard.',secondary:true,fn:closeModal},
 ]);
}
function louTopic(id,index=0){
 const lines=L.lou[id];
 louDialogue(lines[index],[{title:index+1<lines.length?'Continuer':'Revenir à la conversation',fn:()=>{if(index+1<lines.length)louTopic(id,index+1);else louChoices()}}]);
}
function louShortcuts(){
 if(!louAvailable())return;
 const destinations=L.lou.paliers.map(n=>{
  const floor=n+1,available=L.shortcutAllowed(save,floor);
  return {id:'lou-floor-'+floor,title:X.regionName(floor)+' · Étage '+floor,
   desc:L.price(floor)+' essences · '+(available?(coop?'Réservé au solo':'Palier '+n+' sécurisé'):'Sécuriser le palier '+n+' et vaincre les gardiens précédents'),
   disabled:!!coop||!available,fn:()=>louConfirm(floor),biome};
 });
 louDialogue('Regarde mes plans. Le tarif est écrit dessus, je négocie pas.',[...destinations,{title:'Retour',secondary:true,fn:louChoices}]);
 const modal=$('modal');modal.classList.add('lou-shortcuts');
 for(const d of destinations){
  const node=modal.querySelector('[data-action="'+d.id+'"]');if(!node)continue;
  const map=document.createElement('img');map.src='lou/map-'+d.biome+'.png';map.alt='';map.className='lou-map-image';node.insertBefore(map,node.firstChild);
 }
}
function louConfirm(start){
 if(!louAvailable()||coop||!L.shortcutAllowed(save,start))return;
 const cost=L.price(start);
 if(save.essence<cost){louDialogue(L.lou.poor,[{title:'Revoir les plans',fn:louShortcuts}]);return}
 louDialogue(L.lou.comments[X.biome(start)],[{id:'lou-pay',title:'Payer '+cost+' essences et partir · étage '+start,fn:()=>{
  if(!louAvailable()||coop||!L.shortcutAllowed(save,start))return;
  if(save.essence<cost){louConfirm(start);return}
  begin(start);if(mode==='dungeon'&&!modal)louDialogue(L.lou.bought,[{title:'Entrer dans le donjon',fn:closeModal}]);
 }},{title:'Revoir les plans',secondary:true,fn:louShortcuts}]);
}

const cloudBridge=(()=>{let seq=0,pending=new Map();window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='vb-ultimate-save-response')return;const q=pending.get(e.data.id);if(q){pending.delete(e.data.id);clearTimeout(q.timer);q.resolve(e.data.result)}});return (action,expected=0,payload=null)=>new Promise(resolve=>{if(parent===window){resolve({status:'unavailable'});return}const id=++seq,timer=setTimeout(()=>{pending.delete(id);resolve({status:'offline'})},8000);pending.set(id,{resolve,timer});parent.postMessage({type:'vb-ultimate-save',id,action,expected,payload},location.origin)})})();
let cloudBusy=false;
function validBackup(s){return !!s&&typeof s==='object'&&!Array.isArray(s)&&Number.isSafeInteger(s.essence)&&s.essence>=0&&s.essence<=P.CAP&&Number.isSafeInteger(s.record)&&s.record>=0&&['archer','warrior','mage'].includes(s.role)&&s.blops&&typeof s.blops==='object'&&s.paragonV3&&typeof s.paragonV3==='object'&&(s.paragonV3.version===4?Number.isSafeInteger(s.paragonV3.rooms)&&s.paragonV3.rooms>=0&&Number.isSafeInteger(s.paragonV3.legacyPoints)&&s.paragonV3.legacyPoints>=0&&s.paragonV3.legacyPoints<=16:Number.isSafeInteger(s.paragonV3.total)&&s.paragonV3.total>=0)}
function restoreBackup(payload,remember=true){if(mode!=='town'||coop||!validBackup(payload))return false;if(!window.confirm('Remplacer la progression locale par cette sauvegarde ?'))return false;try{if(remember)localStorage.setItem(KEY+'-before-cloud-restore',JSON.stringify(save));localStorage.setItem(KEY,JSON.stringify({...payload,resume:null}));location.reload();return true}catch{notify('Stockage local inaccessible.');return false}}
async function cloudPanel(message=''){if(mode!=='town'||coop?.role==='guest'||cloudBusy)return;if(coop){notify('Quitte le groupe avant de synchroniser.');return}cloudBusy=true;showModal('Sauvegarde cloud','Lecture de la sauvegarde privée…',[]);let result;try{result=await cloudBridge('get')}catch{result={status:'offline'}}finally{cloudBusy=false}if(mode!=='town'||coop)return;const row=result?.status==='ok'?result.row:null,rev=Number(row?.revision)||0;let previous=null;try{previous=JSON.parse(localStorage.getItem(KEY+'-before-cloud-restore')||'null')}catch{};const summary=s=>s?'Étage '+s.record+' · '+s.essence+' essences · '+(s.paragonV3?.owned?.length||0)+' nœuds de Parangon acquis':'Aucune sauvegarde';showModal('Sauvegarde cloud',message+' Local : '+summary(save)+'. Cloud : '+summary(row?.payload)+'. '+(result?.status==='ok'?'Choisis explicitement le sens du transfert.':'Connexion indisponible : la progression locale reste intacte.'),[
 {title:'Envoyer ma sauvegarde locale',desc:rev?'Remplace la version cloud '+rev+' après confirmation.':'Créer une sauvegarde privée.',disabled:result?.status!=='ok',fn:async()=>{if(cloudBusy||mode!=='town'||coop)return;if(rev&&!window.confirm('Remplacer la sauvegarde cloud par la progression locale ?'))return;cloudBusy=true;const data=JSON.parse(JSON.stringify({...save,resume:null}));let r;try{r=await cloudBridge('put',rev,data)}finally{cloudBusy=false}if(mode==='town')cloudPanel(r?.status==='ok'?'Sauvegarde envoyée.':r?.status==='conflict'?'Version distante modifiée : compare à nouveau les sauvegardes.':'Échec : aucune donnée locale modifiée.')}},
 {title:'Restaurer la sauvegarde cloud',desc:row?.updated_at?'Version '+rev+' · '+String(row.updated_at).slice(0,16).replace('T',' '):'Aucune sauvegarde distante',disabled:!validBackup(row?.payload),fn:()=>restoreBackup(row.payload)},
 {title:'Annuler la dernière restauration locale',disabled:!validBackup(previous),fn:()=>restoreBackup(previous,false)},
 {title:'Retour',secondary:true,fn:backHub}])}
function challengePanel(){if(mode!=='town'||coop)return;const d=X.daily(),attempts=save.expansion.history.filter(h=>h.challenge===d.id),best=attempts.reduce((n,h)=>Math.max(n,h.floor),0);showModal('Défi du jour · '+d.name,d.desc+' Objectif : vaincre le Blop Violet et rentrer à Saint Cyr (étage '+d.goal+'). Record quotidien local : '+best+'. Les salles et routes ont une graine quotidienne ; les combats et tirages restent aléatoires.',[{title:'Lancer le défi',fn:()=>{closeModal();begin(1,d)}},{title:'Retour',secondary:true,fn:backHub}])}
function petPanel(){if(mode!=='town'||coop)return;const s=save.expansion.pets,total=save.paragonV3.rooms;showModal('Familiers de Saint Cyr','Un seul compagnon actif en solo. Termine des combats avec lui pour le faire évoluer (5 rangs). Les bonus sont figés au départ de la run.',[...Object.entries(X.pets).map(([id,d])=>({id:'pet-'+id,title:d.name+' · '+(s.active===id?'Actif':'Rang '+X.petRank(s.xp[id])),desc:total<d.unlock?'Déblocage : '+d.unlock+' salles conquises':d.desc+' : +'+(d.stat==='heal'?d.base+(X.petRank(s.xp[id])-1)*d.step+' PV':Math.round((d.base+(X.petRank(s.xp[id])-1)*d.step)*100)+' %')+' · '+s.xp[id]+'/70 combats accompagnés · '+(X.petRank(s.xp[id])>=3?d.skill+' (avec la technique, recharge 14 s)':'Compétence de soutien au rang 3'),disabled:total<d.unlock||s.active===id,fn:()=>{if(mode!=='town'||coop||save.paragonV3.rooms<d.unlock)return;s.active=id;p=makePlayer(p.x,p.y);persist();petPanel()}})),{title:'Retirer le familier',disabled:!s.active,fn:()=>{s.active=null;p=makePlayer(p.x,p.y);persist();petPanel()}},{title:'Retour',secondary:true,fn:backHub}])}
function codexPanel(){
 if(mode!=='town'||coop?.role==='guest')return;
 showModal('Codex des monstres','',[]);
 const panel=$('modal');panel.classList.add('vb-collection-panel');
 globalThis.VBCollection.renderBestiary(panel,{progress:save.expansion,back:backHub,
  motion:()=>save.options.animations&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  claim:id=>{if(mode!=='town'||coop?.role==='guest'||!X.claimCodex(save.expansion,id))return false;persist();return true}
 });
}
function recordsPanel(role=save.role){const names={warrior:'Guerrier',archer:'Archer',mage:'Mage'},labels={normal:'Donjon Ultime',nightmare:'Cauchemar',grove:'Bosquet des racines',crypt:'Ossuaire des serments',rift:'Faille de l’éternité'};showModal('Records · '+names[role],'Records locaux des runs solo terminées depuis cette mise à jour. Les défis du jour et la coopération sont exclus.',[...Object.keys(names).filter(k=>k!==role).map(k=>({title:names[k],fn:()=>recordsPanel(k)})),...X.recordModes.map(k=>{const r=save.expansion.records[role][k];return {title:labels[k],desc:r.runs?r.depth+' profondeur conquise · '+r.kills+' éliminations max · '+r.rooms+' salles max · '+r.wins+'/'+r.runs+' retours · '+(r.bestSeconds?r.bestSeconds+' s au palier '+r.bestDepth+' (départ initial)':'aucun retour'):'Aucun record enregistré',disabled:true,fn:()=>{}}}),{title:'Retour',secondary:true,fn:journalPanel}])}
function journalPanel(){const s=save.expansion;showModal('Journal des expéditions','Record historique : étage '+save.record+' · Runs commencées : '+save.runs+' · Retours victorieux : '+s.wins+' · Ennemis vaincus sur les runs terminées : '+s.kills+' · Meilleur retour : '+(s.bestTime?s.bestTime+' s':'—')+' · Poussière de forge : '+s.dust,[{title:'Gardiens secrets · '+s.secrets.length+'/'+Object.keys(X.secrets).length,desc:Object.entries(X.secrets).map(([id,d])=>s.secrets.includes(id)?d.name+' ✓':'???').join(' · '),disabled:true,fn:()=>{}},{title:'Records personnels par classe',fn:()=>recordsPanel()},{title:'Historique des 20 dernières runs',fn:historyPanel},{title:'Retour',secondary:true,fn:backHub}])}
function historyPanel(){const rows=save.expansion.history.slice().reverse();showModal('Historique local',rows.length?'Les expéditions les plus récentes.':'Aucune expédition terminée.',[...rows.map(h=>({title:(h.side?X.sideDungeons[h.side].name+' · Salle ':'Étage ')+h.floor+' · '+(h.success?'Retour sécurisé':'Défaite'),desc:h.role+' · '+h.seconds+' s'+(h.nightmare?' · Cauchemar':'')+(h.challenge?' · Défi '+h.challenge:''),disabled:true,fn:()=>{}})),{title:'Retour',secondary:true,fn:journalPanel}])}
function trainingPanel(){if(mode!=='town'||coop)return;const a=makePlayer(p.x,p.y);showModal('Salle d’entraînement','Utilise tes attaques et les techniques débloquées sur un mannequin indestructible. Aucun gain d’essence, d’XP, de loot ou de Parangon. '+a.max+' PV · '+a.damage.toFixed(1)+' dégâts de base.',[{title:'Entraînement · 30 secondes',desc:'DPS réel, critiques et nombre de coups. Ultime chargé au départ.',fn:()=>startTraining(30)},{title:'Entraînement libre',desc:'Arrête la séance via le bouton pause.',fn:()=>startTraining(0)},{title:'Retour',secondary:true,fn:backHub}])}
function startTraining(limit){if(mode!=='town'||coop)return;const returnPos={x:p.x,y:p.y,inside:insideHouse};p=makePlayer(180,340);mode='dungeon';insideHouse=false;floor=1;room={name:'Salle d’entraînement',blocks:[]};clear=false;trap=null;hazards=[];shots=[];effects=[];run={training:true,limit,returnPos,level:1,xp:0,next:36,powers:new Set(),ranks:{},loot:0,earned:0,seconds:0,ultimateCharge:100,damage:0,hits:0,crits:0,firstHit:null,pending:0};enemies=[{id:++uid,type:'slime',dummy:true,name:'Mannequin',x:180,y:250,r:13,hp:1e9,max:1e9,flash:0,slow:0,speed:0,cd:99}];closeModal();notify('Entraînement · aucun gain permanent',3);updateHUD()}
function outdoorTrainingPanel(){
 showModal('Arène de Town of Amore','Essaie tes enchaînements et laisse retomber la pression entre les séries. Les mannequins ne donnent ni expérience, ni essences, ni butin.',[
  {title:'Tester mon équipement',disabled:!!coop||save.role!=='warrior',fn:()=>startTownTraining()},
  {title:'Épée d’exercice',disabled:!!coop||save.role!=='warrior',fn:()=>startTownTraining('sword')},
  {title:'Série à mains nues',disabled:!!coop||save.role!=='warrior',fn:()=>startTownTraining('gloves')},
  ...(save.expansion.bossRushUnlocked?[{id:'boss-rush',title:'Maxence · Boss Rush',desc:'Sept combats du chapitre en solo, sans récompenses permanentes.',disabled:!!coop,fn:startBossRush}]:[]),
  ...(save.expansion.lifetimeCleared>=30?[{id:'serena-practice',title:'Affronter Serena',desc:'Duel d’entraînement · débloqué après Jonathan.',disabled:!!coop,fn:startSerenaPractice}]:[]),
  {title:'Retour à la place',secondary:true,fn:closeModal}
 ]);
}
function startSerenaPractice(){
 if(mode!=='town'||coop||save.expansion.lifetimeCleared<30)return;
 startTraining(0);
 const def=ChapterRoster.practice.serena;
 run.practiceBoss='serena';run.route='combat';
 room=ChapterRooms.layout(20,0,null);
 room.name='Arène d’Amore · Défi de Serena';
 [p.x,p.y]=room.chapter.entry;
 enemies=[];
 ChapterRooms.preloadRoom(room);ChapterArt.preload(def.id);ChapterArt.preloadEffects();
 spawnChapter(def,180,236);
 updateHUD();
}
function practiceBossCleared(){
 if(clear||enemies.some(e=>e.hp>0||Chapter.kept(e,clock)))return;
 clear=true;shots=[];hazards=[];
 showModal('Duel remporté','Serena : Bien joué, Anzalone.',[{id:'leave-practice',title:'Retour à Amore',fn:endTraining}]);
}
const bossRushFloors=[30,38,45,55,85,95,110];
function startBossRush(){
 if(mode!=='town'||coop||!save.expansion.bossRushUnlocked)return;
 startTraining(0);
 run.rushIndex=0;run.seed=0;loadFloor(bossRushFloors[0]);updateHUD();
}
function rushClear(){
 if(clear||enemies.some(e=>e.hp>0||Chapter.kept(e,clock)))return;
 clear=true;shots=[];hazards=[];trap=null;
 const index=run.rushIndex,next=bossRushFloors[index+1];
 showModal(next?'Boss Rush · '+(index+1)+'/'+bossRushFloors.length:'Boss Rush terminé',
  next?'Maxence : continue ! Je t’accorde une petite pause.':'Maxence : même un véritable roi doit s’incliner.',
  [...(next?[{id:'rush-next',title:'Affrontement suivant',fn:()=>{
   if(run?.rushIndex!==index||!clear)return;
   run.rushIndex++;healPlayer(p.max*.20);loadFloor(next);
  }}]:[]),{title:'Retour à Amore',secondary:!!next,fn:endTraining}]);
}
function startTownTraining(weapon){
 if(mode!=='town'||insideHouse||coop||save.role!=='warrior'||!S.isTraining(p))return;
 run={training:true,outdoorTraining:true,level:1,xp:0,next:36,powers:new Set(),ranks:{},loot:0,earned:0,seconds:0,ultimateCharge:100,damage:0,hits:0,crits:0,pending:0};
 if(weapon){
  run.practiceWeapon=weapon;
  run.priorWeapon={weaponKind:p.weaponKind,weaponEquipped:p.weaponEquipped,weaponArt:p.weaponArt};
  p.weaponKind=weapon;p.weaponEquipped=weapon==='sword';p.weaponArt=null;
 }
 F.cancel(p);clear=false;shots=[];effects=[];hazards=[];
 enemies=globalThis.VBAmore.dummyPoints.map((d,i)=>({...d,id:++uid,type:'slime',dummy:true,louis:i===0&&save.expansion.louisTraining,name:i===0&&save.expansion.louisTraining?'Louis':'Mannequin',r:13,hp:1e9,max:1e9,flash:0,slow:0,speed:0,cd:99}));
 closeModal();notify('Arène · aucun gain permanent',2);updateHUD();
}
function finishTownTraining(summary){
 if(!run?.outdoorTraining)return;
 const {hits,damage,seconds,practiceWeapon,priorWeapon}=run;
 if(priorWeapon)Object.assign(p,priorWeapon);
 run=null;enemies=[];effects=[];shots=[];hazards=[];F.cancel(p);p.attack=0;
 if(summary)showModal('Bilan de la série',hits+' coups · '+Math.round(damage)+' dégâts · '+(damage/Math.max(1,seconds)).toFixed(1)+' DPS.',[
  {title:'Recommencer',fn:()=>startTownTraining(practiceWeapon)},{title:'Quitter l’arène',secondary:true,fn:closeModal}
 ]);
 else notify('Série terminée · '+hits+' coups',2);
 updateHUD();
}
function tickTownTraining(dt){
 if(!S.isTraining(p)){finishTownTraining(false);return}
 run.seconds+=dt;
 tickSwing();
 if(attackHeld||keys.has('j')||keys.has('k')||p.kickQueued||(!p.flowSwing&&p.flowQueue?.until>=clock))requestBasicAttack();
 for(const e of enemies)e.flash=Math.max(0,e.flash-dt);
 for(const e of effects)e.t-=dt;
 effects=effects.filter(e=>e.t>0);
 for(const shot of shots){
  const before={x:shot.x,y:shot.y};
  shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.ttl-=dt;
  for(const e of enemies)if(shot.ttl>0&&!shot.hit.has(e.id)&&segmentDist(e,{...before,tx:shot.x,ty:shot.y})<e.r+3){
   shot.hit.add(e.id);hit(e,shot.d,false,p,false);if(shot.pierce--<=0)shot.ttl=0;
  }
 }
 shots=shots.filter(shot=>shot.ttl>0);
}
function townTrainingEffects(){
 for(const e of effects){
  g.save();g.globalAlpha=Math.max(0,e.t/e.max);
  if(e.kind==='text')drawFloatingText(e);
  else if(e.r>0){g.strokeStyle=e.color;g.lineWidth=2;g.beginPath();g.arc(e.x,e.y,e.r*(1.1-e.t/e.max*.42),
   Number.isFinite(e.a)?e.a-.95:0,Number.isFinite(e.a)?e.a+.95:Math.PI*2);g.stroke()}
  g.restore();
 }
 for(const shot of shots)if(shot.twinProjectile)twinProjectile(shot.twinProjectile,false,shot.x,shot.y,Math.atan2(shot.vy,shot.vx),shot.cargo?'cargo':'');
}
function endTraining(){if(!run?.training)return;const r=run,stats={seconds:r.seconds,damage:r.damage,hits:r.hits,crits:r.crits};mode='town';run=null;floor=0;insideHouse=r.returnPos.inside;p=makePlayer(r.returnPos.x,r.returnPos.y);enemies=[];shots=[];effects=[];hazards=[];trap=null;clear=false;room=null;showModal('Bilan d’entraînement',stats.damage.toFixed(1)+' dégâts · '+stats.hits+' impacts · '+stats.crits+' critiques · '+(stats.damage/Math.max(.1,stats.seconds)).toFixed(1)+' DPS sur '+stats.seconds.toFixed(1)+' s.',[{title:'Recommencer 30 s',fn:()=>startTraining(30)},{title:'Retour au refuge',secondary:true,fn:closeModal}]);updateHUD()}
function equipmentProfile(s,role=save.role){const gear=B.stats(s,role),pg=P.stats(save.paragon),q=Q.stats(save.paragonV3),pet=coop?{}:X.petBonus(save.expansion.pets),weapon=B.activeWeapon(s,role),armor=s.gear.find(e=>e.id===s.equipped.armor),w=B.weapons[weapon?.kind||B.defaultWeapon(role)],base=(role==='warrior'?19:role==='mage'?21:15)+gear.damage+pg.damage,damage=base*(1+q.damage+(pet.damage||0)+gear.damagePct)*w.mult,period=w.period/(1+gear.haste+pg.haste+q.haste),hp=Math.round(((role==='warrior'?115:role==='mage'?88:95)+gear.hp+pg.hp)*(1+q.hp+gear.hpPct));return {weapon,armor,damage,period,dps:damage/period,range:w.range,hp,set:gear.set}}
function equipmentOverview(s){const v=equipmentProfile(s),el=document.createElement('div');el.className='equipment-overview';const heading=document.createElement('strong');heading.textContent='Équipement actif';el.append(heading);for(const [label,item] of [['Arme',v.weapon],['Armure',v.armor],...B.accessorySlots.map((slot,i)=>[['Coiffe','Bottes','Cape','Amulette'][i],s.gear.find(e=>e.id===s.equipped[slot])])]){const line=document.createElement('div');line.className='equipment-slot';const type=document.createElement('small');type.textContent=label;const name=document.createElement('span');name.textContent=item?B.icon(item)+' '+B.name(item):'Non équipé';name.style.color=item?B.grade(item).color:'#a9b5aa';line.append(type,name);el.append(line)}const stats=document.createElement('div');stats.className='equipment-stats';for(const [label,value] of [['PV max',v.hp],['Dégâts / attaque',v.damage.toFixed(1)],['DPS de base',v.dps.toFixed(1)],['Portée',v.range]]){const cell=document.createElement('div'),labelEl=document.createElement('small'),valueEl=document.createElement('b');labelEl.textContent=label;valueEl.textContent=String(value);cell.append(labelEl,valueEl);stats.append(cell)}el.append(stats);if(v.set){const set=document.createElement('small');set.className='equipment-set';set.textContent=v.set+' · +12 % de dégâts · avions chargés · livraison combinée au 3e avion';el.append(set)}return el}
let gearFilter='all';
const arsenalState={tab:'bag',category:'all',sort:'rarity',face:0,limit:60,selected:null};
const CRITICAL_MULTIPLIER=1.75;
function arsenalStats(bag){
 const avatar=makePlayer(0,0,bag),weapon=equipmentProfile(bag),bonuses=avatar.gearBonuses;
 const keys=['physicalResist','fireResist','darkResist'];
 return {
  hp:avatar.max,damage:weapon.damage,armor:avatar.armor,haste:avatar.haste,speed:avatar.speed,
  crit:avatar.crit,critDamage:CRITICAL_MULTIPLIER*(1+(bonuses.critDamage||0)),
  ...Object.fromEntries(keys.map(k=>[k,bonuses[k]])),drop:avatar.equipmentDrop,healing:bonuses.healingReceived,
  steal:avatar.steal,reduce:avatar.reduce,range:weapon.range,period:weapon.period
 };
}
function arsenalPreview(canvas,face,t,source=null){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.clearRect?.(0,0,112,112);ctx.imageSmoothingEnabled=false;
 const actor=source?{...source,x:56,y:94,moving:false,running:false,dash:0,attackAnim:0,animAttack:null,skillArt:null,hit:0}:makePlayer(56,94);
 actor.face=face;actor.fx=Math.sin(face*Math.PI/4);actor.fy=Math.cos(face*Math.PI/4);
 N?.drawWarrior(ctx,actor,56,94,t);
}
function refreshEquipment(changed){
 if(changed){
  const ratio=p.hp/Math.max(1,p.max);p=makePlayer(p.x,p.y);
  p.hp=Math.max(1,Math.round(p.max*ratio));persist();
 }
 return changed;
}
function gearPanel(tab='bag'){
 if(mode!=='town'||coop?.role==='guest')return;
 const bag=save.blops;
 const supplies=[
  {id:'dust',name:'Poussières de forge',quantity:save.expansion.dust,kind:'materials',group:'materials'},
  {id:'ore',name:'Minerai de forge',quantity:save.forgeOre,kind:'materials',group:'materials'},
  {id:'seal',name:'Sceau royal de sûreté',quantity:bag.seals,kind:'materials',group:'materials'},
  ...Object.entries(X.potions).map(([id,v])=>({id:'potion:'+id,name:v.name,quantity:save.expansion.potions[id],kind:'consumable',group:'consumable'}))
 ];
 showModal('Inventaire','',[]);
 const panel=$('modal');panel.classList.add('arsenal-panel');arsenalState.selected=null;
 globalThis.VBArsenalUI.renderInventory(panel,{
  bag,role:save.role,defaultWeapon:save.role==='warrior'?'gloves':B.defaultWeapon(save.role),supplies,
  close:closeModal,collection:collectionPanel,persist,open:()=>modal&&mode==='town',preview:arsenalPreview,
  stats:()=>{
   const data=arsenalStats(bag),gear=B.stats(bag,save.role);
   const noCards={...bag,gear:bag.gear.map(e=>({...e,cards:[]}))};
   const base=B.stats(noCards,save.role);
   return {...data,gear:B.bonusText(base),cards:B.bonusText(Object.fromEntries(Object.keys(base).map(k=>[k,typeof base[k]==='number'?Math.max(0,gear[k]-base[k]):0]))),set:gear.set};
  },
  compare:id=>{const test=B.normalize(bag);return B.equip(test,id)?arsenalStats(test):null},
  monster:id=>[X.codex[id]||id,globalThis.VBCollection.dropLocation(id)].filter(Boolean).join(' · '),
  lore:(id,item)=>id==='jole'?'Le vent reconnaît les dettes de son maître.':id==='noan'?'Le pacte du dernier repas réveille une faim sans fond.':id?'Pris sur '+(X.codex[id]||id)+' dans le Donjon Ultime.':'Pièce d’un ancien atelier de Saint Cyr.',
  equip:id=>{const item=bag.gear.find(e=>e.id===id);return !!item&&B.usable(item.kind,HERO)&&refreshEquipment(B.equip(bag,id))},socket:(id,card)=>refreshEquipment(B.socket(bag,id,card)),unsocket:(id,i)=>refreshEquipment(B.unsocket(bag,id,i)),
  lock:item=>{if(item.locked)delete item.locked;else item.locked=true;persist()},
  canForge:R.unlocked(save.rescues,'hugo'),forge:id=>forge(id)
 },arsenalState,tab==='equipment'?'equipment':'bag');
}
function collectionPanel(){
 if(mode!=='town'||coop?.role==='guest')return;
 const bag=save.blops;
 showModal('Album des monstres','',[]);
 const panel=$('modal');panel.classList.add('vb-collection-panel');
 globalThis.VBCollection.renderAlbum(panel,{bag,back:()=>gearPanel(),
  socket:(id,card)=>refreshEquipment(B.socket(bag,id,card)),
  unsocket:(id,index)=>refreshEquipment(B.unsocket(bag,id,index))
 });
}
function installArsenalDock(){
 Menus.installButton($('arsenalBag'),'Inventaire et équipement','hud-inventory',()=>{if(!modal)gearPanel()});
}
const townBlocks=[{x:28,y:139,w:105,h:70},{x:223,y:139,w:105,h:70},{x:26,y:270,w:48,h:35},{x:286,y:270,w:48,h:35}];const bounds=()=>mode==='town'?{x:16,y:114,w:328,h:288}:room?.forest?.bounds||room?.chapter?.bounds||arena;function useBlopIsland(){return !!N&&mode==='dungeon'&&floor>=1&&floor<=10&&!run?.side&&!run?.training&&run?.route!=='secret'&&run?.route!=='camille'&&room?.mapArt!=='cave-v1'}function free(x,y,r){if(mode==='town')return insideHouse?X.indoorFree(x,y):S.free(x,y,r,save.rescues);if(room?.forest)return globalThis.VBForestLayout.free(room,x,y,r);let b=room?.mapArt==='camille'?{x:49,y:151,w:252,h:203}:bounds();if(room?.mapArt==='camille'&&y+r>354){if(x-r<155||x+r>205||y+r>380)return false;b={...b,h:229}}if(x-r<b.x||x+r>b.x+b.w||y-r<b.y||y+r>b.y+b.h)return false;if(useBlopIsland()&&!N.freeIsland(floor,run?.seed||0,x,y,r))return false;for(const o of (mode==='town'?townBlocks:room?.blocks||[])){const dx=x-clamp(x,o.x,o.x+o.w),dy=y-clamp(y,o.y,o.y+o.h);if(dx*dx+dy*dy<r*r)return false}return true}
function bodyFree(a,x,y){if(!free(x,y,a.r))return false;const large=e=>T.isTwin(e)||e?.jonathan||e?.dummy||e?.type==='boss';if(!large(a)&&a!==p&&a!==partner)return true;const obstacles=[...enemies.filter(e=>large(e)&&e.hp>0&&!G.airborne(e)),...(large(a)?[p,...(partner?.hp>0?[partner]:[])]:[])];return obstacles.every(b=>b===a||Math.hypot(x-b.x,y-b.y)>=a.r+b.r||Math.hypot(x-b.x,y-b.y)>dist(a,b))}
function move(a,dx,dy){let steps=Math.max(1,Math.ceil(hyp(dx,dy)/3));for(let i=0;i<steps;i++){let x=a.x+dx/steps,y=a.y+dy/steps;if(bodyFree(a,x,y)){a.x=x;a.y=y}else{if(bodyFree(a,x,a.y))a.x=x;if(bodyFree(a,a.x,y))a.y=y}}}
function lineClear(a,b){let d=dist(a,b),n=Math.ceil(d/2);for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,3))return false;return true}
function direction(){if(localOpen)return{x:0,y:0};if(testMove)return testMove;let x=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('q')||keys.has('a')?1:0),y=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('z')||keys.has('w')?1:0);if(x||y)return unit(x,y);return stick}
// Presentation only: full stick / sustained keyboard movement selects the run cycle.
function updateRunning(actor,magnitude,dt){
 const active=actor.hp>0&&actor.moving&&!(actor.dash>0);
 const threshold=actor.running?.65:.80;
 actor.runMotion=active&&magnitude>=threshold?Math.min(.35,(actor.runMotion||0)+dt):0;
 actor.running=active&&actor.runMotion>=.35-1e-8;
}
function warriorRank(id){return save.role==='warrior'&&run&&!run.training?rank('w_'+id):0}
function warriorOn(){return save.role==='warrior'&&!!run&&combatMode()&&(!clear||isLucineLesson()&&run.lessonPractice)&&!modal}
function warriorState(){return V.state(run)}
function warriorRing(x,y,r,mult,color='#e7b565',slow=0,limit=20,exclude=null){
 if(!warriorOn())return;
 effects.push({kind:'ring',x,y,r,t:.48,max:.48,color});
 const origin={x,y};const list=enemies.filter(e=>e!==exclude&&e.hp>0&&(!e.jonathan||e.active)&&dist(e,origin)<=r+e.r&&lineClear(origin,e)).sort((a,b)=>dist(a,origin)-dist(b,origin)).slice(0,limit);
 for(const e of list){if(slow)e.slow=Math.max(e.slow||0,slow);hit(e,p.damage*mult,false,p,false);if(modal||clear)break}
}
function warriorQuake(x=p.x,y=p.y,extra=0){const r=warriorRank('quake');warriorRing(x,y,48,.35+extra,'#d8a16c',r>=2?2:0);if(r>=3&&!modal&&!clear){for(let i=0;i<3;i++){const a=i*Math.PI*2/3;warriorRing(x+Math.cos(a)*30,y+Math.sin(a)*30,21,.18,'#e9b77d',2);if(modal||clear)break}}}
function warriorAfterStrike(e,step,d,damage){if(!warriorOn())return;const s=warriorState();
 if(s.afterDash){s.afterDash=false;if(warriorRank('dash')>=3&&e.hp>0)hit(e,damage*.65,false,p,false)}
 if(!warriorOn())return;
 if(step===3){if(warriorRank('blade')>=2){const target=enemies.filter(a=>a!==e&&a.hp>0&&dist(a,p)<145&&lineClear(p,a)&&(a.x-p.x)*d.x+(a.y-p.y)*d.y>0).sort((a,b)=>dist(a,p)-dist(b,p))[0];const aim=target||{x:p.x+d.x*145,y:p.y+d.y*145};fire(p,aim,damage*.55,false,1);const shot=shots.at(-1);if(shot){shot.ttl=.58;shot.warriorBlade=true;shot.tint='#b9e2ff'}}
 if(warriorRank('quake'))warriorQuake();
 if(warriorRank('god')&&warriorOn()){warriorRing(p.x,p.y,65,.55,'#f3c567');warriorRing(p.x,p.y,78,.4,'#fff0bd')}
 }
 if(step===treeCombo()&&warriorRank('storm'))warriorRing(p.x,p.y,68,.6,'#ed7978');
}
function warriorBlock(){if(!warriorOn()||!(warriorRank('guard')||warriorRank('awake_guard')))return false;const s=warriorState();if(clock<(s.blockAt||0))return false;s.blockAt=clock+12;p.inv=Math.max(p.inv,.3);effects.push({kind:'ring',x:p.x,y:p.y,r:25,t:.4,max:.4,color:'#f9dfa2'});if(warriorRank('guard')>=2)warriorRing(p.x,p.y,52,.65,'#efcb88',0,warriorRank('guard')>=3?20:1);if(warriorRank('titan'))warriorQuake(p.x,p.y,.3);return true}
function warriorExecute(e){if(!warriorOn())return;const s=warriorState();if(warriorRank('execute')>=2)warriorRing(e.x,e.y,43,.30,'#df777b',0,20,e);if(warriorRank('execute')>=3){if(clock-(s.executeAt??-100)<=5&&clock>=(s.executeReadyAt||0)){p.skillAt=clock;s.executeReadyAt=clock+8;s.executeAt=-100}else s.executeAt=clock}if(warriorRank('reaper')){p.dodge=0;warriorRing(e.x,e.y,50,.45,'#bc9be8',0,20,e)}}
function warriorKill(){if(!warriorOn())return;const s=warriorState();if(warriorRank('rage')>=3&&clock<s.rageUntil)s.rageUntil=Math.min(clock+8,s.rageUntil+1);if(warriorRank('awake_rage'))V.rageHit(run,clock,20)}
function warriorDashStep(x,y){if(!warriorOn()||!warriorRank('dash'))return;const s=warriorState(),seen=s.dashHits||(s.dashHits=[]);for(const e of enemies){if(e.hp<=0||seen.includes(e.id)||dist(e,p)>e.r+15||!lineClear(p,e))continue;seen.push(e.id);hit(e,p.damage*.4,false,p,false);if(modal||clear)break}}
function igniteDashTrail(){
 if(!warriorOn()||!X.evolves(run,'infernalTrail'))return;
 const seen=p.dashIgnited||(p.dashIgnited=[]);
 for(const enemy of enemies){
  if(enemy.hp<=0||seen.includes(enemy.id)||dist(enemy,p)>enemy.r+19||!lineClear(p,enemy))continue;
  seen.push(enemy.id);
  enemy.burnDamage=Math.max(enemy.burnUntil>clock?enemy.burnDamage||0:0,p.damage*.12);
  enemy.burnUntil=Math.max(enemy.burnUntil||0,clock+3.01);
  if(!(enemy.dotAt>clock))enemy.dotAt=clock+1;
  effects.push({kind:'ring',x:enemy.x,y:enemy.y,r:enemy.r+8,t:.24,max:.24,color:'#fca46d'});
 }
}
function warriorDashEnd(){if(!warriorOn()||!warriorRank('dash'))return;const s=warriorState();if(warriorRank('dash')>=2)warriorRing(s.dashX??p.x,s.dashY??p.y,32,.4,'#b8e3f1');if(warriorRank('dash')>=3)s.afterDash=true}
function warriorTick(){if(!warriorOn())return;const s=warriorState();if((warriorRank('orbit')||warriorRank('awake_blade'))&&clock>=(s.orbitAt||0)){s.orbitAt=clock+1.4;warriorRing(p.x,p.y,45,.28,'#bce3ff',0,2)}if(!warriorOn())return;const due=(s.quakes||[]).filter(q=>clock>=q.at);s.quakes=(s.quakes||[]).filter(q=>clock<q.at);for(const q of due){warriorRing(q.x,q.y,q.r,.55,'#e9a46c',1);if(!warriorOn())break}}
function drawWarriorOrbit(){if(mode!=='dungeon'||!(warriorRank('orbit')||warriorRank('awake_blade')))return;for(let i=0;i<2;i++){const a=clock*2.7+i*Math.PI;g.save();g.translate(p.x+Math.cos(a)*33,p.y-13+Math.sin(a)*17);g.rotate(a+Math.PI/2);g.fillStyle='#bce3ff';g.fillRect(-2,-12,4,18);g.fillStyle='#e7f7ff';g.fillRect(-1,-11,1,16);g.fillStyle='#e4bf79';g.fillRect(-6,4,12,3);g.fillStyle='#6b97bd';g.fillRect(-1,7,2,5);g.restore()}}
function warriorRoomReset(){pendingActions.clear();p.pendingTechnique=null;F.cancel(p);p.dashFollowUntil=0;p.hitPause=0;p.running=false;p.runMotion=0;p.kickArmed=false;p.kickUntil=0;p.kickQueued=false;p.animAttack=null;p.treeCharge=false;p.treeChargeHits=[];p.treeParryUntil=0;p.treeCounter=false;if(!run?.warrior)return;Object.assign(run.warrior,{combo:0,comboAt:-100,afterDash:false,dashHits:[],quakes:[]})}
const chapterPve=globalThis.VBChapterPve,RoomThreats=globalThis.VBRoomThreats;
function canDodge(){return treeSkill('roll')||mode==='dungeon'&&(!!run?.practiceBoss||bossFloor(floor)||!!room?.chapter&&floor>=chapterPve.dodge.threatsFrom&&floor<=chapterPve.dodge.threatsTo);}
function townMobility(){return mode==='town'&&!insideHouse}
function attemptAction(action){
 if(localOpen||modal||rescueScene||p.hp<=0)return 'drop';
 if(action==='dodge'){
  if(!townMobility()&&(!combatMode()||!canDodge()))return 'drop';
  if(p.dodge>0||p.dash>0||p.pendingTechnique)return 'wait';
  dodge();return 'used';
 }
 if(!warriorOn()||coop?.role==='guest')return 'drop';
 if(clock<(p.skillAt||0)||p.dash>0||p.flowSwing&&!p.flowSwing.done)return 'wait';
 return warriorTreeActive()?'used':'drop';
}
function requestAction(action){
 pendingActions.push(action,clock,action==='dodge'?.22:.30);
 pendingActions.consume(clock,attemptAction);
}
function tickTechnique(){
 if(p.pendingTechnique&&clock>=p.pendingTechnique.at){
  const {radius}=p.pendingTechnique;
  p.pendingTechnique=null;
  const practiced=isLucineLesson()&&run.lessonPractice&&enemies.some(e=>e.lessonDummy&&dist(e,p)<=radius+e.r&&lineClear(p,e));
  warriorRing(p.x,p.y,radius,techniqueMultiplier.seismic,'#e4bc7d');
  if(practiced)finishLucinePractice();
 }
}
function dodge(){if(localOpen)return;p.skillArt=null;if(townMobility()&&(!run?.outdoorTraining||!treeSkill('roll'))){
 if(modal||guestPaused||p.hp<=0||p.dodge>0)return;
 if(coop?.role==='guest'){guestDash=true;return}
 const input=direction(),d=hyp(input.x,input.y)>.1?unit(input.x,input.y):unit(p.fx,p.fy);
 p.dodge=.65;p.dash=p.dashDuration=.22;p.dx=d.x;p.dy=d.y;p.kickArmed=false;F.cancel(p);X.tone('dodge',clock);return;
 }if(!canDodge()){if(!modal&&mode==='dungeon')combatHint('Roulade verrouillée · voie Célérité');return}if(coop?.role==='guest'){if(!guestPaused&&p.hp>0)guestDash=true;return}if(modal||!combatMode()||p.dodge>0)return;const repeat=clock-(p.lastDashAt??-100)<3;p.lastDashAt=clock;spendMastery(F.tuning.dashCost+(repeat?F.tuning.repeatDashCost:0));F.cancel(p);let d=direction();if(hyp(d.x,d.y)<.1)d={x:p.fx,y:p.fy};p.dodge=dashCooldown();X.tone('dodge',clock);p.dash=.22;p.dashDuration=.22;p.kickArmed=save.role==='warrior';p.kickUntil=0;p.kickQueued=false;p.animAttack=null;p.combo=null;if(warriorRank('dash')){const s=warriorState();s.dashHits=[];s.dashX=p.x;s.dashY=p.y;}p.perfectDodgeUsed=false;p.dashIgnited=[];p.inv=Math.max(p.inv,.28);p.dx=d.x;p.dy=d.y;emitRunArt('dash',p.x,p.y-6,{angle:Math.atan2(d.y,d.x)})}
function hurtPartner(n,type='physicalResist'){n*=activeTorment().damage;if(!partner||partner.hp<=0||partner.inv>0||partner.dash>0)return;partner.hp=Math.max(0,partner.hp-n*(1-Math.min(.65,partner.gearBonuses?.[type]||0)));partner.inv=.65;partner.hit=.22;if(!partner.hp){partner.moving=false;partner.dash=0;run.reviveProgress=0;notify('Allié à terre · approche-toi pour le relever',3)}}
function dmgPlayer(n,type='physicalResist'){n*=activeTorment().damage;if(p.inv>0||p.dash>0){if(p.dash>0&&!p.perfectDodgeUsed&&!coop&&mode==='dungeon'&&run&&!clear&&!run.training&&!modal&&Number.isFinite(n)&&n>0){p.perfectDodgeUsed=true;const before=run.ultimateCharge||0;run.ultimateCharge=Math.min(100,before+8);p.perfectDodgeUntil=clock+1.6;emitRunArt('perfect',p.x,p.y-10,{angle:Math.atan2(p.dy,p.dx)});effects.push({kind:'text',x:p.x,y:p.y-35,text:'ESQUIVE PARFAITE'+(run.ultimateCharge>before?' +'+(run.ultimateCharge-before)+' %':''),t:.9,max:.9,color:'#aaf5e2'});X.tone('dodge',clock)}return;}if(treeSkill('parry')&&save.role==='warrior'&&clock<(p.treeParryUntil||0)){p.treeParryUntil=0;if(treeSkill('counter'))p.treeCounter=true;p.inv=.25;effects.push({kind:'ring',x:p.x,y:p.y,r:30,t:.4,max:.4,color:'#a8d7e3'});return}if(warriorBlock())return;if(p.shield){p.shield=false;p.shieldAt=Math.max(7,11-2*(rank('shield')-1));effects.push({kind:'ring',x:p.x,y:p.y,r:24,t:.4,max:.4,color:'#a8d7e3'});return}const m=runMods();n=Math.max(1,(n-(p.armor||0)-(m.armor||0))*(1-Math.min(.65,(m.reduce||0)+(p.reduce||0)+(p.gearBonuses?.[type]||0))));n*=X.activeCurse(run)?.hurt||1;if(p.paragon?.rempart&&!p.rempartUsed&&p.hp>=p.max*.3&&p.hp-n<p.max*.3){n*=.5;p.rempartUsed=true}const oldHp=p.hp;p.hp=Math.max(0,p.hp-n);Audio.tone('hurt',clock);triggerDemonFeast(oldHp);shakeUntil=clock+.13;X.tone('hit',clock);if(p.paragon?.ghost&&clock>=(p.ghostReadyAt||0)){p.ghostUntil=clock+1.5;p.ghostReadyAt=clock+10}p.inv=.65;p.hit=.22;effects.push({kind:'text',x:p.x,y:p.y-25,text:'−'+Math.round(n*10)/10,t:.65,max:.65,color:'#ffb49d'});if(!p.hp){if(save.role==='warrior'&&treeSkill('secondWind')&&!run.treeRevived){run.treeRevived=true;p.hp=Math.ceil(p.max*.5);p.inv=1.5;notify('Second souffle',3);persist();return}if(warriorRank('survivor')&&!warriorState().revived){warriorState().revived=true;p.hp=Math.ceil(p.max*.5);p.inv=1.5;warriorRing(p.x,p.y,80,1,'#ffde87');notify('Le dernier survivant',3);persist();return}if(coop?.role==='host'&&partner?.hp>0&&dist(p,partner)<=55&&!run.hostRescued){run.hostRescued=true;p.hp=Math.ceil(p.max*.30);p.inv=1.5;notify('Sauvetage de l’allié · 30 % PV',3)}else finish(false)}}
function coopCombo(e,attacker,direct){if(!direct||coop?.role!=='host'||!partner||p.hp<=0||partner.hp<=0)return 1;const role=attacker===partner?'guest':'host',combo=e.coopMark&&e.coopMark!==role&&clock<(e.coopMarkUntil||0)&&clock>=(e.coopComboAt||0);e.coopMark=role;e.coopMarkUntil=clock+3;if(!combo)return 1;e.coopComboAt=clock+1.5;run.combos=(run.combos||0)+1;effects.push({kind:'ring',x:e.x,y:e.y,r:18,t:.3,max:.3,color:'#a8e8f0'});return 1.12}
function reviveTick(dt){if(coop?.role!=='host'||!partner||partner.hp>0||!run||clear||run.guestRevived)return;if(dist(p,partner)>34||p.moving||p.dash>0||p.hit>0){run.reviveProgress=0;return}run.reviveProgress=(run.reviveProgress||0)+dt;if(run.reviveProgress>=2){run.guestRevived=true;run.reviveProgress=0;partner.hp=Math.ceil(partner.max*.35);partner.inv=1.5;partner.attack=0;notify('Allié relevé · 35 % PV',3)}}
function triggerDemonFeast(oldHp){
 if(!p.gearBonuses?.demonFeast||clock<(p.hungerReadyAt||0)||p.hp<=0||oldHp<p.max*.30||p.hp>=p.max*.30)return;
 p.hungerReadyAt=clock+60;
 p.hungerUntil=clock+7;
 p.hp=Math.min(p.max,p.hp+p.max*.18);
 notify('Faim insatiable · +18 % PV',2);
}
function gearHit(attacker,enemy,direct,critical,dealt){
 if(!direct||!attacker.gearBonuses?.orangecoca||attacker.weaponKind!=='gloves'||dealt<=0)return;
 if(critical&&Math.random()<.30){
  attacker.fortuneStacks=Math.min(3,(clock<(attacker.fortuneUntil||0)?attacker.fortuneStacks||0:0)+1);
  attacker.fortuneUntil=clock+6;
  if(attacker===p)notify('Fortune envolée · '+attacker.fortuneStacks+'/3',1.25);
 }
 if(clock-(attacker.lastOrangecocaHit??-1)<.09)return;
 attacker.lastOrangecocaHit=clock;
 attacker.orangecocaHits=(attacker.orangecocaHits||0)+1;
 if(attacker.orangecocaHits%5)return;
 const targets=enemies.filter(e=>e.hp>0&&e!==enemy&&lineClear(attacker,e)).sort((a,b)=>dist(attacker,a)-dist(attacker,b));
 const target=enemy.hp>0?enemy:targets[0];
 if(!target)return;
 const combo=!!attacker.gearBonuses.set;
 const count=attacker.orangecocaHits/5;
 fire(attacker,target,attacker.damage*.70,false,0,0,attacker);
 Object.assign(shots.at(-1),{twinProjectile:'plane',cargo:combo,direct:false});
 if(combo&&count%3===0){
  for(const angle of [-.24,.24]){
   fire(attacker,target,attacker.damage*.45,false,0,angle,attacker);
   Object.assign(shots.at(-1),{twinProjectile:'burger',direct:false});
  }
  if(attacker===p)notify('Les Jumeaux de la Faillite · Livraison aérienne',2);
 }
}
function gearTargetMultiplier(enemy,attacker,direct){
 const gear=attacker.gearBonuses||{};
 return 1+(enemy.blop?(gear.blopDamage||0):0)+(enemy.undead?(gear.undeadDamage||0):0)
  +(enemy.elite||enemy.champion?(gear.eliteDamage||0):0)
  +(direct&&attacker.weaponKind==='gloves'?(gear.punchDamage||0):0)
  +(direct&&['bow','crossbow','staff'].includes(attacker.weaponKind)?(gear.rangedDamage||0):0)
  +(clock<(attacker.fortuneUntil||0)?(attacker.fortuneStacks||0)*.05:0)
  +(clock<(attacker.hungerUntil||0)?.30:0)+(clock<(attacker.potionOffenseUntil||0)?(gear.potionDamage||0):0);
}
function enemyDamageType(enemy){
 if(enemy.undead==='spectre'||enemy.expansionKind==='shade')return 'darkResist';
 if(enemy.expansionKind==='flare'||enemy.expansionKind==='cinder')return 'fireResist';
 return 'physicalResist';
}
function awardKillLoot(enemy){
 if(mode!=='dungeon'||!run||run.training||clear||coop?.role==='guest')return;
 const ground=globalThis.VBGroundLoot;
 const place=item=>ground.place(run,floor,item,enemy,p,clock,free,lineClear);
 for(const drop of B.collectKillLoot(save.blops,enemy,floor,p.equipmentDrop,Math.random,run.sentinelBlessing===true?2:1,place,activeTorment().gear)){
  if(drop.templateId){
   notify(B.name(drop)+' au sol · '+B.grade(drop).name,3);
   continue;
  }
  trackFind(drop);
  if(drop.kind==='card')revealEquipment(drop);
  X.tone('loot',clock);
  notify('BUTIN · '+B.name(drop),4);
  effects.push({kind:'text',x:enemy.x,y:enemy.y-45,text:B.name(drop),t:1.5,max:1.5,color:'#d8c0ff'});
 }
}
function awardBossBrick(enemy,alternate=null){
 if(mode!=='dungeon'||!run||run.training||run.side||run.challenge||coop?.role==='guest'||!endgameRewardsAllowed())return;
 const id=alternate||End.bossId(enemy,floor);
 if(!id)return;
 const awarded=run.brickBosses||(run.brickBosses=[]);
 if(awarded.includes(id))return;
 awarded.push(id);
 const piece=End.grant(save.endgame,id);
 if(piece){Audio.tone('loot',clock);notify('Brique trouvée · '+End.statues[id].name,4);}
 if(run.guestReward&&partner?.hp>0){
  const ids=run.guestReward.brickBosses||[];ids.push(id);run.guestReward.brickBosses=ids;
 }
}
function pendingGroundLoot(){
 return globalThis.VBGroundLoot.roomDrops(run,floor);
}
function returnForGroundLoot(){
 run.lootReview=floor;
 closeModal();
 interaction();
}
function lootReviewChoice(){
 return pendingGroundLoot().length?[{title:'Ramasser le butin',secondary:true,fn:returnForGroundLoot}]:[];
}
function confirmLeavingLoot(){
 const count=pendingGroundLoot().length;
 return !count||coop?.role==='guest'||window.confirm(
  count===1?'Un équipement est encore au sol. Quitter cette salle le laissera derrière toi. Continuer ?':
  count+' équipements sont encore au sol. Quitter cette salle les laissera derrière toi. Continuer ?'
 );
}
let groundRetryAt=0;
function pickupGroundLoot(){
 const drops=pendingGroundLoot();
 if(!drops.length||clock<groundRetryAt||p.hp<=0||localOpen||coop?.role==='guest')return;
 const before=drops.slice(),previousResume=save.resume;
 const picked=globalThis.VBGroundLoot.pickup(run,floor,save.blops,p,clock,lineClear);
 if(!picked.length)return;
 const previousFinds=run.finds?.slice(),previousCount=run.findCount;
 for(const item of picked)trackFind(item);
 persist();
 if(!storageOK){
  const ids=new Set(picked.map(item=>item.id));
  save.blops.gear=save.blops.gear.filter(item=>!ids.has(item.id));
  drops.splice(0,drops.length,...before);
  save.resume=previousResume;
  run.finds=previousFinds;
  run.findCount=previousCount;
  groundRetryAt=clock+2;
  return;
 }
 for(const item of picked){
  const grade=B.grade(item);
  if(item.rarity>=5)revealEquipment(item);
  X.tone('loot',clock);
  notify('Ramassé · '+B.name(item)+' · '+grade.name,3);
 }
}
function openLootPreview(){
 town();
 begin(1,{seed:6});
 run.challenge=null;
 enemies=[];
 trap=null;
 clear=true;
 closeModal();
 $('roomEntrance').hidden=true;
 const samples=[
  {offset:-45,monster:{blop:'rose'},rolls:[.99,0,0]},
  {offset:0,monster:{blop:'rose'},rolls:[.99,0,.99995]},
  {offset:45,monster:{twin:'jole'},rolls:[.99,0]}
 ];
 for(const {offset,monster,rolls} of samples){
  const enemy={...monster,hp:0,x:p.x+offset,y:p.y-64};
  B.collectKillLoot(save.blops,enemy,1,0,()=>rolls.shift(),1,
   item=>globalThis.VBGroundLoot.place(run,floor,item,enemy,p,clock,free,lineClear));
 }
 notify('Aperçu local · Commun, Abyssal et Unique',4);
 updateHUD();
}
function openForestPreview(){
 const target=clamp(Number.parseInt(query.get('floor'),10)||1,1,60);
 const seed=(Number.parseInt(query.get('seed'),10)||6)>>>0;
 const route=['combat','elite','event','rest'].includes(query.get('route'))?query.get('route'):'combat';
 town();begin(1,{seed});
 run.challenge=null;
 if(target!==1||route!=='combat')loadFloor(target,route);
}
function openAmorePreview(){
 if(query.get('rescued')==='1'){
  for(const id of ['lucine','hugo','lou'])save.rescues[id]={done:true};
 }
 town();
 const button=document.createElement('button');
 button.id='amore-map-export';button.type='button';button.textContent='Exporter Amore en PNG';
 button.onclick=async ()=>{
  button.disabled=true;
  try{
   const blob=await S.exportMap({rescues:save.rescues,endgame:save.endgame});
   const url=URL.createObjectURL(blob),link=document.createElement('a');
   link.href=url;link.download='amore-carte-complete.png';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch(error){console.error(error);notify('L’export de la carte a échoué.',4);}
  finally{button.disabled=false;}
 };
 canvas.parentElement.append(button);
}
function hit(e,n,allowBounce=true,attacker=p,direct=true){if(e.hp<=0||e.dormant||e.jonathan&&!e.active||Chapter.protectedActor(e,clock)||direct&&G.airborne(e))return;if(C.isGwer(e)&&save.camilleLore.gwer==='')C.noteGwer(save.camilleLore,'met');const m=attacker===p?runMods():{},critical=Math.random()<Math.min(.75,(attacker.crit||0)+(m.crit||0));const counter=attacker===p&&p.paragon?.counter&&p.counterArmed&&clock>=(p.counterReadyAt||0)&&direct&&n>0;if(counter){p.counterArmed=false;p.counterReadyAt=clock+8}const boost=direct?1+(m.damage||0)+(e.slow>0?(m.frozen||0):0)+(e.poisonUntil>clock?(m.toxic||0):0)+(attacker.hp<attacker.max*.4?(m.low||0):0)+(dist(e,attacker)<65?(m.close||0):0):1;const treeCounter=attacker===p&&direct&&p.treeCounter&&save.role==='warrior';if(treeCounter)p.treeCounter=false;const rawDamage=n*boost*(treeCounter?1.3:1)*(attacker===p&&direct&&save.role==='warrior'&&clock<(p.treeCryUntil||0)?1.25:1)*(direct&&clock<(e.treeMarkUntil||0)?1.2:1)*(direct&&attacker===p&&clock<(run?.furyUntil||0)?1.15:1)*coopCombo(e,attacker,direct)*(e.type==='boss'&&direct?1+(attacker.bossDamage||0):1)*(counter?1.2:1)*(critical?CRITICAL_MULTIPLIER*(1+(attacker.gearBonuses?.critDamage||0)):1)*gearTargetMultiplier(e,attacker,direct)*(owned('execute')&&e.hp/e.max<Math.min(.25,.15+.025*(rank('execute')-1))?1.75:1);let damage=Math.max(1,Math.round(rawDamage*(e.blop?G.protection(e,enemies):1)*monsterMotion.vulnerable(e,clock)*100)/100);const execution=attacker===p&&direct&&warriorRank('execute')&&!e.dummy&&e.type!=='boss'&&!e.jonathan&&!T.isTwin(e)&&!e.secret&&e.hp-damage>0&&e.hp-damage<=e.max*.08;if(execution)damage=e.hp;damage=Chapter.incoming(e,attacker,damage,clock);if(T.isTwin(e))damage=T.incoming(e,damage,clock);const dealt=Math.min(e.hp,damage);if(e.dummy&&run?.training){if(!e.lessonDummy){run.damage+=damage;run.hits++;if(critical)run.crits++;}e.flash=.12;showDamageNumber(e,damage,critical,critical?'#ffcf69':'#ffe0a2');X.tone(critical?'crit':'hit',clock);return}e.hp=Math.max(0,e.hp-damage);if(e.chapter)Chapter.hurt(e,clock);if(e.hp>0&&direct){interruptTwin(e,dealt);if(e.undead||e.gwer||e.expansionKind==='cinder')monsterMotion.flinch(e,clock)}gearHit(attacker,e,direct,critical,dealt);e.blopHitUntil=clock+.20;if(attacker.hp>0&&(attacker.steal||m.steal)){const healing=dealt*Math.min(.35,(attacker.steal||0)+(m.steal||0));if(attacker===p){const beforeHeal=p.hp;healPlayer(healing);if(direct&&p.hp>beforeHeal)emitRunArt('steal',p.x,p.y-12)}else attacker.hp=Math.min(attacker.max,attacker.hp+healing)}e.flash=.12;if(owned('frost')||m.slow){const beforeSlow=e.slow||0;e.slow=Math.max(beforeSlow,(Math.max(owned('frost')?1.5+.5*(rank('frost')-1):0,m.slow||0)+(m.duration||0))*X.affinity(e,'frost',floor));if(direct&&!beforeSlow&&e.slow>0)emitRunArt('ice',e.x,e.y-9)}if(direct&&m.burn){if(!(e.burnUntil>clock))emitRunArt('fire',e.x,e.y-9);e.burnUntil=clock+3+(m.duration||0);e.burnDamage=p.damage*m.burn;e.dotAt=e.dotAt||clock+1}if(direct&&m.poison){if(!(e.poisonUntil>clock))emitRunArt('corruption',e.x,e.y-9);e.poisonUntil=clock+4+(m.duration||0);e.poisonDamage=p.damage*m.poison;e.dotAt=e.dotAt||clock+1}if(critical){if(direct){emitRunArt('crit',e.x,e.y-11);if(room?.chapter)chapterImpact(e,31,true)}shakeUntil=clock+.07;X.tone('crit',clock)}else if(direct)X.tone('hit',clock);showDamageNumber(e,damage,critical,critical?'#ffcf69':e.burnUntil>clock?'#f8a06a':e.poisonUntil>clock?'#9ad47f':'#ffe0a2');if(e.jonathan&&dealt>0){if(e.hp<=0){e.pending=null;e.cast=null;for(const a of enemies)if(a.jonathanSummon)a.hp=0;shots=shots.filter(s=>!s.enemy);hazards=[]}else if(J.phaseAfterHit(e)){openJonathanDialogue(e,2);persist();return}else if(direct)J.roll(e,clock,enemies,kind=>jonathanSpot(e,kind),Math.random,!!B.colors[J.CONFIG.miniId]&&B.colors[J.CONFIG.miniId].type==='boss',true)}if(!e.hp){if(e.chapter)defeatChapterActor(e);if(e.blop==='rouge'&&floor===15&&!run.side&&!e.summoned)startCrownScene(e);if(T.isTwin(e))recordTwinDeath(e);if(e.gelShield>0&&!enemies.some(a=>a!==e&&a.hp>0&&a.gelOwner===e.gelOwner&&a.gelShield>0)){const owner=enemies.find(a=>a.id===e.gelOwner&&a.hp>0);if(owner){owner.gelExpose=Math.max(owner.gelExpose||0,1.3);notify('Protection royale brisée',1.4)}}if(e.blop&&e.type==='boss'){G.clearGel(e,gelArena);shots=shots.filter(s=>!s.gel);hazards=hazards.filter(h=>h.kind!=='gel-poison')}if(C.isGwer(e)){C.noteGwer(save.camilleLore,'beaten');run.gwerFallen={gwer:true,x:e.x,y:e.y,monsterFace:e.monsterFace,deathAt:clock}}X.tone('kill',clock);if(run.rushIndex!=null||run.practiceBoss){roomCleared();return}if(e.type==="boss"&&!enemies.some(a=>a.type==="boss"&&a.hp>0))delete run.roomThreat;if(attacker===p&&(m.killHeal||p.killHeal)&&!e.summoned&&!e.jonathanSummon)healPlayer((m.killHeal||0)+(p.killHeal||0));if(!e.chapter)effects.push(e.undead||e.gwer||e.expansionKind==='cinder'?{kind:'crypt-death',actor:{...e,cast:null,deathAt:clock},x:e.x,y:e.y,t:1.35,max:1.35}:e.blop&&globalThis.VBBlopArt?.has(e.blop)?globalThis.VBBlopArt.death(e,clock):{kind:'burst',x:e.x,y:e.y,r:e.r,t:.48,max:.48,color:e.theme||B.colors[e.blop]?.color||'#e4bd91'});if(!e.summoned&&!e.jonathanSummon){const species=X.codexKill(save.expansion.codex,e,floor);if(species&&run.guestReward&&partner?.hp>0){const k=run.guestReward.kills||(run.guestReward.kills={});k[species]=(k[species]||0)+1}run.kills=(run.kills||0)+1;if(e.type==='boss'&&Number.isSafeInteger(run.bossesDefeated))run.bossesDefeated++;if(e.champion){run.champions=(run.champions||0)+1;notify('Champion vaincu',2)}run.ultimateCharge=Math.min(100,(run.ultimateCharge||0)+(e.type==='boss'?35:12));}if(!e.summoned&&!e.jonathanSummon&&!T.isTwin(e)){const amount=P.essenceReward(e.type==='boss',save.paragon);run.earned+=creditEssence(amount,e.x,e.y)}if(attacker===p&&!e.summoned&&!e.jonathanSummon&&p.gearBonuses?.essenceProc&&Math.random()<p.gearBonuses.essenceProc)run.earned+=creditEssence(1,e.x,e.y);
 awardBossBrick(e);if(e.chapterKind==='jonathan')awardBossBrick(e,'gwer');awardKillLoot(e);gainXP(T.isTwin(e)||e.summoned||e.jonathanSummon?0:e.type==='boss'?27:8);if(attacker===p&&!e.summoned&&!e.jonathanSummon)warriorKill();if(execution)warriorExecute(e);if(modal||clear)return;effects.push({kind:'ring',x:e.x,y:e.y,r:e.r*1.5,t:.38,max:.38,color:'#e6ce91'});if(!enemies.some(a=>a.hp>0)){roomCleared();persist();return}persist()}if(e.jonathan&&e.hp<=0){enemies=enemies.filter(a=>a.hp>0);roomCleared();return}if(!modal&&attacker===p&&direct&&m.chain){const other=enemies.find(a=>a!==e&&a.hp>0&&dist(a,e)<100&&lineClear(e,a));if(other){emitRunArt('chain',(e.x+other.x)/2,(e.y+other.y)/2-8,{angle:Math.atan2(other.y-e.y,other.x-e.x),width:dist(e,other)+12});hit(other,p.damage*m.chain,false,p,false)}}if(!modal&&!e.hp&&attacker===p&&direct&&(m.explode||m.spread)){emitRunArt(m.explode?'fire':'corruption',e.x,e.y-8,{width:67,height:67});for(const a of enemies){if(a===e||a.hp<=0||dist(a,e)>62)continue;if(m.spread){a.poisonUntil=clock+3+(m.duration||0);a.poisonDamage=p.damage*m.spread;a.dotAt=clock+1}if(m.explode)hit(a,p.damage*m.explode,false,p,false);if(modal)break}}if(modal)return;if(allowBounce&&owned('ricochet')){let other=enemies.filter(a=>a!==e&&a.hp>0&&dist(a,e)<100&&lineClear(e,a)).sort((a,b)=>dist(a,e)-dist(b,e))[0];if(other){fire(e,other,n*(.35+.10*(rank('ricochet')-1)),false,0,0,attacker)}}}
function fire(a,b,d,bounce=true,pierce=0,angle=0,attacker=a){Audio.tone('projectile',clock);let theta=Math.atan2(b.y-a.y,b.x-a.x)+angle;shots.push({x:a.x,y:a.y,vx:Math.cos(theta)*250*(attacker===p?1+(runMods().projectile||0):1),vy:Math.sin(theta)*250*(attacker===p?1+(runMods().projectile||0):1),d,ttl:1.55,enemy:false,pierce,bounce,owner:attacker===partner?'partner':'host',arcane:attacker===p&&save.role==='mage',crossbow:attacker===p&&p.weaponKind==='crossbow',tint:attacker===p&&p.weaponRarity>=2?B.rarity[p.weaponRarity]?.color:null,direct:a===attacker,hit:new Set()})}
let shakeUntil=0;
function showDamageNumber(enemy,damage,critical,color){
 if(!save.options.damage)return;
 let count=0;
 for(let i=effects.length-1;i>=0;i--){
  const entry=effects[i];
  if(!entry.damageNumber)continue;
  if(++count>=25){if(critical)effects.splice(i,1);else return;break}
 }
 effects.push({kind:'text',damageNumber:true,critical,x:enemy.x,y:enemy.y-(enemy.dummy?42:25),
  text:String(Math.round(damage*10)/10),t:critical?.72:.51,max:critical?.72:.51,color});
}
function drawFloatingText(e){
 const progress=clamp(1-e.t/e.max,0,1),reduced=!save.options.animations;
 g.save();
 g.globalAlpha=reduced?1:Math.min(1,(1-progress)*5);
 const bounce=reduced?0:Math.sin(Math.min(1,progress*4)*Math.PI)*3;
 text(e.text,e.x,e.y-(reduced?0:progress*(e.critical?24:15)),e.color,(e.critical?17:12)+bounce);
 g.restore();
}
function combatHint(message){p.combatHint=message;p.combatHintUntil=clock+1.5}
const SkillLoadout=globalThis.VBSkillLoadout,treeTechs=SkillLoadout.techniques;
const techniqueMultiplier={seismic:2.4,thrust:2.8,mark:1,charge:1.6,spectral:2};
function techniqueDamage(id,mods){
 return p.damage*techniqueMultiplier[id]*(['seismic','charge'].includes(id)?1:1+(mods.active||0));
}
function currentTreeTech(){
 const id=save.paragonV3.loadout?.primary;
 return treeSkill(id)?treeTechs.find(([key])=>key===id):null;
}
function skillManager(back=closeModal){
 if(coop?.role==='guest')return;
 const tree=save.paragonV3,selected=tree.loadout.primary;
 const editable=!run||mode==='town'||isLucineLesson();
 const cooldown=8*(1-(p.skillCd||0));
 showModal('Compétences d’Anzalone',selected?'Emplacement 1 · '+currentTreeTech()?.[1]:'Emplacement 1 · libre',[
  ...treeTechs.map(([id,name])=>{
   const node=Q.nodes.find(node=>node.skill===id),known=treeSkill(id),active=id===selected;
   const hit=Object.hasOwn(techniqueMultiplier,id)?' · '+statNumber.format(techniqueDamage(id,{}))+ ' dégâts de base':'';
   const details='Recharge '+statNumber.format(cooldown)+' s'+hit+' · '+node.desc;
   return {id:'equip-skill-'+id,title:name+' · '+(active?'assignée':known?'assigner':'verrouillée'),desc:details,
    disabled:!known||!editable||active||lessonStage()===2&&id!=='seismic',fn:()=>{
     if(!SkillLoadout.equip(tree,'primary',id,treeSkill))return;
     persist();if(isLucineLesson())lucineLessonPanel();else skillManager(back);
    }};
  }),
  ...(selected&&editable&&lessonStage()!==3?[{id:'unequip-skill',title:'Libérer l’emplacement',secondary:true,fn:()=>{SkillLoadout.equip(tree,'primary',null,treeSkill);persist();skillManager(back)}}]:[]),
  {title:'Retour',secondary:true,fn:back},
 ]);
 $('modal').classList.add('skill-manager');
}
function cycleTreeTech(){if(!modal&&!localOpen)skillManager()}
function warriorTreeActive(){if(!warriorOn()||coop?.role==='guest'||clock<(p.skillAt||0))return;const tech=currentTreeTech();if(!tech){combatHint('Compétences verrouillées · Parangon');return}const id=tech[0],targets=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,p)<150&&lineClear(p,e)).sort((a,b)=>dist(a,p)-dist(b,p));const m=runMods();if(!['warCry','parry','charge'].includes(id)&&!targets.length)return;
 F.cancel(p,true,clock);spendMastery(F.tuning.techniqueCost);
 p.attack=Math.max(p.attack,.22);
 p.skillAt=clock+8*(1-(p.skillCd||0));X.tone('active',clock);
 if(id==='seismic'){
  const impact=.27;
  p.skillArt={kind:'combo-court',at:clock,duration:.765,face:p.face,impact,activeFrame:.35};
  p.pendingTechnique={at:clock+impact,radius:83*(1+(m.radius||0))};
  p.attack=.36;
 }
 else if(id==='thrust'){const d=unit(p.fx,p.fy);for(const e of targets.filter(e=>(e.x-p.x)*d.x+(e.y-p.y)*d.y>0&&Math.abs((e.x-p.x)*d.y-(e.y-p.y)*d.x)<e.r+12)){hit(e,techniqueDamage(id,m),false,p,true);if(modal||clear)break}}
 else if(id==='mark'){targets[0].treeMarkUntil=clock+6;hit(targets[0],techniqueDamage(id,m),false,p,true)}
 else if(id==='warCry'){p.treeCryUntil=clock+6;effects.push({kind:'ring',x:p.x,y:p.y,r:48,t:.5,max:.5,color:'#eab56b'})}
 else if(id==='parry'){p.treeParryUntil=clock+4;effects.push({kind:'ring',x:p.x,y:p.y,r:24,t:.5,max:.5,color:'#a8d7e3'})}
 else if(id==='charge'){const d=unit(p.fx,p.fy);p.dash=.25;p.dashDuration=.25;p.kickArmed=true;p.kickUntil=0;p.kickQueued=false;p.animAttack=null;p.combo=null;p.dx=d.x;p.dy=d.y;p.inv=.28;p.treeCharge=true;p.treeChargeHits=[]}
 else if(id==='spectral'){const d=unit(p.fx,p.fy);fire(p,{x:p.x+d.x*145,y:p.y+d.y*145},techniqueDamage(id,m),false,4);shots.at(-1).warriorBlade=true}
 persist();return true;
}
function ultimateSkill(){if(!treeSkill('forceUltimate'))return;if(modal||!combatMode()||clear||coop?.role==='guest'||(run.ultimateCharge||0)<100)return;const role=save.role,evolution=coop?{tier:1,mult:1}:X.ultimateEvolution(run,role),radius=role==='warrior'?110:role==='mage'?155:245,targets=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,p)<=radius+e.r&&lineClear(p,e)).sort((a,b)=>dist(a,p)-dist(b,p));if(!targets.length){combatHint('Ultime · aucune cible accessible');return}p.combatHintUntil=0;F.cancel(p,true,clock);spendMastery(F.tuning.ultimateCost);run.ultimateCharge=0;if(role==='warrior'&&p.weaponKind==='sword')p.skillArt={kind:'combo-long',at:clock,duration:2.05,face:p.face};X.tone('crit',clock);shakeUntil=clock+.18;effects.push({kind:'technique',style:'ultimate-'+role,x:p.x,y:p.y,tx:targets[0].x,ty:targets[0].y,r:Math.min(radius,155),t:.8,max:.8,color:role==='mage'?'#d7a8ff':role==='warrior'?'#f8cb6a':'#b8efcf'});if(role==='warrior')p.inv=Math.max(p.inv,1.1);if(role==='mage')healPlayer(p.max*.08);for(const e of targets.slice(0,role==='archer'?6:20)){hit(e,p.damage*(role==='warrior'?3.8:role==='mage'?3:3.3)*evolution.mult*(1+(p.statueUltimate||0)),false,p,true);if(modal||clear)break}if(warriorRank('cataclysm')&&warriorOn()){const s=warriorState();s.quakes=[0,.35,.7].map((dt,i)=>({at:clock+dt,x:p.x,y:p.y,r:70+i*22}))}if(evolution.tier===3&&mode==='dungeon'){emitRunArt('fusion',p.x,p.y-8);run.awakenedRole=role;run.awakenedUntil=clock+6;notify(evolution.name+' · 6 s',3)}persist()}
function petSupport(targets){if(coop||!p.pet||p.petRank<3||clock<(p.petReadyAt||0))return false;const d=X.pets[p.pet];if(!d)return false;if(p.pet==='mousse'){if(p.hp>=p.max)return false;healPlayer(p.max*.05)}else if(p.pet==='astre')p.inv=Math.max(p.inv,.7);else if(p.pet==='braise'){const target=targets.find(e=>e.hp>0&&!e.dummy&&(!e.jonathan||e.active));if(!target)return false;target.burnDamage=Math.max(target.burnUntil>clock?target.burnDamage||0:0,p.damage*.12);target.burnUntil=Math.max(target.burnUntil||0,clock+3.01);target.dotAt=target.dotAt>clock?target.dotAt:clock+1}else return false;p.petReadyAt=clock+14;effects.push({kind:'ring',x:p.x,y:p.y,r:25,t:.4,max:.4,color:d.color});notify(d.name+' · '+d.skill.split(' · ')[0],2);return true}
function activeSkill(){if(save.role==='warrior')return requestAction('skill');if(modal||mode!=='dungeon'||clear||coop?.role==='guest'||clock<(p.skillAt||0))return;const m=runMods(),role=save.role,skill=B.skills[p.weaponKind]||B.skills[B.defaultWeapon(role)],radius=skill.radius*(1+(m.radius||0));let targets=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,p)<=radius+e.r&&lineClear(p,e)).sort((a,b)=>dist(a,p)-dist(b,p));if(!targets.length){combatHint('Technique · aucune cible accessible');return}p.combatHintUntil=0;const d=unit(targets[0].x-p.x,targets[0].y-p.y);if(skill.line)targets=targets.filter((e,i)=>i===0||((e.x-p.x)*d.x+(e.y-p.y)*d.y>0&&Math.abs((e.x-p.x)*d.y-(e.y-p.y)*d.x)<=e.r+12));p.skillAt=clock+skill.cd*(1-(p.skillCd||0));if(role==='warrior'&&p.weaponKind==='sword')p.skillArt={kind:'combo-court',at:clock,duration:.765,face:p.face};if(skill.inv)p.inv=Math.max(p.inv,skill.inv);X.tone('active',clock);shakeUntil=clock+.11;effects.push({kind:'technique',style:p.weaponKind||B.defaultWeapon(role),x:p.x,y:p.y,tx:targets[0].x,ty:targets[0].y,r:Math.min(radius,125),t:.45,max:.45,color:role==='mage'?'#c2a1ff':role==='warrior'?'#ffd18a':'#a0e8c1'});for(const e of targets.slice(0,skill.limit)){hit(e,p.damage*skill.mult*(1+(m.active||0)),false,p,true);if(modal||clear)break}if(!modal&&!clear){petSupport(targets);if(warriorRank('awake_quake'))warriorQuake(p.x,p.y,.15)}persist()}
let attackHeld=false;
function combatMode(){return mode==='dungeon'&&run?.route!=='camille'&&(!sentinelRoom()||run.sentinelState==='fighting')&&!rescueScene||mode==='town'&&run?.outdoorTraining}
let thoughtAt=-100,essenceShown,strikeShakeUntil=0;
function emitRunArt(id,x,y,options){
 const renderer=globalThis.VBRunEffects;
 if(renderer)effects.push(renderer.create(id,x,y,options));
}
function masteryThought(){
 emitRunArt('overshoot',p.x,p.y-22);
 if(save.overshootSeen)return;
 thoughtAt=clock;save.overshootSeen=true;
 try{if(!localDebug)localStorage.setItem(KEY+'-overshoot-seen','1')}catch{}
 if(!run?.training)persist();
}
function spendMastery(cost){
 if(save.role==='warrior'&&F.spend(p,cost,clock))masteryThought();
}
function swingStyle(){return B.weapons[p.weaponKind]?.role===HERO?p.weaponKind:null}
function strikeSpeed(mods=runMods()){return Math.max(.35,(1+(p.haste||0)+(mods.haste||0))*F.attackScale(p))}
function beginStrike(variant=''){
 const speed=strikeSpeed();
 const swing=F.startSwing(p,clock,{style:swingStyle(),limit:F.comboLimit(treeSkill),variant,speed});
 spendMastery(swing.move.cost);
 p.combo=null;p.kickUntil=0;p.dashFollowUntil=0;p.kickQueued=false;
}
function requestBasicAttack(){
 if(localOpen||modal||!combatMode()||clear||coop?.role==='guest'||p.hp<=0||partner?.hp<=0&&run?.reviveProgress>0)return;
 if(p.dash>0){if(save.role==='warrior')p.kickQueued=true;return}
 if(swingStyle()){
  if(p.flowSwing||p.attack>0||p.pendingTechnique){
   p.flowQueue={until:clock+F.tuning.buffer};return;
  }
  const timedHold=attackChargeAt!==null&&clock-attackChargeAt>=.52&&!attackChargeUsed&&treeSkill('seismic');
  const dash=clock<(p.dashFollowUntil||0);
  const variant=dash?(swingStyle()==='gloves'?'kick':'lunge'):timedHold?'charged':'';
  if(timedHold&&!dash)attackChargeUsed=true;
  p.skillArt=null;
  beginStrike(variant);return;
 }
 if(p.attack>0)return;
 if(save.role==='warrior'&&clock<(p.kickUntil||0)){flyingKick();return}
 p.kickQueued=false;attack();
}
function resolveStrike(swing){
 Menus.animateAttack($('attackIcon'),swing.style==='gloves'?'gloves':'sword');
 const m=swing.move,d=unit(swing.fx??0,swing.fy??1),style=swing.style!=='gloves',w=B.weapons[swing.style];
 const limit=m.limit+(owned('pierce')?rank('pierce'):owned('split')?1:0);
 const targets=enemies.filter(e=>{
  const distance=dist(e,p);
  return e.hp>0&&(!e.jonathan||e.active)&&distance<=m.range+e.r&&lineClear(p,e)
   &&(distance<1||((e.x-p.x)*d.x+(e.y-p.y)*d.y)/distance>=m.arc);
 }).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,limit);
 const riposte=targets.length&&clock<(p.perfectDodgeUntil||0)&&X.evolves(run,'riposte');
 const damage=p.damage*w.mult*m.mult*(riposte?1.25:1);
 if(riposte){p.perfectDodgeUntil=0;F.restore(p,10);combatHint('Riposte du maître')}
 const swingAngle=Math.atan2(d.y,d.x);
 if(style)emitRunArt('sword',p.x+d.x*m.range*.42,p.y-7+d.y*m.range*.42,{angle:swingAngle,width:m.range*1.6,height:m.range*1.6});
 if(swing.move.arc<=-1||swing.variant==='charged'||swing.step>=3)emitRunArt('finisher',p.x,p.y-6,{width:m.range*1.8,height:m.range*1.8});
 for(const [i,e] of targets.entries()){
  p.attackTarget=e.id;p.attackTargetUntil=clock+.25;
  hit(e,i?damage*.66:damage,false,p,true);
  if(!style)emitRunArt('fist',e.x,e.y-8,{angle:swingAngle});
  if(riposte&&i===0){emitRunArt('riposte',e.x,e.y-8,{angle:swingAngle});if(room?.chapter)chapterImpact(e,37,true)}
  if(!T.isTwin(e)&&!e.jonathan&&!e.dummy&&e.type!=='boss'&&e.hp>0)move(e,d.x*m.knock,d.y*m.knock);
  if(modal||clear)break;
 }
 if(targets.length){
  p.hitPause=F.tuning.hitstop*(swing.step>=3?1.35:style?.8:1);
  if(p.animAttack){p.animAttack.poseAt=swing.impact;p.animAttack.poseUntil=clock+p.hitPause}
  strikeShakeUntil=clock+F.tuning.shake;shakeUntil=Math.max(shakeUntil,strikeShakeUntil);
  X.tone(swing.step>=3||swing.variant==='charged'?'heavy':style?'blade':'punch',clock);
  if(warriorOn()&&V.rageHit(run,clock))notify('Rage du berserker !',2);
  if(!modal&&!clear)warriorAfterStrike(targets[0],swing.step+1,d,damage);
 }
}
function tickSwing(){
 const swing=p.flowSwing;
 if(!swing)return;
 if(clock>=swing.impact&&!swing.done){swing.done=true;resolveStrike(swing)}
 if(clock>=swing.end){
  p.flowSwing=null;p.attack=0;
  const buffered=p.flowQueue?.until>=clock;
  p.flowQueue=null;
  if(buffered&&!clear&&!modal&&!pendingActions.consume(clock,attemptAction))requestBasicAttack();
 }
}
function flyingKick(){
 p.kickUntil=0;p.kickQueued=false;p.kickArmed=false;p.combo=null;
 const w=B.weapons[p.weaponKind]||B.weapons.sword,d=unit(p.fx??0,p.fy??1);
 p.attack=Math.max(.48,w.period/(1+(p.haste||0)+(runMods().haste||0)));p.attackAnim=.32;
 p.animAttack={kind:'kick',at:clock,duration:p.attack,face:p.face};
 const targets=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,p)<=48+e.r&&lineClear(p,e)&&(dist(e,p)<1||((e.x-p.x)*d.x+(e.y-p.y)*d.y)/dist(e,p)>=.35)).sort((a,b)=>dist(a,p)-dist(b,p));
 emitRunArt('fist',p.x+d.x*25,p.y-5+d.y*25,{angle:Math.atan2(d.y,d.x),width:42,height:42});
 if(targets.length){const e=targets[0];p.attackTarget=e.id;p.attackTargetUntil=clock+.32;hit(e,p.damage*w.mult*1.25);if(!modal&&!clear)warriorAfterStrike(e,1,d,p.damage*w.mult)}
}
function markAttackAnimation(){if(save.role==='warrior'&&['sword','gloves'].includes(p.weaponKind))p.animAttack={kind:p.weaponKind==='sword'?'sword':'punch',at:clock,duration:p.attack,face:p.face}}

function attack(){if(swingStyle()){if(!p.flowSwing&&!p.dash)beginStrike();return}const archer=save.role!=='warrior',mage=save.role==='mage',w=B.weapons[p.weaponKind]||B.weapons[B.defaultWeapon(save.role)],range=w.range;const forward=unit(p.fx??0,p.fy??1),inFront=e=>{const d=unit(e.x-p.x,e.y-p.y);return dist(e,p)<1||d.x*forward.x+d.y*forward.y>=.35};
 if(archer&&p.moving||p.dash>0)return;const targets=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,p)<=range+(!archer?e.r:0)&&(archer||inFront(e))&&lineClear(p,e)).sort((a,b)=>dist(a,p)-dist(b,p));if(!targets.length){if(!archer){p.attack=w.period/(1+(p.haste||0)+(runMods().haste||0));p.attackAnim=.32;markAttackAnimation();if(p.weaponKind==='sword')Art.startWarriorCombo(p,clock,p.attack,treeCombo());if(!(p.weaponKind==='sword'&&(N?.usesCombo(p,clock)||(!N?.readyWarrior()&&Art.comboReady()))))effects.push({kind:'slash',style:w.style,x:p.x,y:p.y,a:Math.atan2(p.fy,p.fx),r:Math.min(range,65),t:.22,max:.22,color:'#ffdea2'});}return;}
 const e=targets[0],d=archer?unit(e.x-p.x,e.y-p.y):forward,damage=p.damage*w.mult;p.fx=d.x;p.fy=d.y;p.face=(Math.round(Math.atan2(-d.x,d.y)/(Math.PI/4))+8)%8;p.attack=w.period/(1+(p.haste||0)+(runMods().haste||0));p.attackAnim=.32;markAttackAnimation();if(save.role==='warrior'&&p.weaponKind==='sword')Art.startWarriorCombo(p,clock,p.attack,treeCombo());p.attackTarget=e.id;p.attackTargetUntil=clock+.32;
 if(archer){fire(p,e,damage,true,(mage||w.style==='bolt'?1:0)+(owned('pierce')?rank('pierce'):0));if(owned('split')){fire(p,e,damage*(.35+.08*(rank('split')-1)),false,0,.24);fire(p,e,damage*(.35+.08*(rank('split')-1)),false,0,-.24)}}
 else{const step=warriorOn()?(p.weaponKind==='sword'?(p.combo?.stage??0)+1:p.weaponKind==='gloves'?V.strike(run,clock,1):V.strike(run,clock,treeCombo())):0;if(step&&V.rageHit(run,clock))notify('Rage du berserker !',2);const actual=damage*(step===3&&warriorRank('blade')?1.4:step===2?1.15:step===3?1.25:1);hit(e,actual);if(step===3&&warriorOn()){warriorRing(p.x,p.y,48,.5,'#ffdea2',0,20,e);if(warriorRank('blade')>=3&&e.hp>0&&!modal&&!clear)hit(e,damage*.9,false,p,false)}warriorAfterStrike(e,step,d,damage);if(!(p.weaponKind==='sword'&&(N?.usesCombo(p,clock)||(!N?.readyWarrior()&&Art.comboReady()))))effects.push({kind:'slash',style:w.style,x:p.x,y:p.y,a:Math.atan2(d.y,d.x),r:Math.min(range,65),t:.22,max:.22,color:w.style==='cleave'?'#ffb478':w.style==='thrust'?'#c3d9ee':'#ffdea2'});if(!modal&&!clear&&(w.style==='cleave'||owned('pierce')||owned('split')))for(const v of targets.slice(1,owned('pierce')?rank('pierce')+2:w.style==='cleave'?3:2)){hit(v,damage*(.45+.08*Math.max(0,rank('split')-1)),false);if(modal||clear)break}}
}

function pursuit(e,v,speed,dt,focus=p){
 if(reachableLine(e,focus,e.r)){move(e,v.x*speed*dt,v.y*speed*dt);e.path=null;return}
 if(!e.path||clock>e.pathAt){
  const cell=12,b=room?.forest?.bounds||room?.chapter?.bounds||{x:0,y:0,w:360,h:504};
  const cols=Math.floor(b.w/cell)+1,rows=Math.floor(b.h/cell)+1;
  const ix=Math.round((e.x-b.x)/cell),iy=Math.round((e.y-b.y)/cell),start=iy*cols+ix;
  const queue=[start],parent=new Map([[start,-1]]);
  let goal=start,best=Infinity;
  for(let i=0;i<queue.length;i++){
   const k=queue[i],x=k%cols,y=Math.floor(k/cols),wx=b.x+x*cell,wy=b.y+y*cell;
   const distance=hyp(wx-focus.x,wy-focus.y);
   if(distance<best){best=distance;goal=k}
   if(distance<20)break;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,n=ny*cols+nx;
    if(nx<0||nx>=cols||ny<0||ny>=rows||parent.has(n)||!free(wx+dx*cell,wy+dy*cell,e.r)||!free(wx+dx*cell/2,wy+dy*cell/2,e.r))continue;
    parent.set(n,k);queue.push(n);
   }
  }
  const path=[];
  while(goal!==start&&parent.has(goal)){
   path.unshift({x:b.x+(goal%cols)*cell,y:b.y+Math.floor(goal/cols)*cell});goal=parent.get(goal);
  }
  e.path=path;e.pathAt=clock+.65;
 }
 while(e.path?.length&&dist(e,e.path[0])<5)e.path.shift();let target=e.path?.[0];if(target){let d=unit(target.x-e.x,target.y-e.y);move(e,d.x*speed*dt,d.y*speed*dt)}else move(e,v.x*speed*dt,v.y*speed*dt)
}
function reachableLine(a,b,r){
 const length=dist(a,b),steps=Math.ceil(length/6);
 for(let i=1;i<=steps;i++)if(!free(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,r))return false;
 return true;
}
function attackLine(e,v,length,width,time){let n=0;for(let t=4;t<=length;t+=4){if(!free(e.x+v.x*t,e.y+v.y*t,2))break;n=t}return {kind:'line',x:e.x,y:e.y,tx:e.x+v.x*n,ty:e.y+v.y*n,width,time,max:time}}
const monsterMotion=globalThis.VBMonsterMotion;
let chapterShakeUntil=0,chapterShakeAmplitude=0;
const projectilePool=chapterPve.pool(36),effectPool=chapterPve.pool(24);
function compactActive(entries,remaining){
 let end=0;
 for(let i=0;i<entries.length;i++)if(entries[i][remaining]>0)entries[end++]=entries[i];
 entries.length=end;
}
function combatProjectile(x,y,dir,v,r,ttl,damage,{type,owner,art,twin,gold,cargo,enraged,lift}={}){
 const shot=projectilePool.take();
 shot.x=x;shot.y=y;shot.vx=Math.cos(dir)*v;shot.vy=Math.sin(dir)*v;shot.r=r;shot.ttl=ttl;shot.d=damage;shot.enemy=true;shot.bornAt=clock;
 shot.damageType=type;shot.chapterOwner=owner;shot.chapterFx=art;shot.twinProjectile=twin;shot.gold=gold;shot.cargo=cargo;shot.enraged=enraged;shot.lift=lift;shot.liftUntil=clock+.25;
 shots.push(shot);
}
function combatEffect(kind,origin,r,time,art,angle,heavy,color){
 const fx=effectPool.take();
 fx.kind=kind;fx.x=origin.x;fx.y=origin.y;fx.r=r;fx.size=r;fx.t=time;fx.max=time;fx.art=art;fx.angle=angle;fx.heavy=heavy;fx.color=color;
 effects.push(fx);
}
function chapterImpact(origin,r,heavy,color=origin.theme||'#ffc883'){
 const max=save.options.quality==='low'?3:chapterPve.fx.maxImpacts;
 let count=0;
 for(const effect of effects)if(effect.kind==='chapter-impact'&&++count>=max)break;
 if(save.options.animations&&count<max){
  const t=heavy?.34:.24;
  combatEffect('chapter-impact',origin,r,t,null,0,heavy,color);
 }
 const duration=heavy?.148:.065,amplitude=heavy?2.65:1.15;
 if(clock>=chapterShakeUntil||amplitude>=chapterShakeAmplitude){
  chapterShakeUntil=clock+duration;chapterShakeAmplitude=amplitude;
 }
 shakeUntil=Math.max(shakeUntil,clock+duration);
 if(heavy)Audio.tone('heavy',clock);
}
const chapterArena={
 impact:chapterImpact,
 threatActive:()=>RoomThreats.engaged(run?.roomThreat,clock),
 phase:(e,phase)=>notify(e.name+' · Phase '+(phase+1),1.2),
 clock:()=>clock,targets:()=>[p,...(partner?.hp>0?[partner]:[])],targetKey:a=>a===p?'host':'guest',
 line:lineClear,free,move,
 clearProjectiles(e,fade=false){
  if(fade){for(const s of shots)if(s.chapterOwner===e.id&&(s.bornAt??-1)<clock-.42)s.ttl=Math.min(.35,s.ttl);}
  else shots=shots.filter(s=>s.chapterOwner!==e.id);
 },
 pursue:(e,x,y,v,dt,focus)=>focus?pursuit(e,{x,y},v,dt,focus):move(e,x*v*dt,y*v*dt),
 damage:(actor,amount,type,q)=>{
  if(modal||mode!=='dungeon'||actor.hp<=0)return;
  const before=actor.hp;
  if(actor===p)dmgPlayer(amount,type);else hurtPartner(amount,type);
  if(actor.hp>=before||actor.hp<=0||mode!=='dungeon')return;
  if(q.burn)actor.chapterBurn={until:clock+2.25,next:clock+.82,amount:amount*.19};
  if(q.slow)actor.chapterChill=clock+1.6;
 },
 shot:(e,origin,dir,v,r,damageType,mult,fx)=>{
  if(!free(origin.x,origin.y,2))return;
  combatProjectile(origin.x,origin.y,dir,v,r,2.4,e.damage*mult,{type:damageType,owner:e.id,art:fx||(damageType==='darkResist'?'void':'fire')});
  Audio.tone('projectile',clock);
 },
 effect:(art,pos,size,angle=0)=>{
  const length=art==='smoke'?.8:.38;
  if(effects.length<(art==='blast'?48:36))combatEffect('chapter-fx',pos,size,length,art,angle,false,null);
 },
 shake:seconds=>{shakeUntil=Math.max(shakeUntil,clock+seconds)},
 summon:(owner,max)=>{
  const data=ChapterRoster.lava.magmablob;
  let open=max-enemies.filter(e=>e.chapterOwner===owner.id&&e.hp>0).length;
  for(let i=0;i<8&&open>0;i++){
   const angle=owner.chapter.dir+i*Math.PI/4,x=owner.x+57*Math.cos(angle),y=owner.y+57*Math.sin(angle);
   if(!jonathanSafe(x,y,data.r))continue;
   const e=spawnChapter(data,x,y,{summoned:true,owner:owner.id});
   HBalance.apply(e,floor,{coop:coop?.role==='host'&&!!partner,tormentHealth:activeTorment().hp});
   chapterArena.effect('summon',e,50);open--;
  }
 },
};
function tickRoomThreat(){
 if(run.training||run.side||!['combat','elite'].includes(run.route)||run.happening)return;
 const kind=RoomThreats.family(floor);
 if(!kind)return;
 const boss=enemies.find(e=>e.type==='boss'&&e.hp>0);
 if(!enemies.some(e=>e.hp>0&&!e.roomApparition))return;
 const state=run.roomThreat||(run.roomThreat={next:clock+(boss?7.2:3.2),turn:Math.floor(floor/2)%4,active:null});
 if(!state.active&&clock<state.next)return;
 const bossBusy=boss&&(chapterPve.rank(boss)<2||boss.chapterKind==='nameless'||Chapter.protectedActor(boss,clock)
  ||enemies.some(e=>e.type==='boss'&&(e.cast||e.rush||e.twinDash||e.chapter?.action||e.chapter?.dash
  ||e.chapter?.vulnerableUntil>clock||e.chapter?.wells?.length||e.chapter?.phaseGapUntil>clock||e.twinOpeningUntil>clock||e.pressureOpenUntil>clock||e.gelExpose>0))
  ||shots.some(s=>s.enemy&&s.ttl>0)||hazards.some(h=>h.life>0));
 if(!state.active&&bossBusy)return;
 if(!state.active&&!boss&&enemies.filter(e=>e.hp>0&&(e.cast||e.rush||e.chapter?.action||e.chapter?.dash)).length>=2)return;
 RoomThreats.tick(state,{floor,kind,elite:run.route==='elite',blocked:!!bossBusy},{
  targets:chapterArena.targets().filter(a=>a.hp>0),key:chapterArena.targetKey,clock:chapterArena.clock,free,line:lineClear,
  damage:(actor,q,scale)=>chapterArena.damage(actor,q.damage*scale,q.dark?'darkResist':kind==='lava'?'fireResist':'physicalResist',q),
  impact(q){
   const at=q.end?{x:(q.x+q.end.x)/2,y:(q.y+q.end.y)/2}:q;
   chapterArena.effect(q.art,at,(q.radius||q.width*3)*1.8,q.dir||0);
   chapterImpact(at,q.radius||q.width*2,!!q.heavy,q.dark?'#d8b8ff':'#ffd18e');
  },
  dart(q){combatProjectile(q.x,q.y,q.dir,282,5,Math.min(.85,dist(q,q.end)/282),q.damage,{type:'physicalResist',art:'rock'});},
  apparition(q){
   if(boss||enemies.some(e=>e.roomApparition&&e.hp>0)||!jonathanSafe(q.x,q.y,13))return;
   const shade=U.create('spectre',++uid,q.x,q.y,floor,!!partner);
   Object.assign(shade,{summoned:true,roomApparition:true,expiresAt:clock+5.25,cd:1.05});
   HBalance.apply(shade,floor,{coop:!!partner,tormentHealth:activeTorment().hp});
   enemies.push(shade);
  },
  cue:attack=>notify(attack.label,1.15),
 },clock);
}
function tickChapterBurn(){
 for(const a of chapterArena.targets()){
  const burn=a.chapterBurn;if(!burn)continue;
  if(clock>=burn.until){delete a.chapterBurn;continue;}
  if(clock>=burn.next){burn.next+=.82;chapterArena.damage(a,burn.amount,'fireResist',{});}
 }
}
function defeatChapterActor(e){
 Chapter.dead(e,clock);
 if(e.type!=='boss')return;
 if(e.chapterKind!=='nameless'){
  chapterImpact(e,e.r+23,true,e.theme);
  chapterArena.effect('smoke',e,e.r*3.1);
 }
 for(const a of enemies)if(a.chapterOwner===e.id){a.hp=0;Chapter.dead(a,clock);}
 shots=shots.filter(s=>s.chapterOwner!==e.id);
 if(!run.training&&!run.challenge&&endgameRewardsAllowed()){
  if(e.chapterKind==='louis')save.expansion.louisTraining=true;
  if(e.chapterKind==='jester')save.expansion.bossRushUnlocked=true;
 }
 if(e.chapterKind==='jonathan'&&!run.training)C.noteGwer(save.camilleLore,'beaten');
 if(e.chapterKind==='nameless')Audio.cut?.();
}
function startCrownScene(e){
 if(save.expansion.crownStolen||run.crownScene)return;
 save.expansion.crownStolen=true;
 run.crownScene={at:clock,until:clock+3.1,x:e.x,y:e.y};
}
function drawCrownScene(){
 const scene=run?.crownScene;if(!scene||scene.until<clock)return;
 const t=clock-scene.at,x=scene.x+Math.max(0,Math.abs(t-1.24)-.18)*105,y=scene.y+Math.max(0,1.24-t)*21;
 if(t<1.3)ChapterArt.fx(g,'crown',scene.x,scene.y-12-Math.max(0,.45-t)*35,28);
 ChapterArt.draw(g,'jester',t>1.3&&t<1.7?'laugh':'base',t<1.3?'west':'east',Math.floor(t*8)%9,x,y,.83);
 if(t>=1.3){ChapterArt.fx(g,'crown',x,y-49,22);text('Maxence : MA COURONNE !',Math.min(265,x),y-70,'#ffe2a1',11);}
}
function drawChapterSpeech(){
 const actor=enemies.find(e=>e.type==='boss'&&e.chapter&&Chapter.speech(e,clock));
 if(!actor)return;
 const line=Chapter.speech(actor,clock);
 const parts=line.match(/.{1,55}(?:\s|$)/g)||[line];
 const x=forestCamera?Math.max(forestCamera.left+133,Math.min(forestCamera.right-133,actor.x)):180;
 parts.forEach((value,i)=>text(value.trim(),x,Math.max(142,actor.y-93)+i*14,'#ffe5bf',11));
}
const monsterArena={
 tactical:()=>!!room?.chapter,clock:()=>clock,targets:()=>[p,...(partner?[partner]:[])].filter(a=>a.hp>0),pursuit,line:lineClear,path:reachableLine,free,move,segment:segmentDist,effect:e=>effects.push(e),hazard:h=>hazards.push(h),shot:e=>shots.push(e),hurt:(actor,n,kind)=>{if(!modal){if(actor===p)dmgPlayer(n,kind);else hurtPartner(n,kind)}}};
const gelArena={targets:()=>[p,...(partner?[partner]:[])],shots:()=>shots,enemies:()=>enemies,clock:()=>clock,free,move,pursuit,line:lineClear,threatActive:chapterArena.threatActive,
 spawn:(id,x,y)=>spawnBlop(id,x,y,true),effect:e=>effects.push(e),hazard:h=>hazards.push(h),
 hurt:(actor,n,kind)=>{if(!modal&&mode==='dungeon'){if(actor===p)dmgPlayer(n,kind);else hurtPartner(n,kind)}},
 announce:name=>notify(name,1.3)};
function twinTarget(e){
 return partner?.hp>0&&dist(e,partner)<dist(e,p)?partner:p;
}
const twinAnimation=globalThis.VBTwinAnimation;
let twinSpeech;
const twinPropImages=Object.fromEntries(['gold-plane','pizza','fries'].map(name=>[name,Object.assign(new Image(),{src:'twins/'+name+'.png'})]));
function drawTwinSpeech(){
 if(!twinSpeech||!modal||floor!==T.FLOOR||!twinSpeech.canvas.isConnected)return;
 const {id,canvas}=twinSpeech;
 const actor={x:44,y:76,visualFace:0};
 const frame=twinAnimation.pose(id,actor,clock,false,true);
 if(!frame||frame.index===twinSpeech.last)return;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,88,88);
 if(twinAnimation.draw(ctx,id,actor,clock,{talk:true})){
  twinSpeech.last=frame.index;canvas.hidden=false;
 }
}
function recordTwinDeath(e){
 const duration=(globalThis.VBTwinClipData?.[e.twin]?.death?.frames||9)*.1;
 if(!run.twinFallen)run.twinFallen={};
 run.twinFallen[e.twin]={x:e.x,y:e.y,face:e.cast?.face??e.visualFace??0,at:clock,end:clock+duration};
 e.cast=null;e.twinDash=null;
 e.twinAnimation=null;
}
function applyTwinFood(area){
 for(const [id,a] of [['hero',p],['partner',partner]]){
  if(!(a?.hp>0)||area.twinHit.includes(id)||dist(a,area)>=area.radius+a.r)continue;
  area.twinHit.push(id);
  if(a===p)dmgPlayer(area.damage);else hurtPartner(area.damage);
 }
}
function twinStageCaster(e,patternId,step){
 if(!T.patterns[patternId].duo)return e;
 const role=T.isAirStep(step)?'jole':'noan';
 return enemies.find(a=>a.twin===role&&a.hp>0)||e;
}
function twinFoodImpact(area){
 chapterImpact(area,area.radius,area.radius>=29);
 effects.push({...area,kind:'twin-impact',r:area.radius,t:.42,max:.42,color:'#f2a376'});
 applyTwinFood(area);
}
function tickTwinFood(area,dt){
 if(area.delay>0){
  area.delay=Math.max(0,area.delay-dt);
  if(area.delay>0)return;
  twinFoodImpact(area);
 }else applyTwinFood(area);
}
function goldPlaneImpact(shot){
 effects.push({kind:'ring',x:shot.x,y:shot.y,r:17,t:.32,max:.32,color:'#f9ce70'});
 X.tone('hit',clock);
}
function launchTwinStage(e,cast){
 return T.release(e,cast,(event,action)=>resolveTwinStage(e,cast,event,action));
}
function resolveTwinStage(e,cast,event,action){
 e.release=.24;
 const face=cast.face??e.visualFace??0;
 twinAnimation.play(e,action.clip,clock,action.recovery,face,twinAnimation.cueFrame(e.twin,action.clip,face));
 if(event==='completeHeal'){
  e.hp=Math.min(e.max,e.hp+e.max*.14);
  effects.push({kind:'text',x:e.x,y:e.y-34,text:'+14 % PV',color:'#b8e4ae',t:1,max:1});
 }else if(event==='startDash'){
  const [line]=cast.zones;
  e.twinDash={dx:line.dx,dy:line.dy,left:line.length,hit:[],damage:cast.damage};
  chapterImpact(e,35,false);
 }else if(event==='releaseProjectile'&&T.isAirStep(cast.step)){
  const speed=cast.step==='gold'?T.rules.goldSpeed:cast.enraged?T.rules.planeRageSpeed:T.rules.planeSpeed;
  for(const z of cast.zones)combatProjectile(z.x,z.y,Math.atan2(z.dy,z.dx),speed,z.width-1,Math.max(.05,z.length/speed),cast.damage,{
   lift:cast.step==='gold'||cast.step==='fan'?cast.origin?.height||24:0,
   twin:'plane',enraged:cast.enraged,gold:cast.step==='gold',cargo:cast.step==='cargo'});
  const gold=cast.step==='gold';
  if(gold)X.tone('loot',clock);
  if(gold||cast.step==='orbit'){
   const {x,y}=gold?(cast.origin||e):e;
   effects.push({kind:'ring',x,y:y-(gold?cast.origin?.height||0:0),r:gold?16:31,t:.32,max:.32,color:gold?'#f7cd6a':'#bfd9e7'});
  }
 }else{
  for(const z of cast.zones){
   const delay=action.flight||0;
   const area={...z,kind:'twin-food-field',time:1,max:1,life:delay+(['buffet','thanksgiving'].includes(cast.pattern)?1.05:.24),
    delay,flight:delay,arc:action.arc||0,origin:cast.origin||{x:e.x,y:e.y,height:24},enraged:cast.enraged,
    damage:cast.damage,twinHit:[]};
   hazards.push(area);
   if(!delay)twinFoodImpact(area);
  }
 }
 e.cast=null;
 const steps=T.patterns[cast.pattern].steps,nextIndex=cast.index+1,nextStep=steps[nextIndex%steps.length];
 const nextBoss=twinStageCaster(e,cast.pattern,nextStep);
 const next=T.stage(nextBoss,twinTarget(nextBoss),cast.pattern,nextIndex,free,bounds());
 if(next){
  next.queued=true;
  next.waitingForPlanes=T.isAirStep(cast.step);
  next.waitingForFood=!!action.flight;
  next.waitingUntil=clock+Math.max(T.rules.followUpGap,action.recovery*.8);
  nextBoss.cast=next;
 }else{
  if(e.twinDash)e.twinDash.final=true;
  else T.open(e,clock);
  run.twinRestUntil=clock+T.rules.opening;
 }
}
function twinDashStep(e,dt){
 const dash=e.twinDash,advance=Math.min(dash.left,(e.enraged?T.rules.chargeRageSpeed:T.rules.chargeSpeed)*dt);
 const before={x:e.x,y:e.y};
 if(advance>0)move(e,dash.dx*advance,dash.dy*advance);
 const travelled=dist(before,e);
 dash.left-=advance;
 if(travelled>.05){
  for(const [id,a] of [['hero',p],['partner',partner]]){
   if(!(a?.hp>0)||dash.hit.includes(id)||Chapter.lineDistance(a,before,e)>e.r+a.r+7||!lineClear(e,a))continue;
   dash.hit.push(id);
   if(a===p)dmgPlayer(dash.damage);else hurtPartner(dash.damage);
  }
 }
 if(dash.left<=0||travelled<advance*.2){
  e.twinDash=null;
  if(dash.final){T.open(e,clock);run.twinRestUntil=clock+T.rules.opening}
  chapterImpact(e,42,true);
 }
}
function twinThink(e,dt){
 e.cd-=dt;e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);e.release=Math.max(0,e.release-dt);
 e.rageFlash=Math.max(0,(e.rageFlash||0)-dt);
 if(e.twinDash){twinDashStep(e,dt);return}
 if(e.twinOpeningUntil>clock)return;
 const stage=chapterPve.rank(e);
 if(stage>(e.twinHealthPhase||0)&&!e.cast){
  e.twinHealthPhase=stage;notify(e.name+' · Phase '+(stage+1),1.2);
  chapterArena.effect('trail',e,48);
 }
 if(e.cast){
  const waiting=e.cast.queued||e.cast.waitingForPlanes||e.cast.waitingForFood;
  if(waiting&&(clock<(e.cast.waitingUntil||0)||enemies.some(a=>T.isTwin(a)&&a.twinDash)||
   e.cast.waitingForPlanes&&shots.some(s=>s.enemy&&s.twinProjectile==='plane'&&s.ttl>0)||
   e.cast.waitingForFood&&hazards.some(h=>h.kind==='twin-food-field'&&h.delay>0)))return;
  if(waiting){
   const next=T.stage(e,twinTarget(e),e.cast.pattern,e.cast.index,free,bounds());
   if(!next){e.cast=null;return}
   e.cast=next;
  }
  e.cast.time-=dt;
  if(e.cast.time<=0){
   if(Object.hasOwn(T.patterns,e.cast.pattern))launchTwinStage(e,e.cast);
   else{e.cast=null;e.cd=.5}
  }
  return;
 }
 if(e.twinAnimation&&clock<e.twinAnimation.at+e.twinAnimation.duration)return;
 const other=enemies.find(a=>a!==e&&T.isTwin(a)&&a.hp>0);
 const focus=twinTarget(e);
 const distance=dist(e,focus);
 if(e.cd<=0&&clock>=(run.twinRestUntil||0)&&!chapterArena.threatActive()&&!shots.some(s=>s.enemy&&s.twinProjectile==='plane'&&s.ttl>0)&&!hazards.some(h=>h.kind==='twin-food-field'&&h.delay>0)&&!other?.cast&&!other?.twinDash&&!(other?.cd<=0&&run.lastTwinCaster===e.id)&&lineClear(e,focus)){
  const count=run.twinTurns||0,phase=stage>0||!!other&&(e.hp/e.max+other.hp/other.max)<1.50;
  const id=T.pick(e,count,!!other,phase,{distance,still:focus.still||0}),step=T.patterns[id].steps[0];
  const caster=twinStageCaster(e,id,step),target=twinTarget(caster);
  const ahead=target.moving&&(step==='fan'||step==='gold'||step==='charge')?Math.min(27,target.speed*.19):0;
  caster.cast=T.stage(caster,{x:target.x+(target.fx||0)*ahead,y:target.y+(target.fy||0)*ahead},id,0,free,bounds());
  run.twinTurns=count+1;run.lastTwinCaster=e.id;
  notify(T.patterns[id].label,1.4);
  return;
 }
 const v=unit(focus.x-e.x,focus.y-e.y),speed=e.speed*(e.slow>0?.7:1)*chapterPve.tempo(e);
 if(e.twin==='noan'){
  if(distance>35)pursuit(e,v,speed,dt,focus);
 }else if(distance>143)pursuit(e,v,speed,dt,focus);
 else {
  const turn=Math.floor(clock/(stage>=2?1.7:2.4))%2?1:-1,back=distance<106?.8:0;
  const dx=v.y*turn-v.x*back,dy=-v.x*turn-v.y*back;
  const step=Math.hypot(dx,dy);
  const oldX=e.x,oldY=e.y;
  move(e,dx/step*speed*dt,dy/step*speed*dt);
  if(e.x===oldX&&e.y===oldY)move(e,-dy/step*speed*dt,dx/step*speed*dt);
 }
}
function interruptTwin(e,damage){
 if(!T.isTwin(e))return;
 if(!e.cast&&!e.twinDash&&clock>=(e.twinFlinchAt||0)&&clock>(e.twinAnimation?.at??-10)+(e.twinAnimation?.duration??0)){
  e.twinFlinchAt=clock+.65;
  twinAnimation.play(e,'hit',clock,.24);
 }
 if(!e.cast?.interrupt||e.cast.queued||e.cast.waitingForPlanes||e.cast.waitingForFood)return;
 e.cast.stagger+=damage;
 if(e.cast.stagger<e.cast.interrupt)return;
 notify(e.cast.label+' · interrompu',1.8);
 const face=e.cast.face??e.visualFace??0;
 e.cast=null;T.open(e,clock,T.rules.interruptOpening);
 twinAnimation.play(e,'stagger',clock,.45,face);
 run.twinRestUntil=clock+T.rules.interruptOpening;
}
function twinRage(){
 const e=T.resolveRage(enemies);
 if(!e)return;
 e.rageFlash=.75;e.cast=null;e.twinDash=null;e.twinOpeningUntil=0;e.cd=1.25;
 twinAnimation.play(e,'rage',clock,.85);
 run.twinRestUntil=clock+1.5;
 shots=shots.filter(s=>!s.enemy||!s.twinProjectile);
 hazards=hazards.filter(h=>h.kind!=='twin-food-field');
 effects.push({kind:'ring',x:e.x,y:e.y,r:36,t:.75,max:.75,color:'#ff5d52'});
 notify(T.rageLines[e.twin],4);
}
function enemyThink(e,dt){if(thinkHappeningEnemy(e,dt))return;const x=e.x,y=e.y,wasCast=!!e.cast;enemyThinkCore(e,dt);if(e.jonathan||T.isTwin(e))BossArt.update(e,x,y,twinTarget(e),dt);if(e.secret==='sentinel')L.sentinelFacing(e,e.x-x,e.y-y);if(e.blop){const focus=partner?.hp>0&&dist(e,partner)<dist(e,p)?partner:p;globalThis.VBBlopArt?.update(e,x,y,wasCast,focus,clock,dt)}if(e.undead){const dx=e.x-x,dy=e.y-y;if(hyp(dx,dy)>.001){e.walk=(e.walk||0)+hyp(dx,dy)/5;e.back=dy<-.01;e.flip=dx<0}}}
function jonathanSpot(e,kind){
 const radius=kind==='mini'?23:17;
 const spots=[];for(let y=145;y<=350;y+=35)for(let x=55;x<=305;x+=35)if(jonathanSafe(x,y,radius))spots.push({x,y});
 return spots.length?spots[Math.floor(Math.random()*spots.length)]:null
}
function jonathanSafe(x,y,r){return free(x,y,r)&&[p,...(partner?.hp>0?[partner]:[]),...enemies.filter(e=>e.hp>0)].every(a=>hyp(x-a.x,y-a.y)>r+a.r+12)}
function jonathanSpawn(q){
 if(!jonathanSafe(q.x,q.y,q.radius))return false;
 if(q.summon==='mini'){const d=B.colors[q.color];if(!d||d.type!=='boss')return false;const e=spawnBlop(q.color,q.x,q.y,true);if(!e)return false;const health=HBalance.config;const hp=Math.round(health.jonathanSummons.mini*(coop?.role==='host'&&partner?health.coop:1));e.hp=e.max=hp;e.jonathanSummon='mini';return true}
 const base=q.color==='vert'?'rose':q.color,d=B.colors[base];if(!d)return false;
 const e=spawnBlop(base,q.x,q.y,true);if(!e)return false;
 const normalBoss=base==='rouge'||base==='violet';if(normalBoss)Object.assign(e,{type:base==='rouge'?'wolf':'wisp',hp:HBalance.config.jonathanSummons[base],max:HBalance.config.jonathanSummons[base],r:12,speed:base==='rouge'?54:37,damage:base==='rouge'?16:14});
 e.blop=q.color;e.jonathanSummon='normal';return true
}
function jonathanThink(e,dt){
 if(!e.active)return;
 e.cd-=dt;e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);e.release=Math.max(0,e.release-dt);
 if(e.pending){e.pending.time-=dt;if(e.pending.time<=0)J.complete(e,clock,jonathanSpawn)}
 if(e.cast){e.cast.time-=dt;if(e.cast.time<=0){const c=e.cast;e.cast=null;e.release=.25;e.cd=J.CONFIG.cooldown;hazards.push({...c,life:.2});if(J.hits(p,c))dmgPlayer(c.damage);if(partner?.hp>0&&J.hits(partner,c))hurtPartner(c.damage)}return}
 if(e.release>0)return;
 const focus=partner?.hp>0&&dist(e,partner)<dist(e,p)?partner:p,v=unit(focus.x-e.x,focus.y-e.y);
 if(e.cd<=0&&dist(e,focus)<J.CONFIG.palmRange+12){e.cast=J.cast(e,focus);return}
 if(dist(e,focus)>50)pursuit(e,v,e.speed*(e.slow>0?.7:1),dt,focus)
}
function phaseShade(e,dt){if(e.teleport){e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);e.teleport.time-=dt;if(e.cast)e.cast.time=e.teleport.time;if(e.teleport.time<=0){const t=e.teleport;e.teleport=null;e.cast=null;if(bodyFree(e,t.x,t.y)&&dist(t,p)>=e.r+p.r&&(!partner||partner.hp<=0||dist(t,partner)>=e.r+partner.r)){e.x=t.x;e.y=t.y;effects.push({kind:'ring',x:e.x,y:e.y,r:24,t:.28,max:.28,color:'#a997e6'});if(dist(e,p)<24+p.r)dmgPlayer(e.damage,enemyDamageType(e));if(partner?.hp>0&&dist(e,partner)<24+partner.r)hurtPartner(e.damage,enemyDamageType(e))}e.teleportAt=clock+5}return true}if(clock>=(e.teleportAt||3)&&dist(e,p)>75){const a=Math.atan2(e.y-p.y,e.x-p.x),x=p.x+Math.cos(a+Math.PI)*42,y=p.y+Math.sin(a+Math.PI)*42;if(bodyFree(e,x,y)&&(!partner||partner.hp<=0||Math.hypot(x-partner.x,y-partner.y)>=e.r+partner.r)){e.teleport={x,y,time:.7};e.cast={kind:'circle',x,y,radius:24,time:.7,max:.7};return true}e.teleportAt=clock+2}return false}
function expansionBossThink(e,dt){
 const stage=chapterPve.rank(e),rhythm=chapterPve.cadence(e);
 if(!e.cast&&stage>(e.pressureStage||0)){
  e.pressureStage=stage;e.pressureRemaining=0;e.cd=Math.max(e.cd,.52);
  chapterImpact(e,e.r+20,true);notify(e.name+' · Phase '+(stage+1),1.2);
 }
 e.cd-=dt;e.flash=Math.max(0,e.flash-dt);e.slow=Math.max(0,e.slow-dt);
 const focus=twinTarget(e),v=unit(focus.x-e.x,focus.y-e.y);
 if(e.cast){
  e.cast.time-=dt;if(e.cast.time>0)return;
  const q=e.cast;e.cast=null;
  if(q.kind==='fan'){
   for(let i=-q.spread;i<=q.spread;i++)combatProjectile(e.x,e.y,q.angle+i*.21,165,5,1.9,e.damage,{type:enemyDamageType(e),art:'void'});
  }else{
   hazards.push({...q,life:.24});
   for(const a of chapterArena.targets())if(X.zoneHits(a,q,segmentDist)&&lineClear(q.kind==='multi'?e:q,a)){
    if(a===p)dmgPlayer(e.damage,enemyDamageType(e));else hurtPartner(e.damage,enemyDamageType(e));
    if(modal)return;
   }
  }
  chapterImpact(q.kind==='multi'?e:q,36,q.delay===true);
  e.cd=e.pressureRemaining>0?rhythm.gap:rhythm.open;
  if(!e.pressureRemaining)e.pressureOpenUntil=clock+rhythm.open;
  return;
 }
 if(e.cd<=0&&!chapterArena.threatActive()){
  if(!e.pressureRemaining)e.pressureRemaining=rhythm.count;
  e.pressureRemaining--;e.phase=(e.phase||0)+1;
  const late=(e.phase+stage)%3===0;
  const q=X.bossPlan(e.nightmarePattern||e.secret||floor,e.phase,e,focus,stage>=2)||
   (e.phase%2===0&&focus.still<.8?attackLine(e,v,235,20,1):{kind:'circle',x:focus.x,y:focus.y,radius:36,time:1.04});
  q.max=q.time=Math.max(.70,q.time*rhythm.warning+(late?.24:0));q.delay=late;e.cast=q;
  return;
 }
 if(clock<(e.pressureOpenUntil||0))return;
 if(dist(e,focus)>85)pursuit(e,v,e.speed*chapterPve.tempo(e)*(e.slow>0?.7:1),dt,focus)
}
function enemyThinkCore(e,dt){if(e.chapter){Chapter.think(e,dt,chapterArena);return}if(e.undead||e.expansionKind==='cinder'||e.gwer&&!e.nightmarePattern){monsterMotion.think(e,dt,monsterArena);return}if(e.expansionKind==='shade'&&phaseShade(e,dt))return;if(e.nightmarePattern||e.secret||e.legacyChapter&&X.bossPatterns[floor]){expansionBossThink(e,dt);return}if(e.jonathan){jonathanThink(e,dt);return}if(T.isTwin(e)){twinThink(e,dt);return}if(e.blop){G.think(e,dt,gelArena);return}if(e.type==='boss'){expansionBossThink(e,dt);return}e.cd-=dt;e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt);if(e.cast){e.cast.time-=dt;if(e.cast.time<=0){const c=e.cast;e.cast=null;if(c.kind==='bluezone'){hazards.push({...c,kind:'circle',life:2});effects.push({kind:'jam',x:c.x,y:c.y,r:c.radius,t:2,max:2,color:'#789bfa'});for(const a of [p,...(partner?.hp>0?[partner]:[])])if(dist(a,c)<c.radius+a.r){if(a===p)dmgPlayer(e.damage,enemyDamageType(e));else hurtPartner(e.damage,enemyDamageType(e))}}else if(c.kind==='fan'){for(let i=-c.spread;i<=c.spread;i++){let a=c.angle+i*.25;shots.push({x:e.x,y:e.y,vx:Math.cos(a)*110,vy:Math.sin(a)*110,d:e.damage,enemy:true,ttl:3,r:5})}}else{hazards.push({...c,life:.20});let danger=c.kind==='circle'?dist(p,c)<c.radius+p.r:segmentDist(p,c)<c.width+p.r;if(danger)dmgPlayer(e.damage,enemyDamageType(e));if(partner&&partner.hp>0&&(c.kind==='circle'?dist(partner,c)<c.radius+partner.r:segmentDist(partner,c)<c.width+partner.r))hurtPartner(e.damage,enemyDamageType(e))}e.cd=e.type==='boss'?(e.hp/e.max<.5?1.1:1.65):e.type==='wolf'?1.3:1.1}return}const focus=partner?.hp>0&&dist(e,partner)<dist(e,p)?partner:p;let d=dist(e,focus),v=unit(focus.x-e.x,focus.y-e.y),speed=e.speed*(e.slow?.7:1);if(e.undead==='revenant'){if(e.cd<=0&&d<125&&lineClear(e,focus)){e.cast={kind:'circle',x:focus.x,y:focus.y,radius:36,time:1.15,max:1.15};return}if(d>75)pursuit(e,v,speed,dt,focus)}else if(e.type==='wisp'){if(e.cd<=0&&d<230&&lineClear(e,focus)){e.cast={kind:'fan',x:e.x,y:e.y,angle:Math.atan2(v.y,v.x),spread:floor>=11?2:floor>=6?1:0,time:.8,max:.8};return}if(d>115||!lineClear(e,focus))pursuit(e,v,speed,dt,focus);else if(d<70)move(e,-v.x*speed*dt,-v.y*speed*dt)}else if(e.cd<=0&&d<(e.type==='wolf'?88:39)&&lineClear(e,focus)){e.cast=e.type==='wolf'?attackLine(e,v,95,13,.68):{kind:'circle',x:e.x,y:e.y,radius:29,time:.65,max:.65};return}else if(d>e.r+focus.r+4)pursuit(e,v,speed,dt,focus)}
function segmentDist(a,c){let dx=c.tx-c.x,dy=c.ty-c.y,t=clamp(((a.x-c.x)*dx+(a.y-c.y)*dy)/(dx*dx+dy*dy||1),0,1);return hyp(a.x-c.x-dx*t,a.y-c.y-dy*t)}
function tick(dt){if(cinema||coop?.role==='guest'||modal||rescueScene||document.hidden||localOpen&&!coop||rotationBlocked()&&!coop)return;p.hitPause=Math.max(0,(p.hitPause||0)-dt);clock+=dt;if(p.camilleScene&&camilleRoom()){advanceCamilleMassage(dt);return}if(mode==='dungeon'&&run){run.seconds=(run.seconds||0)+dt;if(run.training&&run.limit&&run.seconds>=run.limit){endTraining();return}}let d=direction();p.moving=hyp(d.x,d.y)>.13;if(save.role==='warrior'&&F.recover(p,dt,clock,{combat:combatMode()&&!clear,sanctuary:mode==='town'&&!insideHouse&&S.isSanctuary?.(p)}))masteryThought();updateRunning(p,hyp(d.x,d.y),dt);p.inv=Math.max(0,p.inv-dt);p.hit=Math.max(0,p.hit-dt);p.attack=Math.max(0,p.attack-dt);p.attackAnim=Math.max(0,(p.attackAnim||0)-dt);p.dodge=Math.max(0,p.dodge-dt);p.shieldAt=Math.max(0,p.shieldAt-dt);if(p.dash>0){p.dash-=dt;move(p,p.dx*320*dt,p.dy*320*dt);if(p.treeCharge){for(const e of enemies){if(e.hp>0&&!p.treeChargeHits.includes(e.id)&&dist(e,p)<e.r+16){p.treeChargeHits.push(e.id);hit(e,techniqueDamage('charge'),false,p,true);if(modal||clear)break}}if(p.dash<=0)p.treeCharge=false}warriorDashStep();igniteDashTrail();if(p.dash<=0){if(p.kickArmed){p.dashFollowUntil=clock+.65;p.kickArmed=false;p.kickUntil=clock+.65;p.fx=p.dx;p.fy=p.dy;p.face=(Math.round(Math.atan2(-p.dx,p.dy)/(Math.PI/4))+8)%8}warriorDashEnd();}if(modal||clear&&mode==='result')return;if(p.dash<=0&&p.paragon?.counter&&clock>=(p.counterReadyAt||0))p.counterArmed=true;if(p.dash<=0&&owned('shock')){effects.push({kind:'ring',x:p.x,y:p.y,r:62+8*(rank('shock')-1),t:.35,max:.35,color:'#a4dfcd'});for(const e of enemies){if(dist(e,p)<62+8*(rank('shock')-1)+e.r)hit(e,p.damage*(.8+.15*(rank('shock')-1)),false,p,false);if(modal||clear)return}}}else if(p.moving){move(p,d.x*p.speed*dt*(p.chapterChill>clock?.78:1)*F.moveScale(p)*(mode==='dungeon'&&clock<(p.ghostUntil||0)?1.2:1),d.y*p.speed*dt*(p.chapterChill>clock?.78:1)*F.moveScale(p)*(mode==='dungeon'&&clock<(p.ghostUntil||0)?1.2:1));p.fx=d.x;p.fy=d.y;p.face=(Math.round(Math.atan2(-d.x,d.y)/(Math.PI/4))+8)%8;p.walk+=dt*8;p.still=0}else p.still+=dt;if(owned('shield')&&p.still>=1.8&&p.shieldAt<=0)p.shield=true;
 tickTechnique();
 if(modal||mode==='result')return;
 pendingActions.consume(clock,attemptAction);
if(mode==='town'){if(run?.outdoorTraining)tickTownTraining(dt);if(coop?.role==='host')partnerTick(dt);interaction();return}if(mode!=='dungeon')return;tickHappening();if(modal||mode!=='dungeon')return;pickupGroundLoot();if(walkThroughDoor(d))return;warriorTick();if(modal||mode!=='dungeon')return;reviveTick(dt);if(!clear){tickChapterBurn();if(modal||mode!=='dungeon')return;tickRoomThreat();if(trap){trap.time-=dt;if(trap.time<=0){hazards.push({...trap,life:.2});if(dist(p,trap)<trap.radius+p.r)dmgPlayer(10+Math.min(12,Math.floor(floor/5)*2));if(partner&&dist(partner,trap)<trap.radius+partner.r)hurtPartner(10+Math.min(12,Math.floor(floor/5)*2));trap=null;if(modal)return}}if(modal)return;tickSwing();if(modal||clear)return;if(p.kickQueued&&p.dash<=0&&clock>=(p.kickUntil||0))p.kickQueued=false;if(attackHeld||keys.has('j')||keys.has('k')||p.kickQueued||(!p.flowSwing&&p.flowQueue?.until>=clock))requestBasicAttack();if(modal||clear)return;if(coop?.role==='host')partnerTick(dt);if(modal||clear)return;for(const e of enemies)if(e.hp>0){if(e.dotAt&&clock>=e.dotAt){const amount=(e.burnUntil>clock?(e.burnDamage||0)*X.affinity(e,'burn',floor):0)+(e.poisonUntil>clock?(e.poisonDamage||0)*(1+(p.gearBonuses?.poisonDamage||0))*X.affinity(e,'poison',floor):0);e.dotAt=clock+1;if(amount>0)hit(e,amount,false,p,false);if(modal||clear)return;if(e.hp<=0)continue}if(e.dummy){e.flash=Math.max(0,e.flash-dt);continue}if(e.roomApparition&&(e.expiresAt<=clock||!enemies.some(a=>a.hp>0&&!a.roomApparition))){e.hp=0;continue}enemyThink(e,dt);if(modal)return}for(const s of shots){s.ttl-=dt;let steps=Math.max(1,Math.ceil(hyp(s.vx,s.vy)*dt/3));for(let i=0;i<steps&&s.ttl>0;i++){s.x+=s.vx*dt/steps;s.y+=s.vy*dt/steps;if(!free(s.x,s.y,2)){if(s.gold)goldPlaneImpact(s);if(s.gel)G.splash(gelArena,s.gel,s.x,s.y);s.ttl=0;break}if(s.enemy){if(p.hp>0&&dist(s,p)<p.r+(s.twinProjectile||s.gel||s.monsterOrb||s.chapterFx?s.r:5)){if(s.gold)goldPlaneImpact(s);dmgPlayer(s.d,s.damageType);if(s.gel)G.splash(gelArena,s.gel,s.x,s.y);s.ttl=0;if(modal)return}else if(partner&&partner.hp>0&&dist(s,partner)<partner.r+(s.twinProjectile||s.gel||s.monsterOrb||s.chapterFx?s.r:5)){if(s.gold)goldPlaneImpact(s);hurtPartner(s.d,s.damageType);if(s.gel)G.splash(gelArena,s.gel,s.x,s.y);s.ttl=0}}else for(const e of enemies)if(e.hp>0&&!G.airborne(e)&&!s.hit.has(e.id)&&dist(s,e)<e.r+3){s.hit.add(e.id);hit(e,s.d,s.bounce,s.owner==='partner'&&partner?partner:p,s.direct!==false);if(s.pierce--<=0)s.ttl=0;if(modal||clear)return;break}}}compactActive(shots,"ttl");projectilePool.reclaim(shots);twinRage();for(const e of enemies)if(e.hp<=0&&Chapter.kept(e,clock))Chapter.think(e,dt,chapterArena);if(modal||mode!=='dungeon')return;enemies=enemies.filter(e=>e.hp>0||Chapter.kept(e,clock));if(!enemies.length)roomCleared();else if(run.pending&&enemies.some(e=>e.hp>0))choosePower()}for(const h of hazards){if(!clear&&!modal){if(h.kind==='twin-food-field')tickTwinFood(h,dt);else if(h.kind==='gel-poison')G.updatePoison(gelArena,h,clock);else if(h.kind==='crypt-miasma')monsterMotion.miasma(h,monsterArena)}h.life-=dt}compactActive(hazards,"life");for(const e of effects)e.t-=dt;compactActive(effects,"t");effectPool.reclaim(effects);interaction();}
const fountainDialogue=Object.freeze({celia:{name:'Célia',lines:[
'Oh… bonjour ! Désolée, je ne t’avais pas vu. Je suis juste venue faire mon petit vœu du jour… enfin, mes petits vœux.',
'Je fais un vœu tous les jours pour les gens que j’aime. Pour qu’ils soient heureux, en bonne santé, qu’ils dorment bien, qu’ils ne soient pas stressés, qu’ils ne se sentent jamais seuls…',
'Et aussi pour trouver un travail. Un vrai travail qui me plaît, avec des collègues gentils, des horaires pas trop compliqués, un patron compréhensif, un salaire correct, une chaise confortable…',
'Et pour réussir mes entretiens, ne pas bafouiller, ne pas avoir les mains moites, ne pas répondre « vous aussi » quand on me dit bonne chance…',
'Je fais aussi un vœu pour ma famille, mes amis, les gens que je n’ai pas vus depuis longtemps, ceux à qui je n’ai pas répondu, les animaux abandonnés, les plantes que j’ai oubliées d’arroser…',
'Pour avoir confiance en moi, arrêter de trop réfléchir, avoir le courage de dire bonjour en premier, ne plus rejouer chaque conversation dans ma tête pendant trois jours…',
'Pour que demain il fasse beau, que mon café ne soit pas trop froid, que je trouve des places assises, que mes cheveux soient bien, que personne ne me regarde quand je trébuche…',
'Ah ! Et pour que personne ne manque de chance. Enfin, sauf les gens méchants… quoique… s’ils deviennent gentils, eux aussi méritent un petit vœu, non ?',
'Oh mince, je parle beaucoup, pardon… Je voulais juste te dire ça. Attends, j’en ai oublié un : un vœu pour que tous mes vœux se réalisent. Voilà. Enfin… normalement. Je vais peut-être reprendre depuis le début…'
]},flop:{name:'Flop',lines:[
'Célia est trop bête de jeter une pièce dans la fontaine tous les jours pour faire un vœu.',
'Elle ferme les yeux, récite sa liste interminable… et moi, dès qu’elle tourne le dos, je récupère chaque pièce. Absolument chaque pièce.',
'Après je gamble tout dans les caisses. Une caisse commune, deux caisses rares… allez, la prochaine sera forcément légendaire. Enfin, c’est ce que je me dis depuis trente-sept caisses.',
'Elle croit à la chance de la fontaine. Moi, je crois au taux de drop. Au fond, on a presque la même religion. Sauf que moi, j’ai son budget.',
'Chut, hein. Si elle demande où sont passées ses pièces, dis-lui que la fontaine a exaucé un vœu.'
]}});
function fountainTalk(id,i=0){const d=fountainDialogue[id];if(mode!=='town'||insideHouse||!d||i<0||i>=d.lines.length)return;npcDialogue({title:d.name,description:d.lines[i],portraitSrc:'new-art/portraits/'+id+'.png',portraitAlt:'Portrait de '+d.name,portraitClass:'fountain-portrait',buttons:[...(i<d.lines.length-1?[{id:'fountain-next',title:'Continuer · '+(i+1)+'/'+d.lines.length,fn:()=>fountainTalk(id,i+1)}]:[{id:'fountain-next',title:'Terminer',fn:closeModal}]),{id:'fountain-leave',title:'Au revoir',secondary:true,fn:closeModal}]})}
function portalSelection(special=false){
 showModal('Le Donjon Ultime','',[]);
 const panel=$('modal');panel.classList.add('vb-portal-panel');
 const unlocked=Math.max(save.expansion.cleared,save.expansion.lifetimeCleared),first=Math.min(...Object.values(X.sideDungeons).map(d=>d.unlock));
 Menus.portal(panel,{record:save.record,motion:()=>save.options.animations,start:()=>{closeModal();begin()},close:closeModal,trials:[
  {title:'Défi du jour',disabled:!!coop,run:challengePanel,icon:'stats'},
  {title:'Donjons secondaires',note:unlocked<first?'Premier donjon après l’étage '+first:'',disabled:!!coop||unlocked<first,run:sidePanel,icon:'bag'},
  {title:'Contrats de chasse',note:save.expansion.contracts.done.length+'/'+X.contracts.length+' terminés',run:contractPanel,icon:'cards'},
  {title:'Mode Cauchemar',note:unlocked<60?'Après l’étage 60':'À partir de l’étage 61',disabled:!!coop||unlocked<60,run:nightmarePanel,icon:'equipment'},
  {title:'Entraînement',disabled:!!coop,run:trainingPanel,icon:'sword'}
 ]},special);
}
function interaction(){interactTarget=null;delete $('interact').dataset.endgame;delete $('interact').dataset.doorMenu;if(clemenceRoom()&&run.specialResolved!==floor&&coop?.role!=='guest'){const spot=clemenceSpot();interactTarget=dist(p,spot)<46?'clemence-talk':null;$('interact').dataset.endgame='clemence';$('interaction').hidden=modal||!interactTarget;$('interact').textContent='Parler à Clémence';return}if(sentinelRoom()){sentinelInteraction();return}if(camilleRoom()){camilleInteraction();return}if(coop?.role==='guest'){$('interaction').hidden=true;return}if(mode==='dungeon'&&run?.lootReview===floor){interactTarget='loot-review';$('interaction').hidden=modal;$('interact').textContent='Décider de la suite';return}if(routesReady()){interactTarget='room-choices';$('interact').dataset.doorMenu='';$('interaction').hidden=modal||p.hp<=0;$('interact').textContent='Voir les portes';return}if(mode==='town'){if(insideHouse){const s=X.indoorNear(p);if(s&&(s.id!=='lou'||R.unlocked(save.rescues,'lou')))interactTarget='indoor:'+s.id}else {const s=S.stationNear(p,save.rescues);if(s)interactTarget='village:'+s.id}}$('interaction').hidden=!interactTarget||modal;$('interact').textContent=interactTarget?.startsWith('indoor:')?'Interagir · '+(X.indoorStations.find(s=>'indoor:'+s.id===interactTarget)?.name||''):interactTarget?.startsWith('village:')?({'portal':'Entrer dans le Donjon Ultime','lou':'Parler à Lou','lucine':R.unlocked(save.rescues,'lucine')?'Parler à Lucine':'Inspecter la maison','forge':'Forge de Hugo','magicarpe':'Parler à Magicarpe','marvin':'Parler à Marvin','celia':'Parler à Célia','flop':'Parler à Flop','training':'S’entraîner','lou-home':'Maison de Lou','anzalone-home':'Entrer chez Anzalone','market':'Marché de la Fontaine','sanctuary':'Sanctuaire'}[interactTarget.slice(8)]||'Interagir'):interactTarget==='portal'?'Entrer dans le donjon':interactTarget==='forge'?'Ouvrir la forge':interactTarget==='lucine'?'Parler à Lucine':'Descendre · étage '+(floor+1)}
function interact(){if(coop?.role==='guest'||modal||rescueScene)return;if(isLucineLesson()&&!run.lessonPractice){lucineLessonPanel();return}if(interactTarget==='clemence-talk'){if(clemenceRoom()&&dist(p,clemenceSpot())<46)specialRoom(true);return}if(interactTarget==='loot-review'){delete run.lootReview;afterClear();return}if(interactTarget==='room-choices'){routePanel();return;}if(sentinelRoom()){interactSentinel();return}if(camilleRoom()){if(interactTarget==='camille-talk')camilleTalk();else if(interactTarget==='camille-exit')leaveCamille();return}if(interactTarget?.startsWith('indoor:')&&insideHouse){const s=X.indoorNear(p);if(!s||'indoor:'+s.id!==interactTarget)return;switch(s.id){case 'exit':leaveHouse();break;case 'portal':portalSelection();break;case 'forge':hugoTalk();break;case 'paragon':if(R.unlocked(save.rescues,'lucine'))lucine();else notify('Le pupitre est vide.');break;case 'lou':louTalk();break;case 'magicarpe':magicarpePanel();break;case 'training':trainingPanel();break}return}if(interactTarget?.startsWith('village:')&&mode==='town'&&!insideHouse){const s=S.stationNear(p,save.rescues);if(!s||interactTarget!=='village:'+s.id)return;switch(s.id){case 'portal':portalSelection();break;case 'lou':louTalk();break;case 'anzalone-home':case 'lou-home':enterHouse(s.id);break;case 'training':if(run?.outdoorTraining)finishTownTraining(true);else outdoorTrainingPanel();break;case 'market':showModal('Marché de la Fontaine','Herbes séchées, outils et flacons.',[{title:'Atelier d’alchimie',fn:alchemyPanel},{title:'Retour',secondary:true,fn:closeModal}]);break;case 'sanctuary':notify('Sanctuaire · respire et récupère',3);break;case 'forge':hugoTalk();break;case 'celia':case 'flop':fountainTalk(s.id);break;case 'lucine':if(R.unlocked(save.rescues,'lucine'))lucine();else notify('La maison est silencieuse. Personne ne semble être présent.');break;case 'magicarpe':magicarpePanel();break;case 'marvin':marvinPanel();break}return}}
function toggleGameFullscreen(){View.fullscreen()}
const rotationMedia=globalThis.matchMedia?.('(orientation: portrait)');
const touchMedia=globalThis.matchMedia?.('(any-pointer: coarse)');
const mobileBrowser=/Android|iPhone|iPad|iPod/i.test(globalThis.navigator?.userAgent||'');
function rotationBlocked(){return !!rotationMedia?.matches&&(mobileBrowser||!!touchMedia?.matches)}
function updateOrientation(){
 const prompt=$('rotateDevice');prompt.hidden=!rotationBlocked();
 if(rotationBlocked())resetInput();
}
function closeLocal(){
 if(!localOpen)return;
 localOpen=false;$('localOverlay').hidden=true;$('localPanel').replaceChildren();resetInput();focusGame();
}
function showLocal(kind){
 localOpen=true;resetInput();
 const pane=$('localPanel');pane.dataset.panel=kind;$('localOverlay').hidden=false;
 return pane;
}
function changeOptions(patch){
 save.options=View.preferences({...save.options,...patch});
 View.applyOptions(save.options);Audio.options(save.options);
 try{
  // Preferences must also be saved from temporary practice sessions.
  const saved=JSON.parse(localStorage.getItem(KEY)||'{}');
  localStorage.setItem(KEY,JSON.stringify({...saved,options:save.options}));
 }catch{notify('Préférences locales indisponibles',3)}
}
async function leaveValebrume(){
 if(cinema)closeCinema();
 const active=mode==='dungeon'&&run&&!run.training;
 const loot=coop?.role==='guest'?run?.guestReward?.loot||0:run?.loot||0;
 const atRisk=active?loot-Math.floor(loot*.25):0;
 if(atRisk>0&&!window.confirm('Quitter cette expédition ? '+atRisk+' essences de butin seront perdues.'))return;
 if(active&&!confirmLeavingLoot())return;
 closeLocal();
 if(mode==='dungeon'&&coop?.role!=='guest'){
  finish(false);
  if(coop?.role==='host'){
   await bridge('host',coop.code,coop.session,snapshot());
  }
 }
 if(coop)await leaveCoop();
 if(mode==='result')town();
 Audio.suspend();
 if(!View.send('exit')){
  if(document.fullscreenElement)void document.exitFullscreen?.()?.catch(()=>{});
  globalThis.screen?.orientation?.unlock?.();
  if(history.length>1)history.back();else location.href='/';
 }
}
function settingsPanel(tab='audio'){
 if(modal||rescueScene)return;
 const pane=showLocal('settings'),links=[];
 const open=fn=>()=>{closeLocal();fn()};
 if(mode==='dungeon'&&!coop&&!run?.training)links.push(['Pouvoirs de l’expédition',open(buildPanel),'equipment'],['Parangon',open(paragon),'stats']);
 if(mode==='town'&&!run?.outdoorTraining){
  links.push(['Coopération',open(()=>$('coop').click()),'bag']);
  if(coop?.role!=='guest')links.push(['Services du village',open(hubMenu),'materials']);
 }
 if(R.unlocked(save.rescues,'lucine')&&coop?.role!=='guest')links.push(['Compétences',open(()=>skillManager()),'sword']);
 if(run?.outdoorTraining)links.push(['Terminer la série',open(()=>finishTownTraining(true)),'play']);
 Menus.settings(pane,{
  close:closeLocal,values:()=>save.options,set:(key,value)=>changeOptions({[key]:value}),
  fullscreen:toggleGameFullscreen,stats:statsPanel,quit:leaveValebrume,links,
  resetControls:()=>changeOptions(Object.fromEntries(['stickSize','buttons','opacity','stickPosition'].map(key=>[key,View.defaults[key]])))
 },tab);
}
const statNumber=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const percent=n=>statNumber.format((n||0)*100)+' %';
function dashCooldown(){if(!treeSkill('roll')&&canDodge())return chapterPve.dodge.untrainedCooldown;return 2.1*(1-Math.min(.6,(runMods().dodge||0)+(p.dodgeCd||0)))}
function statGroups(){
 const gear=p.gearBonuses||{},temporary=runMods(),weapon=B.weapons[p.weaponKind]||B.weapons.gloves;
 const creatureProgress=save.expansion.codex,totalCodex=Object.keys(X.codex).length;
 const combat=mode==='dungeon'&&!clear&&!run?.training;
 const recovery=typeof F.recoveryRate==='function'?F.recoveryRate(p,{combat,sanctuary:mode==='town'&&!insideHouse&&S.isSanctuary?.(p)}):F.tuning.recoveryPeace;
 const rate=strikeSpeed(temporary);
 const value=n=>statNumber.format(n||0), seconds=n=>value(n)+' s';
 const permanent=[
  {id:'general',name:'Général',rows:[
   ['Points de vie',Math.ceil(p.hp)+' / '+p.max],['Maîtrise',Math.ceil(p.mastery)+' / '+F.capacity(p)],
   ['Récupération de maîtrise',value(recovery)+' / s'],['Puissance de base',value(p.damage)],
   ['Armure',value((p.armor||0)+(temporary.armor||0))],['Cadence relative',percent(rate)],
   ['Déplacement',value(p.speed*F.moveScale(p))+' px/s'],['Chance critique',percent(Math.min(.75,(p.crit||0)+(temporary.crit||0)))],
   ['Dégâts critiques',percent(CRITICAL_MULTIPLIER*(1+(gear.critDamage||0)))],
   ['État de maîtrise',p.overshoot?'OVERSHOOT':'Stable']
  ]},
  {id:'offense',name:'Offense',rows:[
   ['Arme · '+weapon.name,value(p.damage*weapon.mult)],['Poings',value(p.damage*B.weapons.gloves.mult*(1+(gear.punchDamage||0)))],
   ...treeTechs.filter(([id])=>treeSkill(id)&&Object.hasOwn(techniqueMultiplier,id)).map(([id,name])=>[name,value(techniqueDamage(id,temporary))]),
   ['Dégâts contre les boss',percent(p.bossDamage)],['Dégâts contre les élites',percent(gear.eliteDamage)],
   ['Brûlure de base',percent(temporary.burn)],['Poison de base',percent(temporary.poison)],
   ['Vol de vie',percent(Math.min(.35,(p.steal||0)+(temporary.steal||0)))]
  ]},
  {id:'defense',name:'Défense',rows:[
   ['Résistance physique',percent(gear.physicalResist)],['Résistance feu',percent(gear.fireResist)],
   ['Résistance ténèbres',percent(gear.darkResist)],['Réduction des dégâts',percent((p.reduce||0)+(temporary.reduce||0))],
   ['Soins reçus',percent(gear.healingReceived)],['Recharge d’esquive',canDodge()?seconds(dashCooldown()):'À débloquer']
  ]},
  {id:'collection',name:'Collection',rows:[
   ['Bonus de drop d’équipement',percent(p.equipmentDrop)],['Bonus d’essences',percent((p.paragon?.essence||0)+(treeSkill('magnet')?.20:0))],
   ['Bonus d’ensemble',gear.set||'—'],['Cartes en collection ou serties',new Set([...Object.keys(save.blops.cards).filter(k=>save.blops.cards[k]>0),...save.blops.gear.flatMap(item=>item.cards)]).size],
   ['Pièces d’équipement possédées',save.blops.gear.length]
  ]},
  {id:'progress',name:'Progression',rows:[
   ['Meilleur étage atteint',save.record],['Expéditions lancées',save.runs],['Éliminations comptabilisées',save.expansion.kills],
   ['Boss vaincus',save.expansion.bosses.length],['Salles terminées',save.paragonV3.rooms],
   ['Bestiaire',Object.values(creatureProgress).filter(e=>e.kills>0).length+' / '+totalCodex]
  ]}
 ];
 if(mode==='dungeon'&&run){
  const baseline=makePlayer(0,0),camille=C.modifiers(run);
  permanent.push({id:'baseline',name:'Base permanente',rows:[
   ['PV maximum',baseline.max],['Puissance de base',value(baseline.damage)],['Armure',value(baseline.armor)],
   ['Déplacement de base',value(baseline.speed)+' px/s'],['Chance critique',percent(baseline.crit)],
   ['Maîtrise maximale de base',F.capacity(baseline)]
  ]});
  permanent.push({id:'run',name:'Expédition',rows:[
  ['Niveau de l’expédition',run.level],['Augmentations',[...run.powers].map(id=>(POWERS.find(v=>v.id===id)?.name||id)+' ×'+rank(id)).join(' · ')||'—'],
  ['Bonus temporaires de dégâts',percent(temporary.damage)],['Bonus temporaires de cadence',percent(temporary.haste)],
  ...(camille.mastery?[['Capacité de maîtrise · Camille',percent(camille.mastery)]]:[]),
  ...(camille.recovery?[['Récupération de maîtrise · Camille',percent(camille.recovery)]]:[]),
  ['Essences acquises',run.earned],['Butin à risque',run.loot],['Rendement',100+run.streak*15+' %'],
  ['Bénédiction',run.sentinelBlessing?L.sentinel.blessing+' · cartes et équipement ×2':'—'],
  ['Malédiction',X.activeCurse(run)?.name||'—'],['Durée',seconds(Math.floor(run.seconds||0))]
 ]})}
 return permanent;
}
function statsPanel(){
 if(modal||rescueScene)return;
 Menus.stats(showLocal('stats'),{data:statGroups,close:closeLocal,motion:()=>save.options.animations,
  preview:(surface,time)=>arsenalPreview(surface,p.face||0,time,p)});
}
function pause(){if(!modal&&!rescueScene)settingsPanel('game')}
let powerHudKey='';
function combatStatus(){if(mode!=='dungeon'||!run)return '';const statuses=[];if(run.altarBlessing>0)statuses.push('Autel · '+run.altarBlessing+' combats');if(run.happening)statuses.push(globalThis.VBHappenings.byId[run.happening.id].name+' · '+Math.max(0,Math.ceil(run.happening.deadline-clock))+' s');if(!clear&&clock<(p.perfectDodgeUntil||0))statuses.push('Esquive parfaite');if(!clear&&clock<(p.combatHintUntil||0)&&p.combatHint)statuses.push(p.combatHint);if(p.shield)statuses.push('Bouclier actif');if(!coop&&run.awakenedRole===save.role&&clock<(run.awakenedUntil||0))statuses.push(X.ultimatePaths[save.role].name+' '+Math.ceil(run.awakenedUntil-clock)+' s');if(clock<(run.furyUntil||0))statuses.push('Fureur '+Math.ceil(run.furyUntil-clock)+' s');if(X.activeCurse(run))statuses.push(X.activeCurse(run).name+' '+run.curse.remaining+' combats');if(run.eliteAffix&&X.eliteAffixes[run.eliteAffix])statuses.push('Élite : '+X.eliteAffixes[run.eliteAffix].name);if(enemies.some(e=>e.champion&&e.hp>0))statuses.push('Champion');return statuses.join(' · ')}
function updateMiniMap(){
 const panel=$('miniMapPanel'),cv=$('miniMapCanvas'),label=$('miniMapFloor'),kind=$('miniMapKind');
 panel.hidden=mode!=='dungeon'||!run||!room;
 if(panel.hidden)return;
 label.textContent=String(floor);
 kind.textContent=run.training?'Entraîn.':UI.room(bossFloor(floor)?'boss':checkpoint(floor)?'checkpoint':run.route).name;
 const ctx=cv.getContext('2d');if(!ctx)return;
 const x=5,y=5,w=60,h=38,bounds=room.forest?.bounds||room.chapter?.bounds||arena;
 const px=a=>x+(a-bounds.x)/bounds.w*w,py=a=>y+(a-bounds.y)/bounds.h*h;
 ctx.clearRect(0,0,cv.width,cv.height);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle='#151e2b';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#8198a5';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
 ctx.fillStyle='#506474';
 for(const b of room.blocks||[])ctx.fillRect(Math.floor(px(b.x)),Math.floor(py(b.y)),Math.max(1,Math.ceil(b.w/bounds.w*w)),Math.max(1,Math.ceil(b.h/bounds.h*h)));
 for(const d of exitDoors()){ctx.fillStyle=d.color;ctx.fillRect(Math.round(px(d.x))-2,y-1,5,4);}
 const marker=(a,color,r)=>{if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y))return;ctx.fillStyle=color;ctx.fillRect(Math.round(Math.max(x,Math.min(x+w-1,px(a.x))))-r,Math.round(Math.max(y,Math.min(y+h-1,py(a.y))))-r,r*2+1,r*2+1)};
 for(const e of enemies)if(e.hp>0)marker(e,e.type==='boss'?'#f39b78':'#bd6f78',0);
 marker(coop?.role==='guest'?remoteHost:partner,'#8bd6dc',1);marker(p,'#ffdea0',1);
}
let visibleRun,lastLevel;
function updateMasteryHUD(){
 const badge=$('playerBadge'),masteryMax=F.capacity(p),value=Number.isFinite(p.mastery)?p.mastery:masteryMax;
 badge.dataset.role=p.role||save.role;
 badge.dataset.hurt=String(p.hit>0);
 badge.classList.toggle('overshoot',!!p.overshoot);
 document.body.classList.toggle('town-training',!!run?.outdoorTraining);
 document.body.classList.toggle('camille-room',camilleRoom());
 document.body.classList.toggle('sentinel-peace',sentinelRoom()&&run.sentinelState!=='fighting');
 const blessing=$('sentinelBlessing');blessing.hidden=run?.sentinelBlessing!==true;
 if(!blessing.title)blessing.title=L.sentinel.blessing+' · '+L.sentinel.description;
 if(blessing.hidden){$('sentinelBlessingInfo').hidden=true;blessing.setAttribute('aria-expanded','false')}
 document.body.classList.toggle('rescue-scene',!!rescueScene);
 $('heroLevel').textContent='Niv. '+(run?.level||1);
 $('masteryBar').style.width=value/masteryMax*100+'%';
 $('masteryValue').textContent=Math.round(value)+' / '+Math.round(masteryMax);
 $('hpbar').parentElement?.classList.toggle('low',p.hp/p.max<.30);
 const labels=[];
 if(p.overshoot)labels.push('OVERSHOOT');
 if(p.shield)labels.push('Bouclier');
 if(run?.camilleShops&&Object.values(run.camilleShops).some(s=>s.bought.length))labels.push('Préparations de Camille');
 if(clock<(p.hungerUntil||0))labels.push('Faim insatiable');
 if(clock<(p.fortuneUntil||0))labels.push('Fortune ×'+p.fortuneStacks);
 if(clock<(p.potionOffenseUntil||0))labels.push('Tonique');
 if(clock<(run?.furyUntil||0))labels.push('Fureur');
 if(X.activeCurse(run))labels.push('Pacte');
 if(run?.outdoorTraining)labels.push(run.hits+' coups · '+Math.round(run.damage)+' dégâts');
 else if(p.flowSwing)labels.push(p.flowSwing.move.name);
 const state=labels.join(' · '),status=$('heroEffects'),buff=$('buffButton');
 buff.hidden=!labels.length;
 if(!labels.length){status.hidden=true;buff.setAttribute('aria-expanded','false')}
 if(status.textContent!==state){
  status.textContent=state;
  buff.title=state;
  $('buffCount').textContent=String(labels.length);
 }
 const xp=$('xp'),xpMeter=$('xpMeter');
 xpMeter.hidden=!run;
 if(run){
  if(visibleRun===run&&run.level>lastLevel&&save.options.animations)xpMeter.classList.add('leveled');
  visibleRun=run;lastLevel=run.level;
  const text=run.xp+' / '+run.next+' XP';
  if(xp.textContent!==text){
   xp.textContent=text;
   $('xpbar').style.width=clamp(100*run.xp/run.next,0,100)+'%';
   xpMeter.setAttribute('aria-valuemax',String(run.next));
   xpMeter.setAttribute('aria-valuenow',String(run.xp));
   xpMeter.setAttribute('aria-valuetext','Niveau '+run.level+' · '+text);
  }
 }else visibleRun=null;
 const essence=$('essenceBadge');
 if(essenceShown!==undefined&&shownEssence>essenceShown){
  essence.classList.remove('essence-gain');void essence.offsetWidth;essence.classList.add('essence-gain');
 }
 essenceShown=shownEssence;
 const thought=$('overshootThought'),line=Math.floor((clock-thoughtAt)/4);
 thought.hidden=line<0||line>=F.thoughts.length;
 if(!thought.hidden){const span=thought.querySelector('span');if(span.textContent!==F.thoughts[line])span.textContent=F.thoughts[line]}
}
const films=globalThis.VBCinematics;
let cinema=null;
function scenesForRoom(){
 if(mode!=='dungeon'||!run||run.side||run.nightmare||run.training||run.challenge||coop||localDebug)return [];
 const solar=floor===45&&enemies.some(e=>e.chapterKind==='yannick'&&(e.chapter?.changeUntil||e.chapter?.solar));
 return films.available(floor,clear||floor===15&&!!run.crownScene,solar);
}
function releaseCinemaVideo(){
 const video=cinema.video;
 cinema.video=null;cinema.resume=false;
 if(!video)return;
 video.pause();video.removeAttribute('src');video.load();
 $('cinemaMedia').replaceChildren();
}
function closeCinema(){
 if(!cinema)return;
 const focus=cinema.focus;
 releaseCinemaVideo();cinema=null;$('cinemaOverlay').hidden=true;Audio.duck(false);
 if(focus?.isConnected&&!focus.closest('[hidden]'))focus.focus({preventScroll:true});
 else if(modal)$('modal').querySelector('button:not(:disabled)')?.focus();
 else focusGame();
}
function finishScene(){
 if(!cinema)return;
 if(cinema.automatic&&cinema.owner===run){
  run.filmsSeen.push(cinema.id);
  persist(false);
 }
 releaseCinemaVideo();
 nextScene();
}
async function playCinemaVideo(video,allowMutedFallback=true){
 $('cinemaPlay').hidden=true;
 try{await video.play()}catch(error){
  if(cinema?.video!==video||document.hidden||error.name==='AbortError')return;
  if(allowMutedFallback&&!video.muted&&error.name==='NotAllowedError'){
   video.muted=true;$('cinemaSound').hidden=false;
   await playCinemaVideo(video,false);
  }else{
   $('cinemaStatus').hidden=true;$('cinemaPlay').hidden=false;
  }
 }
}
function nextScene(){
 const id=cinema.queue.shift();
 if(!id){closeCinema();return}
 const {title,file}=films.clip(id),video=document.createElement('video');
 cinema.id=id;cinema.video=video;
 video.playsInline=true;video.setAttribute('playsinline','');
 video.setAttribute('aria-label',title);video.preload='metadata';video.controls=true;
 const volume=save.options.master/100*save.options.musicVolume/100;
 video.volume=volume;video.muted=!save.options.music||volume===0;
 $('cinemaTitle').textContent=title;
 $('cinemaSound').hidden=true;
 const status=$('cinemaStatus');
 status.textContent='Chargement de la cinématique…';status.hidden=false;
 $('cinemaMedia').replaceChildren(video);
 video.addEventListener('playing',()=>{if(cinema?.video===video)status.hidden=true});
 video.addEventListener('ended',()=>{if(cinema?.video===video)finishScene()});
 video.addEventListener('error',()=>{
  if(cinema?.video!==video)return;
  finishScene();notify('Cette cinématique est indisponible.',3);
 });
 video.src=file;
 void playCinemaVideo(video);
}
function openScenes(ids=scenesForRoom(),automatic=false){
 if(cinema||!ids.length)return;
 if(automatic&&!Array.isArray(run.filmsSeen))run.filmsSeen=[];
 cinema={owner:run,floor,focus:document.activeElement,queue:[...ids],automatic};
 resetInput();$('cinemaOverlay').hidden=false;$('cinemaSkip').focus({preventScroll:true});
 Audio.duck(true);nextScene();
}
function syncCinema(){
 if(cinema){
  if(cinema.owner!==run||cinema.floor!==floor||mode!=='dungeon')closeCinema();
  return;
 }
 if(mode!=='dungeon'||!films.hasFloor(floor)||localOpen||document.hidden||rotationBlocked())return;
 openScenes(films.unseen(scenesForRoom(),run?.filmsSeen),true);
}
function updateHUD(){
 const cinema=$('cinemaCue');
 cinema.hidden=modal||localOpen||!scenesForRoom().length;
 if(isLucineLesson()&&!run.lessonPractice&&!modal){$('interact').textContent='Parler à Lucine';$('interaction').hidden=false}
 const difficultyLabel=document.getElementById('tormentBadge');
 if(difficultyLabel){difficultyLabel.hidden=mode==='town';difficultyLabel.textContent=activeTorment().name;}const dock=$('arsenalDock');dock.hidden=mode!=='town'||coop?.role==='guest';updateMasteryHUD();updateMiniMap();const basic=$('basicAttack'),attackIcon=$('attackIcon');const attackArt=p.weaponEquipped&&swingStyle()!=='gloves'?'sword':'fist';if(attackIcon.dataset.icon!==attackArt){attackIcon.dataset.icon=attackArt;basic.setAttribute('aria-label',attackArt==='sword'?'Attaque à l’épée':'Attaque à mains nues')}basic.hidden=!combatMode();basic.disabled=!combatMode()||clear||modal||coop?.role==='guest'||p.hp<=0;basic.classList.toggle('cooling',(p.attack||0)>0);basic.title=coop?.role==='guest'?'Attaque automatique de l’allié':'Attaque de base · J ou K (maintenir pour enchaîner, guerrier : frappe devant lui)';const potion=$('potionBtn'),available=Object.values(save.expansion.potions).reduce((a,b)=>a+b,0),cd=Math.max(0,(run?.potionAt||0)-clock);potion.hidden=mode!=='dungeon'||!!coop||!!run?.training||!!run?.challenge;potion.disabled=modal||clear||cd>0||!available;potion.querySelector('small').textContent=cd?Math.ceil(cd)+' s':'×'+available;const build=$('buildBtn');build.hidden=mode!=='dungeon'||!!run?.training||coop?.role==='guest';build.disabled=modal;build.classList.toggle('cursed',!!X.activeCurse(run));build.textContent='Build · '+(run?.powers.size||0)+(X.activeCurse(run)?' · ☽ '+run.curse.remaining:'')+(p.pet&&p.petRank>=3?' · '+(clock<(p.petReadyAt||0)?'♧ '+Math.ceil(p.petReadyAt-clock)+' s':'♧ Prêt'):'');const statusLine=$('combatStatus'),statusText=combatStatus();statusLine.hidden=!statusText;statusLine.textContent=statusText;const ult=$('ultimateSkill'),charge=run?.ultimateCharge||0;ult.style.setProperty('--ready',Math.min(100,Math.max(0,charge))+'%');ult.classList.toggle('charged',charge>=100&&!clear&&mode==='dungeon');ult.disabled=!combatMode()||clear||modal||coop?.role==='guest'||charge<100;const evo=coop?{tier:1}:X.ultimateEvolution(run,save.role);ult.querySelector('small').textContent=charge>=100?'ULTIME '+['','I','II','III'][evo.tier]:charge+' %';ult.title=evo.tier===3?evo.name:'Ultime · rang '+evo.tier;const skill=$('activeSkill'),remain=Math.max(0,(p.skillAt||0)-clock);skill.disabled=!combatMode()||clear&&!(isLucineLesson()&&run.lessonPractice)||modal||coop?.role==='guest';skill.classList.toggle('lesson-focus',isLucineLesson()&&!!run.lessonPractice);const skillDef=B.skills[p.weaponKind]||B.skills[B.defaultWeapon(save.role)];skill.style.setProperty('--ready',Math.max(0,Math.min(100,100*(1-remain/((save.role==='warrior'?8:skillDef.cd)*(1-(p.skillCd||0))))))+'%');skill.title=skillDef.name;skill.setAttribute('aria-label',skill.title+(remain?' · recharge '+remain.toFixed(1)+' secondes':''));skill.querySelector('small').textContent=remain?remain.toFixed(1)+' s':(B.skills[p.weaponKind]||B.skills[B.defaultWeapon(save.role)]).short;if(save.role==='warrior'){const t=currentTreeTech();skill.disabled=skill.disabled||!t;skill.title=t?t[1]:'Technique verrouillée';skill.querySelector('small').textContent=remain?remain.toFixed(1)+' s':t?t[1]:'🔒';ult.disabled=ult.disabled||!treeSkill('forceUltimate');if(!treeSkill('forceUltimate'))ult.querySelector('small').textContent='🔒';}$('cycleTech').hidden=true;document.body.classList.toggle('saint-cyr-hub',mode==='town');document.body.classList.toggle('saint-cyr-interior',mode==='town'&&insideHouse);$('paragonBtn').disabled=!Q.earned(save.paragonV3)||modal;$('paragonBtn').textContent='Parangon'+(Q.earned(save.paragonV3)?' · '+save.paragonV3.owned.length:' 🔒');if(clock>paragonAlertUntil)$('paragonAlert').hidden=true;$('essence').textContent=shownEssence; $('essence').title=storageOK?'Essences permanentes':'Stockage local indisponible : progression non conservée au rechargement';$('record').textContent=save.record;$('gearBtn').disabled=mode!=='town'||modal||coop?.role==='guest'||!!run?.outdoorTraining;$('location').textContent=mode==='town'?(insideHouse?indoorName:S.name(p)):run?.training?'Salle d’entraînement':run?.side?X.sideDungeons[run.side].name+' · '+floor+'/3':(run?.nightmare?'Cauchemar':X.regionName(floor))+' · Étage '+floor;$('objective').textContent=mode==='dungeon'&&coop?.role==='host'&&partner?.hp<=0&&!clear?(run.guestRevived?'Allié à terre · prochain étage pour le relever':'Allié à terre · reste immobile près de lui '+Math.min(2,run.reviveProgress||0).toFixed(1)+'/2 s'):mode==='town'?(insideHouse?'Approche un atelier ou la sortie':S.name(p)):run?.training?Math.round(run.damage)+' dégâts · '+(run.damage/Math.max(.1,run.seconds)).toFixed(1)+' DPS · '+(run.limit?Math.max(0,Math.ceil(run.limit-run.seconds))+' s restantes':Math.floor(run.seconds)+' s'):clear?'Sortie ouverte':room?.name+' · '+enemies.filter(e=>e.hp>0).length+' ennemi(s)';$('hp').textContent=Math.max(0,Math.ceil(p.hp))+' / '+p.max+(p.shield?' ◇':'');const health=clamp(100*p.hp/p.max,0,100)+'%';$('hpbar').style.width=health;$('hpLag').style.width=health;$('hpbar').parentElement?.classList.toggle('low',p.hp/p.max<=.3);$('playerBadge').classList.toggle('has-xp',!!run);const twins=enemies.filter(e=>T.isTwin(e)&&e.hp>0);const boss=enemies.find(e=>e.jonathan&&e.hp>0)||enemies.find(e=>e.type==='boss'&&e.hp>0&&!e.dormant&&!T.isTwin(e)&&(!e.chapter||clock>=e.chapter.born+e.chapter.intro||e.chapterKind==='nameless'));$('bossbar').hidden=!boss;for(const kind of ['jole','noan']){const e=twins.find(e=>e.twin===kind),bar=$('twin-'+kind);bar.hidden=!e;if(e){$('twin-'+kind+'-fill').style.width=100*e.hp/e.max+'%';$('twin-'+kind+'-name').textContent=T.CONFIG[kind].name+' · '+Math.ceil(e.hp)+'/'+e.max+' PV'+(e.enraged?' · RAGE':' · P'+(chapterPve.rank(e)+1))+(e.twinOpeningUntil>clock?' · OUVERTURE':'')}}if(boss){const modern=!!(boss.type==='boss'&&boss.chapterKind!=='nameless'),phase=chapterPve.rank(boss)+1;$('bossbar').classList.toggle('phased',modern);$('bossbar').dataset.phase=modern?String(phase):'1';$('bossfill').style.width=100*boss.hp/boss.max+'%';$('bossname').textContent=(boss.jonathan?'Jonathan · Colosse de Cendre':boss.blop==='violet'?'Blop Violet':boss.blop==='rouge'?'Roi Blop Rouge':(boss.name||'Gardien du Seuil'))+(boss.chapterKind==='yannick'&&boss.chapter.solar?' · DÉMON DU SOLEIL':modern?' · P'+phase:'')+((boss.chapter?.action?.label||boss.cast?.label)?' · '+(boss.chapter?.action?.label||boss.cast.label):(boss.chapter?.vulnerableUntil>clock||boss.pressureOpenUntil>clock||boss.gelExpose>0)?' · OUVERTURE':'')}$('dodge').disabled=!(townMobility()||combatMode())||modal||guestPaused||p.hp<=0||(!townMobility()&&!canDodge());$('dodge').querySelector('small').textContent=p.dodge>0?p.dodge.toFixed(1)+' s':'ESQUIVE';$('dodge').style.setProperty('--ready',Math.max(0,Math.min(100,100*(1-(p.dodge||0)/(townMobility()&&(!run?.outdoorTraining||!treeSkill('roll'))?.65:dashCooldown()))))+'%');potion.style.setProperty('--ready',Math.max(0,Math.min(100,100*(1-cd/(save.expansion.professions.alchemy==='quick'?15:18))))+'%');const powerKey=run?[...run.powers].map(id=>id+':'+rank(id)).join('|'):'';if(powerKey!==powerHudKey){powerHudKey=powerKey;$('powers').innerHTML=run?[...run.powers].map(id=>{let v=POWERS.find(x=>x.id===id);return v?'<span class="power-chip" style="--power-tone:'+(v.requires?'#edc77a':X.powerSchool(id).tone)+'" title="'+v.name+' · '+rank(id)+'/'+X.powerCap(v)+'">'+v.icon+(rank(id)>1?' '+rank(id):'')+'</span>':''}).join(''):''}if(clock>toastUntil)$('toast').textContent='';}
// Original pixel-art decor and replaceable sprite layers.
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};function poly(points,c){g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()}
function ellipse(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function text(s,x,y,c='#f4ddab',size=10){g.font='bold '+size+'px system-ui';g.textAlign='center';g.strokeStyle='#25342c';g.lineWidth=3;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
function noise(x,y){return ((Math.imul(x+711,374761393)^Math.imul(y+57,668265263))>>>0)%97/97}
function stone(x,y,w,h){rect(x,y,w,h,'#343c40');rect(x+1,y+1,w-2,h-2,'#666e70');rect(x+2,y+2,w-4,2,'#8a8b7c');rect(x+1,y+h-3,w-2,2,'#485254');if(noise(x,y)>.7){rect(x+4,y+h-5,6,2,'#597456');rect(x+8,y+h-7,2,2,'#7c9065')}}
function torch(x,y){let f=Math.floor(clock*9)%3;ellipse(x,y,20,19,'#d4a25a18');ellipse(x,y,12,13,'#ecad541d');rect(x-2,y+1,4,13,'#5a3d2c');rect(x-4,y-2,8,4,'#a97b42');poly([[x-4,y],[x-5,y-6],[x-1,y-12-f],[x+2,y-7],[x+5,y-3],[x+3,y]],'#d77d43');poly([[x-2,y-1],[x-1,y-7],[x+2,y-4],[x+2,y]],'#f6d78e')}
function cottage(x,y,w,h,forge=false){rect(x,y+15,w,h-15,'#644a37');rect(x+3,y+22,w-6,h-25,'#c8af85');for(let i=5;i<w;i+=24)rect(x+i,y+22,4,h-24,'#79523a');rect(x+3,y+h-8,w-6,5,'#8b795e');poly([[x-6,y+25],[x+w/2,y-16],[x+w+6,y+25]],forge?'#67463c':'#864c3f');poly([[x-2,y+20],[x+w/2,y-12],[x+w+1,y+20]],forge?'#9b6652':'#b16d50');for(let yy=y;yy<y+23;yy+=6){let ww=(yy-y+16)/41*(w+6);rect(x+w/2-ww/2,yy,ww,2,'#78493d')}rect(x+w*.43,y+h-31,w*.18,31,'#4e392d');rect(x+w*.45,y+h-28,w*.14,27,'#856247');for(const xx of [x+14,x+w-26]){rect(xx,y+34,12,14,'#5b4431');rect(xx+2,y+36,8,10,'#edca85');rect(xx+5,y+35,2,12,'#74543a');rect(xx+1,y+40,10,2,'#74543a')}if(forge){rect(x+w-25,y-3,13,22,'#686664');rect(x+w-27,y-5,17,5,'#8b8276');for(let i=0;i<3;i++){let t=(clock*.35+i/3)%1;ellipse(x+w-18+t*9,y-7-t*24,3+t*4,2+t*3,'#ccc6b233')}}}
function tree(x,y){ellipse(x,y+2,18,8,'#38543b');rect(x-3,y-17,6,20,'#6e463c');for(const [dx,dy,r,c] of [[-11,-20,13,'#3a5e40'],[10,-22,14,'#476b43'],[0,-33,17,'#557b4b'],[-4,-37,11,'#71935a']])poly([[x+dx-r,y+dy+4],[x+dx-r+4,y+dy-r/2],[x+dx,y+dy-r],[x+dx+r-3,y+dy-r/3],[x+dx+r,y+dy+6],[x+dx,y+dy+r]],c)}
function portal(x,y,open=true){rect(x-21,y-20,42,38,'#41494a');for(let i=0;i<4;i++){stone(x-23,y-20+i*10,8,10);stone(x+15,y-20+i*10,8,10)}poly([[x-23,y-19],[x-14,y-31],[x+14,y-31],[x+23,y-19]],'#868b80');rect(x-14,y-19,28,34,open?'#213f3d':'#433a35');if(open){for(let i=0;i<4;i++){let yy=(clock*20+i*8)%30;rect(x-12+(i%2)*8,y+12-yy,18,2,'#80c6ab')}rect(x-11,y-20,22,2,'#e1c384')}else rect(x-12,y-4,24,4,'#9b7850');rect(x-27,y+17,54,4,'#8c8a77')}
let floorLayer=null,floorLayerKey='',floorLayerBuilds=0;
let forestCamera=null;
function applyForestCamera(){
 if(!room?.forest&&!room?.chapter){forestCamera=null;return}
 const width=canvas.width||W,height=canvas.height||H;
 forestCamera=globalThis.VBForestArt.camera(width,height,room,p,forestCamera,save.options.animations);
 const {scale,x,y}=forestCamera;
 g.setTransform(scale,0,0,scale,Math.round(width/2-x*scale),Math.round(height/2-y*scale));
}
function paintForest(){
 const art=globalThis.VBForestArt;
 const motion=save.options.animations&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 art.drawGround(g,room);
 art.ambient(g,room,motion?clock:0,save.options.particles*(save.options.quality==='low'?.55:1)/100,forestCamera);
 if(run?.route==='event'){const d=globalThis.VBHappenings.select(floor,run.seed||0);const b=room.forest.bounds;if(d)art.drawProp(g,{kind:d.prop,x:180,y:b.y+75,size:92},p)}
 if(clear)art.drawDoors(g,exitDoors(),motion?clock:0);
}
function paintDungeon(f){if(!run?.side&&f<=30&&(room?.layout||X.isUndeadFloor(f)&&run?.route!=='secret')){paintThemedDungeon(f);return}if(room?.mapArt==='cave-v1'&&N?.caveReady()){const key='cave-v1';if(key!==floorLayerKey||!floorLayer){const layer=document.createElement('canvas');layer.width=W;layer.height=H;const ctx=layer.getContext('2d');if(ctx&&N.drawCave(ctx)){floorLayer=layer;floorLayerKey=key;floorLayerBuilds++}}if(floorLayer&&floorLayerKey===key){g.drawImage(floorLayer,0,0);return}}const island=useBlopIsland()&&N.shoreReady(),seed=run?.seed||0;const key=f+'|'+(room?.id??'boss')+'|'+JSON.stringify(room?.blocks||[])+'|'+(island?'island:'+seed:'classic');if(key!==floorLayerKey||!floorLayer){const layer=document.createElement('canvas');layer.width=W;layer.height=H;const ctx=layer.getContext('2d');if(ctx){ctx.imageSmoothingEnabled=false;if(!island||!N.drawIslandBase(ctx,f,seed,room)){X.drawFloor(ctx,f,room,0,false,true);X.decorDetails(ctx,f,room,0)}floorLayer=layer;floorLayerKey=key;floorLayerBuilds++}}if(floorLayer&&key===floorLayerKey){g.drawImage(floorLayer,0,0);if(!island)X.drawLights(g,f,clock,clear)}else{if(!island||!N.drawIslandBase(g,f,seed,room)){X.drawFloor(g,f,room,clock,clear);X.decorDetails(g,f,room,clock)}}if(island)N.drawWater(g,f,seed,clock);else X.ambient(g,f,room,clock)}
function paintThemedDungeon(f){
 const art=globalThis.VBDungeonArt,elite=run?.route==='elite';
 const key=['theme',f,room.id,room.layout,elite,art.readyKey()].join(':');
 if(key!==floorLayerKey||!floorLayer){
  const layer=document.createElement('canvas');layer.width=W;layer.height=H;
  const ctx=layer.getContext('2d');
  if(ctx){ctx.imageSmoothingEnabled=false;art.paint(ctx,f,room,elite);floorLayer=layer;floorLayerKey=key;floorLayerBuilds++}
 }
 if(floorLayer&&floorLayerKey===key)g.drawImage(floorLayer,0,0);
 else art.paint(g,f,room,elite);
 art.ambient(g,f,clock,elite,save.options.particles*(save.options.quality==='low'?.55:save.options.quality==='high'?1.25:1)/100);
}
function drawTwinCrypt(){
 g.save();g.strokeStyle='#786679';g.lineWidth=2;g.strokeRect(26,113,308,281);
 for(const [i,x,y] of [[0,41,131],[1,319,131],[2,42,368],[3,319,368],[4,62,132],[5,298,132]]){
  rect(x-4,y-8,8,10,'#b9996b');rect(x-2,y-13,4,5,'#f1ba6a');
  rect(x-1,y-12-Math.floor((clock*5+i)%2),2,3,'#fff0aa');
 }
 for(const [x,y] of [[42,183],[48,294],[307,165],[301,324],[105,123],[251,123]]){
  rect(x,y,14,9,'#a78e69');rect(x+3,y+3,8,1,'#64534b');rect(x+6,y+5,5,1,'#64534b');
  rect(x-5,y+11,4,3,'#e1af55');rect(x+11,y+12,4,3,'#bb873e');
 }
 twinProjectile('plane',false,80,126,-.35);twinProjectile('plane',false,278,126,.38);
 drawTwinFood('pizza',false,77,383);drawTwinFood('fries',false,285,381);g.restore();
}
function background(){if(room?.forest&&mode==='dungeon'){paintForest();return}if(room?.chapter&&mode==='dungeon'){ChapterRooms.ground(g,room,forestCamera,enemies.some(e=>e.chapterKind==='yannick'&&e.chapter.solar));if(floor===T.FLOOR)drawTwinCrypt();if(clear)N.drawDoors(g,exitDoors(),clock);return}if(sentinelRoom()){L.drawRuins(g,clock,run.sentinelState);return}if(camilleRoom()){C.draw(g,clock,run,floor,p);return}if(mode!=='town'){const visualFloor=run?.side?X.sideDungeons[run.side].biome:floor;paintDungeon(visualFloor);if(room?.mapArt==='twins-crypt')drawTwinCrypt();if(physicalDoors()){if(clear)N.drawDoors(g,exitDoors(),clock)}else{portal(180,124,clear&&!rescueScene);if(clear&&!rescueScene&&!modal)text('SORTIE OUVERTE',180,98,'#f1dc99',9)}return}rect(0,0,W,H,mode==='town'?'#557649':'#252f34');const isTown=mode==='town';for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){let n=noise(x,y);if(isTown){rect(x,y,16,16,n>.5?'#5c7c4c':'#567449');if(n>.64){rect(x+3,y+8,2,3,'#809356');rect(x+6,y+6,1,3,'#8b9b61')}}else{rect(x,y,16,16,floor>15&&floor<=30?(n>.5?'#41494f':'#3c454b'):(n>.5?'#4c5758':'#485253'));rect(x,y+15,16,1,'#3a4547');rect(x,y,1,16,'#3e494a');if(n>.77){rect(x+3,y+3,4,1,'#687a60');rect(x+5,y+4,2,3,'#5d7358')}}}if(isTown){for(let y=112;y<408;y+=16)for(let x=138;x<222;x+=16)stone(x,y,16,16);for(let y=206;y<242;y+=16)for(let x=76;x<320;x+=16)stone(x,y,16,16);cottage(28,139,105,70);cottage(223,139,105,70,true);portal(180,151);text('DONJON ULTIME',180,112,'#ffe0a2',9);text('FORGE DE BORIN',275,232,'#ffe0a2',10);tree(38,325);tree(318,325);tree(26,113);tree(334,113);for(let i=0;i<4;i++)tree(65+i*76,432);for(const [x,y] of [[92,226],[246,236],[124,326],[238,326]])torch(x,y);for(const o of townBlocks.slice(2)){rect(o.x,o.y,o.w,o.h,'#596f41');for(let x=o.x+4;x<o.x+o.w;x+=8){rect(x,o.y+9,3,7,'#879c58');rect(x-1,o.y+7,5,3,'#cbb77c')}}}else{rect(0,0,W,100,'#293639');for(let x=0;x<W;x+=24){stone(x,91,24,15);stone(x,402,24,17)}for(let y=108;y<402;y+=24){stone(0,y,22,24);stone(338,y,22,24)}portal(180,124,clear);if(clear)text('SORTIE OUVERTE',180,98,'#f1dc99',9);for(const o of room?.blocks||[]){rect(o.x,o.y+4,o.w+3,o.h,'#303a3d');stone(o.x,o.y-8,o.w,o.h);rect(o.x+2,o.y+o.h-9,o.w-4,4,'#454e50');rect(o.x+4,o.y-7,8,3,'#738365')}for(const [x,y] of [[38,125],[322,125],[38,385],[322,385]])torch(x,y);if(checkpoint(floor)){g.strokeStyle='#99835c';g.lineWidth=2;g.beginPath();g.arc(180,250,65,0,Math.PI*2);g.stroke();g.strokeStyle='#6b7567';g.beginPath();g.arc(180,250,55,0,Math.PI*2);g.stroke()}}rect(0,419,W,81,'#14231c50')}
function enemyArt(e){if(e.pressureOpenUntil>clock&&e.hp>0)ChapterRender.opening(g,e);if(e.chapter){ChapterRender.actor(g,e,clock,!save.options.animations);return}if(e.hp<=0)return;if(e.blop==='rouge'&&!e.summoned&&ChapterArt.draw(g,'king','base',ChapterArt.direction(Math.atan2(p.y-e.y,p.x-e.x)),0,e.x,e.y,.94)){globalThis.VBFeet.shadow(g,e.x,e.y,e.r*.9,4);return}if(e.mirror){g.save();g.filter='hue-rotate(70deg) saturate(.62)';heroArt(e);g.restore();return}if(e.jonathan){drawJonathan(e);return}if(T.isTwin(e)){drawTwin(e);return}if(e.secret==='sentinel'&&L.drawSentinel(g,e,clock))return;if(!(e.undead||e.gwer||e.expansionKind==='cinder')&&Art.drawEnemy(g,e,clock,floor))return;let x=Math.round(e.x),y=Math.round(e.y),f=e.flash>0?'#eadcc5':e.theme||null;ellipse(x,y+1,e.r+3,5,'#191a2892');if((e.undead||e.gwer||e.expansionKind==='cinder')&&monsterMotion.draw(g,e,clock)){if(e.type!=='boss'){rect(x-15,y-45,30,3,'#222630');rect(x-15,y-45,30*e.hp/e.max,3,e.elite?'#e7aa7d':'#acb8a8')}return}if(e.undead&&undeadReady){const f=U.frame(e),size=f.scale;g.save();g.translate(x,y);if(f.flip)g.scale(-1,1);if(e.flash>0)g.globalAlpha=.72;g.drawImage(undeadAtlas,f.sx,f.sy,48,48,-Math.round(size/2),-Math.round(size*45/48),size,size);g.restore();rect(x-17,y-size-3,34,4,'#282c31');rect(x-17,y-size-3,34*e.hp/e.max,4,'#a4b9a2');if(e.cast)text('!',x,y-size-8,'#ffb88d',10);return}if(e.blop&&globalThis.VBBlopArt?.draw(g,e,clock)){if(e.blop==='rouge'&&G.protection(e,enemies)<1){g.strokeStyle='#deb784';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y-1,e.r+10,9,0,0,Math.PI*2);g.stroke()}if(e.type!=='boss'){rect(x-13,y-37,26,3,'#2d3230');rect(x-13,y-37,26*e.hp/e.max,3,e.blop==='vert'?'#86bd72':B.colors[e.blop]?.color||'#ef9d9c')}return}if(e.blop&&blopReady){const row=e.blop==='vert'?0:e.type==='boss'&&e.blop==='rouge'?7:e.type==='boss'&&e.blop==='violet'?8:B.colors[e.blop].row,frame=e.cast?Math.min(3,Math.floor((1-e.cast.time/e.cast.max)*4)):Math.floor(clock*6+e.id)%4,size=e.type==='boss'?(e.blop==='rouge'?100:78):e.blop==='ambre'?56:49;g.save();if(e.flash>0)g.globalAlpha=.72;g.drawImage(e.blop==='vert'&&greenReady?greenBlop:blopAtlas,frame*64,row*64,64,64,Math.round(x-size/2),Math.round(y-size*60/64),size,size);g.restore();if(e.type!=='boss'){rect(x-13,y-37,26,3,'#2d3230');rect(x-13,y-37,26*e.hp/e.max,3,e.blop==='vert'?'#86bd72':B.colors[e.blop].color)}return}if(e.type==='slime'){let b=Math.round(Math.sin(clock*5+e.id)*2);poly([[x-12,y-2],[x-12,y-10+b],[x-6,y-19+b],[x+6,y-19+b],[x+12,y-10+b],[x+12,y-2],[x+7,y+1],[x-7,y+1]],'#394a36');poly([[x-10,y-4],[x-9,y-11+b],[x-5,y-16+b],[x+6,y-16+b],[x+10,y-9+b],[x+10,y-3]],f||'#8db66c');rect(x-6,y-13+b,7,3,'#c3d699');rect(x-5,y-7,3,4,'#354837');rect(x+4,y-7,3,4,'#354837')}else if(e.type==='wolf'){poly([[x-15,y-6],[x-20,y-19],[x-9,y-14],[x+1,y-19],[x+9,y-18],[x+13,y-25],[x+18,y-16],[x+22,y-12],[x+12,y-6],[x+9,y+1],[x+5,y+1],[x+4,y-7],[x-7,y-6],[x-8,y+1],[x-13,y+1]],'#453c3c');poly([[x-13,y-8],[x-8,y-14],[x+6,y-16],[x+12,y-20],[x+17,y-14],[x+19,y-12],[x+9,y-9],[x-5,y-7]],f||'#87929e');rect(x+11,y-15,4,2,'#f4cb83');rect(x-7,y-13,9,3,'#b3c0c6')}else if(e.type==='wisp'){let b=Math.sin(clock*4+e.id)*3;poly([[x,y-32+b],[x+11,y-22+b],[x+12,y-11+b],[x+3,y-2+b],[x-1,y-7+b],[x-11,y-2+b],[x-12,y-18+b]],'#423a55');poly([[x,y-29+b],[x+9,y-20+b],[x+8,y-10+b],[x+1,y-5+b],[x-8,y-9+b],[x-8,y-18+b]],f||'#9484b7');rect(x-6,y-20+b,12,7,'#504664');rect(x-5,y-18+b,3,2,'#bde6d9');rect(x+2,y-18+b,3,2,'#bde6d9')}else{for(const [dx,dy,w,h] of [[-17,-14,14,15],[3,-14,14,15],[-19,-39,38,28],[-28,-34,13,24],[15,-34,13,24],[-14,-54,28,19]]){rect(x+dx,y+dy,w,h,'#413845');rect(x+dx+2,y+dy+2,w-4,h-4,f||'#77798a');rect(x+dx+2,y+dy+2,w-4,3,'#aeb1b0');rect(x+dx+w-5,y+dy+6,3,h-8,'#56586a')}poly([[x-14,y-54],[x-18,y-67],[x-5,y-60],[x,y-71],[x+7,y-60],[x+18,y-67],[x+14,y-54]],'#c5a26c');rect(x-8,y-46,5,3,'#ffb87e');rect(x+3,y-46,5,3,'#ffb87e');poly([[x,y-36],[x+8,y-27],[x,y-18],[x-8,y-27]],'#f4bc77')}if(e.slow>0)ellipse(x,y+3,e.r+3,3,'#9edbda');if(e.type!=='boss'){rect(x-13,y-32,26,3,'#2d3230');rect(x-13,y-32,26*e.hp/e.max,3,'#c97e65')}}
const gearFrames=new Map();
function equippedFrame(col,row,actor){const w=actor.weaponArt,a=actor.armorArt;if(!w&&!a)return null;const key=[col,row,w?.color,w?.rank,a?.color,a?.rank].join(':');if(gearFrames.has(key))return gearFrames.get(key);const c=document.createElement('canvas');c.width=48;c.height=64;const h=c.getContext('2d');h.imageSmoothingEnabled=false;h.drawImage(atlas,col*48,row*64,48,64,0,0,48,64);const img=h.getImageData(0,0,48,64),px=img.data;const parse=k=>[1,3,5].map(i=>parseInt(B.colors[k]?.color.slice(i,i+2)||'80',16));const wc=w?parse(w.color):null,ac=a?parse(a.color):null;for(let i=0;i<px.length;i+=4){if(!px[i+3])continue;const x=i/4%48,y=Math.floor(i/4/48),r=px[i],g=px[i+1],b=px[i+2],steel=b>r+6&&b>g&&g>r,cloth=r>g*1.55&&r>b*1.2&&y>25&&y<53;const weapon=wc&&steel&&(row===2?(x<17||x>33||y<17):x<18&&y>30||x>33&&y>30);const color=weapon?wc:ac&&(cloth||steel&&!weapon)?ac:null;if(!color)continue;const bright=weapon?Math.min(.45,(w.rank||0)*.03):Math.min(.2,(a.rank||0)*.012),v=(r+g+b)/3/255;for(let j=0;j<3;j++)px[i+j]=Math.min(255,Math.round(color[j]*(.6+v*.5)+255*bright));}h.putImageData(img,0,0);if(gearFrames.size>=128)gearFrames.delete(gearFrames.keys().next().value);gearFrames.set(key,c);return c}
function heroArt(actor=p){const p=actor,role=HERO;let x=Math.round(p.x),y=Math.round(p.y);ellipse(x,y+1,12,4,'#273b31a0');if(!coop&&run?.awakenedRole===role&&clock<(run.awakenedUntil||0)){g.save();g.strokeStyle=X.ultimatePaths[role].tone;g.lineWidth=2;g.beginPath();g.ellipse(x,y,21,7,0,0,Math.PI*2);g.stroke();g.beginPath();g.ellipse(x,y-15,18,24,0,0,Math.PI*2);g.stroke();g.restore()}if(p.shield){g.strokeStyle='#afdfe5';g.lineWidth=2;g.beginPath();g.arc(x,y-15,22,0,Math.PI*2);g.stroke()}if(p.inv>0&&Math.floor(clock*15)%2===0)g.globalAlpha=.68;
if(role==='mage'){g.save();g.translate(x,y);const bob=p.moving?Math.round(Math.sin(p.walk)*2):0;poly([[-14,-3],[-8,-31+bob],[8,-31+bob],[14,-3]],'#463263');poly([[-10,-4],[-5,-29+bob],[5,-29+bob],[10,-4]],'#a88ad1');rect(-6,-43+bob,12,14,'#dbc1ae');poly([[-14,-43+bob],[0,-58+bob],[14,-43+bob]],'#735397');rect(-14,-44+bob,28,3,'#c6a9ec');rect(14,-38,3,38,'#9b7955');ellipse(15,-40,5,6,'#a8e7ff');g.restore()}else if(role==='warrior'&&(N?.drawWarrior(g,p,x,y,clock)||Art.drawNewWarrior(g,p,x,y,clock))){}else if(role==='warrior'&&atlasOK){let d=p.face,flip=d>=5,head=flip?8-d:d,action=p.attackAnim>0?'attack':p.hit>0?'hit':p.moving?'walk':'idle',row=action==='attack'?2:action==='hit'?3:action==='walk'?1:0,col=action==='attack'?(head>=3?4:0)+clamp(Math.floor((.32-p.attackAnim)/.08),0,3):action==='hit'?(p.hit>.11?0:1):head*4+(action==='walk'?Math.floor(p.walk)%4:Math.floor(clock*2)%4);g.save();g.translate(x,y);if(flip)g.scale(-1,1);const frame=equippedFrame(col,row,p);if(frame)g.drawImage(frame,-24,-61);else g.drawImage(atlas,col*48,row*64,48,64,-24,-61,48,64);if(p.weaponArt?.rank){const level=p.weaponArt.rank,side=head>=3?1:-1;g.globalAlpha=.35+Math.min(.45,level*.03);const glow=B.colors[p.weaponArt.color].color;for(let i=0;i<Math.min(5,1+Math.floor(level/3));i++){const t=clock*3+i*1.6;rect(Math.round(side*(14+Math.sin(t)*5)),Math.round(-13-Math.cos(t)*8),level>=10?2:1,level>=10?2:1,glow)}}g.restore()}else{let step=p.moving?Math.round(Math.sin(p.walk*Math.PI/2)*3):0,side=p.face===2||p.face===6,back=p.face>=3&&p.face<=5,flip=p.face>=5;g.save();g.translate(x,y);if(flip)g.scale(-1,1);let hair='#9f786c',outline='#4a251d';rect(-9,-12+step,8,12-step,outline);rect(2,-12-step,8,12+step,outline);rect(-8,-11+step,6,7,'#896054');rect(3,-11-step,6,7,'#6e463c');rect(-10,-3+step,9,4,outline);rect(2,-3-step,9,4,outline);poly([[-11,-26],[-7,-31],[7,-31],[11,-26],[9,-11],[-9,-11]],outline);poly([[-9,-25],[-6,-29],[6,-29],[9,-25],[7,-13],[-7,-13]],p.armorArt?B.colors[p.armorArt.color].color:'#526e47');rect(-5,-28,6,11,'#9aab70');rect(-9,-17,18,3,'#6e463c');rect(-1,-18,4,4,'#cea99b');rect(-13,-25,5,14,outline);rect(-12,-24,3,10,'#cea99b');rect(8,-25,5,14,outline);rect(9,-24,3,10,'#b79082');poly([[-10,-33],[-12,-41],[-7,-47],[5,-48],[11,-42],[10,-33],[5,-29],[-6,-29]],outline);poly([[-9,-34],[-9,-41],[-6,-45],[5,-46],[9,-41],[8,-34],[4,-31],[-5,-31]],back?hair:'#e2c6bb');poly([[-10,-39],[-8,-45],[-2,-49],[5,-47],[10,-43],[8,-37],[3,-41],[-2,-37],[-5,-40],[-8,-36]],hair);rect(-5,-45,6,3,'#cea99b');if(!back){rect(side?4:-5,-36,2,3,outline);if(!side)rect(4,-36,2,3,outline);rect(-2,-32,4,1,'#9f786c')}else rect(6,-35,5,7,'#896054');if(role==='archer'&&p.weaponKind!=='crossbow'){g.strokeStyle=outline;g.lineWidth=4;g.beginPath();g.arc(10,-19,12,-1.45,1.45);g.stroke();g.strokeStyle='#b79082';g.lineWidth=2;g.stroke();g.strokeStyle='#e2c6bb';g.lineWidth=1;g.beginPath();g.moveTo(12,-31);g.lineTo(p.attackAnim>0?1:12,-19);g.lineTo(12,-7);g.stroke();if(back)rect(-9,-29,5,15,'#896054')}else if(role==='warrior'&&!['dagger','axe','spear','gloves'].includes(p.weaponKind)){rect(12,-36,4,25,'#a9bed0');rect(8,-14,11,3,outline)}g.restore()}if(['dagger','axe','spear','crossbow'].includes(p.weaponKind))Art.drawWeapon(g,p,x,y);g.globalAlpha=1;Art.drawGearAura(g,p,x,y,clock)}
function drawTwinFood(food,enraged,x,y){
 const img=twinPropImages[food];
 if(img?.complete&&img.naturalWidth){g.drawImage(img,Math.round(x)-12,Math.round(y)-12,24,24);return}
 twinProjectile('burger',enraged,x,y);
}
function twinProjectile(kind,enraged,x,y,angle=0,style='',trail=false){
 const img=twinProjectiles,gold=twinPropImages['gold-plane'];
 if(!img.ready){ellipse(x,y,5,5,enraged?'#ff785f':'#e6d9bb');return}
 g.save();g.translate(Math.round(x),Math.round(y));
 if(kind==='plane'){
  g.rotate(angle);
  if(trail){
   rect(-24,0,15,1,style==='gold'?'#f7bd597e':'#c6def790');
   rect(-19,3,7,1,style==='gold'?'#ffdc8a86':'#d5e5f674');
   if(style==='gold')rect(-19-(Math.floor(clock*26)%9),-3,2,2,'#ffda83');
  }
 }
 if(style==='gold'&&gold?.complete&&gold.naturalWidth)g.drawImage(gold,-16,-16,32,32);
 else g.drawImage(img,enraged?18:0,kind==='plane'?0:18,18,18,-9,-9,18,18);
 if(style==='cargo')g.drawImage(img,0,18,18,18,-6,2,12,12);
 g.restore();
}
function drawFallenTwins(){
 for(const id of ['jole','noan']){
  const body=run?.twinFallen?.[id];if(body)twinAnimation.draw(g,id,body,clock,{fallen:true});
 }
}
function drawTwin(e){
 const x=Math.round(e.x),y=Math.round(e.y);
 ellipse(x,y+1,e.r+3,5,'#2638339c');
 if(e.rageFlash>0){g.save();g.globalAlpha=Math.min(1,e.rageFlash/.75)*.6;ellipse(x,y,25,8,'#ff4242');g.restore()}
 if(e.twinOpeningUntil>clock)ChapterRender.opening(g,e);
 if(!twinAnimation.draw(g,e.twin,e,clock))BossArt.draw(g,e.twin,{x,y,visualFace:e.visualFace});
 if(e.twinDash)drawTwinFood('burger',e.enraged,x,y-23);
 rect(x-23,y-70,46,4,'#272e31');rect(x-23,y-70,46*e.hp/e.max,4,e.enraged?'#f65e59':'#cc9e83');
 text(T.CONFIG[e.twin].name,x,y-74,'#f2dfc0',9);
}
function drawJonathan(e){
 ellipse(e.x,e.y+1,J.CONFIG.radius+4,7,'#2638339c');
 if(e.stage===2){g.strokeStyle='#e2a36e77';g.lineWidth=1;g.beginPath();g.ellipse(e.x,e.y+1,e.r+8,8,0,0,Math.PI*2);g.stroke()}
 BossArt.draw(g,'jonathan',e);
}
function telegraph(c,active=false){
 if(c.kind==='crypt-miasma'){ellipse(c.x,c.y,c.radius,c.radius*.68,'#72975445');for(let i=0;i<7;i++)ellipse(c.x+Math.cos(i*2.7)*c.radius*.73,c.y+Math.sin(i*2.7)*c.radius*.45,2+Math.sin(clock*5+i),1.5,'#b3d374a0');return}
 if(c.kind==='gel-poison'){G.paintPoison(g,c,clock);return}
 if(c.kind==='gel-rain'){
  for(const z of c.zones){
   telegraph({...z,time:c.time,max:c.max});
   const height=100*Math.max(0,c.time/c.max);
   if(height<63)G.fragment(g,c.gel,z.x,z.y-height,0,1,clock,7);
  }
  return;
 }
 if(c.kind==='gel-jump'||c.kind==='gel-pond'){
  telegraph({...c,kind:'circle'});return;
 }
 if(c.kind==='gel-wave'){
  const boss=enemies.find(e=>e.cast===c);
  if(boss?.gelMove?.id==='waves'){
   const offset=boss.gelMove.wave%2?.24:-.18;
   telegraph({...c,kind:'fan',angle:c.opening+offset,spread:4});return;
  }
  g.save();g.strokeStyle='#ffae87';g.lineWidth=2;g.setLineDash([6,4]);g.beginPath();
  g.arc(c.x,c.y,c.radius,c.opening+Math.PI/6,c.opening+Math.PI*2-Math.PI/6);g.stroke();g.restore();return;
 }
 if(c.kind==='twin-food-field'){
  if(c.delay>0){
   const progress=1-c.delay/c.flight;
   telegraph({...c,kind:'circle',time:c.delay,max:c.flight},false);
   const x=c.origin.x+(c.x-c.origin.x)*progress;
   const y=c.origin.y+(c.y-c.origin.y)*progress;
   const height=(c.origin.height||24)*(1-progress)+Math.sin(Math.PI*progress)*c.arc;
   drawTwinFood(c.food,c.enraged,x,y-height);
  }else if(c.life>0)telegraph({...c,kind:'circle'},true);
  return;
 }
 if(c.kind==='twin-pattern'){
  if(c.queued||c.waitingForPlanes||c.waitingForFood)return;
  if(c.step==='heal'){
   const boss=enemies.find(e=>e.cast===c);
   if(boss){g.save();g.strokeStyle='#a5d78c';g.lineWidth=2;g.beginPath();g.arc(boss.x,boss.y,23,0,Math.PI*2);g.stroke();g.restore()}
   return;
  }
  for(const z of c.zones){
   telegraph({...z,time:c.time,max:c.max},false);
  }
  if(c.step==='gold'&&c.origin){
   const t=1-c.time/c.max,{x,y,height}=c.origin;
   for(let i=0;i<5;i++){
    const a=clock*6+i*Math.PI*2/5;
    const radius=7+6*t;
    rect(Math.round(x+Math.cos(a)*radius),Math.round(y-height+Math.sin(a)*radius*.56),2+(t>.6),2,'#f8cb66');
   }
  }
  if(c.step==='orbit'){
   const boss=enemies.find(e=>e.cast===c);
   if(boss){
    g.save();
    g.strokeStyle='#b9def09b';g.lineWidth=1.5;g.setLineDash([6,7]);
    g.beginPath();g.ellipse(boss.x,boss.y-8,28,12,0,-c.time*5,-c.time*5+Math.PI*1.65);g.stroke();
    g.restore();
   }
  }
  return;
 }

 if(c.kind==='multi'){for(const z of c.zones||[])telegraph({...z,time:c.time,max:c.max},active);return}
 if(c.kind==='annulus'){g.save();g.fillStyle='#ed6e59';g.strokeStyle='#ffd2a0';g.globalAlpha=active?.6:.18+.28*(1-clamp(c.time/c.max,0,1));g.beginPath();g.arc(c.x,c.y,(c.outer+c.inner)/2,0,Math.PI*2);g.lineWidth=c.outer-c.inner;g.strokeStyle='#ed6e59';g.stroke();g.globalAlpha=.9;g.strokeStyle='#ffd2a0';g.lineWidth=2;for(const r of [c.inner,c.outer]){g.beginPath();g.arc(c.x,c.y,r,0,Math.PI*2);g.stroke()}g.restore();return}
 if(c.kind==='jonathan-summon'||c.kind==='jonathan-cone'){
  g.save();g.fillStyle=c.kind==='jonathan-summon'?'#9b75d1':'#ed6e59';g.strokeStyle=c.kind==='jonathan-summon'?'#d9b8ff':'#ffd2a0';g.globalAlpha=.23+.30*(1-Math.max(0,c.time/c.max));g.lineWidth=2;g.beginPath();
  if(c.kind==='jonathan-summon')g.arc(c.x,c.y,c.radius,0,Math.PI*2);else{g.moveTo(c.x,c.y);g.arc(c.x,c.y,c.radius,c.angle-c.half,c.angle+c.half);g.closePath()}g.fill();g.globalAlpha=.9;g.stroke();g.restore();return
 }if(c.kind==='twin-fan'){for(const l of c.lines)telegraph({...l,kind:'line',time:c.time,max:c.max},active);return}if(c.kind==='twin-burger'){telegraph({...c,kind:'circle'},active);const t=1-Math.max(0,c.time/c.max);twinProjectile('burger',c.enraged,c.x,c.y-(1-t)*80);return}if(c.kind==='jam'&&c.zones){for(const z of c.zones)telegraph({...z,kind:'jam',time:c.time,max:c.max},active);return}let a=active?.6:.15+.25*(1-c.time/c.max);g.save();g.globalAlpha=a;g.fillStyle='#ed6e59';g.strokeStyle='#ffd2a0';g.lineWidth=2;if(c.kind==='circle'||c.kind==='jam'||c.kind==='radial'||c.kind==='bluezone'){g.beginPath();g.arc(c.x,c.y,c.radius,0,Math.PI*2);g.fill();g.globalAlpha=active?.8:.9;g.stroke();if(c.kind==='jam'&&!active&&blopReady){const t=1-c.time/c.max;g.globalAlpha=.9;g.drawImage(blopAtlas,0,0,64,64,c.x-24,c.y-48-(1-t)*95,48,48)}}else if(c.kind==='line'){g.lineCap='round';g.lineWidth=c.width*2;g.beginPath();g.moveTo(c.x,c.y);g.lineTo(c.tx,c.ty);g.strokeStyle='#ed6e59';g.stroke();g.globalAlpha=.8;g.lineWidth=2;g.strokeStyle='#ffcca1';g.stroke()}else{let len=160;g.beginPath();g.moveTo(c.x,c.y);g.arc(c.x,c.y,len,c.angle-.16-c.spread*.25,c.angle+.16+c.spread*.25);g.closePath();g.fill();g.stroke()}g.restore()}
function drawLucine(){const x=87,y=224;ellipse(x,y+1,11,4,'#293c30');poly([[x-12,y],[x-8,y-27],[x+8,y-27],[x+12,y]],'#4a354f');poly([[x-8,y-2],[x-5,y-25],[x+5,y-25],[x+8,y-2]],'#9476ad');rect(x-6,y-36,12,12,'#4a251d');rect(x-4,y-35,8,9,'#e2c6bb');poly([[x-13,y-36],[x-7,y-42],[x,y-53],[x+9,y-38],[x+14,y-36]],'#695481');rect(x-14,y-37,28,2,'#b8a0df');rect(x+15,y-30,2,31,'#896054');ellipse(x+16,y-32,4,4,'#9bdeef');text('Lucine Béthune',x,y-57,'#e9d4ff',9)}
function drawTechnique(e){const progress=1-e.t/e.max,a=Math.atan2(e.ty-e.y,e.tx-e.x),r=e.r*(.4+.6*progress);g.save();g.strokeStyle=e.color;g.lineWidth=3;g.beginPath();if(['spear','crossbow','bow','ultimate-archer'].includes(e.style)){const count=e.style==='ultimate-archer'?7:e.style==='bow'?3:1;for(let i=0;i<count;i++){const angle=a+(i-(count-1)/2)*.24;g.moveTo(e.x,e.y-8);g.lineTo(e.x+Math.cos(angle)*r,e.y-8+Math.sin(angle)*r)}}else if(e.style==='dagger'||e.style==='axe'){for(let i=0;i<(e.style==='axe'?3:2);i++){g.moveTo(e.x+Math.cos(a-i)*r,e.y+Math.sin(a-i)*r);g.arc(e.x,e.y,r,a-i,a-i+1.6)}}else{g.arc(e.x,e.y,r,0,Math.PI*2);g.moveTo(e.x+r*.65,e.y);g.arc(e.x,e.y,r*.65,0,Math.PI*2)}g.stroke();g.fillStyle=e.color;for(let i=0;i<8;i++){const angle=i*Math.PI/4+a;g.fillRect(e.x+Math.cos(angle)*r,e.y+Math.sin(angle)*r,2,2)}g.restore()}
function enemyStatus(e){if(e.hp<=0||e.dummy)return;if(e.champion){g.save();g.strokeStyle='#e7b66b';g.lineWidth=2;g.beginPath();g.ellipse(e.x,e.y+1,e.r+5,6,0,0,Math.PI*2);g.stroke();g.restore();text('◆',e.x,e.y-55,'#f1d289',12)}const icons=[];if(e.burnUntil>clock)icons.push('#ef9964');if(e.poisonUntil>clock)icons.push('#a3d477');if(e.slow>0)icons.push('#a0d8ef');if(!icons.length)return;g.save();for(let i=0;i<icons.length;i++){const x=e.x+(i-(icons.length-1)/2)*7;rect(x-2,e.y+5,5,5,'#182520');rect(x-1,e.y+6,3,3,icons[i])}g.restore()}
function drawAttackTarget(){if(mode!=='dungeon'||clear||modal||coop?.role==='guest'||clock>=(p.attackTargetUntil||0))return;const e=enemies.find(v=>v.id===p.attackTarget&&v.hp>0);if(!e)return;g.save();g.strokeStyle='#e7d8a4';g.lineWidth=1.5;g.globalAlpha=.85;g.beginPath();g.ellipse(e.x,e.y+1,e.r+4,Math.max(4,e.r*.42),0,0,Math.PI*2);g.stroke();g.restore()}
function draw(){drawTwinSpeech();if(mode==='town'&&insideHouse){View.prepare(canvas,g,save.options.quality,true);X.drawInterior(g,clock);const near=X.indoorNear(p);[...X.indoorStations.filter(s=>s.id!=='lou'||R.unlocked(save.rescues,'lou')).map(s=>({y:s.y,fn:()=>Art.drawStation(g,s,clock,near?.id===s.id)})),{y:p.y,fn:()=>heroArt()}].sort((a,b)=>a.y-b.y).forEach(a=>a.fn());return}if(mode==='town'){const ally=coop?.role==='guest'?remoteHost:partner;S.draw(canvas,g,p,[{actor:p,role:coop?.role==='guest'?(p.role||save.role):save.role},...(ally?[{actor:ally,role:coop?.role==='guest'?ally.role:partnerRole}]:[])],heroArt,clock,run?.outdoorTraining?{dummies:enemies,paintTraining:townTrainingEffects,shake:save.options.shake&&clock<strikeShakeUntil?F.tuning.shakeAmplitude:0,rescues:save.rescues,endgame:save.endgame,options:save.options,louis:save.expansion.louisTraining,maxence:save.expansion.bossRushUnlocked}:{rescues:save.rescues,endgame:save.endgame,options:save.options,louis:save.expansion.louisTraining,maxence:save.expansion.bossRushUnlocked});return}View.prepare(canvas,g,save.options.quality,false,floor>=21&&floor<=30?'cimetery':'crypt');applyForestCamera();background();if(mode==='dungeon'){RoomThreats.ambient(g,RoomThreats.family(floor),bounds(),clock,save.options.particles*(save.options.quality==='low'?.4:.8)/100,save.options.animations);if(!clear)RoomThreats.render(g,run?.roomThreat?.active,clock,save.options.animations);}if(clemenceRoom()){const spot=clemenceSpot();EndArt.drawNpc(g,'clemence',spot.x,spot.y,clock,52);}g.save();if(save.options.shake&&clock<shakeUntil&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const gain=clock<chapterShakeUntil?chapterShakeAmplitude:clock<strikeShakeUntil?F.tuning.shakeAmplitude:2;g.translate(Math.sin(clock*115)*gain,Math.cos(clock*95)*gain*.75)}g.beginPath();if(room?.forest||room?.chapter){const b=room.forest?.bounds||room.chapter.bounds;g.rect(b.x-40,b.y-65,b.w+80,b.h+110)}else g.rect(18,room?.mapArt==='cave-v1'?35:107,324,room?.mapArt==='cave-v1'?366:294);g.clip();if(rescueScene&&rescueScene.id!=='lou')R.draw(g,{...rescueScene,age:(performance.now()-rescueScene.start)/1000},p,performance.now()/1000);if(floor===T.FLOOR)drawFallenTwins();drawHappening();if(trap)telegraph(trap);for(const e of enemies){if(e.cast)telegraph(e.cast);if(e.pending)telegraph(e.pending);if(e.chapter)ChapterRender.warning(g,e,clock)}for(const drop of pendingGroundLoot())globalThis.VBGroundLoot.draw(g,drop,clock,save.options.animations&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,lootPreview||dist(drop,p)<38);for(const h of hazards)telegraph(h,true);drawAttackTarget();let actors=[...(mode==='town'?[{y:224,fn:drawLucine}]:[]),...enemies.map(e=>({y:e.y,fn:()=>{enemyArt(e);enemyStatus(e)}})),{y:p.y,fn:()=>heroArt()},...(p.pet&&!coop?[{y:p.y+9,fn:()=>Art.drawPet(g,p,clock,X.pets[p.pet])}]:[]),...((coop?.role==='guest'?remoteHost:partner)?[{y:(coop?.role==='guest'?remoteHost:partner).y,fn:()=>{const a=coop?.role==='guest'?remoteHost:partner;heroArt(a,coop?.role==='guest'?a.role:partnerRole);text(a.hp>0?'Allié · '+Math.ceil(a.hp)+' PV':'Allié à terre',a.x,a.y-62,'#a8e8f0',9)}}]:[])];if(rescueScene?.id==='lou'){const now=performance.now()/1000,lou=R.louPath(rescueScene,p,now-rescueScene.start/1000);if(lou)actors.push({y:lou.y,fn:()=>Art.drawLou(g,lou,now)})}if(room?.forest)for(const o of globalThis.VBForestArt.props(room,forestCamera))actors.push({y:o.y,fn:()=>globalThis.VBForestArt.drawProp(g,o,p)});if(room?.chapter)for(const o of room.chapter.props)actors.push({y:o.y,fn:()=>ChapterRooms.prop(g,o,p)});actors.sort((a,b)=>a.y-b.y).forEach(a=>a.fn());drawCrownScene();drawChapterSpeech();drawWarriorOrbit();for(const s of shots){if(s.enemy){if(s.chapterFx&&ChapterRender.shot(g,s)){}else if(s.gel)G.fragment(g,s.gel,s.x,s.y,s.vx,s.vy,clock+s.gelPhase,s.r);else if(s.twinProjectile==='plane'){twinProjectile('plane',s.enraged,s.x,s.y-(s.lift||0)*clamp(((s.liftUntil||0)-clock)/.25,0,1),Math.atan2(s.vy,s.vx),s.gold?'gold':s.cargo?'cargo':'',true)}else if(s.bolt){g.save();g.translate(s.x,s.y);g.rotate(Math.atan2(s.vy,s.vx));rect(-6,-2,12,4,'#626b7a');rect(-5,-1,10,2,'#d5e0e5');rect(3,-4,4,8,'#a9b5c3');g.restore()}else{ellipse(s.x,s.y,5,5,s.color||'#d88b79');ellipse(s.x-1,s.y-1,2,2,'#fff1c8')}}else if(s.monsterOrb){const dark=s.damageType==='darkResist',v=unit(s.vx,s.vy);ellipse(s.x-v.x*5,s.y-v.y*5,6,4,dark?'#b5a2e860':'#b09c7f70');ellipse(s.x,s.y,5,4,dark?'#b59ce9':'#bca582');rect(s.x-2,s.y-2,3,2,dark?'#e1cdfb':'#f2dcc2')}else if(s.twinProjectile){twinProjectile(s.twinProjectile,false,s.x,s.y,Math.atan2(s.vy,s.vx),s.cargo?'cargo':'')}else if(s.warriorBlade){const a=Math.atan2(s.vy,s.vx);g.save();g.translate(s.x,s.y);g.rotate(a);g.strokeStyle='#b9e2ff';g.lineWidth=3;g.beginPath();g.arc(-5,0,10,-1,1);g.stroke();g.restore()}else if(s.crossbow){let v=unit(s.vx,s.vy);g.strokeStyle=s.tint||'#c9dce9';g.lineWidth=3;g.beginPath();g.moveTo(s.x-v.x*13,s.y-v.y*13);g.lineTo(s.x,s.y);g.stroke();rect(s.x-2,s.y-2,4,4,'#e9f4f9')}else if(s.arcane){ellipse(s.x,s.y,6,6,s.tint||'#7351ad');ellipse(s.x,s.y,4,4,'#c7abff');rect(s.x-1,s.y-1,2,2,'#fff1ff')}else{let v=unit(s.vx,s.vy);g.strokeStyle=s.tint||'#f9dc9a';g.lineWidth=2;g.beginPath();g.moveTo(s.x-v.x*9,s.y-v.y*9);g.lineTo(s.x,s.y);g.stroke();rect(s.x-1,s.y-1,3,3,'#f8e4ba')}}if(floor===25&&run?.gwerFallen)monsterMotion.draw(g,run.gwerFallen,Math.min(clock,run.gwerFallen.deathAt+.91),true);for(const e of effects){if(e.damageNumber&&!save.options.damage)continue;g.globalAlpha=clamp(e.t/e.max,0,1);if(e.kind==='chapter-fx'){ChapterRender.effect(g,e,!save.options.animations)}else if(e.kind==='chapter-impact'){ChapterRender.impact(g,e,save.options.quality!=='low')}else if(e.kind==='run-sprite'){globalThis.VBRunEffects?.draw(g,e,!save.options.animations||save.options.quality==='low')}else if(e.kind==='crypt-death'){if(!e.actor.gwer)monsterMotion.draw(g,e.actor,clock,true)}else if(e.kind==='gel-splash'){G.paintSplash(g,e)}else if(e.kind==='technique'){drawTechnique(e)}else if(e.kind==='blop-death'&&globalThis.VBBlopArt?.drawDeath(g,e,performance.now())){}else if(e.kind==='burst'||e.kind==='blop-death'){for(let i=0;i<Math.round(8*save.options.particles/100);i++){const a=i*Math.PI/4,k=(1-e.t/e.max)*e.r*1.6;rect(e.x+Math.cos(a)*k,e.y+Math.sin(a)*k-7,3,3,e.color)}}else if(e.kind==='beam'){g.strokeStyle=e.color;g.lineWidth=2;g.beginPath();g.moveTo(e.x,e.y-12);g.lineTo(e.tx,e.ty-12);g.stroke()}else if(e.kind==='twin-impact'){ellipse(e.x,e.y,e.r,e.r*.35,'#c27b54');drawTwinFood(e.food,e.enraged,e.x,e.y)}else if(e.kind==='jam'){ellipse(e.x,e.y,e.r,e.r*.35,e.color==='#789bfa'?'#557cb8':'#bc718b');ellipse(e.x-6,e.y-2,e.r*.6,e.r*.20,e.color==='#789bfa'?'#a1c8ed':'#edabc2');if(!globalThis.VBBlopArt?.drawFrame(g,e.color==='#789bfa'?'bleu':'violet',0,28,e.x,e.y,56)&&blopReady)g.drawImage(blopAtlas,0,e.color==='#789bfa'?5*64:0,64,64,e.x-28,e.y-18,56,22)}else if(e.kind==='text')drawFloatingText(e);else{g.strokeStyle=e.color;g.lineWidth=2;g.beginPath();if(e.kind==='slash'&&e.style==='punch'){const a=e.a,dx=Math.cos(a),dy=Math.sin(a),z=e.r*(.65+.35*(1-e.t/e.max));g.lineWidth=2;g.moveTo(e.x+dx*8,e.y+dy*8);g.lineTo(e.x+dx*z,e.y+dy*z);g.moveTo(e.x+dx*z-dy*7,e.y+dy*z+dx*7);g.lineTo(e.x+dx*(z+5),e.y+dy*(z+5));g.lineTo(e.x+dx*z+dy*7,e.y+dy*z-dx*7)}else if(e.kind==='slash'&&(e.style==='thrust'||e.style==='stab')){g.lineWidth=e.style==='thrust'?3:2;g.moveTo(e.x+Math.cos(e.a)*12,e.y+Math.sin(e.a)*12);g.lineTo(e.x+Math.cos(e.a)*e.r,e.y+Math.sin(e.a)*e.r)}else if(e.kind==='slash')g.arc(e.x,e.y,e.r,e.a-(e.style==='cleave'?1.5:.85),e.a+(e.style==='cleave'?1.5:.85));else g.arc(e.x,e.y,e.r*(1.2-e.t/e.max*.5),0,Math.PI*2);g.stroke()}g.globalAlpha=1}g.restore();for(const s of souls){const t=Math.min(1,s.age/.65),k=t*t,x=s.x+(16-s.x)*k,y=s.y+(15-s.y)*k;g.save();g.globalAlpha=1-t*.35;ellipse(x,y,5,7,'#488bc3');ellipse(x,y-1,2.5,4,'#a8e8ff');rect(Math.round(x)-1,Math.round(y)-6,2,2,'#e1faff');g.restore()}}
let attackChargeAt=null,attackChargeUsed=false;
const releaseControls=[];
function resetInput(){
 for(const release of releaseControls)release();
 attackChargeAt=null;attackChargeUsed=false;attackHeld=false;keys.clear();pendingActions.clear();
 if(p){p.running=false;p.runMotion=0}
 testMove=null;
}
const joystick=$('stick'),knob=$('knob');
let stickRect=null;
function stickMove(e){
 const r=stickRect||(stickRect=joystick.getBoundingClientRect());
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=hyp(x,y),radius=r.width*.35;
 const scale=d?Math.min(d,radius)/d:0,speed=d&&radius?clamp((d/radius-.18)/.82,0,1):0;
 knob.style.transform=`translate(${x*scale}px,${y*scale}px)`;
 stick.x=d?x/d*speed:0;stick.y=d?y/d*speed:0;
}
releaseControls.push(controls.pointer(joystick,{
 start(e){if(modal||localOpen||rescueScene)return false;stickRect=null;stickMove(e)},
 move:stickMove,
 end(){stick.x=stick.y=0;stickRect=null;knob.style.transform=''},
}));
window.addEventListener('resize',()=>{stickRect=null});
function gameKey(e){const key=typeof e.key==='string'?e.key:'';if(e.code==='KeyJ')return 'j';if(e.code==='KeyK')return 'k';return key.length===1?key.toLowerCase():key}
function gameKeyDown(e){
 const k=gameKey(e);if(cinema){if(k==='Escape'&&!e.repeat){e.preventDefault();finishScene()}return}if(localOpen){if(k==='Escape'&&!e.repeat){e.preventDefault();closeLocal()}return}if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 if(modal){
  if(k==='Escape'&&!e.repeat){
   const panel=$('modal');
   if(panel.classList.contains?.('route-panel')){e.preventDefault();closeRoutePanel()}
   else if(panel.classList.contains?.('vb-portal-panel')){e.preventDefault();closeModal()}
  }
  return;
 }
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','z','q','s','d','w','a','e','f','r','t','j','k','Escape'].includes(k))return;
 e.preventDefault();if(k==='Escape'){if(!e.repeat)pause();return}
 if(k===' '){if(!e.repeat)requestAction('dodge')}else if(k==='e'){if(!e.repeat)interact()}else if(k==='f'){if(!e.repeat)activeSkill()}else if(k==='t'){if(!e.repeat)cycleTreeTech()}else if(k==='r'){if(!e.repeat)ultimateSkill()}else if(k==='j'||k==='k'){const was=keys.has(k);keys.add(k);if(!was){attackChargeAt=clock;attackChargeUsed=false;requestBasicAttack()}}else keys.add(k);
}
function gameKeyUp(e){const k=gameKey(e);keys.delete(k);if(k==='j'||k==='k')attackChargeAt=null}
function focusGame(){if(modal)return;try{window.focus();canvas.focus({preventScroll:true})}catch{canvas.focus?.()}}
window.addEventListener('keydown',gameKeyDown,true);window.addEventListener('keyup',gameKeyUp,true);
$('cinemaCue').onclick=()=>openScenes();
$('cinemaSkip').onclick=finishScene;
$('cinemaPlay').onclick=()=>{if(cinema?.video)void playCinemaVideo(cinema.video)};
$('cinemaSound').onclick=()=>{
 if(!cinema?.video)return;
 cinema.video.muted=false;$('cinemaSound').hidden=true;void playCinemaVideo(cinema.video,false);
};
document.addEventListener('visibilitychange',()=>{
 if(!cinema?.video)return;
 if(document.hidden){cinema.resume=!cinema.video.paused;cinema.video.pause()}
 else if(cinema.resume){cinema.resume=false;void playCinemaVideo(cinema.video)}
});
$('buffButton').onclick=()=>{
 const status=$('heroEffects');status.hidden=!status.hidden;
 $('buffButton').setAttribute('aria-expanded',String(!status.hidden));
};
$('xpMeter').addEventListener('animationend',e=>e.currentTarget.classList.remove('leveled'));
$('sentinelBlessing').onclick=()=>{
 const button=$('sentinelBlessing'),info=$('sentinelBlessingInfo');
 info.textContent=L.sentinel.blessing+' · '+L.sentinel.description;
 info.hidden=!info.hidden;button.setAttribute('aria-expanded',String(!info.hidden));
};
$('stage').addEventListener('pointerdown',e=>{if(!modal&&!e.target?.closest?.('button,input,textarea,select'))focusGame()},true);
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
function bindCombatButton(id,action,end){
 const button=$(id);
 const runAction=()=>{if(button.disabled||modal||localOpen||rescueScene)return false;action()};
 releaseControls.push(controls.pointer(button,{start:runAction,end}));
 button.onclick=e=>{if(!e||e.detail===0)runAction()};
}
bindCombatButton('basicAttack',()=>{attackHeld=true;attackChargeAt=clock;attackChargeUsed=false;requestBasicAttack()},()=>{attackHeld=false;attackChargeAt=null});
// A keyboard-generated click is a tap, so it must not start holding the attack button.
$('basicAttack').onclick=e=>{if(!e||e.detail===0)requestBasicAttack()};
bindCombatButton('dodge',()=>requestAction('dodge'));
bindCombatButton('activeSkill',activeSkill);
$('buildBtn').onclick=buildPanel;$('cycleTech').onclick=cycleTreeTech;$('potionBtn').onclick=potionPanel;$('ultimateSkill').onclick=ultimateSkill;$('interact').onclick=interact;$('pause').onclick=pause;$('screenBtn').onclick=toggleGameFullscreen;$('gearBtn').onclick=()=>gearPanel();installArsenalDock();$('paragonBtn').onclick=paragon;
// Private two-player prototype. Host shares the actual simulation, not separate copies of the dungeon.
function partnerTick(dt){
 if(!partner||partner.hp<=0)return;
 const a=partner,d=performance.now()-remoteAt<1800?remoteInput:{x:0,y:0,dash:false},v=unit(d.x||0,d.y||0);
 a.inv=Math.max(0,a.inv-dt);a.hit=Math.max(0,a.hit-dt);a.attack=Math.max(0,a.attack-dt);a.attackAnim=Math.max(0,(a.attackAnim||0)-dt);a.dodge=Math.max(0,a.dodge-dt);
 a.moving=hyp(d.x||0,d.y||0)>.13;updateRunning(a,hyp(d.x||0,d.y||0),dt);
 if(d.dash&&a.dodge<=0&&(townMobility()||mode==='dungeon'&&!camilleRoom())){a.dodge=townMobility()?.65:2.1;a.dash=.22;a.dashDuration=.22;a.inv=.28;a.dx=a.moving?v.x:a.fx;a.dy=a.moving?v.y:a.fy;remoteInput.dash=false}
 if(a.dash>0){a.dash-=dt;move(a,a.dx*320*dt,a.dy*320*dt)}else if(a.moving){const pace=a.speed*dt*(a.chapterChill>clock?.78:1);move(a,v.x*pace,v.y*pace);a.fx=v.x;a.fy=v.y;a.face=(Math.round(Math.atan2(-v.x,v.y)/(Math.PI/4))+8)%8;a.walk+=dt*8}
 if(mode!=='dungeon'||clear||a.attack>0||a.dash>0||partnerRole==='archer'&&a.moving)return;
 const ranged=partnerRole==='archer',target=enemies.filter(e=>e.hp>0&&(!e.jonathan||e.active)&&dist(e,a)<(ranged?245:44+e.r)&&lineClear(a,e)).sort((x,y)=>dist(x,a)-dist(y,a))[0];if(!target)return;
 const aim=unit(target.x-a.x,target.y-a.y);a.face=(Math.round(Math.atan2(-aim.x,aim.y)/(Math.PI/4))+8)%8;a.attack=ranged?.72:.69;a.attackAnim=.32;if(!ranged&&(!a.weaponKind||a.weaponKind==='sword'))Art.startWarriorCombo(a,clock,a.attack);
 if(ranged)fire(a,target,a.damage,false,0);else{hit(target,a.damage,false,a);effects.push({kind:'slash',x:a.x,y:a.y,a:Math.atan2(aim.y,aim.x),r:38,t:.22,max:.22,color:'#a8e8f0'})}
}
const mp=$('coop'),mpStatus=$('coopStatus');
let inFlight=false;
const bridge=(()=>{let seq=0,pending=new Map();window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='vb-ultimate-response')return;const q=pending.get(e.data.id);if(q){pending.delete(e.data.id);clearTimeout(q.timer);q.resolve(e.data.result)}});return (action,code,session,data={})=>new Promise(resolve=>{if(parent===window){resolve({status:'unavailable'});return}const id=++seq,timer=setTimeout(()=>{pending.delete(id);resolve({status:'offline'})},5000);pending.set(id,{resolve,timer});parent.postMessage({type:'vb-ultimate-rpc',id,action,code,session,data},location.origin)})})();
function status(s){mpStatus.textContent=s}
function snapshot(){return {mode,floor,clock,clear,room,reward:run?.guestReward||lastCoopReward,p:{...p,role:save.role},partner,partnerRole,enemies:enemies.map(({route,...e})=>e),shots:shots.map(({hit,...s})=>s),hazards,trap,effects:effects.slice(-32).map(e=>({...e})),run:run?{...run,powers:[...run.powers]}:null,paused:modal,jonathanDialogue}}
function applyGuestRewards(reward){if(coop?.role!=='guest'||!reward||reward.id===coop.rewardIgnoreId)return;const bricks=endgameRewardsAllowed()?End.guestBricks(save.endgame,reward):[];for(const piece of bricks)notify('Brique · '+End.statues[piece.id].name,3);const delta=X.guestDelta(save.expansion,reward);if(!delta){if(bricks.length)persist();return;}const amount=delta.earned+delta.secured;save.essence=Math.min(P.CAP,save.essence+amount);if(delta.rooms>0)recordConquest(delta.rooms);for(const [k,n] of Object.entries(delta.kills||{}))X.codexAdd(save.expansion.codex,k,n);for(const n of delta.bosses){const rescued=Object.keys(R.people).find(id=>R.people[id].floor===n);if(rescued)R.complete(save,rescued);save.expansion.cleared=Math.max(save.expansion.cleared,n);save.expansion.lifetimeCleared=Math.max(save.expansion.lifetimeCleared||0,n);if(bossFloor(n)&&!save.expansion.bosses.includes(n)){save.expansion.bosses.push(n);if(n===8||n===15||n%10===0)save.blops.seals++}}persist();if(amount)notify('Coopération · +'+amount+' essences',2)}
function receive(s){
 if(s?.reward)applyGuestRewards(s.reward);if(!s?.p||!s.partner){status('En attente du chef…');return}
 if(!['town','dungeon','result'].includes(s.mode)||!Array.isArray(s.enemies)||!Array.isArray(s.shots))return;
 mode=s.mode;floor=s.floor;clock=s.clock;clear=s.clear;room=s.room;p={...s.partner,role:HERO};remoteHost={...s.p,role:HERO};for(const actor of [p,remoteHost])if(B.weapons[actor.weaponKind]?.role!==HERO){actor.weaponKind='gloves';actor.weaponEquipped=false;actor.weaponArt=null}enemies=s.enemies;shots=s.shots;hazards=s.hazards||[];trap=s.trap;effects=s.effects||[];run=s.run?{...s.run,powers:new Set(s.run.powers)}:null;if(run)preloadFloor(floor);guestPaused=!!s.paused||mode==='result';if(s.jonathanDialogue){const e=enemies.find(e=>e.jonathan);if(e&&jonathanDialogue!==s.jonathanDialogue)openJonathanDialogue(e,s.jonathanDialogue,true)}else if(jonathanDialogue)closeModal();
 if(guestPaused)status(mode==='result'?'Run terminée · quitte le groupe':'Chef : choix ou pause en cours');else status(p.hp<=0?'À terre · attends ton allié':'Coopération · étage '+floor+' · '+Math.ceil(p.hp)+' PV');
 if(mode==='result'&&!modal){showModal('Run terminée','Le chef a terminé la run. Tes essences et tes sceaux reçus pendant la run ont été conservés.',[{title:'Quitter le groupe',fn:leaveCoop}])}
}
async function leaveCoop(){const s=coop;coop=null;partner=null;remoteHost=null;lastCoopReward=null;guestPaused=false;remoteInput={x:0,y:0,dash:false};if(s)void bridge('leave',s.code,s.session);status('Solo');mp.textContent='Coopération';town()}
async function connectCoop(action,code=''){if(coop||mode!=='town')return;let session;try{session=crypto.randomUUID()}catch{status('Connexion sécurisée nécessaire');return}status('Connexion…');const res=await bridge(action,code,session,{role:save.role});if(res?.status!=='ok'){status('Salle indisponible · '+(res?.status||'connexion'));return}coop={code:res.code,session,role:res.role,rewardIgnoreId:res.role==='guest'?res.snapshot?.reward?.id:null};mp.textContent='Quitter groupe';closeModal();status(res.role==='host'?'Code : '+res.code:'Groupe rejoint');if(res.role==='guest')receive(res.snapshot)}
mp.onclick=()=>{if(coop){if(mode==='town'||coop.role==='guest')leaveCoop();else notify('Termine la run avant de quitter le groupe');return}if(mode!=='town'||modal)return;if(insideHouse){notify('Sors de la maison avant de lancer la coopération.');return}showModal('Coopération à deux','Crée une salle privée ou rejoins un autre athlète avec son code. Deux Anzalone : attaques alternées +12 % de dégâts. Reste immobile 2 s près d’un allié à terre pour le relever une fois par salle.',[{title:'Créer une salle',fn:()=>connectCoop('create')},{title:'Rejoindre une salle',fn:()=>{showModal('Rejoindre une salle','Saisis le code transmis par le chef de groupe.',[{title:'Rejoindre',fn:()=>{const code=$('coopCode').value.trim().toUpperCase();if(/^[A-F0-9]{12}$/.test(code))connectCoop('join',code);else status('Code invalide : 12 caractères hexadécimaux')}},{title:'Annuler',secondary:true,fn:closeModal}]);const input=document.createElement('input');input.id='coopCode';input.maxLength=12;input.autocapitalize='characters';input.autocomplete='off';input.placeholder='Code de la salle';input.setAttribute('aria-label','Code de la salle');input.style.cssText='width:100%;padding:12px;border:1px solid #aa9564;background:#20372e;color:#f1dfb6;font-size:16px;border-radius:6px';$('modal').insertBefore(input,$('modal').querySelector('button'));input.focus()}},{title:'Annuler',secondary:true,fn:closeModal}])};
setInterval(async()=>{if(!coop||inFlight)return;const s=coop;inFlight=true;try{let d=guestPaused?{x:0,y:0}:direction(),dash=guestDash;if(s.role==='guest')guestDash=false;const res=await bridge(s.role,s.code,s.session,s.role==='host'?snapshot():{x:clamp(d.x||0,-1,1),y:clamp(d.y||0,-1,1),dash});if(coop!==s)return;if(res?.status==='missing'){await leaveCoop();status('Salle fermée');return}if(res?.status==='ok'){if(s.role==='host'){if(res.guest){if(!partner){partnerRole=HERO;partner={...makePlayer(mode==='town'?S.allySpawn(p).x:205,mode==='town'?S.allySpawn(p).y:365),paragon:null,damage:19,crit:0,steal:0,armor:0,heal:0,haste:0,killHeal:0,bossDamage:0,reduce:0,gearSet:null,gearBonuses:{},equipmentDrop:0,armorId:null,speed:111,weaponArt:null,armorArt:null,max:115,hp:115,mastery:100,masteryMax:100,statueMastery:0,statueHeal:0,statueUltimate:0};partner.weaponEquipped=false;partner.weaponKind=partnerRole==='warrior'?'gloves':B.defaultWeapon(partnerRole);partner.skillCd=0;partner.dodgeCd=0;partner.role=partnerRole}remoteInput=res.input||{};remoteAt=performance.now();status('Code : '+s.code+' · 2/2')}else{if(partner)shots=shots.filter(v=>v.owner!=='partner');partner=null;lastCoopReward=null;status('Code : '+s.code+' · 1/2')}}else{receive(res.snapshot)}}else{if(s.role==='guest'&&dash)guestDash=true;if(res?.status!=='throttled')status('Connexion interrompue · réessai')}}finally{inFlight=false}},500);
window.addEventListener('pagehide',()=>{if(!coop&&mode==='dungeon')persist();if(coop)void bridge('leave',coop.code,coop.session)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!coop&&mode==='dungeon')persist()});
View.guard(document.body);
for(const media of [rotationMedia,touchMedia]){
 if(media?.addEventListener)media.addEventListener('change',updateOrientation);
 else media?.addListener?.(updateOrientation);
}
updateOrientation();
$('rotateSymbol').append(Menus.icon('turn'));$('rotateFull').onclick=toggleGameFullscreen;$('rotateExit').onclick=leaveValebrume;
Menus.installButton($('pause'),'Paramètres','hud-settings',()=>settingsPanel());
Menus.installButton($('statsBtn'),'Statistiques d’Anzalone','hud-stats',statsPanel);
Menus.installButton($('screenBtn'),'Plein écran','turn',toggleGameFullscreen);
window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')Audio.unlock()},true);
window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')Audio.unlock()},true);
window.addEventListener('keydown',e=>{if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)Audio.unlock()},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)Audio.suspend();else Audio.resume()});
window.addEventListener('pageshow',updateOrientation);
window.addEventListener('message',e=>{
 if(parent===window||e.source!==parent||e.origin!==location.origin||e.data?.type!=='vb-ultimate-profile-level-response'||!Number.isSafeInteger(e.data.level)||e.data.level<1||e.data.level>9999)return;
 if(e.data.level<=save.endgame.level)return;
 save.endgame.level=e.data.level;persist();
});
if(parent!==window)parent.postMessage({type:'vb-ultimate-profile-level'},location.origin);
window.addEventListener('keydown',()=>Audio.unlock(),{capture:true,once:true});
window.addEventListener('pagehide',Audio.suspend);
window.addEventListener('pageshow',Audio.resume);
let musicRoom,musicBoss,musicKey;
function musicCue(){
 if(musicRoom!==enemies){musicRoom=enemies;musicBoss=enemies.find(e=>e.type==='boss')}
 const boss=musicBoss;
 return globalThis.VBMusicCatalog.cue({mode,floor:run?.side?X.sideDungeons[run.side].biome:floor,route:run?.route,clear,
  boss:boss?.chapterKind||(boss?.jonathan?'legacyJonathan':boss?.twin?'twins':boss?.blop||boss?.secret||(boss?'boss':null)),
  solar:!!(boss?.chapter?.changeUntil||boss?.chapter?.solar),crown:run?.crownScene?.until>clock,
  success:!!run?.resultSuccess,training:!!run?.training});
}
function updateMusic(time){
 const cue=musicCue();
 if(cue!==musicKey){musicKey=cue;Audio.music(cue,time)}
 else Audio.advance(time);
}
let autoSavePending=false;
function scheduleAutosave(){
 if(autoSavePending)return;
 autoSavePending=true;
 const write=()=>{
  autoSavePending=false;
  if(mode==='dungeon'&&!run?.training&&!coop&&!document.hidden)persist(false);
 };
 if(window.requestIdleCallback)window.requestIdleCallback(write,{timeout:500});
 else window.setTimeout(write,0);
}
const manual=new URLSearchParams(location.search).get('test')==='1';let lastHUD=0,lastSave=0;function frame(t){let dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!document.hidden)updateMusic(t/1000);syncCinema();tick(dt);if(!cinema)advanceSouls(dt);draw();if(t-lastHUD>100){updateHUD();lastHUD=t}if(mode==='dungeon'&&!run?.training&&!coop&&t-lastSave>1500){lastSave=t;scheduleAutosave()}requestAnimationFrame(frame)}const previous=save.resume;if(lootPreview){openLootPreview()}else if(localDebug==='forest'){openForestPreview()}else if(localDebug==='amore'){openAmorePreview()}else if(!restoreRun(previous)){town();if(previous!=null){try{localStorage.setItem(KEY+'-invalid-resume',JSON.stringify(previous))}catch{}notify('Expédition illisible · retour au refuge, progression permanente conservée.',6)}}persist();if(isLucineLesson()&&!modal&&!run.lessonPractice)lucineLessonPanel();if(!manual)requestAnimationFrame(frame);else draw();
// Optional test harness only on ?test=1. Uses the same simulation/input methods, never grants damage or loot.
if(new URLSearchParams(location.search).get('test')==='1')window.__vb={state:()=>({mode,floor,clock,modal,clear,p:{...p},enemies:enemies.map(e=>({...e})),trap,shots:shots.filter(s=>s.enemy).map(s=>({...s})),blocks:room?.blocks||[],doors:exitDoors(),run:run?{...run,powers:[...run.powers]}:null,save:{...save},target:interactTarget,atlasOK,storageOK}),move:(x,y)=>{testMove={x,y}},step:(n=1,paint=true)=>{for(let i=0;i<n&&!modal;i++)tick(1/60);if(paint){draw();updateHUD()}},dodge,interact,free,lineClear,attack:requestBasicAttack};
})();
