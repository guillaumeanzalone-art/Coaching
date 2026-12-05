import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const drop=(B,bag,blop,rarity=0)=>B.collectKillLoot(bag,{hp:0,blop},1,0,(()=>{const numbers=[.5,0,rarity,.5];return ()=>numbers.shift()})())[0];
const read=n=>readFileSync(new URL('../public/valebrume/ultimate/'+n,import.meta.url),'utf8')
function setup(storage=new Map()){
 const noop=()=>{},ctx=new Proxy({}, {get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})
 const el=()=>({classList:{add:noop,remove:noop,toggle:noop},style:{setProperty:noop},hidden:false,disabled:false,children:[],dataset:{},getContext:()=>ctx,querySelector:()=>el(),append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener:noop,setAttribute:noop,insertBefore:noop,focus:noop})
 const els=new Map(),window={addEventListener:noop},document={body:el(),hidden:false,getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,addEventListener:noop}
 const sandbox=vm.createContext({window,document,parent:window,location:{search:'?test=1',origin:'https://test.invalid'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:class{},performance:{now:()=>1000},setInterval:noop,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,URLSearchParams})
 for(const [,file] of read('index.html').matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g))if(file!=='game.js')vm.runInContext(read(file),sandbox)
 const hook='window.__test={begin,loadFloor,enemyThink,hit,tick,draw,jonathanSpawn,jonathanSafe,roomCleared,gearPanel,town,lucine,paragon,forge,advanceSouls,gearHit,dmgPlayer,restoreRun,resumeSnapshot,requestBasicAttack,startTownTraining,finishTownTraining,dodge,state:()=>({p,mode,floor,enemies,shots,run,modal,save,room,effects,hazards,shownEssence,souls,jonathanDialogue,clear,clock}),closeModal};'
 vm.runInContext(read('game.js').replace(/\}\)\(\);\s*$/,hook+'})();'),sandbox)
 return {B:sandbox.VBBlops,P:sandbox.VBProgression,T:sandbox.VBTwins,U:sandbox.VBUndead,J:sandbox.VBJonathan,H:sandbox.VBEncounterHealth,A:sandbox.VBAmore,els,t:window.__test}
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
test('first ten floors use the planned enemy lineup and the royal boss stays on 15',()=>{
 const {B,t}=setup();t.begin()
 for(let n=1;n<=10;n++){t.loadFloor(n);assert.equal(t.state().enemies.map(e=>e.blop).join(),B.floors[n].join())}
 t.loadFloor(15);assert.equal(t.state().enemies[0].blop,'rouge')
 t.loadFloor(16);assert.ok(t.state().enemies.length>0);t.loadFloor(20);assert.ok(t.state().enemies.some(e=>e.type==='boss'))
})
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
 s.p.x=180;s.p.y=300;e.x=180;e.y=250;e.cd=0;t.enemyThink(e,.01)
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
 const c=T.stage(a,p,'squadron',0,()=>true);assert.equal(c.time,.86);assert.equal(c.zones.length,3)
 b.hp=0;T.resolveRage([a,b]);assert.equal(c.damage,8);
 const rage=T.stage(a,p,'squadron',0,()=>true);assert.equal(rage.zones.length,5);assert.equal(rage.damage,12)
 const burger=T.stage(T.create('noan',3,250,180),p,'rain',0,()=>true);p.x=220;p.y=320
 assert.equal(burger.zones[0].x,180);assert.equal(burger.zones[0].y,300);assert.equal(burger.damage,12)
})
test('live tick: both elimination orders and simultaneous death release loot only after both die',()=>{
 for(const first of [0,1]){
 const fixture=setup(),{t,H}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);let s=t.state(),a=s.enemies[first],b=s.enemies[1-first],essence=s.save.essence
 assert.equal(a.hp,H.config.twins[a.twin]);assert.equal(b.hp,H.config.twins[b.twin]);assert.ok(s.enemies[0].cd<s.enemies[1].cd)
 b.hp=37;t.hit(a,1000,false);assert.equal(s.save.essence,essence);assert.equal(b.enraged,false)
 t.tick(.016);assert.equal(b.enraged,true);assert.equal(b.damage,first===0?24:16);assert.equal(b.hp,37);assert.equal(t.state().run.loot,0)
 t.tick(.016);assert.equal(b.damage,first===0?24:16)
 t.hit(b,1000,false);t.tick(.016);assert.ok(t.state().run.loot>0);assert.ok(t.state().save.essence>essence)
 }
 const fixture=setup(),u=fixture.t;u.begin();u.loadFloor(20);acceptTwinIntro(fixture);const e=u.state().enemies;u.hit(e[0],1000,false);u.hit(e[1],1000,false);u.tick(.016);assert.equal(e[0].enraged,false);assert.equal(e[1].enraged,false);assert.ok(u.state().run.loot>0)
})
test('live plane collision consumes projectile on first contact; burger target is fixed',()=>{
 const fixture=setup(),{T,t}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);let s=t.state(),p=s.p,a=s.enemies[0],b=s.enemies[1]
 p.inv=0;p.attack=100;a.cd=b.cd=100
 s.shots.push({x:p.x-2,y:p.y,vx:155,vy:0,d:8,ttl:3,enemy:true,r:5,twinProjectile:'plane',enraged:false})
 const hp=p.hp;t.tick(.016);assert.equal(p.hp,hp-8);assert.equal(t.state().shots.filter(x=>x.twinProjectile==='plane').length,0)
 p.inv=0;b.cast=T.stage(b,p,'rain',0,()=>true);const targetX=b.cast.zones[0].x;p.x=targetX-60
 t.enemyThink(b,.87);assert.equal(p.hp,hp-8);assert.equal(b.cast.index,1)
 assert.ok(t.state().effects.some(x=>x.kind==='twin-impact'&&x.x===targetX))
})

