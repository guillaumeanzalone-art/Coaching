import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const drop=(B,bag,blop,rarity=0)=>B.collectKillLoot(bag,{hp:0,blop},1,0,(()=>{const numbers=[.5,0,rarity,.5];return ()=>numbers.shift()})())[0];
const read=n=>readFileSync(new URL('../public/valebrume/ultimate/'+n,import.meta.url),'utf8')
function setup(storage=new Map()){
 const noop=()=>{},ctx=new Proxy({}, {get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})
 const el=()=>({classList:{add:noop,remove:noop,toggle:noop},style:{setProperty:noop},hidden:false,disabled:false,children:[],dataset:{},getContext:()=>ctx,querySelector:()=>el(),append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},replaceChildren(...a){this.children=a},addEventListener:noop,setAttribute:noop,insertBefore:noop,focus:noop})
 const els=new Map(),window={addEventListener:noop},document={body:el(),hidden:false,getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,addEventListener:noop}
 const sandbox=vm.createContext({window,document,parent:window,location:{search:'?test=1',origin:'https://test.invalid'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:class{},performance:{now:()=>1000},setInterval:noop,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,URLSearchParams})
 for(const [,file] of read('index.html').matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g))if(file!=='game.js')vm.runInContext(read(file),sandbox)
 const hook='window.__test={begin,loadFloor,enemyThink,hit,tick,draw,gameKeyDown,gameKeyUp,startBossRush,jonathanSpawn,jonathanSafe,roomCleared,gearPanel,town,lucine,paragon,forge,advanceSouls,gearHit,dmgPlayer,restoreRun,resumeSnapshot,requestBasicAttack,startTownTraining,finishTownTraining,dodge,magicarpePanel,choosePower,specialRoom,exitDoors,enterDoor,plannedRoutes,routePanel,interaction,interact,snapshot,receive,settingsPanel,closeLocal,role:role=>{coop={role};partner=role==="host"?makePlayer(205,365):null},state:()=>({p,mode,floor,enemies,shots,run,modal,save,room,effects,hazards,shownEssence,souls,jonathanDialogue,clear,clock,localOpen}),closeModal};'
 vm.runInContext(read('game.js').replace(/\}\)\(\);\s*$/,hook+'})();'),sandbox)
 return {B:sandbox.VBBlops,P:sandbox.VBProgression,T:sandbox.VBTwins,U:sandbox.VBUndead,J:sandbox.VBJonathan,H:sandbox.VBEncounterHealth,A:sandbox.VBAmore,X:sandbox.VBExpansion,N:sandbox.VBNewArt,D:sandbox.VBDungeonLayouts,M:sandbox.VBMonsterMotion,forest:sandbox.VBForestLayout,happenings:sandbox.VBHappenings,els,t:window.__test}
}
function acceptTwinIntro({t,els}){
 while(t.state().run.twinIntroProgress<11)els.get('modal').children[1].children[0].onclick()
}
test('individual equipment persists and cards apply only to compatible equipped gear',()=>{
 const {B}=setup(),s=B.normalize({cards:{cyan:2,bleu:1,orange:1}}),sword=drop(B,s,'rose',.9995),armor=drop(B,s,'ambre',.9)
 B.equip(s,sword.id);B.equip(s,armor.id)
 assert.ok(B.socket(s,sword.id,'bleu')&&B.socket(s,sword.id,'orange')&&B.socket(s,sword.id,'cyan'))
 assert.equal(B.socket(s,sword.id,'cyan'),false);assert.ok(B.socket(s,armor.id,'cyan'))
 const stats=B.stats(B.normalize(JSON.parse(JSON.stringify(s))),'warrior')
 assert.equal(stats.damage,24);assert.equal(stats.crit,.1);assert.equal(stats.fireResist,.08);assert.equal(stats.hp,16)
 assert.equal(B.stats(s,'archer').damage,0);assert.ok(B.unsocket(s,sword.id,0));assert.equal(s.cards.bleu,1)
})
test('floors 1–15 use the forest art and only Blop encounters, including elites',()=>{
 const {B,X,t}=setup();t.begin()
 for(let n=1;n<=15;n++){
  for(const route of ['combat','elite']){
   t.loadFloor(n,route);
   const state=t.state();
   assert.equal(state.room.mapArt,'forest');
   assert.equal(state.enemies.map(e=>e.blop).join(),B.floors[n].join());
   assert.ok(state.enemies.every(e=>!e.undead));
   assert.equal(X.biome(n),0);
   assert.equal(X.musicZone(n),0);
  }
 }
 t.loadFloor(16);
 assert.ok(t.state().enemies.length>0&&t.state().enemies.every(e=>e.undead));
 assert.match(t.state().room.name,/Cryptes oubliées/);
 t.loadFloor(20);assert.equal(t.state().enemies.map(e=>e.twin).join(),'jole,noan');
 assert.match(X.regionName(21),/Catacombes/);
 assert.notEqual(X.musicZone(20),X.musicZone(21));
})
test('a resumed legacy forest encounter replaces the remaining undead and keeps awarded progress',()=>{
 const {B,U,t,D,forest}=setup();t.begin();t.loadFloor(13,'elite');
 const saved=JSON.parse(JSON.stringify(t.resumeSnapshot()));
 saved.room=D.layout(13,saved.run.seed,null,true);
 saved.p.x=0;saved.p.y=0;saved.run.loot=17;saved.run.earned=21;saved.run.kills=2;
 saved.enemies=[U.create('goule',41,180,210,13),U.create('spectre',42,210,210,13)];
 saved.enemies[0].hp=Math.floor(saved.enemies[0].max/2);
 saved.enemies[0].champion=true;
 saved.uid=42;
 const state=t.state();state.save.essence=23;
 const sword=drop(B,state.save.blops,'rose');
 const item={...sword,id:'b99'};
 saved.run.groundLoot={floor:13,drops:[{x:0,y:0,readyAt:1,item}]};
 assert.ok(t.restoreRun(saved));
 const resumed=t.state();
 assert.equal(resumed.room.mapArt,'forest');
 assert.equal(resumed.enemies.map(e=>e.blop).join(),'bleu,orange');
 assert.equal(resumed.enemies.map(e=>e.id).join(),'41,42');
 assert.ok(resumed.enemies.every(e=>!e.undead&&e.elite));
 assert.ok(resumed.enemies[0].hp<resumed.enemies[0].max&&resumed.enemies[0].champion);
 assert.equal(resumed.run.loot,17);
 assert.equal(resumed.run.earned,21);
 assert.equal(resumed.run.kills,2);
 assert.equal(resumed.save.essence,23);
 assert.equal(resumed.save.blops.gear.length,1);
 assert.equal(resumed.save.blops.gear[0].id,sword.id);
 const [ground]=resumed.run.groundLoot.drops;
 assert.equal(ground.item.id,item.id);
 assert.ok(forest.free(resumed.room,ground.x,ground.y,resumed.p.r));
 assert.ok(forest.free(resumed.room,resumed.p.x,resumed.p.y,resumed.p.r));
 const after=JSON.parse(JSON.stringify(t.resumeSnapshot()));
 assert.ok(t.restoreRun(after));
 assert.equal(t.state().enemies.map(e=>e.blop).join(),'bleu,orange');
 assert.equal(t.state().run.kills,2);
 assert.equal(t.state().run.groundLoot.drops.length,1);
});
test('new forest biome events use the dew source and an already offered legacy event keeps its reward',()=>{
 const {t,els}=setup();t.begin();t.loadFloor(12,'biome-event');
 let buttons=els.get('modal').children;
 assert.ok(buttons.some(b=>b.dataset.action==='biome-drink'));
 assert.ok(!buttons.some(b=>b.dataset.action==='biome-offer'));
 const saved=JSON.parse(JSON.stringify(t.resumeSnapshot()));
 delete saved.run.biomeEventIndex;
 assert.ok(t.restoreRun(saved));
 buttons=els.get('modal').children;
 const offer=buttons.find(b=>b.dataset.action==='biome-offer');
 const dust=t.state().save.expansion.dust;
 assert.ok(offer);
 offer.onclick();offer.onclick();
 assert.equal(t.state().save.expansion.dust,dust+6);
 assert.equal(t.state().run.specialResolved,12);
});
test('violet fires organic fragments and telegraphs poison before impact',()=>{
 const {t}=setup();t.begin();t.loadFloor(8);const e=t.state().enemies[0]
 e.cd=0;t.enemyThink(e,.01);assert.equal(e.cast.kind,'fan')
 t.enemyThink(e,1);assert.equal(t.state().shots.filter(s=>s.gel==='violet'&&!s.bolt).length,5)
 e.cd=0;t.enemyThink(e,.01);assert.equal(e.cast.kind,'gel-rain');assert.ok(e.cast.zones.length>1)
 assert.equal(t.state().hazards.length,0);t.enemyThink(e,1.3)
 assert.ok(t.state().hazards.every(h=>h.kind==='gel-poison'&&h.life>3))
})
test('royal waves, locked charges and a separate bounded summoning attack',()=>{
 const {t}=setup();t.begin();t.loadFloor(15);const e=t.state().enemies[0]
 e.cd=0;t.enemyThink(e,.01);assert.equal(e.cast.kind,'gel-wave');t.enemyThink(e,1.2);t.enemyThink(e,.6)
 assert.equal(t.state().shots.filter(s=>s.gel==='rouge').length,18)
 e.cd=0;e.gelIndex=2;t.enemyThink(e,.01);assert.equal(e.cast.kind,'line');t.enemyThink(e,.7);assert.ok(e.rush)
 const first=e.rush;for(let i=0;i<160&&e.rush===first;i++)t.enemyThink(e,1/60)
 assert.equal(e.cast.kind,'line');assert.equal(e.gelMove.left,2)
 e.rush=null;e.cast=null;e.gelMove=null;e.cd=0;t.enemyThink(e,.01);assert.equal(e.cast.kind,'gel-jump');t.enemyThink(e,1)
 const adds=t.state().enemies.filter(e=>e.summoned);assert.ok(adds.length>0&&adds.length<=3);assert.ok(adds.some(e=>e.blop==='rose'))
})
test('blue Blops retain ranged pressure with matching fragments',()=>{
 const {t}=setup();t.begin();t.loadFloor(9);const s=t.state(),e=s.enemies.find(e=>e.blop==='bleu')
 s.room.blocks=[];s.p.x=180;s.p.y=300;e.x=180;e.y=250;e.cd=0;t.enemyThink(e,.01)
 assert.equal(e.cast?.kind,'fan');t.enemyThink(e,1.2);assert.equal(t.state().shots.filter(s=>s.gel==='bleu').length,2)
 t.town();t.gearPanel();assert.ok(t.state().modal);t.closeModal();t.draw()
})

