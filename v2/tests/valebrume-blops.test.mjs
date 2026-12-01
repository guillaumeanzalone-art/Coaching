import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=n=>readFileSync(new URL('../public/valebrume/ultimate/'+n,import.meta.url),'utf8')
function setup(){
 const noop=()=>{},ctx=new Proxy({}, {get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})
 const el=()=>({style:{setProperty:noop},hidden:false,disabled:false,children:[],dataset:{},getContext:()=>ctx,querySelector:()=>el(),append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},addEventListener:noop,setAttribute:noop,insertBefore:noop,focus:noop})
 const els=new Map(),storage=new Map(),window={addEventListener:noop},document={hidden:false,getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,addEventListener:noop}
 const sandbox=vm.createContext({window,document,parent:window,location:{search:'?test=1',origin:'https://test.invalid'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:class{},performance:{now:()=>1000},setInterval:noop,requestAnimationFrame:noop,URLSearchParams})
 vm.runInContext(read('blops.js'),sandbox)
 vm.runInContext(read('progression.js'),sandbox)
 vm.runInContext(read('twins.js'),sandbox)
 vm.runInContext(read('undead.js'),sandbox)
 vm.runInContext(read('jonathan.js'),sandbox)
 const hook='window.__test={begin,loadFloor,blopBossThink,enemyThink,hit,tick,draw,jonathanSpawn,jonathanSafe,roomCleared,gearPanel,town,lucine,paragon,forge,enchantPanel,advanceSouls,state:()=>({p,mode,floor,enemies,shots,run,modal,save,room,effects,hazards,shownEssence,souls,jonathanDialogue,clear,clock}),closeModal};'
 vm.runInContext(read('game.js').replace(/\}\)\(\);\s*$/,hook+'})();'),sandbox)
 return {B:sandbox.VBBlops,P:sandbox.VBProgression,T:sandbox.VBTwins,U:sandbox.VBUndead,J:sandbox.VBJonathan,els,t:window.__test}
}
test('Blop drop odds and independent rarity roll',()=>{
 const {B}=setup(),rng=values=>()=>values.shift()??.99
 const d=B.rollDrops('cyan',rng([.004999,.9995,.999,.999]))
 assert.equal(d.length,1);assert.equal(d[0].kind,'sword');assert.equal(d[0].color,'cyan');assert.equal(d[0].rarity,5)
 assert.equal(B.rollDrops('cyan',rng([.005,.9,.9])).length,0)
 assert.equal(B.rollDrops('bleu',rng([.9,.9,.009]))[0].kind,'card')
 assert.equal(B.rarity.reduce((n,r)=>n+r.weight,0),100)
})
test('individual equipment persists and cards apply only to compatible equipped gear',()=>{
 const {B}=setup(),s=B.normalize({}),sword=B.grant(s,{kind:'sword',color:'bleu',rarity:5}),armor=B.grant(s,{kind:'armor',color:'cyan',rarity:2})
 for(const color of ['cyan','bleu','orange','cyan'])B.grant(s,{kind:'card',color})
 B.equip(s,sword.id);B.equip(s,armor.id)
 assert.ok(B.socket(s,sword.id,'bleu')&&B.socket(s,sword.id,'orange')&&B.socket(s,sword.id,'cyan'))
 assert.equal(B.socket(s,sword.id,'cyan'),false);assert.ok(B.socket(s,armor.id,'cyan'))
 const stats=B.stats(B.normalize(JSON.parse(JSON.stringify(s))),'warrior')
 assert.equal(stats.damage,27);assert.equal(stats.crit,.1);assert.equal(stats.steal,.03);assert.equal(stats.hp,16)
 assert.equal(B.stats(s,'archer').damage,0);assert.ok(B.unsocket(s,sword.id,0));assert.equal(s.cards.bleu,1)
})
test('all 15 floors use the planned enemy lineup and the endless dungeon continues',()=>{
 const {B,t}=setup();t.begin()
 for(let n=1;n<=15;n++){t.loadFloor(n);assert.equal(t.state().enemies.map(e=>e.blop).join(),B.floors[n].join())}
 t.loadFloor(16);assert.ok(t.state().enemies.length>0);t.loadFloor(20);assert.ok(t.state().enemies.some(e=>e.type==='boss'))
})
test('violet drops three jam blops and fires five mechanical bolts',()=>{
 const {t}=setup();t.begin();t.loadFloor(8);const e=t.state().enemies[0]
 e.cd=0;t.blopBossThink(e,.01);assert.equal(e.cast.kind,'jam');assert.equal(e.cast.zones.length,3)
 t.blopBossThink(e,1.3);assert.equal(t.state().effects.filter(x=>x.kind==='jam').length,3)
 e.cd=0;t.blopBossThink(e,.01);assert.equal(e.cast.kind,'fan')
 t.blopBossThink(e,1);assert.equal(t.state().shots.filter(s=>s.bolt).length,5)
})
test('royal seven-color ring and actual wall impact trigger bounded reinforcements',()=>{
 const {t}=setup();t.begin();t.loadFloor(15);const e=t.state().enemies[0]
 e.cd=0;t.blopBossThink(e,.01);assert.equal(e.cast.kind,'radial');t.blopBossThink(e,1.2)
 assert.equal(new Set(t.state().shots.map(s=>s.color)).size,7)
 e.cd=0;t.blopBossThink(e,.01);assert.equal(e.cast.kind,'line');t.blopBossThink(e,1.1);assert.ok(e.rush)
 for(let i=0;i<150&&e.rush;i++)t.blopBossThink(e,1/60)
 const adds=t.state().enemies.filter(e=>e.summoned);assert.ok(adds.length>0&&adds.length<=3);assert.ok(adds.some(e=>e.blop==='rose'))
})
test('blue area control and gear panel are integrated',()=>{
 const {t}=setup();t.begin();t.loadFloor(9);const s=t.state(),e=s.enemies.find(e=>e.blop==='bleu')
 s.p.x=180;s.p.y=300;e.x=180;e.y=250;e.cd=0;t.enemyThink(e,.01)
 assert.equal(e.cast?.kind,'bluezone');t.enemyThink(e,1.2);assert.ok(t.state().hazards.some(h=>h.kind==='circle'))
 t.town();t.gearPanel();assert.ok(t.state().modal);t.closeModal();t.draw()
})