test('twins dialogue resumes at the same line and pauses the encounter',()=>{
 const fixture=setup(),{T,t,els}=fixture;t.begin();t.loadFloor(20);
 assert.equal(t.state().room.mapArt,'twins-crypt')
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
     if(z.kind==='line')assert.ok(roomFree(z.tx,z.ty)&&z.width<=14)
     else assert.ok(z.radius<=30)
    }
   }
   assert.equal(waves,pattern.steps.length+(enraged&&pattern.steps.length>=3?1:0))
  }
 }
})

test('Noan can be interrupted and the two bosses never start parallel patterns',()=>{
 const fixture=setup(),{T,t}=fixture;t.begin();t.loadFloor(20);acceptTwinIntro(fixture);
 let s=t.state(),[joe,noan]=s.enemies;
 noan.hp=70;noan.cast=T.stage(noan,s.p,'debt',0,()=>true)
 t.hit(noan,3,false,s.p);assert.equal(noan.cast,null);assert.ok(noan.hp<70)
 joe.cd=noan.cd=0;t.tick(1.12)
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
 const {t}=setup(),s=t.state(),p=s.p;
 Object.assign(p,{x:268,y:614,fx:0,fy:-1,face:4});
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
 const storage=new Map(),{t}=setup(storage),p=t.state().p;
 Object.assign(p,{x:268,y:614,fx:0,fy:-1,face:4,mastery:10});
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
 const {t}=setup(),{p,save}=t.state();
 save.paragonV3.owned=['celerity-1','celerity-2'];
 Object.assign(p,{x:321,y:651,fx:0,fy:-1,face:4});
 t.startTownTraining('gloves');
 t.dodge();assert.ok(p.dash>0&&p.mastery<100)
 t.requestBasicAttack();
 for(let i=0;i<16;i++)t.tick(1/60)
 assert.equal(p.flowSwing?.move.name,'Coup de pied volant')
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
 for(const n of [25]){t.loadFloor(n);assert.ok(t.state().enemies.some(e=>e.type==='boss'));assert.ok(t.state().enemies.some(e=>e.undead==='revenant'))}
 t.loadFloor(30);assert.ok(t.state().enemies.some(e=>e.jonathan));t.loadFloor(31);assert.ok(t.state().enemies.length>0)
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
 e.x=180;e.y=250;s.p.x=180;s.p.y=300;s.p.inv=0;e.cd=0
 t.enemyThink(e,.016);assert.equal(e.cast.kind,'circle');assert.equal(e.cast.time,1.15);assert.equal(e.cast.y,300)
 const hp=s.p.hp;s.p.x=245;t.enemyThink(e,1.16);assert.equal(s.p.hp,hp);assert.equal(e.cast,null)
})

test('Jonathan dialogue pauses both phases and threshold hit never rolls',()=>{
 const {J,t,els}=setup();t.begin();t.loadFloor(30);let s=t.state(),e=s.enemies[0]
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
test('Jonathan palm and stomp geometry, normal red/violet distinct from mini, safe spawn and death cleanup',()=>{
 const {J,t,els}=setup();t.begin();t.loadFloor(30);let s=t.state(),e=s.enemies[0]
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