test('legacy upgrades refunded at original prices once and inventory preserved',()=>{
 const {B,P}=setup(),s={essence:12,damage:3,vitality:2,blops:B.normalize({})};
 const item=drop(B,s.blops,'rose');B.equip(s.blops,item.id)
 P.migrate(s,{});assert.equal(s.essence,94);assert.equal(s.damage,0);assert.equal(s.vitality,0);assert.equal(s.blops.equipped.sword,item.id)
 P.migrate(s,JSON.parse(JSON.stringify(s)));assert.equal(s.essence,94)
})
test('paragon enforces sequence and caps reward multipliers',()=>{
 const {P}=setup(),s={essence:9999,paragon:P.normalize({})}
 assert.equal(P.buyNode(s,'force',2),false)
 for(let i=0;i<6;i++)assert.ok(P.buyNode(s,'force',i))
 assert.equal(P.stats(s.paragon).damage,9);assert.equal(P.buyNode(s,'force',6),false)
 for(let i=0;i<6;i++)assert.ok(P.buyNode(s,'magic',i))
 assert.equal(P.essenceReward(false,s.paragon,()=>.0009),10)
 assert.equal(P.essenceReward(false,s.paragon,()=>.01),2)
 assert.equal(P.essenceReward(true,s.paragon,()=>.9),5)
})
test('forge chances, failed rank preservation, royal safety through +4 and saved stats',()=>{
 const {B,P}=setup(),s={essence:99999,blops:B.normalize({seals:3})},e=drop(B,s.blops,'rose')
 assert.equal(P.quote(e).chance,1);assert.ok(P.enchant(s,e.id,0,false,()=>.999).success)
 assert.equal(P.quote(e).chance,.75);assert.equal(P.enchant(s,e.id,1,false,()=>.75).success,false)
 assert.equal(e.enchant,1)
 for(let i=1;i<4;i++)assert.ok(P.enchant(s,e.id,i,true,()=>.999).success)
 assert.equal(e.enchant,4);assert.equal(s.blops.seals,0);assert.equal(P.enchant(s,e.id,4,true),null)
 B.equip(s.blops,e.id);assert.equal(B.stats(B.normalize(JSON.parse(JSON.stringify(s.blops))),'warrior').damage,7)
})
test('essences granted once per kill; display changes when soul reaches counter; town UI works',()=>{
 const {t}=setup();t.begin();assert.equal(t.state().p.damage,19)
 const s=t.state(),base=s.save.essence,e=s.enemies[0];t.hit(e,1000,false)
 assert.equal(t.state().save.essence,base+1);assert.equal(t.state().shownEssence,base)
 t.advanceSouls(.7);assert.equal(t.state().shownEssence,base+1)
 t.hit(e,1000,false);assert.equal(t.state().save.essence,base+1)
 t.town();t.lucine();assert.equal(t.state().modal,false);t.forge();assert.equal(t.state().modal,false)
 t.state().save.rescues.lucine={done:true};t.lucine();assert.ok(t.state().modal);t.closeModal()
 t.paragon();t.closeModal();t.gearPanel();t.closeModal();t.draw()
})

