/* Smoke tests: real engine with fake DOM/canvas and ephemeral localStorage. No production saves. */
const fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'..','public','valebrume','ultimate');
const files=["blops.js","progression.js","twins.js","undead.js","jonathan.js","paragon.js","saint-cyr.js","expansion.js","art.js","game.js","index.html"];
function smoke(src,html){
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);let store={},blockStorage=false;let passed=[];const check=(v,m)=>{if(!v)throw Error(m);passed.push(m)};
function boot(){
 const make=()=>({hidden:true,disabled:false,textContent:'',style:{setProperty(k,v){this[k]=v}},dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(k,v){this[k]=v},insertBefore(a,b){const i=this.children.indexOf(b);if(i<0)this.children.push(a);else this.children.splice(i,0,a)},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(){return make()},getContext(){return new Proxy({},{get:(_,k)=>k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})},clientWidth:390,clientHeight:700,width:360,height:500});
 const el=Object.fromEntries(ids.map(id=>[id,make()]));
 const document={getElementById:id=>{if(!el[id])throw Error("missing "+id);return el[id]},createElement:make,body:make(),hidden:false,addEventListener(){}};
 const localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{if(blockStorage)throw Error('Storage unavailable');store[k]=v}};const root={crypto:{randomUUID:()=>"12345678-1234-1234-1234-123456789abc"}};const window={addEventListener(){},confirm:()=>true};class Image{constructor(){this.complete=false}set src(v){}}
 class URLSearchParams{get(k){return k==='test'?'1':null}}
 const game=src.at(-1),i=game.lastIndexOf("})();");if(i<0)throw Error("engine closure missing");const instrumented=game.slice(0,i)+`window.__test={begin,loadFloor,player:()=>p,save:()=>save,run:()=>run,room:()=>room,enemies:()=>enemies,persist,hit,damage:n=>{p.inv=0;p.dash=0;dmgPlayer(n)},incoming:dmgPlayer,activeSkill,ultimateSkill,closeModal,setRole,runMods,draw,town,finish,enterHouse,louPanel,louPrice,interact,startTraining,endTraining,choosePower,buildPanel,openJonathanDialogue,interaction,roomCleared,makePlayer,gearDetail,guest:()=>{coop={role:'guest'}},guestReward:applyGuestRewards,gearPanel,creditEssence,bossThink:expansionBossThink,telegraph,cap:P.CAP,healPlayer,petPanel,codexPanel,merchantPanel,achievementPanel,hubMenu,heroHub,collectionHub,petSupport,questPanel,nightmarePanel,craftPanel,attack,shots:()=>shots,clock:()=>clock,host:(role='warrior')=>{coop={role:'host'};partnerRole=role;partner={...makePlayer(205,365),role,damage:role==='warrior'?19:15,max:100,hp:100,crit:0,steal:0,inv:0,pet:null,paragon:null}},ally:()=>partner,reviveTick,hurtPartner,coopCombo,equipmentProfile,sidePanel,alchemyPanel,potionPanel,usePotion,professionPanel,contractPanel,quote:e=>P.quote(e,save),enchant:(id,level,rng)=>P.enchant(save,id,level,false,rng),layerBuilds:()=>floorLayerBuilds,free,synergyPanel,effects:()=>effects,updateHUD,codexPanel,enemyStatus};\n`+game.slice(i);
 const script=[...src.slice(0,-1),instrumented].join("\n")+"\nreturn {api:window.__vb,test:window.__test,X:globalThis.VBExpansion,B:globalThis.VBBlops,Q:globalThis.VBParagon,Art:globalThis.VBArt,S:globalThis.VBSaintCyr,X:globalThis.VBExpansion};";
 return {...new Function("globalThis","window","document","localStorage","Image","location","setInterval","requestAnimationFrame","parent","URLSearchParams",script)(root,window,document,localStorage,Image,{search:"?test=1",origin:"https://test",reload(){}},()=>{},()=>{},window,URLSearchParams),el}
}
let a=boot();a.test.enterHouse();a.test.draw();check(a.api.state().mode==='town',"house NPC renderer");let before=JSON.stringify(a.test.save()),raw=JSON.stringify(store);a.test.startTraining(30);check(a.test.run().training&&a.test.run().ultimateCharge===100,"training starts charged");for(let i=0;i<300;i++){a.api.attack();a.api.step(1,false)}check(a.test.run().hits>0&&a.test.run().damage>0,"real projectile attacks on dummy");a.test.activeSkill();check(a.test.player().skillAt>0,"active in training");a.test.ultimateSkill();check(a.test.run().ultimateCharge===0,"ultimate in training");a.test.persist();check(JSON.stringify(store)===raw,"training never writes run snapshot");a.api.step(1600,false);check(a.api.state().mode==='town'&&a.api.state().modal,"timed training ends");check(JSON.stringify(a.test.save())===before,"training no permanent rewards");check(a.el.modal.children[0].textContent==="Bilan d’entraînement","training results visible");a.test.closeModal();
a.test.setRole('warrior');a.test.startTraining(0);a.api.move(0,-1);a.api.step(90,false);a.api.move(0,0);for(let i=0;i<120;i++){a.api.attack();a.api.step(1,false)}check(a.test.run().hits>0,"warrior training uses melee");check(Math.hypot(a.test.player().x-180,a.test.player().y-250)>=21.9,"dummy collision");a.test.endTraining();a.test.closeModal();a.test.setRole('archer');
a.test.begin();check(a.test.run().next===24,"early first power");for(const e of a.test.enemies())a.test.hit(e,1000);a.api.step(1,false);check(a.test.run().offerIds?.length===3,"three offered powers");let offers=a.test.run().offerIds.slice();let b=boot();check(JSON.stringify(b.test.run().offerIds)===JSON.stringify(offers),"offers persist after reload");const rr=b.el.modal.children.find(x=>x.dataset.action==='reroll');check(!!rr,"reroll exists");rr.onclick();check(b.test.run().rerolls===0&&b.test.run().offerIds.every(x=>!offers.includes(x)),"reroll different options");let rids=b.test.run().offerIds.slice();rr.onclick();check(JSON.stringify(rids)===JSON.stringify(b.test.run().offerIds),"old reroll button inert");const pick=b.el.modal.children.find(x=>x.dataset.action?.startsWith('power-'));let id=pick.dataset.action.slice(6);pick.onclick();let rank=b.test.run().ranks[id];pick.onclick();check(b.test.run().ranks[id]===rank,"stale choice cannot double buy");b.test.closeModal();b.test.buildPanel();check(b.el.modal.children[0].textContent.includes('Build'),"build inspector opens");b.test.closeModal();b.test.loadFloor(30);check(b.api.state().modal,"Jonathan introduction");let j=boot();check(j.api.state().modal&&!j.el['jonathan-dialogue'].hidden,"Jonathan dialogue survives reload");j.el['jonathan-continue'].onclick();check(j.test.enemies()[0].active,"Jonathan activated");let k=boot();check(k.test.enemies()[0].active,"Jonathan activation saved");k.test.closeModal();
for(let n=31;n<=60;n++){k.test.loadFloor(n);k.test.draw();if(!k.test.enemies().length)throw Error("empty "+n)}check(true,"all new floors render via real draw path in simulated canvas");
// Conquest progression is independent of essence; exercise actual combat and save paths.
store={};let v=boot();let q=v.test.save().paragonV3;
check(v.Q.earned(q)===0&&q.rooms===0,"new profile locked");
v.test.begin();v.test.hit(v.test.enemies()[0],1000);
check(v.test.save().essence>0&&q.rooms===0&&v.Q.earned(q)===0,"first kill earns essence but no Parangon");
for(const e of v.test.enemies())if(e.hp>0)v.test.hit(e,1000);v.api.step(1,false);
check(q.rooms===1&&v.Q.points(q)===1,"first actual room awards point");
v.test.roomCleared();check(q.rooms===1,"clear reward once");
v=boot();q=v.test.save().paragonV3;check(q.rooms===1&&v.Q.points(q)===1,"conquest and first point reload");
v.test.closeModal();v.test.loadFloor(2,'rest');v.el.modal.children.find(x=>x.children?.[0]?.textContent?.includes('Se reposer')).onclick();
check(q.rooms===1,"rest no conquest");
v.test.loadFloor(3,'treasure');v.el.modal.children.find(x=>x.children?.[0]?.textContent==='Ouvrir le coffre').onclick();check(q.rooms===1,"treasure no conquest");
v.test.closeModal();v.test.damage(10000);check(v.api.state().mode==='result',"death after first conquest");v.test.town();
check(v.Q.buy(q,'braise0')&&v.Q.points(q)===0,"first rune purchased on return");let bal=v.test.save().essence;v.test.save().essence=0;v.test.persist();check(q.rooms===1&&v.Q.earned(q)===1,"essence spending does not alter conquest");
let migrated=v.Q.normalize({total:33,owned:['braise0'],resets:1});check(migrated.legacyPoints===2&&migrated.rooms===0&&v.Q.points(migrated)===1&&v.Q.nextTarget(migrated)===7,"legacy points/runes preserved without invented rooms");
check(v.Q.gain(migrated,6)===0&&v.Q.gain(migrated,1)===1&&v.Q.earned(v.Q.normalize(migrated))===3,"legacy next milestone and idempotent migration");
const caps=v.Q.normalize();v.Q.gain(caps,10000);check(v.Q.earned(caps)===40,"40 point cap");
const s=v.test.save();s.expansion.cleared=30;s.essence=100;let oldq=JSON.stringify(q);check(v.X.prestige(s)&&JSON.stringify(q)===oldq,"Magicarpe keeps conquest and runes");
s.expansion.cleared=5;s.essence=5;v.test.begin(6);check(v.api.state().floor===6&&q.rooms===1,"Lou skip no conquest");v.test.finish(false);v.test.town();
v.test.guest();const receipt={id:'12345678-1234-1234-1234-123456789abc',earned:2,loot:4,secured:0,rooms:1,bosses:[]};v.test.guestReward(receipt);check(q.rooms===2,"guest conquest credited");v.test.guestReward(receipt);check(q.rooms===2,"guest duplicate ignored");v.test.guestReward({...receipt,secured:4});check(q.rooms===2,"securing loot no new conquest");
v=boot();check(v.test.save().paragonV3.rooms===2,"guest conquest survives reload");
const B=v.B,g=B.normalize(),w=B.grant(g,{kind:'bow',color:'rouge',rarity:4},()=>.5),ar=B.grant(g,{kind:'armor',color:'rouge',rarity:4},()=>.5);B.equip(g,w.id);B.equip(g,ar.id);
const stats=B.stats(g,'archer');check(w.affixes.length===2&&!!w.unique&&stats.set==='Rouge'&&stats.bossDamage>.2,"legendary affixes and set");
check(JSON.stringify(B.stats(B.normalize(g),'archer'))===JSON.stringify(stats),"affixes and set reload");
const legacy=B.normalize({gear:[{id:'b1',kind:'bow',color:'rose',rarity:4,enchant:2,cards:[]}],equipped:{bow:'b1'}});check(B.stats(legacy,'archer').damage===19&&legacy.gear[0].affixes.length===0,"legacy gear unchanged");
v.test.save().blops=g;v.test.setRole('archer');let p=v.test.player();check(p.gearSet==='Rouge'&&p.bossDamage>.2&&p.haste>=.06&&p.max>129,"equipment stats applied to engine");
v.test.gearDetail(w.id,0);check(v.el.modal.children[1].textContent.includes('Ensemble Rouge')&&v.el.modal.children[1].textContent.includes('Frappe astrale'),"gear details show unique and set");v.test.closeModal();
v.test.begin();v.test.loadFloor(35);const boss=v.test.enemies().find(e=>e.type==='boss');const hp=boss.hp;v.test.player().crit=0;v.test.hit(boss,100,false);check(Math.abs(hp-boss.hp-123)<.02,"boss trait applied to damage");

