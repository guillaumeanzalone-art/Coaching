import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read=n=>readFileSync(new URL('../public/valebrume/ultimate/'+n,import.meta.url),'utf8')
function setup(){
 const noop=()=>{},ctx=new Proxy({}, {get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})
 const el=()=>({style:{},hidden:false,disabled:false,children:[],dataset:{},getContext:()=>ctx,querySelector:()=>el(),append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},addEventListener:noop,setAttribute:noop,insertBefore:noop,focus:noop})
 const els=new Map(),storage=new Map(),window={addEventListener:noop},document={hidden:false,getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,addEventListener:noop}
 const sandbox=vm.createContext({window,document,parent:window,location:{search:'?test=1',origin:'https://test.invalid'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:class{},performance:{now:()=>1000},setInterval:noop,requestAnimationFrame:noop,URLSearchParams})
 vm.runInContext(read('blops.js'),sandbox)
 const hook='window.__test={begin,loadFloor,blopBossThink,enemyThink,hit,draw,roomCleared,gearPanel,town,state:()=>({p,mode,floor,enemies,shots,run,modal,save,room,effects,hazards}),closeModal};'
 vm.runInContext(read('game.js').replace(/\}\)\(\);\s*$/,hook+'})();'),sandbox)
 return {B:sandbox.VBBlops,t:window.__test}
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