test('twins: both death orders, no healing or repeated rage, both dead same tick',()=>{
 const {T}=setup()
 for(const first of ['jole','noan']){
  const a=T.create('jole',1,100,180),b=T.create('noan',2,250,180),dead=first==='jole'?a:b,live=dead===a?b:a
  live.hp=37;const speed=live.speed,damage=live.damage;dead.hp=0
  assert.equal(T.resolveRage([a,b]),live);assert.equal(live.hp,37);assert.equal(live.damage,damage*2);assert.equal(live.speed,speed*1.35)
  assert.equal(T.resolveRage([a,b]),null);assert.equal(live.damage,damage*2)
 }
 const a=T.create('jole',1,100,180),b=T.create('noan',2,250,180);a.hp=b.hp=0
 assert.equal(T.resolveRage([a,b]),null);assert.equal(a.enraged,false);assert.equal(b.enraged,false)
})
test('twins: warnings lock the position and rage only affects upcoming waves',()=>{
 const {T}=setup(),a=T.create('jole',1,100,180),b=T.create('noan',2,250,180),p={x:180,y:300}
 const c=T.stage(a,p,'squadron',0,()=>true);assert.equal(c.time,.83);assert.equal(c.zones.length,3)
 b.hp=0;T.resolveRage([a,b]);assert.equal(c.damage,T.CONFIG.jole.damage);
 const rage=T.stage(a,p,'squadron',0,()=>true);assert.equal(rage.zones.length,5);assert.equal(rage.damage,T.CONFIG.jole.damage*1.5)
 const burger=T.stage(T.create('noan',3,250,180),p,'rain',0,()=>true);p.x=220;p.y=320
 assert.equal(burger.zones[0].x,180);assert.equal(burger.zones[0].y,300);assert.equal(burger.damage,T.CONFIG.noan.damage)
})
test('live tick: both elimination orders and simultaneous death release loot only after both die',()=>{
 for(const first of [0,1]){
 const fixture=setup(),{t,H,T}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);let s=t.state(),a=s.enemies[first],b=s.enemies[1-first],essence=s.save.essence
 assert.equal(a.hp,H.hp(a,20));assert.equal(b.hp,H.hp(b,20));assert.ok(s.enemies[0].cd<s.enemies[1].cd)
 b.hp=37;t.hit(a,1e6,false);assert.equal(s.save.essence,essence);assert.equal(b.enraged,false)
 t.tick(.016);assert.equal(b.enraged,true);assert.equal(b.damage,2*T.CONFIG[b.twin].damage);assert.equal(b.hp,37);assert.equal(t.state().run.loot,0)
 t.tick(.016);assert.equal(b.damage,2*T.CONFIG[b.twin].damage)
 t.hit(b,1000,false);t.tick(.016);assert.equal(t.state().run.loot,0)
 for(let i=0;i<80;i++)t.tick(1/60);
 assert.ok(t.state().run.loot>0);assert.ok(t.state().save.essence>essence)
 }
 const fixture=setup(),u=fixture.t;u.begin();u.loadFloor(20);acceptTwinIntro(fixture);const e=u.state().enemies;u.hit(e[0],1e6,false);u.hit(e[1],1e6,false);for(let i=0;i<80;i++)u.tick(1/60);
 assert.equal(e[0].enraged,false);assert.equal(e[1].enraged,false);assert.ok(u.state().run.loot>0)
})
test('live plane collision consumes projectile on first contact; burger target is fixed',()=>{
 const fixture=setup(),{T,t}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);let s=t.state(),p=s.p,a=s.enemies[0],b=s.enemies[1]
 p.inv=0;p.attack=100;a.cd=b.cd=100
 s.shots.push({x:p.x-2,y:p.y,vx:155,vy:0,d:8,ttl:3,enemy:true,r:5,twinProjectile:'plane',enraged:false})
 const hp=p.hp;t.tick(.016);assert.equal(p.hp,hp-8);assert.equal(t.state().shots.filter(x=>x.twinProjectile==='plane').length,0)
 p.inv=0;b.cast=T.stage(b,p,'rain',0,()=>true);const targetX=b.cast.zones[0].x;p.x=targetX-60
 t.enemyThink(b,.87);assert.equal(p.hp,hp-8);assert.equal(b.cast.index,1)
 assert.ok(t.state().hazards.some(x=>x.x===targetX&&x.delay>0))
 assert.ok(!t.state().effects.some(x=>x.kind==='twin-impact'))
 for(let i=0;i<30;i++)t.tick(1/60);
 assert.ok(t.state().effects.some(x=>x.kind==='twin-impact'&&x.x===targetX))
})

test('a twin release is idempotent and interruptions cannot fire delayed attacks',()=>{
 const {T}=setup(),joe=T.create('jole',1,180,170),target={x:225,y:330};
 const cast=T.stage(joe,target,'gold',0,()=>true),events=[];
 joe.cast=cast;
 const emit=event=>events.push(event);
 assert.notEqual(cast.zones[0].x,joe.x);
 assert.equal(T.release(joe,cast,emit),false);
 cast.time=-.3;
 assert.equal(T.release(joe,cast,emit),true);
 assert.equal(T.release(joe,cast,emit),false);
 const interrupted=T.stage(joe,target,'squadron',0,()=>true);
 interrupted.time=-1;joe.cast=null;
 assert.equal(T.release(joe,interrupted,emit),false);
 assert.deepEqual(events,['releaseProjectile']);
})

test('gold interruption and healing resolve at their animation cues',()=>{
 const fixture=setup(),{T,t}=fixture;
 t.begin();t.loadFloor(20);acceptTwinIntro(fixture);
 const state=t.state(),[joe,noan]=state.enemies;
 joe.cast=T.stage(joe,state.p,'gold',0,()=>true);
 t.hit(joe,30,false,state.p,true);
 assert.equal(joe.twinAnimation.clip,'stagger');
 assert.equal(joe.cast,null);
 t.enemyThink(joe,.25);
 assert.ok(!t.state().shots.some(shot=>shot.gold));
 noan.hp=noan.max/2;
 const hp=noan.hp;
 noan.cast=T.stage(noan,state.p,'debt',0,()=>true);
 t.enemyThink(noan,1.3);
 assert.equal(noan.hp,hp);
 t.enemyThink(noan,.4);
 assert.equal(noan.hp,hp+noan.max*.14);
})

test('twins dialogue resumes at the same line and pauses the encounter',()=>{
 const fixture=setup(),{T,t,els}=fixture;t.begin();t.loadFloor(20);
 assert.equal(t.state().room.chapter.variant,'crypt')
 const clock=t.state().clock;t.tick(.2);assert.equal(t.state().clock,clock)
 const line=()=>els.get('modal').children[0].children[1].children[1].textContent
 assert.match(line(),/extrêmement riche/)
 els.get('modal').children[1].children[0].onclick()
 const snapshot=JSON.parse(JSON.stringify(t.resumeSnapshot()))
 assert.ok(t.restoreRun(snapshot))
 assert.match(line(),/Orangecoca/)
 acceptTwinIntro(fixture);assert.equal(t.state().modal,false)
 assert.equal(t.state().run.twinIntroProgress,T.dialogue.length)
})

test('all solo and duo attacks have finite warnings and clear escape space',()=>{
 const {T}=setup()
 const roomFree=(x,y)=>x>=22&&x<=338&&y>=108&&y<=400
 for(const [id,pattern] of Object.entries(T.patterns)){
  for(const enraged of [false,true]){
   const boss=T.create('jole',1,180,180);boss.enraged=enraged
   let waves=0
   for(let i=0;i<8;i++){
    const c=T.stage(boss,{x:180,y:300},id,i,roomFree)
    if(!c)break
    waves++
    assert.ok(c.time>=.65)
    for(const z of c.zones){
     assert.ok(roomFree(z.x,z.y))
     if(z.kind==='line')assert.ok(roomFree(z.tx,z.ty)&&z.width<=(c.step==='charge'?boss.r+7:14))
     else assert.ok(z.radius<=30)
    }
   }
   assert.equal(waves,pattern.steps.length+(enraged&&pattern.steps.length>=3&&pattern.steps.length<5?1:0))
  }
 }
})