// Boss geometry, rewards and inventory regression.
store={};let w2=boot();w2.test.begin();for(const e of w2.test.enemies())if(e.hp>0)w2.test.hit(e,1000);
check(w2.api.state().clear&&w2.test.save().paragonV3.rooms===1,"last kill commits room instantly");
let saved=boot();check(saved.api.state().clear&&saved.test.save().paragonV3.rooms===1,"last kill snapshot includes conquest");
check(saved.test.run().findCount>=1&&saved.test.run().finds.length>=1,"loot recap survives reload");
saved.test.closeModal();saved.test.finish(false);check(saved.el.modal.children[1].textContent.includes('1 conquête(s)')&&saved.el.modal.children[1].textContent.includes('objet(s) trouvé(s)'),"result shows actual expedition totals");
saved.test.town();let s2=saved.test.save();s2.essence=saved.test.cap-1;saved.test.begin();check(saved.test.creditEssence(7,180,200)===1&&s2.essence===saved.test.cap,"capped essence returns actual amount");check(saved.test.creditEssence(1,180,200)===0,"full wallet awards zero to host");
const X=saved.X,patterns=[];for(const f of [35,40,45,50,55,60]){saved.test.loadFloor(f);const e=saved.test.enemies().find(e=>e.type==='boss');const list=[];for(let i=0;i<X.bossPatterns[f].length;i++){e.cast=null;e.cd=0;saved.test.bossThink(e,.01);if(!e.cast||!e.cast.label)throw Error('missing boss cast '+f);list.push(e.cast.id);saved.test.telegraph(e.cast)}patterns.push(list.join(','));}
check(new Set(patterns).size===6,"six boss-specific attack sequences through engine");
const ann={kind:'annulus',x:180,y:200,inner:46,outer:115};check(!X.zoneHits({x:180,y:200,r:9},ann)&&X.zoneHits({x:180,y:270,r:9},ann)&&!X.zoneHits({x:180,y:350,r:9},ann),"annulus safe center and outside");
saved.test.loadFloor(50);let e50=saved.test.enemies().find(e=>e.type==='boss'),p50=saved.test.player();e50.cast={...ann,time:.001,max:1};p50.x=180;p50.y=200;p50.inv=0;p50.dash=0;let h50=p50.hp;saved.test.bossThink(e50,.01);check(p50.hp===h50,"safe center does not deal damage in engine");e50.cast={...ann,time:.001,max:1};p50.x=180;p50.y=270;p50.inv=0;saved.test.bossThink(e50,.01);check(p50.hp<h50,"annulus dangerous ring deals damage");
saved.test.finish(false);saved.test.town();let gs=saved.test.save().blops;const B2=saved.B;B2.grant(gs,{kind:'sword',color:'rouge',rarity:3});const bow2=B2.grant(gs,{kind:'bow',color:'cyan',rarity:2});B2.equip(gs,bow2.id);saved.test.gearPanel();
const filters=()=>saved.el.modal.children.find(x=>x.className==='gear-filters');check(filters()?.children.length===4,"four inventory filters rendered");
filters().children[1].onclick();check(saved.el.modal.children.filter(x=>x.children?.[0]?.textContent?.includes('Épée')).length===0,"class filter excludes swords for archer");
filters().children[2].onclick();check(saved.el.modal.children[0].textContent.includes('1/'),"equipped filter selects active item");
filters().children[3].onclick();check(saved.el.modal.children[0].textContent.includes('2/'),"rare filter selects rare and above");

// Rare encounters and optional curses.
store={};let rare=boot();const xr=rare.X;let seen=new Set();for(let i=0;i<1000;i++)for(const r of xr.routeOptions(7,i*92821,{solo:true}))seen.add(r.id);check(seen.has('secret')&&seen.has('pact'),"rare routes appear in seeded offers");
check(!xr.routeOptions(7,123,{solo:false}).some(r=>['secret','pact'].includes(r.id)),"rare routes restricted to solo");
check(!xr.routeOptions(7,123,{solo:true,secretSeen:true,pactSeen:true}).some(r=>['secret','pact'].includes(r.id)),"rare route once per run");
rare.test.begin();rare.test.loadFloor(3,'pact');check(rare.api.state().clear&&rare.test.save().paragonV3.rooms===0,"pact room grants no conquest");
rare=boot();check(rare.el.modal.children[0].textContent==='Sanctuaire interdit',"unresolved pact restores");
rare.el.modal.children.find(b=>b.dataset.action==='accept-pact').onclick();check(rare.test.run().curse.remaining===3,"acceptance starts exactly three battles");let cur=rare.test.run().curse.id;
rare=boot();check(rare.test.run().curse.remaining===3&&rare.test.run().curse.id===cur,"curse state survives reload");rare.test.closeModal();
const p0=rare.test.player();rare.test.run().curse.id='frailty';p0.armor=0;p0.reduce=0;p0.hp=80;rare.test.damage(10);check(Math.abs(p0.hp-68)<.01,"frailty applies real incoming damage");
rare.test.run().curse.id='thirst';p0.hp=40;rare.test.healPlayer(10);check(Math.abs(p0.hp-47)<.01,"thirst applies real healing penalty");
rare.test.loadFloor(4,'rest');rare.el.modal.children.find(b=>b.children?.[0]?.textContent?.includes('Se reposer')).onclick();check(rare.test.run().curse.remaining===3,"noncombat room does not advance curse");
for(const floor of [6,7,9]){rare.test.closeModal();rare.test.loadFloor(floor);for(const e of rare.test.enemies())if(e.hp>0)rare.test.hit(e,10000);check(rare.api.state().clear,"cursed combat completed "+floor)}
check(rare.test.run().curse.remaining===0&&!rare.X.activeCurse(rare.test.run()),"curse expires after three battles");
check(rare.test.save().blops.gear.some(e=>e.rarity>=3),"completed curse awards epic or better");
let count=rare.test.save().blops.gear.length;rare=boot();check(rare.test.save().blops.gear.length===count,"curse reward not duplicated on reload");
rare.test.closeModal();rare.test.loadFloor(11,'secret');let se=rare.test.enemies()[0];check(se.secret==='sentinel'&&rare.test.enemies().length===1,"hidden sentinel encounter");rare.test.draw();se.cd=0;rare.test.bossThink(se,.01);check(se.cast.id==='cross',"secret boss actual attack");
const q0=rare.test.save().paragonV3.rooms;rare.test.hit(se,10000);check(rare.test.save().paragonV3.rooms===q0+1,"secret fight grants one conquest");
const relic=rare.test.save().blops.gear.find(e=>e.unique==='forgottenGuard');check(relic?.rarity===4&&rare.test.save().expansion.secrets.includes('sentinel'),"exclusive armor and discovery");
check(rare.B.itemBonus(relic).reduce===.12,"exclusive armor effect");
rare=boot();check(rare.test.save().blops.gear.filter(e=>e.unique==='forgottenGuard').length===1,"exclusive relic survives reload once");
rare.test.closeModal();rare.test.finish(false);rare.test.town();rare.test.begin();rare.test.loadFloor(11,'secret');rare.test.hit(rare.test.enemies()[0],10000);check(rare.test.save().blops.gear.filter(e=>e.unique==='forgottenGuard').length===1,"repeat secret victory cannot farm first relic");
rare.test.closeModal();rare.test.finish(false);rare.test.town();rare.test.begin();rare.test.loadFloor(17,'secret');se=rare.test.enemies()[0];check(se.secret==='oracle',"hidden oracle encounter");rare.test.draw();rare.test.hit(se,10000);check(rare.test.save().blops.gear.some(e=>e.unique==='oracleEdge'&&e.kind==='bow'&&rare.B.itemBonus(e).haste>=.12),"exclusive class weapon with cadence");
rare.test.closeModal();rare.test.finish(false);rare.test.town();rare.test.begin();rare.test.loadFloor(3,'pact');rare.el.modal.children.find(b=>b.dataset.action==='decline-pact').onclick();check(!rare.X.activeCurse(rare.test.run()),"decline pact no curse");
rare.test.loadFloor(4,'pact');check(rare.test.run().route==='combat',"second pact prevented in engine");
rare.test.loadFloor(8,'secret');check(rare.test.enemies()[0].blop==='violet',"mandatory boss cannot be replaced by secret");
const normal=rare.B.normalize();for(let i=0;i<50;i++)rare.B.grant(normal,{kind:'armor',color:'ambre',rarity:4},()=>i/50);check(normal.gear.every(e=>e.unique!=='forgottenGuard'),"exclusive relic excluded from ordinary loot");
rare.test.finish(false);rare.test.town();const protectedItem=rare.test.save().blops.gear.find(e=>e.unique==='forgottenGuard');const dust0=rare.test.save().expansion.dust;
check(!rare.X.recycle(rare.test.save(),protectedItem.id)&&rare.test.save().expansion.dust===dust0,"one-time relic cannot be recycled");
rare.test.gearDetail(protectedItem.id,0);check(rare.el.modal.children.some(b=>b.disabled&&b.children?.[0]?.textContent?.includes('protégée du recyclage')),"relic protection visible in inventory");