test('legacy upgrades refunded at original prices once and inventory preserved',()=>{
 const {B,P}=setup(),s={essence:12,damage:3,vitality:2,blops:B.normalize({})};
 const item=B.grant(s.blops,{kind:'sword',color:'rose',rarity:0});B.equip(s.blops,item.id)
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
 const {B,P}=setup(),s={essence:99999,blops:B.normalize({seals:3})},e=B.grant(s.blops,{kind:'sword',color:'bleu',rarity:0})
 assert.equal(P.quote(e).chance,1);assert.ok(P.enchant(s,e.id,0,false,()=>.999).success)
 assert.equal(P.quote(e).chance,.75);assert.equal(P.enchant(s,e.id,1,false,()=>.75).success,false)
 assert.equal(e.enchant,1)
 for(let i=1;i<4;i++)assert.ok(P.enchant(s,e.id,i,true,()=>.999).success)
 assert.equal(e.enchant,4);assert.equal(s.blops.seals,0);assert.equal(P.enchant(s,e.id,4,true),null)
 B.equip(s.blops,e.id);assert.equal(B.stats(B.normalize(JSON.parse(JSON.stringify(s.blops))),'warrior').damage,7)
})
test('royal seal has exact 1% rate even with drop bonuses',()=>{
 const {B}=setup();let seq=[.9,.9,.9,.00999];assert.ok(B.rollDrops('rouge',()=>seq.shift(),.05).some(e=>e.kind==='seal'))
 seq=[.9,.9,.9,.01];assert.equal(B.rollDrops('rouge',()=>seq.shift(),.05).some(e=>e.kind==='seal'),false)
})
test('essences granted once per kill; display changes when soul reaches counter; town UI works',()=>{
 const {t}=setup();t.begin();assert.equal(t.state().p.damage,15)
 const s=t.state(),base=s.save.essence,e=s.enemies[0];t.hit(e,1000,false)
 assert.equal(t.state().save.essence,base+1);assert.equal(t.state().shownEssence,base)
 t.advanceSouls(.7);assert.equal(t.state().shownEssence,base+1)
 t.hit(e,1000,false);assert.equal(t.state().save.essence,base+1)
 t.town();t.lucine();assert.ok(t.state().modal);t.paragon();t.forge();t.gearPanel();t.closeModal();t.draw()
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
test('twins: telegraph times and old projectile damage remain unchanged',()=>{
 const {T}=setup(),a=T.create('jole',1,100,180),b=T.create('noan',2,250,180),p={x:180,y:300}
 const c=T.prepare(a,p,()=>true),shots=T.planes(c);assert.equal(c.time,.65);assert.equal(shots.length,3);assert.ok(shots.every(s=>s.d===8&&!s.enraged))
 b.hp=0;T.resolveRage([a,b]);assert.ok(shots.every(s=>s.d===8));assert.ok(T.planes(T.prepare(a,p,()=>true)).every(s=>s.d===16&&s.enraged))
 const burger=T.prepare(T.create('noan',3,250,180),p,()=>true);p.x=220;p.y=320
 assert.equal(burger.x,180);assert.equal(burger.y,300);assert.equal(burger.time,.85);assert.equal(burger.damage,12)
})
test('live tick: both elimination orders and simultaneous death release loot only after both die',()=>{
 for(const first of [0,1]){
 const {t}=setup();t.begin();t.loadFloor(20);let s=t.state(),a=s.enemies[first],b=s.enemies[1-first],essence=s.save.essence
 assert.equal(a.hp,100);assert.equal(b.hp,100);assert.ok(s.enemies[0].cd<s.enemies[1].cd)
 b.hp=37;t.hit(a,1000,false);assert.equal(s.save.essence,essence);assert.equal(b.enraged,false)
 t.tick(.016);assert.equal(b.enraged,true);assert.equal(b.damage,first===0?24:16);assert.equal(b.hp,37);assert.equal(t.state().run.loot,0)
 t.tick(.016);assert.equal(b.damage,first===0?24:16)
 t.hit(b,1000,false);t.tick(.016);assert.ok(t.state().run.loot>0);assert.ok(t.state().save.essence>essence)
 }
 const u=setup().t;u.begin();u.loadFloor(20);const e=u.state().enemies;u.hit(e[0],1000,false);u.hit(e[1],1000,false);u.tick(.016);assert.equal(e[0].enraged,false);assert.equal(e[1].enraged,false);assert.ok(u.state().run.loot>0)
})
test('live plane collision consumes projectile on first contact; burger target is fixed',()=>{
 const {T,t}=setup();t.begin();t.loadFloor(20);let s=t.state(),p=s.p,a=s.enemies[0],b=s.enemies[1]
 p.inv=0;p.attack=100;a.cd=b.cd=100
 s.shots.push({x:p.x-2,y:p.y,vx:155,vy:0,d:8,ttl:3,enemy:true,r:5,twinProjectile:'plane',enraged:false})
 const hp=p.hp;t.tick(.016);assert.equal(p.hp,hp-8);assert.equal(t.state().shots.filter(x=>x.twinProjectile==='plane').length,0)
 p.inv=0;b.cast=T.prepare(b,p,()=>true);const targetX=b.cast.x;p.x=targetX-60
 t.enemyThink(b,.86);assert.equal(p.hp,hp-8);assert.equal(b.cast,null)
 assert.ok(t.state().effects.some(x=>x.kind==='twin-impact'&&x.x===targetX))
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
 assert.ok(t.jonathanSpawn({summon:'normal',color:'rouge',x:60,y:160,radius:17}));assert.ok(t.jonathanSpawn({summon:'normal',color:'violet',x:300,y:160,radius:17}))
 assert.ok(t.jonathanSpawn({summon:'mini',color:'violet',x:60,y:330,radius:23}))
 s=t.state();assert.equal(s.enemies.filter(a=>a.jonathanSummon==='normal'&&a.type==='boss').length,0);assert.equal(s.enemies.filter(a=>a.jonathanSummon==='mini'&&a.type==='boss').length,1)
 e.pending={time:.2};t.hit(e,10000,false);assert.equal(e.pending,null);assert.equal(t.state().enemies.length,0);assert.equal(t.state().clear,true);assert.ok(t.state().run.loot>0)
})