test('Noan can be interrupted and the two bosses never start parallel patterns',()=>{
 const fixture=setup(),{T,t}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);
 let s=t.state(),[joe,noan]=s.enemies;
 noan.hp=70;noan.cast=T.stage(noan,s.p,'debt',0,()=>true)
 t.hit(noan,3,false,s.p);assert.equal(noan.cast,null);assert.ok(noan.hp<70)
 joe.cd=noan.cd=0;t.tick(T.rules.interruptOpening-.06)
 assert.equal(s.enemies.filter(e=>e.cast).length,0)
 t.tick(.12)
 assert.equal(s.enemies.filter(e=>e.cast).length,1)
 const total=joe.hp+noan.hp
 for(let i=0;i<180;i++){
  t.tick(1/60);
  assert.ok(s.enemies.filter(e=>e.cast).length<=1)
 }
 assert.equal(joe.hp+noan.hp,total)
})

test('exclusive cards and fixed Uniques use independent 3% and 0.5% draws',()=>{
 const {B,T}=setup()
 for(const id of ['jole','noan']){
  const bag=B.normalize()
  const actual=T.create(id,1,0,0);actual.hp=0
  const values=[.02999,.00499];let draws=0
  const result=B.collectKillLoot(bag,actual,20,0,()=>values[draws++])
  assert.equal(draws,2);assert.equal(result[0].cardId,id)
  assert.equal(result[1].templateId,B.twinEquipment[id].id)
  assert.equal(B.grade(result[1]).name,'Unique')
  assert.equal(B.collectKillLoot(bag,actual,20,0,()=>{throw Error('second roll')}).length,0)
  const recovered=B.normalize(JSON.parse(JSON.stringify(bag)))
  assert.equal(recovered.cards[id],1);assert.equal(recovered.gear[0].templateId,result[1].templateId)
  const other=T.create(id,2,0,0);other.hp=0
  const missed=[.03,.005]
  assert.equal(B.collectKillLoot(bag,other,20,0,()=>missed.shift()).length,0)
 }
})

test('the two Uniques combine only when equipped, launch cargo and cap emergency healing',()=>{
 const {B,T,t}=setup(),bag=t.state().save.blops;
 for(const [index,id] of ['jole','noan'].entries()){
  const boss=T.create(id,index,0,0);boss.hp=0
  const rolls=[.8,0]
  const [item]=B.collectKillLoot(bag,boss,20,0,()=>rolls.shift())
  assert.equal(B.stats(bag,'warrior').damagePct,index?.20:0)
  B.equip(bag,item.id)
 }
 const gear=B.stats(bag,'warrior')
 assert.equal(gear.set,'Les Jumeaux de la Faillite')
 assert.ok(Math.abs(gear.damagePct-.47)<1e-8)
 assert.equal(gear.hpPct,.20)
 assert.equal(gear.crit,.10)
 t.begin()
 const {p,enemies}=t.state()
 p.hp=p.max*.34;p.inv=0
 t.dmgPlayer(p.max*.07)
 assert.ok(Math.abs(p.hp-p.max*.45)<1e-7)
 assert.ok(p.hungerReadyAt>=60)
 p.hp=p.max*.34;p.inv=0
 t.dmgPlayer(p.max*.07)
 assert.ok(Math.abs(p.hp-p.max*.27)<1e-7)
 p.orangecocaHits=14
 t.gearHit(p,enemies[0],true,false,1)
 const kinds=t.state().shots.filter(s=>!s.enemy).map(s=>s.twinProjectile)
 assert.equal(kinds.join(),'plane,burger,burger')
 assert.ok(t.state().shots.find(s=>s.twinProjectile==='plane').cargo)
})

test('outdoor practice follows the real windup, hits once, and buffers unlocked combo steps',()=>{
 const {A,t}=setup(),s=t.state(),p=s.p,{x,y}=A.dummyPoints[0];
 Object.assign(p,{x,y:y+30,fx:0,fy:-1,face:4});
 t.startTownTraining('sword');
 assert.equal(t.state().mode,'town')
 t.requestBasicAttack();
 assert.equal(p.flowSwing.move.name,'Entaille horizontale')
 for(let i=0;i<5;i++)t.tick(1/60);
 assert.equal(t.state().run.hits,0)
 for(let i=0;i<15;i++)t.tick(1/60);
 assert.equal(t.state().run.hits,1)
 t.requestBasicAttack(); // Buffer while the first swing recovers.
 for(let i=0;i<15;i++)t.tick(1/60);
 assert.equal(p.flowSwing?.step,0) // No Revers yet.
 t.finishTownTraining(false);
 assert.equal(p.weaponKind,'gloves')
 assert.equal(s.save.essence,0)
 s.save.paragonV3.owned=['force-1','force-2','force-3','force-4','force-5']
 t.startTownTraining('gloves');
 const steps=[]
 for(let stage=0;stage<3;stage++){
  if(stage===0)t.requestBasicAttack();
  steps.push(p.flowSwing?.move.name)
  let guard=0
  while(p.flowSwing.end-t.state().clock>.10&&guard++<70)t.tick(1/60)
  if(stage<2){
   t.requestBasicAttack()
   const swing=p.flowSwing;guard=0
   while(p.flowSwing===swing&&guard++<70)t.tick(1/60)
  }
 }
 assert.deepEqual(steps,['Jab','Direct','Crochet'])
 assert.equal(t.state().run.hits,3)
})

test('the first overshoot is nonmodal, recovers, and is remembered even in practice',()=>{
 const storage=new Map(),{A,t}=setup(storage),p=t.state().p,{x,y}=A.dummyPoints[0];
 Object.assign(p,{x,y:y+30,fx:0,fy:-1,face:4,mastery:10});
 t.startTownTraining()
 t.requestBasicAttack()
 assert.equal(p.overshoot,true)
 assert.equal(t.state().modal,false)
 assert.equal(t.state().save.overshootSeen,true)
 assert.ok([...storage].some(([key,value])=>key.endsWith('-overshoot-seen')&&value==='1'))
 for(let i=0;i<270;i++)t.tick(1/60);
 assert.equal(p.overshoot,false)
 assert.ok(p.mastery>35)
 assert.equal(setup(storage).t.state().save.overshootSeen,true)
})

test('a practice roll buffers the flying kick and spends mastery',()=>{
 const {A,t}=setup(),{p,save}=t.state();
 save.paragonV3.owned=['celerity-1','celerity-2'];
 Object.assign(p,{...A.stations.find(s=>s.id==='training').approach,fx:0,fy:-1,face:4});
 t.startTownTraining('gloves');
 t.dodge();assert.ok(p.dash>0&&p.mastery<100)
 t.requestBasicAttack();
 for(let i=0;i<16;i++)t.tick(1/60)
 assert.equal(p.flowSwing?.move.name,'Coup de pied volant')
})