// Familiars, codex and merchant.
store={};let pet=boot();pet.test.petPanel();check(pet.el.modal.children.find(b=>b.dataset.action==='pet-mousse').disabled,"pet locked before first conquest");pet.test.closeModal();
pet.test.begin();for(const e of pet.test.enemies())if(e.hp>0)pet.test.hit(e,10000);check(pet.test.save().expansion.codex.rose.kills===3,"codex records actual kills");
pet.test.closeModal();pet.test.finish(false);pet.test.town();let s3=pet.test.save();
pet.test.codexPanel();let claim=pet.el.modal.children.find(b=>b.dataset.action==='codex-rose');const dust=s3.expansion.dust;claim.onclick();claim.onclick();check(s3.expansion.dust===dust+2&&s3.expansion.codex.rose.claimed===1,"codex claim once");
pet.test.closeModal();pet.test.petPanel();pet.el.modal.children.find(b=>b.dataset.action==='pet-mousse').onclick();check(s3.expansion.pets.active==='mousse'&&pet.test.player().heal===1,"first pet unlocked and equipped");pet.test.closeModal();pet.test.begin();check(pet.test.player().pet==='mousse',"pet carried into run");pet.test.draw();
for(const f of [1,2,3,4,6]){pet.test.closeModal();pet.test.loadFloor(f);for(const e of pet.test.enemies())if(e.hp>0)pet.test.hit(e,10000)}
check(s3.expansion.pets.xp.mousse===5&&pet.X.petRank(5)===2,"pet gains one experience per completed room");
check(pet.test.player().heal===1,"pet stats fixed for current run");pet=boot();check(pet.test.save().expansion.pets.xp.mousse===5&&pet.test.player().heal===1,"pet and snapshot persist");
pet.test.closeModal();pet.test.finish(false);pet.test.town();check(pet.test.player().heal===2,"next run uses upgraded pet bonus");
let ss=pet.test.save();const kills=JSON.stringify(ss.expansion.codex);pet.test.startTraining(0);pet.test.hit(pet.test.enemies()[0],10000);pet.test.endTraining();check(JSON.stringify(ss.expansion.codex)===kills&&ss.expansion.pets.xp.mousse===5,"training no codex or pet progress");pet.test.closeModal();
ss.essence=100;pet.test.begin();const rooms=ss.paragonV3.rooms;pet.test.loadFloor(7,'merchant');check(pet.api.state().clear&&ss.paragonV3.rooms===rooms&&ss.expansion.pets.xp.mousse===5,"merchant room no combat progression");let stock=pet.X.merchantStock(7,pet.test.run().seed);let gearCount=ss.blops.gear.length;
const buy=pet.el.modal.children.find(b=>b.dataset.action==='buy-weapon');buy.onclick();buy.onclick();check(ss.essence===82&&ss.blops.gear.length===gearCount+1,"merchant purchase charged exactly once");
check(ss.blops.gear.at(-1).rarity===2&&ss.blops.gear.at(-1).color===stock[1].color,"merchant delivers advertised item");
pet=boot();ss=pet.test.save();check(pet.el.modal.children[0].textContent==='Marchand itinérant'&&pet.el.modal.children.find(b=>b.dataset.action==='buy-weapon').disabled&&ss.essence===82,"merchant purchase persists");
pet.el.modal.children.find(b=>b.dataset.action==='buy-armor').onclick();check(ss.essence===64,"second distinct item purchase");
pet.el.modal.children.find(b=>b.dataset.action==='leave-merchant').onclick();check(pet.test.run().specialResolved===7,"merchant departure resolved");
pet.test.loadFloor(9,'merchant');check(pet.test.run().route==='combat',"merchant once per run");
const zz=pet.X.normalize({});pet.X.codexKill(zz.codex,{blop:'rose',summoned:true},1);pet.X.codexKill(zz.codex,{jonathanSummon:true,blop:'rose'},30);check(!Object.keys(zz.codex).length,"summoned enemies excluded from codex");
check(!pet.X.routeOptions(7,123,{solo:false}).some(r=>r.id==='merchant'),"merchant solo only");
pet.test.closeModal();pet.test.loadFloor(11,'treasure');let previousGear=pet.test.save().blops.gear.length;pet.el.modal.children.find(b=>b.children?.[0]?.textContent==='Ouvrir le coffre').onclick();let reveal=pet.el.lootReveal.children[0];
check(!pet.el.lootReveal.hidden&&reveal.className==='loot-reveal-card'&&reveal.children[1].textContent===pet.B.name(pet.test.save().blops.gear.at(-1)),"chest reveal displays actual awarded item");
check(pet.test.save().blops.gear.length===previousGear+1&&!pet.api.state().modal,"chest presentation grants once without blocking");
pet=boot();check(pet.test.save().blops.gear.length===previousGear+1&&pet.el.lootReveal.hidden,"reload keeps chest but not presentation");

// Expanded constellation, permanent achievements and support skills.
store={};let big=boot();const Q2=big.Q;check(Q2.nodes.length===81&&Q2.thresholds.length===40,"expanded constellation size");
let q2=Q2.normalize({version:4,rooms:480,legacyPoints:0,owned:['braise0','braise1','braise3','braise5'],resets:2});
check(Q2.earned(q2)===16&&Q2.stats(q2).counter&&q2.resets===2&&Q2.points(q2)===11,"existing runes and sixteen thresholds preserved");
check(!Q2.canBuy(q2,'braiseext5')&&Q2.buy(q2,'braiseext0'),"outer branch requires connection");
check(Q2.buy(q2,'foudre0')&&Q2.buy(q2,'acier0')&&Q2.buy(q2,'sang0')&&Q2.buy(q2,'astre0'),"four new paths accessible from core");
let stats2=Q2.stats(q2);check(stats2.crit===.01&&stats2.reduce===.01&&stats2.steal===.005&&stats2.haste===.01,"four new specialization stats");
check(JSON.stringify(Q2.normalize(q2))===JSON.stringify(q2),"expanded owned runes survive normalization");
big.test.save().paragonV3=q2;big.test.setRole('archer');let p2=big.test.player();check(p2.crit>=.01&&p2.reduce>=.01&&p2.steal>=.005&&p2.haste>=.01,"new specialization stats reach player");
big.test.hubMenu();check(big.el.modal.classList!==undefined&&big.el.modal.children.some(b=>b.dataset.action==='hub-hero'),"categorized hub opens");big.el.modal.children.find(b=>b.dataset.action==='hub-collection').onclick();check(big.el.modal.children.some(b=>b.children?.[0]?.textContent==='Succès permanents'),"collection menu exposes achievements");big.test.closeModal();
big.test.achievementPanel();const first=big.el.modal.children.find(b=>b.dataset.action==='achievement-first');const beforeDust=big.test.save().expansion.dust;first.onclick();first.onclick();check(big.test.save().expansion.dust===beforeDust+3&&big.test.save().expansion.achievements.includes('first'),"achievement reward exactly once");
big.test.closeModal();let bs=big.test.save();bs.expansion.cleared=30;bs.essence=100;check(big.X.prestige(bs)&&bs.expansion.lifetimeCleared===30,"prestige preserves best conquered milestone");check(big.X.claimAchievement(bs,'crypt')&&bs.expansion.achievements.includes('crypt'),"unclaimed boss achievement survives prestige");
big.test.persist();big=boot();check(big.test.save().expansion.achievements.includes('crypt')&&big.test.save().expansion.lifetimeCleared===30,"achievements and lifetime milestone persist");
big.test.closeModal();bs=big.test.save();bs.expansion.pets.active='mousse';bs.expansion.pets.xp.mousse=15;big.test.begin();p2=big.test.player();p2.hp=p2.max-20;let oldhp=p2.hp;check(big.test.petSupport(big.test.enemies())&&p2.hp>oldhp,"mousse rank 3 support heals");check(!big.test.petSupport(big.test.enemies()),"companion support cooldown");big.test.persist();big=boot();check(big.test.player().petRank===3&&big.test.player().petReadyAt>0,"pet support state survives reload");big.test.closeModal();big.test.finish(false);big.test.town();
bs=big.test.save();bs.expansion.pets.active='braise';bs.expansion.pets.xp.braise=15;big.test.begin();let target2=big.test.enemies()[0];check(big.test.petSupport([target2])&&target2.burnDamage>0&&target2.burnUntil>0,"braise applies real burn");big.test.finish(false);big.test.town();
bs=big.test.save();bs.expansion.pets.active='astre';bs.expansion.pets.xp.astre=70;big.test.begin();big.test.player().inv=0;check(big.test.petSupport(big.test.enemies())&&big.test.player().inv===.7,"astral support grants invulnerability");big.test.draw();check(big.test.player().petRank===5,"rank 5 companion state renders");

// Biome stories, quests and nightmare.
store={};let story=boot(),ss4=story.test.save();story.test.questPanel();check(story.el.modal.children[0].textContent.includes('Lou'),"first story chapter accessible");
story.el.modal.children.find(b=>b.dataset.action==='quest-accept').onclick();check(ss4.expansion.quests.active==='lou',"accept quest baseline stored");
story.test.closeModal();story.test.begin();for(let n of [1,2,3,4,6]){story.test.closeModal();story.test.loadFloor(n);for(const e of story.test.enemies())if(e.hp>0)story.test.hit(e,10000)}
check(story.X.questProgress(ss4,story.X.quests[0])===5,"quest objective through actual combat");story.test.closeModal();story.test.finish(false);story.test.town();story.test.questPanel();const claim4=story.el.modal.children.find(b=>b.dataset.action==='quest-claim'),dust4=ss4.expansion.dust;claim4.onclick();claim4.onclick();check(ss4.expansion.dust===dust4+8&&ss4.expansion.quests.done.length===1,"quest reward only once");
story.el.modal.children.find(b=>b.dataset.action==='quest-accept').onclick();check(ss4.expansion.quests.active==='borin',"next chapter opens after claim");story=boot();ss4=story.test.save();check(ss4.expansion.quests.active==='borin'&&ss4.expansion.quests.done[0]==='lou',"quest state reloads");story.test.closeModal();story.test.begin();
const rooms4=ss4.paragonV3.rooms;for(const [n,id,title] of [[3,'drink','Source de rosée'],[17,'seal','Reliquaire de la crypte'],[32,'cool','Enclume incandescente'],[47,'echo','Miroir du Néant']]){story.test.closeModal();story.test.loadFloor(n,'biome-event');check(story.el.modal.children[0].textContent===title,"unique biome encounter "+n);const btn=story.el.modal.children.find(b=>b.dataset.action==='biome-'+id);btn.onclick();check(story.test.run().specialResolved===n,"biome choice resolved "+n)}
check(ss4.paragonV3.rooms===rooms4,"biome events give no conquest");
story.test.closeModal();story.test.loadFloor(17,'biome-event');story=boot();ss4=story.test.save();check(story.el.modal.children[0].textContent==='Reliquaire de la crypte',"unresolved event reloads");story.el.modal.children.find(b=>b.dataset.action==='biome-seal').onclick();story=boot();check(story.test.run().specialResolved===17,"resolved event does not reopen");story.test.closeModal();story.test.finish(false);story.test.town();
story.test.nightmarePanel();check(story.el.modal.children.find(b=>b.dataset.action==='nightmare-start').disabled,"nightmare locked before floor 60 victory");story.test.closeModal();story.test.begin(61,null,true);check(story.api.state().mode==='town',"nightmare start guard");
ss4=story.test.save();ss4.expansion.lifetimeCleared=60;story.test.nightmarePanel();story.el.modal.children.find(b=>b.dataset.action==='nightmare-start').onclick();check(story.api.state().floor===61&&story.test.run().nightmare&&story.test.run().pending===3,"nightmare starts with three choices");
for(let i=0;i<3;i++){story.el.modal.children.find(b=>b.dataset.action?.startsWith('power-')).onclick()}check(story.test.run().pending===0&&story.test.run().powers.size>=2,"nightmare starter powers usable");
for(const n of [65,70,75]){story.test.closeModal();story.test.loadFloor(n);const e=story.test.enemies().find(e=>e.nightmarePattern);check(e&&e.hp>story.X.nightmareBosses[n].hp,"nightmare boss scaled "+n);story.test.draw();e.cd=0;story.test.bossThink(e,.01);check(e.cast?.label,"nightmare boss pattern "+n);for(const a of story.test.enemies())if(a.hp>0)story.test.hit(a,100000);check(story.test.save().expansion.nightmareCleared===n,"nightmare milestone "+n)}
check(story.test.save().blops.gear.filter(e=>e.rarity>=4).length>=3,"three nightmare legendary rewards");
story=boot();check(story.test.run().nightmare&&story.test.save().expansion.nightmareCleared===75,"nightmare run and record resume");story.test.closeModal();story.test.finish(true);story.test.town();check(story.test.save().expansion.history.at(-1).nightmare,"history identifies nightmare");

