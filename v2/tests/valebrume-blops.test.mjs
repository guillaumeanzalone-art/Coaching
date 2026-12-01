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
 const hook='window.__test={begin,loadFloor,blopBossThink,enemyThink,hit,draw,roomCleared,gearPanel,town,lucine,paragon,forge,enchantPanel,advanceSouls,state:()=>({p,mode,floor,enemies,shots,run,modal,save,room,effects,hazards,shownEssence,souls}),closeModal};'
 vm.runInContext(read('game.js').replace(/\}\)\(\);\s*$/,hook+'})();'),sandbox)
 return {B:sandbox.VBBlops,P:sandbox.VBProgression,t:window.__test}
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