test('power choices preview the existing rank cap and debit a single reroll',()=>{
 const {t,els}=setup();t.begin();
 const {run}=t.state();
 run.level=3;run.pending=1;run.ranks.ember=2;run.powers.add('ember');run.offerIds=['ember','fang','acid'];
 assert.equal(t.choosePower(),true);
 const [, ,grid,footer]=els.get('modal').children,[ember]=grid.children;
 const meter=ember.children[2].children[0];
 assert.deepEqual(meter.children.map(x=>x.dataset.state),['filled','filled','next','empty','empty']);
 const reroll=footer.children[0];
 assert.equal(reroll.children[1].textContent,'×1');
 reroll.onclick();
 reroll.onclick();
 assert.equal(run.rerolls,0);
 assert.ok(run.offerIds.every(id=>!['ember','fang','acid'].includes(id)));
 const nextReroll=els.get('modal').children[3].children[0];
 assert.equal(nextReroll.disabled,true);
 run.offerIds=['ember'];t.choosePower();
 els.get('modal').children[2].children[0].onclick();
 assert.equal(run.ranks.ember,3);
 assert.equal(run.pending,0);
})

test('a happening persists its trade once and never awards equipment',()=>{
 const {X,t,els,happenings}=setup();t.begin();
 const {run,save}=t.state();
 let seed=0;
 while(happenings.select(2,seed)||!X.happening(2,seed).choices.some(v=>v.rerolls))seed++;
 run.seed=seed;save.essence=10;
 t.loadFloor(2,'event');
 assert.equal(t.state().enemies.length,0);
 assert.equal(t.exitDoors().length,0);
 const trade=els.get('modal').children.find(b=>b.dataset.action==='event-trade');
 trade.onclick();trade.onclick();
 assert.equal(save.essence,4);
 assert.equal(run.rerolls,2);
 assert.equal(run.specialResolved,2);
 assert.equal(save.blops.gear.length,0);
 assert.ok(t.exitDoors().length>=2);
 t.specialRoom();
 assert.equal(save.essence,4);
 t.loadFloor(3,'treasure');
 els.get('modal').children[2].onclick();
 assert.equal(save.expansion.dust,3);
 assert.equal(save.blops.gear.length,0);
})

test('forest trials resolve their own attempts once and leave inventory rewards to real encounters',()=>{
 for(const id of ['arena','mirror','golden','agility','nest']){
  const {t,els,happenings}=setup();t.begin();
  let seed=0;while(happenings.select(4,seed)?.id!==id)seed++;
  t.state().run.seed=seed;t.loadFloor(4,'event');
  els.get('modal').children.find(b=>b.dataset.action==='happening-play').onclick();
  const {run,save,p}=t.state();
  assert.equal(run.happening.id,id);
  if(id==='agility'){
   for(const {x,y} of run.happening.points){p.x=x;p.y=y;t.tick(1/60)}
  }else{
   const steps=happenings.byId[id].waves.length;
   for(let i=0;i<steps;i++){
    const active=t.state().enemies.slice();
    assert.ok(active.length>0&&active.every(e=>e.summoned));
    for(const enemy of active)t.hit(enemy,1e6,false,p,false);
   }
  }
  assert.equal(run.specialResolved,4);
  assert.equal(run.earned,happenings.byId[id].reward);
  assert.equal(save.blops.gear.length,0);
  assert.ok(t.exitDoors().length>=2);
  t.roomCleared();
  assert.equal(run.earned,happenings.byId[id].reward);
 }
})

test('door signs separate room categories without changing mandatory destinations',()=>{
 const {N}=setup();
 const ordinary=N.chooseDoors([{id:'combat'},{id:'elite'}],1,3,null,false);
 const doors=['event','rest','camille','pact','treasure','secret'].map(id=>N.chooseDoors([{id}],1,3,null,false).find(d=>d.id===id));
 const boss=N.chooseDoors([{id:'event'}],1,7,'boss',false);
 const checkpoint=N.chooseDoors([],1,4,'checkpoint',false);
 const back=N.chooseDoors([],1,5,null,true).find(d=>d.id==='return');
 assert.equal(new Set([...ordinary,...doors,boss[0],checkpoint[0],back].map(d=>d.icon)).size,11);
 assert.ok(boss.every(d=>d.id==='boss'&&d.route==='combat'));
 assert.ok(checkpoint.every(d=>d.id==='checkpoint'&&d.route==='combat'));
 assert.equal(back.route,'return');
})

test('Magicarpe requires an eligible player and confirmation before applying the existing rebirth',()=>{
 const {t,els}=setup(),{save}=t.state();
 const offer=()=>els.get('modal').children[1].children[0];
 t.magicarpePanel();
 assert.equal(offer().disabled,true);
 save.expansion.cleared=30;save.expansion.bosses=[8,15,30];save.essence=100;
 save.rescues.lucine={done:true};
 t.magicarpePanel();
 assert.equal(offer().disabled,false);
 offer().onclick();
 assert.equal(save.expansion.prestige,0);
 assert.equal(save.essence,100);
 offer().onclick();
 assert.equal(save.expansion.prestige,1);
 assert.equal(save.expansion.cleared,0);
 assert.equal(save.expansion.lifetimeCleared,30);
 assert.equal(save.essence,0);
 assert.equal(save.rescues.lucine.done,true);
})

test('radial paragon retains original ranks and extends to 72 non-overlapping nodes',()=>{
 const {P}=setup(),s={essence:50000,paragon:P.normalize({ranks:{force:2,agility:6}})},l=P.layout()
 assert.equal(l.nodes.length,72);assert.equal(l.links.length,72);assert.equal(P.paths.length,12)
 assert.equal(s.paragon.ranks.agility,6);assert.equal(P.stats(s.paragon).damage,2)
 assert.equal(P.buyNode(s,'force-impact',0),false)
 assert.ok(P.buyNode(s,'force',2));assert.ok(P.buyNode(s,'force-impact',0));assert.equal(P.buyNode(s,'force-impact',2),false)
 assert.equal(P.stats(s.paragon).damage,4);assert.equal(P.normalize(JSON.parse(JSON.stringify(s.paragon))).ranks['force-impact'],1)
 for(let i=0;i<l.nodes.length;i++)for(let j=i+1;j<l.nodes.length;j++)assert.ok(Math.hypot(l.nodes[i].x-l.nodes[j].x,l.nodes[i].y-l.nodes[j].y)>51)
})
test('crypt waves use four new species, retain twins, bosses and endless floors',()=>{
 const {U,t}=setup();t.begin()
 for(const [floor,wave] of Object.entries(U.waves)){
  t.loadFloor(Number(floor));assert.equal(t.state().enemies.map(e=>e.undead).join(),wave.join())
  assert.ok(t.state().enemies.every(e=>e.hp>0))
 }
 t.loadFloor(20);assert.equal(t.state().enemies.map(e=>e.twin).join(),'jole,noan')
 t.loadFloor(25);assert.ok(t.state().enemies.every(e=>e.undead&&e.type!=='boss'))
 t.loadFloor(30);assert.ok(t.state().enemies.some(e=>e.chapterKind==='jonathan'));t.loadFloor(31);assert.ok(t.state().enemies.length>0)
})

test('chapter boss floors use the official roster and keep the old checkpoints navigable',()=>{
 const {t}=setup();t.begin()
 for(const [floor,kind] of [[25,null],[30,'jonathan'],[35,null],[38,'portier'],[40,null],[45,'yannick'],[50,null],[55,'celia'],[60,null],[67,'nameless'],[85,'flop'],[95,'louis'],[110,'jester']]){
  t.loadFloor(floor)
  const live=t.state().enemies
  assert.equal(live.find(e=>e.type==='boss')?.chapterKind??null,kind,`Floor ${floor}`)
  if(kind==='nameless')assert.equal(live[0].hp,1)
 }
})