// Weapon families, mythic cooldowns and crafting mastery.
store={};let arms=boot(),ss5=arms.test.save(),B5=arms.B;
check(Object.keys(B5.weapons).length===7,"seven weapon profiles");
arms.test.setRole('warrior');ss5.expansion.dust=300;
check(!arms.X.craftItem(ss5,'axe',3,'rose')&&!arms.X.craftItem(ss5,'crossbow',1,'rose'),"craft mastery and class guards");
arms.test.craftPanel();arms.el.modal.children.find(b=>b.dataset.action==='craft-rank-1').onclick();arms.el.modal.children.find(b=>b.dataset.action==='craft-kind-spear').onclick();let craftBtn=arms.el.modal.children.find(b=>b.dataset.action==='craft-color-cyan');craftBtn.onclick();craftBtn.onclick();
check(ss5.expansion.crafted===1&&ss5.expansion.dust===288&&ss5.blops.gear.at(-1).kind==='spear'&&ss5.blops.gear.at(-1).color==='cyan',"craft menu delivers chosen weapon and color once");
arms.test.closeModal();for(let i=0;i<4;i++)arms.X.craftItem(ss5,'dagger',1,'ambre');check(ss5.expansion.crafted===5&&!!arms.X.craftItem(ss5,'axe',2,'rouge'),"rare recipe unlocked after five crafts");
ss5.expansion.crafted=15;check(arms.X.craftItem(ss5,'spear',3,'violet').rarity===3,"epic recipe unlocked after fifteen crafts");
const sword5=B5.grant(ss5.blops,{kind:'sword',color:'rose',rarity:1}),axe5=B5.grant(ss5.blops,{kind:'axe',color:'rouge',rarity:5}),spear5=ss5.blops.gear.find(e=>e.kind==='spear');
B5.equip(ss5.blops,sword5.id);B5.equip(ss5.blops,axe5.id);check(!ss5.blops.equipped.sword&&B5.activeWeapon(ss5.blops,'warrior').id===axe5.id,"one weapon per class");
check(axe5.unique==='timebreaker'&&B5.stats(ss5.blops,'warrior').skillCd===.25,"mythic weapon trait");
const mantle=B5.grant(ss5.blops,{kind:'armor',color:'rose',rarity:5});B5.equip(ss5.blops,mantle.id);check(mantle.unique==='moonMantle'&&B5.stats(ss5.blops,'warrior').dodgeCd===.2,"mythic armor trait");
arms.test.setRole('warrior');arms.test.startTraining(0);let pp5=arms.test.player(),ee5=arms.test.enemies()[0];pp5.x=ee5.x;pp5.y=ee5.y+20;pp5.crit=0;arms.test.attack();check(pp5.attack>0&&arms.test.run().damage>0,"axe uses actual attack");arms.test.draw();
arms.test.activeSkill();check(Math.abs(pp5.skillAt-arms.test.clock()-6.75)<.01,"mythic active cooldown applied");arms.api.dodge();check(Math.abs(pp5.dodge-1.68)<.01,"mythic dodge cooldown applied");
arms.test.endTraining();arms.test.closeModal();B5.equip(ss5.blops,spear5.id);arms.test.setRole('warrior');arms.test.startTraining(0);pp5=arms.test.player();ee5=arms.test.enemies()[0];pp5.x=ee5.x;pp5.y=ee5.y+65;pp5.crit=0;arms.test.attack();check(arms.test.run().damage>0&&pp5.weaponKind==='spear',"spear reaches beyond sword range");arms.test.draw();arms.test.endTraining();arms.test.closeModal();
arms.test.setRole('archer');const cross5=B5.grant(ss5.blops,{kind:'crossbow',color:'cyan',rarity:2});B5.equip(ss5.blops,cross5.id);arms.test.setRole('archer');arms.test.begin();pp5=arms.test.player();ee5=arms.test.enemies()[0];pp5.x=ee5.x;pp5.y=ee5.y+30;arms.test.room().blocks=[];arms.test.attack();check(arms.test.shots().some(s=>s.crossbow&&s.pierce>=1),"crossbow fires penetrating bolt");arms.test.draw();arms.test.persist();arms=boot();check(arms.test.player().weaponKind==='crossbow'&&arms.test.save().blops.equipped.crossbow===cross5.id&&arms.test.save().expansion.crafted===16,"weapon and mastery persist");
check(arms.B.variant('bow',()=>0)==='crossbow'&&arms.B.variant('staff',()=>0)==='staff',"class-aware variant drops");

// Duo combat and cumulative shared codex.
store={};let duo=boot();duo.test.host('warrior');duo.test.begin();let ally=duo.test.ally(),hero=duo.test.player(),enemy=duo.test.enemies()[0];hero.crit=0;ally.crit=0;
check(duo.test.coopCombo(enemy,hero,true)===1,"first duo hit marks");
check(duo.test.coopCombo(enemy,ally,true)===1.12&&duo.test.run().combos===1,"opposite role triggers combo");
check(duo.test.coopCombo(enemy,hero,true)===1,"combo per target cooldown");
check(duo.test.coopCombo(enemy,ally,false)===1,"secondary hits cannot combo");
ally.hp=44;duo.test.loadFloor(2);ally=duo.test.ally();check(ally.hp===44,"ally health carried between floors");
ally.inv=0;duo.test.hurtPartner(1000);check(ally.hp===0,"guest goes down");hero=duo.test.player();hero.x=ally.x;hero.y=ally.y+20;hero.moving=false;hero.hit=0;hero.dash=0;
duo.test.reviveTick(1);check(ally.hp===0&&duo.test.run().reviveProgress===1,"revival needs two seconds");hero.moving=true;duo.test.reviveTick(.1);check(duo.test.run().reviveProgress===0,"movement interrupts revival");hero.moving=false;duo.test.reviveTick(2);check(ally.hp===35&&duo.test.run().guestRevived,"revival returns 35 percent health");
ally.inv=0;duo.test.hurtPartner(1000);duo.test.reviveTick(3);check(ally.hp===0,"revival limited once per room");duo.test.loadFloor(3);ally=duo.test.ally();check(ally.hp===35&&!duo.test.run().guestRevived,"next room permits recovery");
hero=duo.test.player();hero.x=ally.x;hero.y=ally.y+20;duo.test.damage(10000);check(hero.hp===Math.ceil(hero.max*.3)&&duo.test.run().hostRescued,"nearby ally rescues host once");
duo.test.hit(duo.test.enemies()[0],10000);check(Object.values(duo.test.run().guestReward.kills||{}).reduce((a,b)=>a+b,0)===1,"host records shared real kill");
duo.test.damage(10000);check(duo.api.state().mode==='result',"second fatal hit ends run");
store={};duo=boot();duo.test.guest();const receipt6={id:'12345678-1234-1234-1234-123456789abc',earned:1,loot:0,secured:0,rooms:0,bosses:[],kills:{rose:3,invalid:10}};duo.test.guestReward(receipt6);check(duo.test.save().expansion.codex.rose.kills===3&&!duo.test.save().expansion.codex.invalid,"guest receives valid species");duo.test.guestReward(receipt6);check(duo.test.save().expansion.codex.rose.kills===3,"shared codex receipt deduplicated");duo=boot();duo.test.guest();duo.test.guestReward({...receipt6,kills:{rose:4}});check(duo.test.save().expansion.codex.rose.kills===4,"guest receipt persists and credits only delta");duo.test.guestReward({...receipt6,kills:{rose:2}});check(duo.test.save().expansion.codex.rose.kills===4,"old snapshot cannot reduce codex");

// Equipped summary and true weapon-profile comparison.
store={};let kit=boot();kit.test.setRole('warrior');const ks=kit.test.save().blops,kb=kit.B;
const oldSword=kb.grant(ks,{kind:'sword',color:'rouge',rarity:0}),newDagger=kb.grant(ks,{kind:'dagger',color:'cyan',rarity:0});kb.equip(ks,oldSword.id);
const orig=kit.test.equipmentProfile(ks);check(Math.abs(orig.dps-22/.69)<.001,"base DPS uses actual sword period");const prev=kb.normalize(ks);kb.equip(prev,newDagger.id);const proposed=kit.test.equipmentProfile(prev);check(Math.abs(proposed.dps-22*.72/.43)<.001&&proposed.range===32,"base DPS reflects dagger multiplier and period");
kit.test.gearPanel();check(kit.el.modal.children.some(e=>e.className==='equipment-overview'),"active gear overview present");kit.test.gearDetail(newDagger.id,0);check(kit.el.modal.children[1].textContent.includes('DPS de base :')&&kit.el.modal.children[1].textContent.includes('Portée : 44 → 32'),"equipment comparison shows profile differences");check(ks.equipped.sword===oldSword.id&&!ks.equipped.dagger,"preview does not mutate equipped gear");

// Alchemy and three standalone themed dungeons.
store={};let side=boot();let ss7=side.test.save();side.test.sidePanel();check(side.el.modal.children.find(b=>b.dataset.action==='side-grove').disabled,"side dungeon gated before milestone");side.test.closeModal();side.test.begin(1,null,false,'grove');check(side.api.state().mode==='town',"side start guard");
ss7.expansion.lifetimeCleared=60;ss7.record=60;ss7.expansion.cleared=0;ss7.expansion.dust=150;side.test.alchemyPanel();check(side.el.modal.children.find(b=>b.dataset.action==='brew-fury').disabled,"alchemy mastery gate");
let brewBtn=side.el.modal.children.find(b=>b.dataset.action==='brew-heal');brewBtn.onclick();brewBtn.onclick();check(ss7.expansion.potions.heal===1&&ss7.expansion.dust===145&&ss7.expansion.brewed===1,"brew once through actual menu");
for(let i=0;i<4;i++)side.X.brew(ss7,'heal');check(side.X.brew(ss7,'fury'),"fury unlocked after five brews");for(let i=0;i<4;i++)side.X.brew(ss7,'heal');check(side.X.brew(ss7,'ward'),"ward unlocked after ten brews");
side.test.closeModal();side.test.sidePanel();side.el.modal.children.find(b=>b.dataset.action==='side-grove').onclick();check(side.test.run().side==='grove'&&side.api.state().floor===1,"side adventure starts");side.test.finish(true);check(side.api.state().mode==='dungeon',"early victory rejected");
let pp7=side.test.player();pp7.hp=pp7.max*.4;const stock7=ss7.expansion.potions.heal;side.test.potionPanel();const drink7=side.el.modal.children.find(b=>b.dataset.action==='drink-heal');drink7.onclick();drink7.onclick();check(ss7.expansion.potions.heal===stock7-1&&Math.abs(pp7.hp-pp7.max*.7)<.01,"healing consumes exactly one potion");check(!side.test.usePotion('fury'),"shared potion cooldown");
side=boot();ss7=side.test.save();check(ss7.expansion.potions.heal===stock7-1&&side.test.run().potionAt>0,"consumption and cooldown survive reload");side.test.closeModal();
for(const id of ['grove','crypt','rift']){if(id!=='grove')side.test.begin(1,null,false,id);for(let n=1;n<=3;n++){side.test.closeModal();check(side.api.state().floor===n&&side.test.enemies().length>0,"populated side room "+id+n);if(n===3){let boss=side.test.enemies()[0];check(boss.nightmarePattern===id,"custom side guardian "+id);side.test.draw();boss.cd=0;side.test.bossThink(boss,.01);check(boss.cast?.label,"side guardian attacks "+id)}for(const e of side.test.enemies())if(e.hp>0)side.test.hit(e,100000);while(side.test.run().pending>0){side.el.modal.children.find(b=>b.dataset.action?.startsWith('power-')).onclick()}side.el.modal.children.find(b=>b.dataset.action==='side-next').onclick()}check(side.api.state().mode==='result'&&ss7.expansion.sideWins.includes(id),"side victory "+id);side.test.town()}
check(ss7.expansion.cleared===0&&ss7.expansion.lifetimeCleared===60&&ss7.record===60,"side runs do not alter main milestones or record");check(ss7.paragonV3.rooms===9,"nine actual conquests");check(ss7.blops.gear.some(e=>e.unique==='eternity'&&e.rarity===5)&&ss7.blops.gear.some(e=>e.unique==='oathBlade')&&ss7.blops.gear.some(e=>e.unique==='rootHeart'),"three exclusive relics");
side=boot();ss7=side.test.save();check(ss7.expansion.sideWins.length===3&&ss7.expansion.history.at(-1).side==='rift',"side completion and history persist");side.test.begin(1,null,false,'grove');side.test.loadFloor(3);side.test.hit(side.test.enemies()[0],100000);check(ss7.blops.gear.filter(e=>e.unique==='rootHeart').length===1,"repeat boss cannot duplicate unique reward");
side.test.closeModal();side.test.finish(false);side.test.town();side.test.begin();let ep=side.test.enemies()[0];ep.hp=ep.max=500;side.test.player().crit=0;check(side.test.usePotion('fury'),"fury potion consumed");side.test.hit(ep,100,false);check(Math.abs(ep.hp-385)<.01,"fury buffs direct damage by fifteen percent");side.test.hit(ep,100,false,side.test.player(),false);check(Math.abs(ep.hp-285)<.01,"fury excludes indirect damage");side.test.finish(false);side.test.town();side.test.begin();check(side.test.usePotion('ward')&&side.test.player().inv>=1.2,"ward grants invulnerability");side.test.finish(false);side.test.town();side.test.startTraining(0);check(!side.test.usePotion('heal'),"training rejects potion consumption");side.test.endTraining();

// Hunting contracts and mutually exclusive profession choices.
store={};let prof=boot(),ps=prof.test.save();const PX=prof.X,PB=prof.B;
prof.test.contractPanel();check(prof.el.modal.children.find(b=>b.dataset.action==='contract-undead').disabled,"advanced contract locked");
PX.codexAdd(ps.expansion.codex,'rose',20);prof.el.modal.children.find(b=>b.dataset.action==='contract-blops').onclick();check(ps.expansion.contracts.baseline===20&&PX.contractProgress(ps.expansion,PX.contracts[0])===0,"contract excludes old kills");
check(!PX.acceptContract(ps,'undead'),"one active contract");
prof.test.closeModal();prof.test.begin();for(let i=0;i<4;i++){prof.test.closeModal();prof.test.loadFloor(1);for(const e of prof.test.enemies())if(e.hp>0)prof.test.hit(e,10000)}
check(PX.contractProgress(ps.expansion,PX.contracts[0])===12,"contract counts actual kills");prof.test.closeModal();prof.test.finish(false);prof.test.town();prof.test.contractPanel();let claim8=prof.el.modal.children.find(b=>b.dataset.action==='contract-blops'),dust8=ps.expansion.dust;claim8.onclick();claim8.onclick();check(ps.expansion.dust===dust8+10&&ps.expansion.contracts.done.includes('blops'),"contract prize granted once");
prof.test.closeModal();prof.test.professionPanel();check(prof.el.modal.children.find(b=>b.dataset.action==='profession-forge').disabled,"profession threshold");
ps.expansion.crafted=5;ps.expansion.dust=300;prof.test.professionPanel();prof.el.modal.children.find(b=>b.dataset.action==='profession-forge').onclick();prof.el.modal.children.find(b=>b.dataset.action==='spec-frugal').onclick();check(ps.expansion.professions.forge==='frugal'&&!PX.chooseProfession(ps,'forge','salvage'),"specialization permanent and exclusive");
let item8=PX.craftItem(ps,'bow',1,'rose');check(item8&&ps.expansion.dust===289,"forge discount charged");
let d8=ps.expansion.dust;check(PX.recycle(ps,item8.id)&&ps.expansion.dust===d8+6&&ps.expansion.dust<300,"craft recycle not profitable");
ps.expansion.brewed=5;check(PX.chooseProfession(ps,'alchemy','efficient')&&PX.brew(ps,'heal')&&ps.expansion.dust===d8+2,"alchemy discount charged");
ps.essence=1000;const variant8=PB.grant(ps.blops,{kind:'crossbow',color:'rose',rarity:1});for(const k of ['dagger','axe','spear','crossbow'])check(!!prof.test.quote({kind:k,enchant:0}),"enchant supported "+k);
for(let i=0;i<5;i++)check(prof.test.enchant(variant8.id,i,()=>0)?.success,"enchant operation "+i);
check(ps.expansion.enchanted===5&&PX.chooseProfession(ps,'enchant','precise'),"enchantment mastery unlocked");check(Math.abs(prof.test.quote(variant8).chance-.29)<.00001,"precision increases odds");
prof.test.persist();prof=boot();check(prof.test.save().expansion.professions.enchant==='precise'&&prof.test.save().expansion.contracts.done.includes('blops'),"contracts and professions reload");

// Alternate profession branches and economy sanity checks.
store={};let alt=boot(),as=alt.test.save();as.expansion.crafted=5;as.expansion.brewed=5;as.expansion.enchanted=5;as.expansion.dust=100;as.essence=1000;
check(alt.X.chooseProfession(as,'forge','salvage')&&alt.X.chooseProfession(as,'alchemy','quick')&&alt.X.chooseProfession(as,'enchant','cheap'),"alternate profession branches");
let aitem=alt.X.craftItem(as,'bow',1,'rose');check(alt.X.recycle(as,aitem.id)&&as.expansion.dust===95,"salvage bonus and no dust arbitrage");
const aweapon=alt.B.grant(as.blops,{kind:'crossbow',color:'rose',rarity:1});check(alt.test.quote(aweapon).cost===27&&alt.test.enchant(aweapon.id,0,()=>0).cost===27&&as.essence===973,"enchantment discount shown and charged");
check(alt.X.brew(as,'heal'),"brew with quick specialization");alt.test.begin();alt.test.player().hp=20;check(alt.test.usePotion('heal')&&Math.abs(alt.test.run().potionAt-alt.test.clock()-15)<.01,"quick specialization applies actual cooldown");
for(const r of alt.X.craftRanks){for(const choice of ['frugal','salvage']){as.expansion.professions.forge=choice;check(alt.X.craftPrice(as.expansion,r)>alt.X.recycleValue(as.expansion,{rarity:r.rank,enchant:0}),"craft recycling cannot generate dust "+r.rank+" "+choice)}}

// Biome visual rendering, rarity cues and third boss stage.
store={};let visual=boot();visual.test.begin();const VX=visual.X;for(const f of [1,17,32,47]){visual.test.loadFloor(f);const shape=JSON.stringify(visual.test.room().blocks);visual.test.draw();check(JSON.stringify(visual.test.room().blocks)===shape,"biome render preserves collision "+f)}
visual.test.loadFloor(35);let vb=visual.test.enemies().find(e=>e.type==='boss');check(VX.bossStage(vb)===1,"boss opening stage");vb.hp=vb.max*.5;vb.cast=null;vb.cd=0;visual.test.bossThink(vb,.01);check(vb.combatStage===2&&vb.cast.max===.95,"boss stage two at half health");
vb.hp=vb.max*.25;vb.phase=2;vb.cast=null;vb.cd=0;visual.test.bossThink(vb,.01);check(vb.combatStage===3&&vb.cast.id==='rupture'&&vb.cast.max===1.45,"third stage adds telegraphed rupture");visual.test.telegraph(vb.cast);
const rupture=vb.cast;check(rupture.zones.length===2&&rupture.zones[0].kind==='annulus'&&rupture.zones[1].kind==='circle',"rupture uses two actual hit geometries");
check(!VX.zoneHits({x:20,y:395,r:9},rupture),"rupture has safe outside position");check(VX.zoneHits({x:rupture.zones[1].x,y:rupture.zones[1].y,r:9},rupture),"rupture target zone is dangerous");visual.test.persist();visual=boot();vb=visual.test.enemies().find(e=>e.type==='boss');check(vb.combatStage===3&&vb.cast.id==='rupture',"boss phase and cast resume");visual.test.closeModal();visual.test.finish(false);visual.test.town();
let vs=visual.test.save(),Vb=visual.B;const weapon9=Vb.grant(vs.blops,{kind:'crossbow',color:'cyan',rarity:5}),armor9=Vb.grant(vs.blops,{kind:'armor',color:'rose',rarity:4});Vb.equip(vs.blops,weapon9.id);Vb.equip(vs.blops,armor9.id);visual.test.setRole('archer');visual.test.begin();let vp=visual.test.player();check(vp.weaponRarity===5&&vp.armorRarity===4,"actual equipment rarity reaches hero");visual.test.room().blocks=[];const target9=visual.test.enemies()[0];vp.x=target9.x;vp.y=target9.y+30;visual.test.attack();check(visual.test.shots().some(s=>s.tint===Vb.rarity[5].color),"projectile inherits rarity tint");visual.test.draw();visual.test.persist();visual=boot();check(visual.test.player().weaponRarity===5&&visual.test.player().armorRarity===4,"rarity cues survive reload");

// Difficulty audit, deterministic placements and room layer cache.
store={};let tune=boot();tune.test.begin();let vb2=tune.test.enemies();check(vb2.length===3&&vb2.every(e=>e.damage===11),"first floor solo onboarding damage");tune.test.draw();const layer=tune.test.layerBuilds();tune.test.draw();tune.test.draw();check(tune.test.layerBuilds()===layer,"static room layer reused across frames");
tune.test.loadFloor(2);tune.test.draw();check(tune.test.layerBuilds()===layer+1,"new floor invalidates layer");
tune.test.loadFloor(5);let ts=tune.test.save();ts.blops.gear=ts.blops.gear.filter(e=>e.kind!=='armor');for(const e of tune.test.enemies())if(e.hp>0)tune.test.hit(e,10000);check(ts.blops.gear.some(e=>e.kind==='armor'),"first floor five victory grants missing armor");const armorCount=ts.blops.gear.filter(e=>e.kind==='armor').length; tune.test.roomCleared();check(ts.blops.gear.filter(e=>e.kind==='armor').length===armorCount,"starter armor not duplicated");
tune.test.closeModal();tune.test.finish(false);tune.test.town();tune.test.begin(1,{id:'test',seed:42});check(tune.test.enemies().every(e=>e.damage===13),"daily challenge keeps original damage");
tune.test.finish(false);tune.test.town();tune.test.begin();
const auditRows=[];const scan=seed=>{tune.test.room().id=-1;tune.test.run().seed=seed;let rows=[];for(let n=1;n<=75;n++){tune.test.closeModal();tune.test.loadFloor(n);const es=tune.test.enemies();if(!es.length||!es.every(e=>Number.isFinite(e.hp)&&e.hp>0&&Number.isFinite(e.damage)&&tune.test.free(e.x,e.y,e.r)))throw Error("invalid spawn floor "+n+" seed "+seed);if(!es.every((e,i)=>es.slice(i+1).every(b=>Math.hypot(e.x-b.x,e.y-b.y)>=e.r+b.r)))throw Error("overlap floor "+n+" seed "+seed);if(tune.B.bossFloor(n)&&!es.some(e=>e.type==='boss'))throw Error("missing boss "+n);rows.push(es.map(e=>[e.type,e.blop||e.undead||e.expansionKind||e.name||e.twin,e.x,e.y,e.hp]))}return rows};
const sA=scan(17),sB=scan(17);check(JSON.stringify(sA)===JSON.stringify(sB),"same seed yields same 75-floor spawn placement");for(const seed of [1,99,2026])scan(seed);check(true,"375 floor loads across four seeds validate spawns and bosses");
check(sA[30].length===5&&sA[45].length===6,"gradual biome opening waves");check(sA[64].find(e=>e[0]==='boss')[4]===1750&&sA[69].find(e=>e[0]==='boss')[4]===1900&&sA[74].find(e=>e[0]==='boss')[4]===2050,"late normal guardians keep HP progression");
check(tune.X.powerSchool('ember').name==='Braise'&&tune.X.powerSchool('frost').name==='Givre'&&tune.X.powerSchool('fang').name==='Vitalité',"power categories");