test('Portier summons at impact, keeps a three-child limit and clears them after defeat',()=>{
 const {t}=setup();t.begin();t.loadFloor(38)
 let s=t.state(),e=s.enemies[0];s.run.next=1000000;s.p.inv=100
 for(let i=0;i<215;i++)t.tick(1/60)
 e.chapter.turn=2;e.cd=0
 t.tick(1/60);assert.equal(e.chapter.action.event,'summon')
 assert.equal(s.enemies.length,1)
 for(let i=0;i<50;i++)t.tick(1/60)
 assert.equal(s.enemies.length,1)
 for(let i=0;i<24;i++)t.tick(1/60)
 s=t.state()
 assert.ok(s.enemies.filter(a=>a.chapterOwner===e.id).length>=2)
 assert.ok(s.enemies.filter(a=>a.chapterOwner===e.id).length<=3)
 const snapshot=JSON.parse(JSON.stringify(t.resumeSnapshot()))
 assert.ok(t.restoreRun(snapshot))
 t.closeModal()
 s=t.state();e=s.enemies[0];e.cd=0;e.chapter.turn=2
 for(let i=0;i<72;i++)t.tick(1/60)
 assert.ok(t.state().enemies.filter(a=>a.chapterOwner===e.id&&a.hp>0).length<=3)
 const before=s.run.conquests||0
 t.hit(e,1e6,false,s.p,false)
 assert.equal(t.state().enemies.some(a=>a.chapterOwner===e.id&&a.hp>0),false)
 assert.equal(t.state().clear,false)
 for(let i=0;i<150&&!t.state().clear;i++)t.tick(1/60)
 assert.equal(t.state().clear,true)
 assert.equal(t.state().run.conquests,before+1)
})

test('Yannick cannot be killed during the human phase or damaged during the transformation',()=>{
 const {t}=setup();t.begin();t.loadFloor(45)
 let s=t.state(),e=s.enemies[0];s.run.next=1000000;s.p.inv=100
 for(let i=0;i<180;i++)t.tick(1/60)
 t.hit(e,1e6,false,s.p,false)
 assert.equal(e.hp,Math.ceil(e.max/2))
 assert.ok(e.chapter.changeUntil>s.clock)
 t.hit(e,1e6,false,s.p,false)
 assert.equal(e.hp,Math.ceil(e.max/2))
 assert.ok(t.restoreRun(JSON.parse(JSON.stringify(t.resumeSnapshot()))))
 t.closeModal()
 for(let i=0;i<145;i++)t.tick(1/60)
 s=t.state();e=s.enemies[0];assert.equal(e.chapter.solar,true)
 t.hit(e,1e6,false,s.p,false)
 assert.equal(e.hp,0);assert.equal(t.state().clear,false)
 for(let i=0;i<155;i++)t.tick(1/60)
 assert.equal(t.state().clear,true)
})

test('the last projectile keeps enough flight time to threaten a distant player during boss recovery',()=>{
 const {t}=setup();t.begin();t.loadFloor(45);
 const s=t.state(),e=s.enemies[0];
 e.cd=0;e.chapter.born=s.clock-5;e.chapter.phase=0;e.chapter.chain=[1];
 s.p.x=e.x;s.p.y=e.y+185;
 t.tick(1/60);
 const q=e.chapter.action;
 assert.equal(q.event,'shot');
 for(let i=0;i<100&&t.state().clock<q.ends+.06;i++)t.tick(1/60);
 assert.ok(e.chapter.openingUntil>t.state().clock);
 const shot=t.state().shots.find(entry=>entry.chapterOwner===e.id);
 assert.ok(shot?.ttl>1.8);
})

test('Maxence unlocks a practice sequence that adds no loot, Codex kills or expedition records',()=>{
 const {t,els}=setup()
 t.startBossRush();assert.equal(t.state().mode,'town')
 t.state().save.expansion.bossRushUnlocked=true
 const progress=JSON.stringify(t.state().save)
 t.startBossRush()
 let s=t.state();assert.equal(s.floor,30);assert.equal(s.run.training,true)
 s.p.inv=100
 for(let i=0;i<165;i++)t.tick(1/60)
 s=t.state();t.hit(s.enemies[0],1e6,false,s.p,false)
 for(let i=0;i<100&&!t.state().clear;i++)t.tick(1/60)
 assert.equal(t.state().clear,true)
 assert.equal(JSON.stringify(t.state().save),progress)
 els.get('modal').children.find(e=>e.dataset?.action==='rush-next').onclick()
 assert.equal(t.state().floor,38)
 assert.equal(t.state().run.earned,0)
 assert.equal(JSON.stringify(t.state().save),progress)
})
test('undead atlas grid uses both rows; attack holds pose without inventing frames',()=>{
 const {U}=setup()
 for(const [kind,d] of Object.entries(U.catalogue)){
  const e=U.create(kind,1,100,180,16);e.walk=3;e.back=true
  let f=U.frame(e);assert.equal(f.sx,144);assert.equal(f.sy,(d.row*2+1)*48)
  e.cast={kind:'circle'};assert.equal(U.frame(e).sx,0)
 }
})
test('revenant telegraph is fixed and damages on release',()=>{
 const {t}=setup();t.begin();t.loadFloor(19);const s=t.state(),e=s.enemies.find(e=>e.undead==='revenant')
 s.room.blocks=[];e.x=180;e.y=250;s.p.x=180;s.p.y=300;s.p.inv=0;e.cd=0;e.monsterTurn=1
 t.enemyThink(e,.016);assert.equal(e.cast.kind,'circle');assert.equal(e.cast.y,298)
 const hp=s.p.hp;s.p.x=245;t.enemyThink(e,1.16);assert.equal(s.p.hp,hp);assert.equal(e.cast,null)
 assert.equal(s.shots.length,3);t.enemyThink(e,.016);assert.equal(s.shots.length,3)
})

test('procedural rooms reproduce their seed, vary all fifteen shapes and connect the gates to every enemy spawn',()=>{
 const {D}=setup(),seen=new Set();
 for(let seed=0;seed<128;seed++){
  let prior;
  for(let f=1;f<=3;f++){
   const elite=seed%9===0&&f===2,room=D.layout(f,seed,prior,elite),nav=D.survey(room.blocks);
   assert.deepEqual(room,D.layout(f,seed,prior,elite));assert.notEqual(room.layout,prior);
   assert.ok(nav);assert.equal(room.spawn.length,10);
   for(const [x,y] of room.spawn)assert.ok(D.free(room.blocks,x,y,18)&&nav.seen.has(y/12*30+x/12));
   seen.add(room.layout);prior=room.layout;
  }
 }
 assert.equal(seen.size,15);
});

test('elite resume repairs a wall spawn without changing health, loot or clearing the room',()=>{
 const {t,forest}=setup();t.begin();t.loadFloor(17,'elite');
 const snapshot=t.resumeSnapshot();snapshot.enemies[0].x=0;snapshot.enemies[0].y=0;
 snapshot.enemies[0].hp=12;snapshot.run.loot=17;
 assert.ok(t.restoreRun(snapshot));
 const s=t.state();assert.equal(s.run.route,'elite');assert.equal(s.clear,false);assert.equal(s.run.loot,17);
 assert.equal(s.enemies[0].hp,12);
 assert.ok(s.enemies.every(e=>forest.free(s.room,e.x,e.y,e.r)));
});