// Weapon techniques, advanced ranks, fusions and entrance presentation.
store={};let tech=boot();const TX=tech.X,TB=tech.B;check(Object.keys(TB.skills).length===7,"seven active technique profiles");
for(const [id,role,cd,mult] of [['dagger','warrior',6,3.1],['axe','warrior',9,2.7],['spear','warrior',9,2.8],['crossbow','archer',10,3.3]]){
 tech.test.setRole(role);let ts=tech.test.save();const item=TB.grant(ts.blops,{kind:id,color:'rose',rarity:0});TB.equip(ts.blops,item.id);tech.test.setRole(role);tech.test.startTraining(0);
 let tp=tech.test.player(),e=tech.test.enemies()[0];tp.x=e.x;tp.y=e.y+30;tp.crit=0;tp.inv=0;const now=tech.test.clock();tech.test.activeSkill();check(Math.abs(tp.skillAt-now-cd)<.001&&Math.abs(tech.test.run().damage-tp.damage*mult)<.01,"actual weapon technique "+id);if(id==='dagger')check(tp.inv>=.55,"dagger technique brief invulnerability");tech.test.endTraining();tech.test.closeModal();
}
tech.test.begin();check(!tech.el.roomEntrance.hidden&&tech.el.roomEntrance.children[0].children[1].textContent==='Étage 1',"new room title displayed");check(!tech.api.state().modal,"entrance does not pause combat");
let tr=tech.test.run();tr.powers.add('inferno');tr.ranks.inferno=4;tr.pending=1;tr.offerIds=['inferno'];tech.test.choosePower();tech.el.modal.children.find(b=>b.dataset.action==='power-inferno').onclick();check(tr.ranks.inferno===5&&Math.abs(TX.mods(tr).damage-.42)<.00001,"fifth rank purchased and diminishing modifier");check(!TX.offers(TX.powers.filter(p=>p.id==='inferno'),tr).length,"rank five capped");
for(const [id,requires] of [['venomstorm',['venom','corrosion','chain']],['bloodstone',['fang','vessel','granite']],['frostfire',['ember','rime','shatter']]]){
 const v=TX.powers.find(p=>p.id===id);check(!TX.offers([v],{powers:new Set(requires.slice(0,2)),ranks:{}}).length,"fusion needs all ingredients "+id);check(TX.offers([v],{powers:new Set(requires),ranks:{}})[0].id===id,"fusion offered when eligible "+id);check(!TX.offers([v],{powers:new Set(requires),ranks:{[id]:1}}).length,"fusion capped "+id);
}
tech.test.persist();tech=boot();check(tech.test.run().ranks.inferno===5&&Math.abs(tech.test.runMods().damage-.42)<.00001,"rank five survives reload");tech.test.closeModal();tech.test.finish(false);tech.test.town();check(tech.el.roomEntrance.hidden,"entrance removed at return");

// Advanced build synergy, elite affixes and technique rendering.
store={};let synerg=boot(),SX=synerg.X;synerg.test.begin();let sr=synerg.test.run();
sr.powers.add('ember');sr.powers.add('inferno');sr.ranks.ember=3;sr.ranks.inferno=2;check(SX.activeSynergies(sr).length===0,"synergy locked below rank three");
sr.ranks.inferno=3;check(SX.activeSynergies(sr)[0].id==='kindle'&&Math.abs(synerg.test.runMods().damage-.36)<.00001,"kindle adds actual damage modifier");
for(const k of ['icearmor','iceveil','fang','surge']){sr.powers.add(k);sr.ranks[k]=3}
let sm=synerg.test.runMods();check(SX.activeSynergies(sr).length===3&&Math.abs(sm.armor-6)<.00001&&Math.abs(sm.reduce-.34)<.00001&&Math.abs(sm.haste-.4)<.00001&&Math.abs(sm.steal-.085)<.00001,"all three synergies affect real stats");
synerg.test.buildPanel();synerg.el.modal.children.find(b=>b.dataset.action==='build-synergies').onclick();check(synerg.el.modal.children[0].textContent==='Synergies et fusions'&&synerg.el.modal.children.length===11,"synergy panel displays three synergies and five fusions");synerg.test.closeModal();synerg.test.persist();synerg=boot();check(SX.activeSynergies(synerg.test.run()).length===3,"synergies restored from ranks");
synerg.test.closeModal();let found={};for(let seed=0;seed<100;seed++){const a=SX.eliteAffix(7,seed);if(!(a in found))found[a]=seed}check(Object.keys(found).length===3&&!SX.eliteAffix(5,99),"three elite affixes after floor five");
for(const [id,seed] of Object.entries(found)){synerg.test.run().seed=seed;synerg.test.room().id=-1;synerg.test.loadFloor(7);const normal=synerg.test.enemies().map(e=>[e.hp,e.damage,e.speed]);synerg.test.room().id=-1;synerg.test.loadFloor(7,'elite');const e=synerg.test.enemies(),a=SX.eliteAffixes[id];check(synerg.test.run().eliteAffix===id&&synerg.test.room().name.includes(a.name)&&e.length===normal.length&&e.every((v,i)=>v.hp===Math.round(normal[i][0]*1.35*a.hp)&&v.damage===Math.round(normal[i][1]*1.15*a.damage)&&Math.abs(v.speed-normal[i][2]*a.speed)<.001),"elite real scaling "+id)}
synerg.test.persist();const eliteId=synerg.test.run().eliteAffix;synerg=boot();check(synerg.test.run().eliteAffix===eliteId,"elite affix persists");synerg.test.closeModal();
for(const e of synerg.test.enemies())if(e.hp>0)synerg.test.hit(e,100000);check(synerg.test.save().blops.gear.at(-1).rarity>=2,"affixed elite guarantees rare chest");const elcount=synerg.test.save().blops.gear.length;synerg.test.roomCleared();check(synerg.test.save().blops.gear.length===elcount,"elite reward not duplicated");
synerg.test.closeModal();synerg.test.finish(false);synerg.test.town();synerg.test.setRole('warrior');const sw=synerg.B.grant(synerg.test.save().blops,{kind:'spear',color:'rose',rarity:1});synerg.B.equip(synerg.test.save().blops,sw.id);synerg.test.setRole('warrior');synerg.test.startTraining(0);let pe=synerg.test.player(),de=synerg.test.enemies()[0];pe.x=de.x;pe.y=de.y+30;synerg.test.activeSkill();check(synerg.test.effects().some(e=>e.kind==='technique'&&e.style==='spear'),"spear has distinct visual effect");synerg.test.ultimateSkill();check(synerg.test.effects().some(e=>e.kind==='technique'&&e.style==='ultimate-warrior'),"ultimate has distinct visual effect");synerg.test.draw();synerg.test.endTraining();

// Elemental affinities, truthful HUD and graphical prerequisites.
{
store={};let elem=boot(),EX=elem.X;elem.test.begin();elem.test.loadFloor(31);let ep=elem.test.player(),er=elem.test.run(),ee=elem.test.enemies().find(e=>e.expansionKind==='cinder');
check(!!ee&&EX.affinity(ee,'burn',31)===.8&&EX.affinity(ee,'frost',31)===1.2,"cinder elemental profile");
check(EX.affinity({undead:'goule'},'burn',17)===1.15&&EX.affinity({undead:'spectre'},'poison',17)===.8&&EX.affinity({blop:'rose'},'burn',1)===1,"weakness resistance and neutral profile");
check(EX.affinity({type:'boss',expansionKind:'cinder',dummy:true},'burn',31)===1&&EX.affinity({jonathan:true},'burn',30)===1,"training and historic boss unchanged");
ep.crit=0;ep.attack=100;ee.hp=ee.max=500;elem.test.hit(ee,10,false);check(ee.hp===490,"ordinary direct damage unaffected");
er.powers.add('frost');er.ranks.frost=1;elem.test.hit(ee,10,false);check(Math.abs(ee.slow-1.8)<.001,"weakness increases actual slow duration");
ee.burnDamage=10;ee.poisonDamage=10;ee.burnUntil=ee.poisonUntil=elem.test.clock()+4;ee.dotAt=elem.test.clock()+.001;const beforeHP=ee.hp;elem.api.step(1,false);check(Math.abs(ee.hp-(beforeHP-18))<.001,"burn resistance affects actual tick without changing poison");
elem.test.draw();elem.test.persist();elem=boot();ee=elem.test.enemies().find(e=>e.expansionKind==='cinder');check(ee.burnDamage===10&&ee.poisonDamage===10,"elemental status remains on resume");
elem.test.closeModal();er=elem.test.run();ep=elem.test.player();ep.shield=true;er.furyUntil=elem.test.clock()+5;er.ultimateCharge=100;elem.test.updateHUD();check(!elem.el.combatStatus.hidden&&elem.el.combatStatus.textContent.includes('Bouclier actif')&&elem.el.combatStatus.textContent.includes('Fureur 5 s'),"HUD shows live status durations");check(elem.el.ultimateSkill.style['--ready']==='100%',"ultimate readiness displays charge");
ep.dodge=1.05;elem.test.updateHUD();check(elem.el.dodge.style['--ready']==='50%',"dodge readiness reflects real timer");
er.powers.add('ember');er.ranks.ember=3;er.powers.add('inferno');er.ranks.inferno=2;elem.test.buildPanel();elem.el.modal.children.find(b=>b.dataset.action==='build-synergies').onclick();let graph=elem.el.modal.children[2].children.find(v=>v.className==='synergy-graph');check(graph.children[0].dataset.ready==='yes'&&graph.children[1].dataset.ready==='no',"graph shows partial prerequisites");check(elem.el.modal.children[2].dataset.active==='no',"inactive synergy visually distinct");elem.test.closeModal();er.ranks.inferno=3;elem.test.buildPanel();elem.el.modal.children.find(b=>b.dataset.action==='build-synergies').onclick();check(elem.el.modal.children[2].dataset.active==='yes',"graph reflects activated synergy");
elem.test.closeModal();elem.test.finish(false);elem.test.town();let es=elem.test.save();EX.codexAdd(es.expansion.codex,'goule',1);elem.test.codexPanel(1);const cb=elem.el.modal.children.find(b=>b.dataset.action==='codex-goule');check(cb.children[1].textContent.includes('Brûlure +15 % dégâts'),"discovered monster codex shows actual weakness");elem.test.updateHUD();check(elem.el.combatStatus.hidden,"combat status hidden in refuge");
}

// Personal records, unique return rewards and elite champions.
{
store={};let final=boot(),fs=final.test.save(),FX=final.X;
final.test.begin();final.test.loadFloor(17,'elite');let champ=final.test.enemies().filter(e=>e.champion);check(champ.length===1,"one champion per late solo elite");check(final.test.room().name.includes('Champion'),"champion announced in room");final.test.draw();final.test.persist();final=boot();fs=final.test.save();check(final.test.enemies().filter(e=>e.champion).length===1,"champion persists on resume");
final.test.closeModal();for(const e of final.test.enemies())if(e.hp>0)final.test.hit(e,100000);check(final.test.run().champions===1&&fs.blops.gear.at(-1).rarity>=3,"champion conquest grants epic chest");const gearCount=fs.blops.gear.length;final.test.roomCleared();check(fs.blops.gear.length===gearCount,"champion chest cannot duplicate");
final.test.closeModal();final.test.finish(false);check(final.el.modal.children.some(e=>e.className==='result-summary'&&e.dataset.outcome==='loss'),"defeat recap rendered");check(fs.expansion.records.archer.normal.depth===17&&fs.expansion.records.archer.normal.wins===0,"defeat still records cleared depth");final.test.town();
final.test.begin();final.test.loadFloor(15);for(const e of final.test.enemies())if(e.hp>0)final.test.hit(e,100000);final.test.closeModal();const dust=fs.expansion.dust;final.test.finish(true);check(fs.expansion.dust===dust+5&&fs.expansion.records.archer.normal.prizes.includes(15),"first secured milestone reward");check(final.el.modal.children.some(e=>e.className==='result-summary'&&e.dataset.outcome==='win'),"victory recap rendered");final.test.finish(true);check(fs.expansion.dust===dust+5,"duplicate finish rejected");
final=boot();fs=final.test.save();check(fs.expansion.records.archer.normal.prizes.includes(15),"milestone prize persists");check(fs.expansion.records.archer.normal.bestDepth===15,"full start timing record persisted");final.test.begin();final.test.loadFloor(15);for(const e of final.test.enemies())if(e.hp>0)final.test.hit(e,100000);final.test.closeModal();final.test.finish(true);check(fs.expansion.dust===dust+5,"repeated milestone has no extra prize");
const state=FX.normalize({});const example={start:11,deepestCleared:15,conquests:5,kills:20,seconds:10};FX.recordExpedition(state,example,15,true,'mage',true);check(state.records.mage.normal.depth===15&&state.records.mage.normal.bestSeconds===0,"shortcut cannot set full start time");check(state.records.archer.normal.runs===0,"class records independent");FX.recordExpedition(state,{...example,start:61,nightmare:true,deepestCleared:75},75,true,'mage',true);check(state.records.mage.nightmare.bestDepth===75&&state.records.mage.nightmare.prizes.includes(75),"nightmare separate record and prize");const oldDust=state.dust;FX.recordExpedition(state,{...example,challenge:{id:'today'}},15,true,'warrior',true);FX.recordExpedition(state,example,15,true,'warrior',false);check(state.dust===oldDust&&state.records.warrior.normal.runs===0,"daily and coop excluded");
FX.recordExpedition(state,{...example,side:'grove',start:1,deepestCleared:3},3,true,'warrior',true);check(state.records.warrior.grove.bestDepth===3&&state.records.warrior.normal.runs===0,"side records separated");
let preview;for(let seed=0;seed<100&&!preview;seed++)preview=FX.routeOptions(17,seed,{solo:true}).find(r=>r.id==='elite');check(preview?.desc.includes('Champion')&&preview.desc.includes('épique'),"elite preview announces champion and epic reward");
}

// Global constellation and class ultimate evolutions.
{
store={};let evo=boot(),EX=evo.X;const powerSet=(keys,ranks)=>({powers:new Set(keys),ranks:Object.fromEntries(keys.map((k,i)=>[k,ranks[i]]))});
for(const role of ['warrior','archer','mage']){const path=EX.ultimatePaths[role];check(EX.ultimateEvolution(powerSet(path.requires,[1,1,1]),role).tier===1,"base ultimate "+role);check(EX.ultimateEvolution(powerSet(path.requires,[2,2,2]),role).mult===1.15,"rank two ultimate "+role);check(EX.ultimateEvolution(powerSet(path.requires,[5,3,2]),role).mult===1.25,"rank three ultimate "+role);check(EX.ultimateEvolution(powerSet(path.requires.slice(0,1),[5]),role).tier===1,"single power cannot evolve "+role)}
evo.test.setRole('warrior');evo.test.begin();evo.test.closeModal();let r=evo.test.run(),p=evo.test.player();for(const [i,k] of EX.ultimatePaths.warrior.requires.entries()){r.powers.add(k);r.ranks[k]=[5,3,2][i]}
evo.test.buildPanel();const map=evo.el.modal.children.find(b=>b.dataset.action==='build-map');map.onclick();let vp=evo.el.modal.children.find(b=>b.className==='power-map-viewport'),board=vp.children[0].children[0];check(board.children.filter(b=>b.className==='power-map-node').length===46,"all 43 powers and three synergies mapped");check(board.children.filter(b=>b.className==='power-map-school').length===7,"seven map columns");const node=board.children.find(b=>b.dataset.power==='granite');node.onclick();check(node.dataset.active==='yes'&&evo.el.modal.children.find(b=>b.className==='power-map-detail').textContent.includes('5/5'),"map node displays actual rank");const tools=evo.el.modal.children.find(b=>b.className==='power-map-tools');const oldWidth=vp.children[0].style.width;tools.children[1].onclick();check(vp.children[0].style.width!==oldWidth,"map zoom works");tools.children[2].onclick();check(vp.children[0].style.width===oldWidth,"map recenters");evo.el.modal.children.find(b=>b.dataset.action==='map-back').onclick();check(evo.el.modal.children.some(b=>b.dataset.action==='build-map'),"map returns to build");evo.test.closeModal();
evo.test.room().blocks=[];let target=evo.test.enemies()[0];for(const e of evo.test.enemies())e.hp=e.max=10000;target.x=180;target.y=220;p.x=180;p.y=250;p.crit=0;r.ultimateCharge=100;const now=evo.test.clock(),base=evo.test.runMods().reduce||0;evo.test.ultimateSkill();check(r.ultimateCharge===0&&r.awakenedUntil===now+6&&r.awakenedRole==='warrior',"rank three activates actual six second awakening");check(Math.abs(evo.test.runMods().reduce-base-.10)<.00001,"awakening applies actual combat reduction");evo.test.updateHUD();check(evo.el.combatStatus.textContent.includes('Avatar de granit'),"awakening shown in HUD");evo.test.draw();evo.test.persist();evo=boot();r=evo.test.run();check(r.awakenedUntil===now+6&&Math.abs(evo.test.runMods().reduce-base-.10)<.00001,"awakening survives resume");check(!EX.awakenedMods(r,'warrior',now+6).reduce,"awakening expires at six seconds");check(!EX.awakenedMods(r,'mage',now).damage,"awakening class isolated");
}
// Local save resilience: reload through the real engine, without production data.
{
const key='valebrume-ultimate-roguelite-v1';
store={};let safe=boot();safe.test.begin();safe.test.save().essence=42;safe.test.persist();
const clean=store[key];check(boot().api.state().mode==='dungeon',"valid run still resumes");
for(const [name,damage] of [
['missing room blocks',s=>delete s.room.blocks],
['malformed enemy',s=>s.enemies.push(null)],
['invalid projectile hit list',s=>s.shots.push({x:1,y:2,vx:3,vy:4,ttl:1,d:2,hit:{bad:true}})],
['invalid hero position',s=>s.p.x=null],
['invalid hazards',s=>s.hazards={}],
['invalid run powers',s=>s.run.powers=[null]]
]){
store={ [key]:clean };const data=JSON.parse(clean);damage(data.resume);store[key]=JSON.stringify(data);
const recovered=boot();check(recovered.api.state().mode==='town'&&recovered.test.save().essence===42&&recovered.test.save().resume===null,"recover "+name+" without losing permanent essence");
check(JSON.stringify(JSON.parse(store[key+'-invalid-resume']))===JSON.stringify(data.resume),"keep diagnostic snapshot "+name);
}
store={};safe=boot();safe.test.begin();const persisted=store[key];blockStorage=true;safe.test.save().essence=55;safe.test.persist();check(!safe.api.state().storageOK&&store[key]===persisted,"storage failure preserves previous disk save");blockStorage=false;safe.test.persist();check(safe.api.state().storageOK&&JSON.parse(store[key]).essence===55,"storage recovers and commits pending progress");
}

// Combat feedback and skillful dodging, exercised with the real engine.
{
store={};let combat=boot();combat.test.setRole('warrior');combat.test.begin();combat.test.closeModal();
let p=combat.test.player(),r=combat.test.run();r.ultimateCharge=20;p.inv=0;const hp=p.hp,ess=combat.test.save().essence,rooms=combat.test.save().paragonV3.rooms;
combat.api.dodge();check(r.ultimateCharge===20,"empty dodge earns no ultimate charge");
combat.test.incoming(10);check(p.hp===hp&&r.ultimateCharge===28,"actual avoided hit grants eight charge");
combat.test.incoming(10);check(r.ultimateCharge===28,"only one reward per dash");
check(combat.test.effects().some(e=>e.text?.includes('ESQUIVE PARFAITE')),"perfect dodge combat feedback");
combat.test.updateHUD();check(combat.el.combatStatus.textContent.includes('Esquive parfaite'),"perfect dodge HUD feedback");
check(combat.test.save().essence===ess&&combat.test.save().paragonV3.rooms===rooms,"perfect dodge cannot grant permanent rewards");
combat.test.persist();combat=boot();p=combat.test.player();r=combat.test.run();combat.test.closeModal();combat.test.incoming(10);check(r.ultimateCharge===28,"reload during dodge cannot duplicate reward");
p.dash=0;p.inv=.1;combat.test.incoming(10);check(r.ultimateCharge===28,"generic invulnerability gives no dodge charge");
p.inv=0;p.dodge=0;r.ultimateCharge=98;combat.api.dodge();combat.test.incoming(10);check(r.ultimateCharge===100,"perfect dodge charge capped at 100");
p.dash=0;p.inv=0;p.dodge=0;combat.test.incoming(10);check(p.hp<hp,"unavoided attack still hurts");
combat.test.loadFloor(2);combat.test.closeModal();p=combat.test.player();r=combat.test.run();check(!p.perfectDodgeUntil&&!p.combatHintUntil&&!p.attackTargetUntil,"combat feedback clears at next room");
combat.test.room().blocks=[];p.x=180;p.y=365;p.inv=0;for(const e of combat.test.enemies()){e.x=180;e.y=120;e.hp=e.max=10000}
const cd=p.skillAt||0;r.ultimateCharge=100;combat.test.activeSkill();combat.test.updateHUD();check((p.skillAt||0)===cd&&combat.el.combatStatus.textContent.includes('Technique · aucune cible'),"out of range technique explains failure without cooldown");
combat.test.ultimateSkill();combat.test.updateHUD();check(r.ultimateCharge===100&&combat.el.combatStatus.textContent.includes('Ultime · aucune cible'),"out of range ultimate preserves charge and explains failure");
const target=combat.test.enemies()[0];target.x=p.x;target.y=p.y-25;p.attack=0;combat.test.attack();check(p.attackTarget===target.id&&p.attackTargetUntil>combat.test.clock(),"real basic attack selects visible target");
combat.test.draw();check(true,"target indicator renders with real combat draw");
combat.test.activeSkill();check(p.skillAt>combat.test.clock()&&!p.combatHintUntil,"valid technique consumes cooldown and clears hint");
combat.test.host();p.dash=0;p.dodge=0;p.inv=0;r.ultimateCharge=10;combat.api.dodge();combat.test.incoming(10);check(r.ultimateCharge===10,"coop combat balance unchanged");
}