test('real elite waves populate every advertised monster and open connected doors only after the last kill',()=>{
 const {t,D,forest}=setup();t.begin();
 for(let seed=0;seed<24;seed++){
  for(const [floor,population] of [[6,3],[14,4],[17,3],[24,4],[28,5],[34,4]]){
   t.state().run.seed=seed;t.loadFloor(floor,'elite');
   const s=t.state();
   assert.equal(s.enemies.length,population);assert.equal(s.run.route,'elite');
   assert.ok(s.enemies.every(e=>s.room.forest||s.room.chapter?forest.free(s.room,e.x,e.y,e.r):D.free(s.room.blocks,e.x,e.y,e.r)));
   assert.equal(t.exitDoors().length,0);
  }
 }
 const s=t.state();s.run.roomThreat={next:0,turn:1,active:{id:"geyser",done:false,impact:s.clock+1}};
 for(const e of s.enemies)t.hit(e,100000,false,s.p,false);
 for(let i=0;i<24&&s.run.pending;i++){
  t.choosePower();t.closeModal();s.run.pending=0;
 }
 for(let i=0;i<90&&!t.state().clear;i++)t.tick(1/60);
 t.roomCleared();assert.ok(t.state().clear);
 assert.equal(s.run.roomThreat,undefined);
 const door=t.exitDoors()[0];assert.ok(door);
 s.p.x=door.x;s.p.y=132;
 const up={key:"ArrowUp",preventDefault(){}};
 t.gameKeyDown(up);
 assert.ok(t.enterDoor(door));assert.equal(t.state().floor,s.floor+1);
 const entry=t.state().p.y;
 t.tick(1/60);assert.ok(t.state().p.y<entry);
 t.gameKeyUp(up);
});

test('Jonathan as the real Gwerotaur grants the run yield bonus once and records the lore with Camille',()=>{
 const {t,els}=setup();t.begin();t.loadFloor(30);
 const s=t.state();s.run.next=1000000;assert.equal(s.save.camilleLore.gwer,'met');
 assert.equal(s.enemies.find(e=>e.chapterKind==='jonathan')?.name,'Jonathan, Le vrai Gwerotaur');
 for(let i=0;i<180;i++)t.tick(1/60);
 for(const e of s.enemies)t.hit(e,100000,false,s.p,false);
 s.run.pending=0;t.closeModal();
 for(let i=0;i<120&&!t.state().clear;i++)t.tick(1/60);
 assert.equal(t.state().save.camilleLore.gwer,'beaten');
 assert.equal(t.state().clear,true);assert.equal(t.exitDoors().length,0);
 const descend=els.get('modal').children[0].children.at(-1).children[1].onclick;
 descend();const streak=s.run.streak;assert.equal(streak,1);
 descend();assert.equal(s.run.streak,streak);
 const saved=t.resumeSnapshot();assert.ok(t.restoreRun(saved));
 assert.equal(t.state().run.streak,streak);
 assert.ok(t.exitDoors().length);
});

test('co-op host and guest share the elite room, spawned enemies and unlocked exits',()=>{
 const host=setup().t,guest=setup().t;
 host.role('host');host.begin();host.loadFloor(17,'elite');guest.role('guest');
 const transfer=()=>guest.receive(JSON.parse(JSON.stringify(host.snapshot())));
 transfer();guest.draw();
 assert.equal(guest.state().room.id,host.state().room.id);
 assert.equal(guest.state().enemies.map(e=>e.id).join(),host.state().enemies.map(e=>e.id).join());
 const s=host.state();s.run.next=1000000;
 for(const e of s.enemies)host.hit(e,100000,false,s.p,false);
 host.roomCleared();transfer();
 assert.ok(host.state().clear&&guest.state().clear);
 assert.equal(guest.exitDoors().map(d=>d.id).join(),host.exitDoors().map(d=>d.id).join());
});

test('inventory favorites survive normalization and protect the piece from recycling',()=>{
 const {B,X}=setup(),bag=B.normalize({});
 const item=drop(B,bag,'rose');item.locked=true;
 const saved=B.normalize(JSON.parse(JSON.stringify(bag)));
 const character={blops:saved,expansion:X.normalize({})};
 assert.equal(saved.gear[0].locked,true);assert.equal(X.recycle(character,item.id),false);
 assert.equal(saved.gear.length,1);
});

test('Archer and Mage saves resume as Anzalone with their gear, cards and progress intact',()=>{
 const key='valebrume-ultimate-roguelite-v1';
 for(const [role,kind] of [['archer','bow'],['mage','staff']]){
  const original=setup();original.t.begin();
  const resume=original.t.resumeSnapshot();resume.p.role=role;resume.p.weaponKind=kind;
  resume.p.damage=904;resume.p.hp=50;resume.p.max=100;resume.p.mastery=23;resume.run.loot=17;
  const sword=drop(original.B,original.t.state().save.blops,'rose');
  const archived={id:'legacy-'+kind,name:'Arme ancienne',templateId:'obsolete-'+kind,kind,rarity:3,enchant:4,cards:['cyan']};
  const input={...original.t.state().save,role,essence:231,resume};
  input.blops.gear.push(archived);input.blops.cards.rose=5;input.blops.equipped[kind]=archived.id;
  const {t,B}=setup(new Map([[key,JSON.stringify(input)]]));
  const state=t.state();
  assert.equal(state.save.role,'warrior');assert.equal(state.p.role,'warrior');
  assert.equal(state.p.weaponKind,'gloves');assert.equal(state.p.damage,19);
  assert.equal(state.p.mastery,23);assert.equal(state.p.hp,58);assert.equal(state.run.loot,17);
  assert.equal(state.save.essence,231);assert.equal(state.save.blops.cards.rose,5);
  assert.ok(state.save.blops.gear.some(e=>e.id===sword.id));
  const item=state.save.blops.gear.find(e=>e.id===archived.id);
  assert.equal(item.enchant,4);assert.equal(item.cards[0],'cyan');assert.equal(B.equip(state.save.blops,item.id),false);
  const roundTrip=B.normalize(JSON.parse(JSON.stringify(state.save.blops)));
  assert.equal(roundTrip.gear.find(e=>e.id===archived.id).cards[0],'cyan');
  assert.equal(roundTrip.cards.cyan,0);
 }
});

test('settings pause a solo fight and leave the cooperative simulation running',()=>{
 for(const online of [false,true]){
  const {t}=setup();if(online)t.role('host');
  t.begin();
  const clock=t.state().clock;
  t.settingsPanel();assert.equal(t.state().localOpen,true);assert.equal(t.snapshot().paused,false);
  t.tick(.025);
  assert.equal(t.state().clock>clock,online);
  t.closeLocal();t.tick(.025);
  assert.ok(t.state().clock>clock);
 }
});

function resumeLegacyJonathan(J,t){
 t.begin();t.loadFloor(30);
 const snapshot=t.resumeSnapshot();
 snapshot.enemies=[J.create(1,180,254)];snapshot.jonathanDialogue=1;
 assert.ok(t.restoreRun(snapshot));
}
test('legacy Jonathan dialogue pauses both phases and threshold hit never rolls',()=>{
 const {J,t,els}=setup();resumeLegacyJonathan(J,t);let s=t.state(),e=s.enemies[0]
 assert.equal(e.jonathan,true);assert.equal(s.enemies.length,1);assert.equal(s.jonathanDialogue,1);assert.equal(s.modal,true)
 assert.equal(els.get('jonathan-line').textContent,J.DIALOGUES[0]);const time=s.clock;t.tick(.05);assert.equal(t.state().clock,time)
 t.hit(e,100,false);assert.equal(e.hp,e.max)
 els.get('jonathan-continue').onclick();assert.equal(e.active,true);assert.equal(t.state().modal,false)
 e.cast=J.cast(e,s.p);t.hit(e,e.max/2,false);assert.equal(e.hp,e.max/2);assert.equal(e.cast,null);assert.equal(e.pending,null);assert.equal(t.state().jonathanDialogue,2)
 assert.equal(els.get('jonathan-line').textContent,J.DIALOGUES[1]);t.hit(e,1,false);assert.equal(e.hp,e.max/2)
 els.get('jonathan-continue').onclick();assert.equal(e.active,true);assert.equal(e.stage,2);assert.equal(e.transitioned,true)
 assert.equal(J.phaseAfterHit(e),false)
})
test('Jonathan probabilities, direct-only, successful cooldown and two population caps',()=>{
 const {J}=setup(),e=J.create(1,180,254),spot=()=>({x:60,y:160});e.stage=2;e.active=true
 assert.equal(J.roll(e,0,[],spot,()=>.9),null)
 assert.equal(J.roll(e,0,[],spot,()=>.1,true,false),null)
 assert.equal(J.roll(e,0,[],spot,()=>.20).summon,'mini');assert.equal(e.pending.color,'violet')
 assert.equal(J.complete(e,.5,()=>true),true);assert.equal(J.roll(e,2.49,[],spot,()=>.1),null)
 assert.equal(J.roll(e,2.5,Array.from({length:4},()=>({hp:1,jonathanSummon:'normal'})),spot,()=>.1),null)
 assert.equal(J.roll(e,2.5,[{hp:1,jonathanSummon:'mini'}],spot,()=>.21),null)
 assert.equal(J.roll(e,2.5,[],spot,()=>.21,false),null)
 assert.equal(J.roll(e,2.5,[],spot,()=>.22),null)
 const q=J.roll(e,2.5,[],spot,()=>.1);assert.equal(q.time,.5);assert.equal(J.complete(e,3,()=>false),false);assert.equal(e.lastSummon,.5)
})
test('Jonathan shuffled colors exhaust all eight once before reshuffle',()=>{
 const {J}=setup(),e=J.create(1,180,254),colors=[];e.stage=2;e.active=true
 for(let i=0;i<8;i++){const q=J.roll(e,i*3,[],()=>({x:60,y:160}),()=>.1);colors.push(q.color);assert.ok(J.complete(e,i*3+.5,()=>true))}
 assert.equal(new Set(colors).size,8);assert.ok(J.COLORS.every(k=>colors.includes(k)));assert.equal(e.bag.length,0)
})
test('legacy Jonathan palm and stomp geometry, normal red/violet distinct from mini, safe spawn and death cleanup',()=>{
 const {J,t,els}=setup();resumeLegacyJonathan(J,t);let s=t.state(),e=s.enemies[0]
 els.get('jonathan-continue').onclick();const c=J.cast(e,{x:e.x,y:e.y+70});assert.equal(c.kind,'jonathan-cone');assert.ok(J.hits({x:e.x,y:e.y+70,r:9},c));assert.equal(J.hits({x:e.x,y:e.y-70,r:9},c),false)
 assert.equal(J.cast(e,s.p).kind,'circle');assert.equal(t.jonathanSafe(s.p.x,s.p.y,17),false)
 t.hit(e,e.max/2,false);els.get('jonathan-continue').onclick()
 for(const [summon,color,radius] of [['normal','rouge',17],['normal','violet',17],['mini','violet',23]]){
  const cells=Array.from({length:42},(_,i)=>[60+(i%7)*40,158+Math.floor(i/7)*36])
  const [x,y]=cells.find(([x,y])=>t.jonathanSafe(x,y,radius))
  assert.ok(t.jonathanSpawn({summon,color,x,y,radius}))
 }
 s=t.state();assert.equal(s.enemies.filter(a=>a.jonathanSummon==='normal'&&a.type==='boss').length,0);assert.equal(s.enemies.filter(a=>a.jonathanSummon==='mini'&&a.type==='boss').length,1)
 e.pending={time:.2};t.hit(e,10000,false);assert.equal(e.pending,null);assert.equal(t.state().enemies.filter(a=>a.hp>0).length,0);assert.equal(t.state().clear,true);assert.ok(t.state().run.loot>0)
})

test('closing the door menu preserves the actual door offers, loot and the cleared room',()=>{
 const {t,els}=setup();
 t.begin();
 for(const e of t.state().enemies)e.hp=0;
 t.roomCleared();
 const original=t.state(),routes=t.plannedRoutes();
 assert.equal(routes,t.exitDoors());
 assert.ok(routes.length>=2);
 const rewards=[original.run.conquests,original.run.loot,original.run.earned,original.run.streak];
 t.interaction();
 t.interact();
 assert.equal(t.state().modal,true);
 const [firstMenu]=els.get('modal').children;
 const staleChoice=firstMenu.children[1].children[0];
 firstMenu.children[2].children[1].onclick();
 assert.equal(t.state().modal,false);
 assert.equal(t.state().floor,1);
 assert.equal(t.state().room,original.room);
 assert.equal(t.plannedRoutes(),routes);
 assert.deepEqual([original.run.conquests,original.run.loot,original.run.earned,original.run.streak],rewards);
 staleChoice.onclick();
 assert.equal(t.state().floor,1);
 t.interact();
 const [reopened]=els.get('modal').children;
 const buttons=reopened.children[1].children;
 assert.deepEqual(buttons.map(b=>b.dataset.action),Array.from(routes,r=>'route-'+r.id));
 buttons.find(b=>b.dataset.action==='route-combat').onclick();
 assert.equal(t.state().floor,2);
 assert.equal(t.state().run.route,'combat');
 assert.equal(t.state().clear,false);
 assert.deepEqual([original.run.conquests,original.run.loot,original.run.earned,original.run.streak],rewards);
});

test('legacy rooms can reopen the same routes from the cleared room and a checkpoint is only credited on departure',()=>{
 const {t,els}=setup();
 t.begin();t.loadFloor(5);t.state().room.mapArt='legacy';
 for(const e of t.state().enemies)e.hp=0;
 t.roomCleared();
 const original=t.state().run,streak=original.streak;
 const [firstMenu]=els.get('modal').children;
 assert.ok(t.plannedRoutes().some(r=>r.id==='return'));
 firstMenu.children[0].children[3].onclick();
 assert.equal(t.state().floor,5);
 assert.equal(original.streak,streak);
 t.interact();
 els.get('modal').children[0].children[1].children.find(b=>b.dataset.action==='route-combat').onclick();
 assert.equal(t.state().floor,6);
 assert.equal(original.streak,streak+1);
});