{
store={};let lou=boot();Object.assign(lou.test.player(),lou.S.lou.approach);lou.test.interaction();lou.test.interact();
const descendants=node=>[node,...(node.children||[]).flatMap(descendants)],louNodes=()=>descendants(lou.el.modal),action=id=>louNodes().find(e=>e.dataset?.action===id);
check(louNodes().some(e=>e.textContent?.includes('Lou · Souffle'))&&louNodes().some(e=>e.src==='lou/portrait.webp'),"Lou interactable outside house with supplied portrait");
check(lou.el.modal.children[0].className==='npc-choices'&&lou.el.modal.children[0].hidden&&lou.el.modal.children[1].className==='npc-dialogue-scene',"cinematic dock and hidden empty choices");
check(lou.el.modal.children[1].children[0].src==='lou/portrait.webp'&&lou.el.modal.children[1].children[1].className==='npc-dialogue-copy',"portrait underneath dialogue copy");
check(louNodes().some(e=>e.className==='npc-continue'),"single exit lives in dialogue footer");
check(louNodes().some(e=>e.className==='npc-name')&&louNodes().some(e=>e.className==='npc-line'&&e.textContent.includes('Envie d’un raccourci')),"speaker and readable dialogue line separated");
check(!louNodes().some(e=>e.dataset?.action?.startsWith('lou-floor-')),"Lou starts locked");
lou.test.save().expansion.cleared=5;lou.test.save().essence=4;lou.test.louPanel();
check(action('lou-floor-6').disabled,"insufficient essence disables passage");
lou.test.begin(6);check(lou.api.state().mode==='town'&&lou.test.save().essence===4,"direct unpaid entry rejected");
lou.test.save().essence=12;lou.test.louPanel();const passage=()=>action('lou-floor-6');check(!lou.el.modal.children[0].hidden&&lou.el.modal.children[0].children.includes(passage()),"choices separated above portrait and dialogue");
passage().onclick();check(lou.test.save().essence===12&&lou.api.state().mode==='town',"confirmation does not charge");
action('lou-back').onclick();check(lou.test.save().essence===12,"cancel free");
passage().onclick();const pay=action('lou-pay');const rooms=lou.test.save().paragonV3.rooms;pay.onclick();
check(lou.api.state().floor===6&&lou.test.save().essence===7&&lou.test.run().level===1&&lou.test.run().powers.size===0&&lou.test.run().loot===0&&lou.test.save().paragonV3.rooms===rooms,"paid skip starts correct floor without artificial rewards");
pay.onclick();check(lou.test.save().essence===7,"stale pay cannot charge twice");
lou=boot();check(lou.api.state().floor===6&&lou.test.save().essence===7,"payment and expedition persist together");
store={};lou=boot();lou.test.save().expansion.cleared=5;lou.test.save().essence=10;lou.test.enterHouse();lou.test.persist();blockStorage=true;lou.test.begin(6);blockStorage=false;
check(lou.api.state().mode==='town'&&lou.test.save().essence===10&&lou.test.save().runs===0,"failed persistence cancels paid entry");
lou.test.host();lou.test.begin(6);check(lou.api.state().mode==='town'&&lou.test.save().essence===10,"coop cannot pay for shortcut");lou.test.closeModal();lou.test.gearPanel();check(!lou.el.modal.children.some(e=>e.className==='npc-dialogue-scene'),"normal menus remain normal after dialogue");
}
{
store={};const pixel=boot(),aspect=pixel.Art.louPixelAspect;
check(aspect({clientWidth:360,clientHeight:500,width:360,height:500})===1,"Lou preserves native proportions");
check(Math.abs(aspect({clientWidth:720,clientHeight:750,width:360,height:500})-.75)<1e-8,"Lou corrects stretched desktop canvas");
check(Math.abs(aspect({clientWidth:360,clientHeight:750,width:360,height:500})-1.5)<1e-8,"Lou corrects stretched mobile canvas");
check(aspect({width:0,height:0})===1,"Lou safe aspect fallback");
}
{
store={};const city=boot(),S=city.S;
const p=city.test.player();check(S.zoneAt(p)==='island'&&S.free(p.x,p.y),"single island spawn walkable");
check(!S.free(300,300)&&!S.free(1050,350)&&!S.free(1150,850),"water and isolated islets blocked");
check(!S.free(118,210)&&!S.free(1272,360),"both buildings solid");
check(!S.free(S.lou.x,S.lou.y),"Lou collision");
const seen=new Set(),queue=[[744,480]];seen.add('744,480');for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]){const a=x+dx,b=y+dy,k=a+','+b;if(!seen.has(k)&&S.free(a,b)){seen.add(k);queue.push([a,b])}}}
for(const s of S.stations){check(S.free(s.approach.x,s.approach.y)&&queue.some(([x,y])=>Math.hypot(x-s.approach.x,y-s.approach.y)<=12),"walkable route to "+s.id);check(S.stationNear(s.approach)?.id===s.id,"correct interaction "+s.id)}
const go=id=>{Object.assign(p,S.stations.find(s=>s.id===id).approach);city.test.interaction();city.test.interact()};
for(const [id,title] of [['forge','Forge de Hugo'],['lucine','Maison de Lucine'],['magicarpe','Magicarpe'],['portal','Portail du Donjon Ultime']]){go(id);check(city.el.modal.children[0].textContent.includes(title),"actual menu "+id);city.test.closeModal()}
go('lou');check(city.el.modal.children.some(e=>e.className==='npc-dialogue-scene'),"Lou cinematic dialogue next to portal");city.test.closeModal();
for(const s of S.stations){Object.assign(p,s.approach);city.test.draw();const cam=S.camera(390,700,p);check(cam.id==='island'&&Number.isFinite(cam.scale),"camera "+s.id)}
go('portal');city.el.modal.children.find(e=>e.dataset.action==='portal-start').onclick();check(city.api.state().mode==='dungeon'&&city.api.state().floor===1,"portal starts actual expedition");
}

{
 const S=boot().S,s=S.stations.find(s=>s.id==='forge'),calls=[],g={save(){},restore(){},beginPath(){},ellipse(){},fill(){},drawImage(...a){calls.push(a)}},img={complete:true,naturalWidth:558,naturalHeight:60};
 check(Array.from({length:9},(_,i)=>S.hugoFrame(i*.2)).every((n,i)=>n===i),"Hugo uses all nine original frames in order");
 check(S.hugoFrame(1.8)===0&&S.hugoFrame(3.6)===0,"Hugo original animation loops every 1.8 seconds");
 check(S.hugoFrame(1,true)===0&&S.hugoFrame(NaN)===0,"Hugo reduced motion and invalid clock fallback");
 check(S.drawHugoIdle(g,img,s,0)&&S.drawHugoIdle(g,img,s,1),"Hugo animated asset drawn by actual renderer helper");
 check(calls[0][1]===0&&calls[1][1]===310&&calls[0].slice(5).join(',')===calls[1].slice(5).join(','),"Hugo frame selection preserves fixed anchor");
 check(!S.drawHugoIdle(g,{complete:false},s,0)&&!S.drawHugoIdle(g,{...img,naturalWidth:42},s,0),"Hugo static fallback for missing or invalid animation");
}
{
 const S=boot().S,calls=[],g={save(){},restore(){},drawImage(...a){calls.push(a)}},img={complete:true,naturalWidth:71,naturalHeight:95};
 check(S.drawLucineHouse(g,img)&&calls[0].slice(1).join(',')==='47,130,142,190'&&g.imageSmoothingEnabled===false,"Lucine original building uses exact double-scale pixel rendering");
 check(!S.drawLucineHouse(g,{complete:false})&&!S.drawLucineHouse(g,{...img,naturalWidth:70}),"Lucine fallback for unavailable building art");
 const s=S.stations.find(s=>s.id==='lucine');check(!S.free(118,210)&&!S.free(76,315)&&S.free(s.approach.x,s.approach.y)&&S.stationNear(s.approach)?.id==='lucine',"Lucine building collision and accessible left doorway");
}
{
store={};const v=boot(),A=v.Art,S=v.S;const actor={face:6,weaponKind:'sword'},duration=.69;
check(A.startWarriorCombo(actor,0,duration)===0&&A.warriorComboFrame(actor,.35)===2,"Anzalone first forehand contact");
check(A.startWarriorCombo(actor,.69,duration)===1&&A.warriorComboFrame(actor,.9)===5,"Anzalone backhand without idle reset");
check(A.startWarriorCombo(actor,1.38,duration)===2,"Anzalone third strike spins");
check([7,8,9,10,11].every((f,i)=>A.warriorComboFrame(actor,1.38+.86*duration*(i+.1)/5)===f),"all spin poses including back and opposite side");
check(A.warriorComboFrame(actor,2.0)===null&&A.startWarriorCombo(actor,3,duration)===0,"combo returns to idle and resets after interruption");
const calls=[],g={save(){},restore(){},translate(){},scale(){},drawImage(...a){calls.push(a)}};
const combo={complete:true,naturalWidth:360,naturalHeight:270},idle={complete:true,naturalWidth:476,naturalHeight:408};
A.drawNewWarrior(g,actor,100,200,3.35,idle,combo,false);A.drawNewWarrior(g,actor,100,200,3.55,idle,combo,false);
check(calls[0].slice(5).join(',')===calls[1].slice(5).join(',')&&g.imageSmoothingEnabled===false,"new attack frames share foot anchor and disable smoothing");
check(!A.drawNewWarrior(g,{weaponKind:'axe'},0,0,0,idle,combo,false),"alternative weapon visual remains supported");
check(S.portalFrame(0)===0&&S.portalFrame(.15)===1&&S.portalFrame(6.15)===0&&S.portalFrame(2,true)===0,"portal original frame timing and reduced motion");
const portal={complete:true,naturalWidth:651,naturalHeight:864},station=S.stations.find(s=>s.id==='portal');check(S.drawPortal(g,portal,station,0)&&S.drawPortal(g,portal,station,1.2),"portal renders original transparent animation");
check(!S.drawPortal(g,{complete:false},station,0),"portal fallback if image missing");
check(S.free(station.approach.x,station.approach.y)&&S.free(S.houseExit().x,S.houseExit().y)&&S.stationNear(station.approach)?.id==='portal',"portal access and return remain walkable");
v.test.setRole('warrior');v.test.startTraining(0);const p=v.test.player(),e=v.test.enemies()[0];p.x=e.x;p.y=e.y+25;p.crit=0;const pos=[p.x,p.y];v.test.attack();check(p.combo?.stage===0&&v.test.run().hits===1&&p.x===pos[0]&&p.y===pos[1],"real attack starts animation without extra damage or movement");
}
{
store={};const v=boot(),S=v.S,s=S.stations.find(a=>a.id==='lucine'),img={complete:true,naturalWidth:384,naturalHeight:48},calls=[],g={save(){},restore(){},drawImage(...a){calls.push(a)}};
check(S.guideForRole('warrior').name==='Lucine Béthune'&&S.guideForRole('mage').name==='Guillaume Anzalone',"Lucine NPC swapped for warrior when mage chosen");
check(S.guideFace(s,{x:s.x,y:s.y+30})===0&&S.guideFace(s,{x:s.x+30,y:s.y})===2&&S.guideFace(s,{x:s.x,y:s.y-30})===4,"Lucine faces player using real direction sheet");
check(S.drawLucineNpc(g,img,s,{x:s.x+30,y:s.y})&&calls[0][1]===96&&g.imageSmoothingEnabled===false,"Lucine native sprite drawn without smoothing");
check(!S.free(s.x,s.y)&&S.free(s.approach.x,s.approach.y),"NPC physical collision and approach");
v.test.setRole('mage');Object.assign(v.test.player(),s.approach);v.test.interaction();check(v.el.interact.textContent.includes('Guillaume Anzalone'),"mage sees substitute interaction");v.test.interact();check(v.el.modal.children[0].textContent.includes('Guillaume Anzalone'),"substitute maintains enchanting service");v.test.closeModal();
v.test.setRole('warrior');v.test.startTraining(0);const p=v.test.player(),e=v.test.enemies()[0];p.x=e.x;p.y=e.y+25;p.crit=0;
v.api.step(60,false);check(v.test.run().hits===0,"no automatic solo basic attacks");
v.test.updateHUD();check(!v.el.basicAttack.disabled&&!v.el.basicAttack.hidden,"basic attack available in dungeon");
v.el.basicAttack.onclick();check(v.test.run().hits===1,"basic attack button invokes actual attack");
v.el.basicAttack.onclick();check(v.test.run().hits===1,"basic attack respects cooldown");
v.api.step(60,false);v.api.attack();check(v.test.run().hits===2,"second manual attack after cooldown");
v.test.town();v.test.updateHUD();check(v.el.basicAttack.hidden&&v.el.basicAttack.disabled,"no basic attack control in town");
}
return passed;
}
const checks=smoke(files.slice(0,-1).map(f=>fs.readFileSync(path.join(base,f),'utf8')),fs.readFileSync(path.join(base,'index.html'),'utf8'));
console.log(checks.length+' checks passed:\n'+checks.map(x=>'✓ '+x).join('\n'));
