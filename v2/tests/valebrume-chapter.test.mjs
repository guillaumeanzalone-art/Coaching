import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const folder=new URL('../public/valebrume/ultimate/',import.meta.url)
const app=vm.createContext({})
// Older Android WebViews do not provide these built-ins.
vm.runInContext('delete Array.prototype.findLast; delete Object.hasOwn',app)
for(const file of ['chapter/pve.js','chapter/roster.js','chapter/animations.js','chapter/terrain.js','chapter/art.js','chapter/combat.js',
 'chapter/room-plans.js','chapter/imported-rooms.js','chapter/rooms.js','dungeon-layouts.js','forest/layout.js','chapter/music.js','blops.js','chapter/room-threats.js']){
 vm.runInContext(readFileSync(new URL(file,folder),'utf8'),app,{filename:file})
}
const R=app.VBChapterRoster,C=app.VBChapterCombat,Art=app.VBChapterArt,Rooms=app.VBChapterRooms

test('PixelLab native export rows match the rendered PNG cells and eight rotation views',()=>{
 for(const [key,d] of Object.entries(Art.assets)){
  assert.equal(d.directions.length,8,key)
  assert.ok(d.cell[0]>=d.native[0]&&d.cell[1]>=d.native[1],key)
  for(const [name,columns,lines] of [
   ['base',d.directions.length,1],
   ...Object.entries(d.clips).map(([name,clip])=>[name,Math.max(...clip.rows.map(row=>row.frames)),clip.rows.length]),
  ]){
   const image=readFileSync(new URL('chapter/'+key+'/'+name+'.png',folder))
   assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[columns*d.cell[0],lines*d.cell[1]],key+' '+name)
  }
 }
 for(const [key,d] of Object.entries(app.VBChapterTiles)){
  assert.equal(d.cells.filter(Boolean).length,16,key)
  assert.equal(new Set(d.cells.map(cell=>cell.join())).size,16,key)
 }
})

test('catacomb and lava layouts keep gates and spawn areas connected across seeds',()=>{
 const shapes=new Set(),sizes=new Set(),formats=new Set(),imports=new Set()
 for(let seed=0;seed<18;seed++){
  let previous=null
  for(let f=16;f<=45;f++){
   const elite=(f+seed)%4===0
   const room=Rooms.layout(f,seed,previous,elite)
   assert.equal(JSON.stringify(room),JSON.stringify(Rooms.layout(f,seed,previous,elite)))
   const check=app.VBForestLayout.survey(room,18)
   assert.ok(check,'Unreachable gate on '+room.id)
   assert.ok(!room.id.endsWith('-open'),room.id)
   assert.ok(room.chapter.props.length>=1||room.chapter.art,room.id)
   for(const [x,y] of room.spawn)assert.ok(check.has(x,y)&&app.VBForestLayout.free(room,x,y,20),room.id)
   shapes.add(room.layout);sizes.add(room.chapter.bounds.w)
   formats.add(room.chapter.format)
   if(room.chapter.art)imports.add(room.chapter.art.key)
   assert.notEqual(room.layout,previous)
   previous=room.layout
  }
 }
 assert.ok(shapes.size>=12);assert.ok(sizes.size>=3)
 assert.equal(imports.size,8,JSON.stringify([...imports]))
 assert.deepEqual([...formats].sort(),['ambush','arena','combat','corridor','elite'])
 for(let f=31;f<=45;f++)for(const elite of [false,true])for(const id of R.wave(f,elite,f*41)){
  assert.ok(f>=R.lava[id].first&&f<=R.lava[id].last)
 }
})

function duel(data){
 let t=0
 const hero={x:170,y:130,r:10,hp:9000},ally={x:260,y:210,r:10,hp:9000}
 const enemy=C.make(data,1,190,100,-10)
 const shots=[],impacts=[],events=[]
 const world={
  clock:()=>t,targets:()=>[hero,ally],targetKey:p=>p===hero?'host':'guest',
  free:(x,y,r)=>x-r>0&&x+r<340&&y-r>0&&y+r<290,line:()=>true,
  move(a,dx,dy){if(this.free(a.x+dx,a.y+dy,a.r)){a.x+=dx;a.y+=dy}},
  pursue(){},shot:(...args)=>shots.push(args),damage:(actor,n)=>{impacts.push(actor);actor.hp-=n},
  effect:(...args)=>events.push(args),shake(){},summon:(...args)=>events.push(args),clearProjectiles(e,fade){if(!fade)shots.length=0},
 }
 const advance=(time,e=enemy)=>{while(t+.0001<time){const dt=Math.min(.01,time-t);t+=dt;C.think(e,dt,world)}}
 return {hero,ally,enemy,shots,impacts,events,advance,world}
}
test('imp projectiles and magmablob death impact are frame events and replay-safe',()=>{
 const imp=duel(R.lava.imp)
 imp.hero.y=197;imp.enemy.cd=0;imp.advance(.01)
 const end=imp.enemy.chapter.action.ends
 imp.advance(end-.011);assert.equal(imp.shots.length,0)
 imp.advance(end+.01);assert.equal(imp.shots.length,1)
 const restored=JSON.parse(JSON.stringify(imp.enemy));imp.advance(end+.30,restored)
 assert.equal(imp.shots.length,1)
 const magma=duel(R.lava.magmablob);magma.hero.x=191;magma.hero.y=112
 magma.enemy.hp=0;C.dead(magma.enemy,0)
 magma.advance(.61);assert.equal(magma.impacts.length,0)
 magma.advance(.64);assert.equal(magma.impacts.length,1)
 magma.advance(.98);assert.equal(magma.impacts.length,1)
})

test('Jonathan charge locks its course and hitting a wall opens a punish window',()=>{
 const d=duel(R.custom(30))
 d.hero.x=191;d.hero.y=220;d.enemy.cd=0;d.advance(.01)
 const target=JSON.stringify(d.enemy.chapter.action.pos)
 d.hero.x=260;d.hero.y=105;d.advance(.5)
 assert.equal(JSON.stringify(d.enemy.chapter.action.pos),target)
 d.advance(3.2)
 assert.ok(d.enemy.chapter.staggerUntil>3.2)
 assert.ok(C.incoming(d.enemy,d.hero,100,3.2)>100)
 assert.ok(d.impacts.filter(v=>v===d.hero).length<=1)
})

test('every dedicated boss move releases on its warning beat and then exposes a recovery',()=>{
 for(const [kind,floor] of [['jonathan',30],['portier',38],['yannick',45],['solar',45],['celia',55],['flop',85],['louis',95],['jester',110],['serena',null]])for(const [i,move] of C.moves[kind].entries()){
  const d=duel(floor?R.custom(floor):R.practice.serena),e=d.enemy,s=e.chapter;
  if(kind==='solar'){s.solar=true;s.transitioned=true;e.hp=e.max*.48;}
  d.hero.x=190;d.hero.y=150;d.ally.hp=0;
  s.phase=kind==="solar"?2:0;s.chain=[i];s.turn=1;e.cd=0;
  d.advance(.01);
  assert.equal(s.action.label,move.label);
  const cast=s.action;
  d.advance(cast.ends-.021);
  assert.equal(d.shots.length+d.impacts.length+d.events.length,0,move.label);
  d.advance(cast.ends+.011);
  if(move.event==='dash')assert.ok(s.dash,move.label);
  else assert.ok(d.events.length+d.shots.length+d.impacts.length>0,move.label);
  for(let t=cast.ends+.02;t<cast.ends+4;t+=.01){
   d.advance(t);
   if(s.vulnerableUntil>t)break;
  }
  assert.ok(s.vulnerableUntil>0,move.label);
  assert.ok(C.incoming(e,d.hero,10,s.vulnerableUntil-.04)>10,move.label);
 }
})

test('Portier keeps one phase finale, and a solar combo stages three separate warnings',()=>{
 const hot=duel(R.custom(38)),h=hot.enemy.chapter;
 hot.enemy.hp=hot.enemy.max*.25;hot.enemy.cd=0;
 hot.advance(.45);assert.equal(h.phase,3);assert.equal(h.action,undefined);
 hot.advance(.65);assert.equal(h.action.label,C.special.label);
 hot.advance(6);assert.ok(h.usedSpecial);assert.notEqual(h.action?.label,C.special.label);

 const sun=duel(R.custom(45)),e=sun.enemy,s=e.chapter;
 e.hp=e.max*.27;e.cd=0;s.solar=s.transitioned=true;s.phase=2;
 sun.hero.x=190;sun.hero.y=157;sun.ally.hp=0;
 const seen=[];
 for(let t=.01;t<9;t+=.01){
  sun.advance(t);
  const q=s.action;
  if(q&&seen.at(-1)!==q)seen.push(q);
  if(seen.length>=3&&s.openingUntil>t)break;
 }
 assert.deepEqual(seen.map(q=>q.label),['Jugement de midi','Lame solaire','Explosion coronale']);
 assert.ok(seen[1].at>seen[0].ends&&seen[2].at>seen[1].ends);
 assert.ok(s.openingUntil>seen[2].ends);
})

test('Yannick’s solar ring gives both a safe center and an exit beyond the warning',()=>{
 for(const [distance,hit] of [[35,false],[79,true],[135,false]]){
  const d=duel(R.custom(45)),e=d.enemy,s=e.chapter;
  s.solar=s.transitioned=true;s.phase=3;s.chain=[9];e.hp=e.max*.12;e.cd=0;
  d.hero.x=155;d.hero.y=130;d.ally.hp=0;
  d.advance(.01);const q=s.action;
  d.hero.x=e.x;d.hero.y=e.y+distance;
  d.advance(q.ends+.01);
  assert.equal(d.impacts.includes(d.hero),hit);
 }
})

test('four phase thresholds and combo bounds apply to every named chapter boss except the story gag',()=>{
 const pve=app.VBChapterPve;
 for(const [kind,rule] of Object.entries(pve.rules)){
  assert.deepEqual([.99,.75,.50,.25].map(hp=>pve.phase(rule,hp)),[0,1,2,3],kind);
  const all=rule.rotations.flat().concat(...rule.chains.flatMap(chains=>Object.values(chains)));
  assert.ok(all.every(i=>C.moves[kind][i]),kind);
  assert.ok(rule.chains.flatMap(chains=>Object.values(chains)).every(chain=>chain.length<=4),kind);
 }
 assert.equal(C.moves.nameless,undefined);
 assert.ok(C.moves.serena.some(move=>move.event==='blink'));
})

test('environmental warnings only commit with escape paths on the authored floors',()=>{
 const threats=app.VBRoomThreats,F=app.VBForestLayout;
 const seen=new Set();
 for(const [floor,slots] of [[11,1],[19,4],[32,4],[48,2]]){
  for(let seed=0;seed<6;seed++){
   const room=floor<16?F.layout(floor,seed):floor<46?Rooms.layout(floor,seed,null):null;
   const free=(x,y,r)=>room?F.free(room,x,y,r):x>=22+r&&x<=338-r&&y>=108+r&&y<=400-r;
   const positions=room?.spawn||[[110,160],[180,255],[280,330]];
   for(const [x,y] of positions.slice(0,6)){
    const hero={x,y,r:9,speed:111};
    const arena={free,targets:[hero]};
    for(let i=0;i<slots;i++){
     const q=threats.plan(threats.family(floor),i,floor,hero,arena,30);
     if(!q)continue;
     seen.add(q.id);assert.ok(q.impact>=30.9);
     assert.ok(threats.escape(q,hero,arena));
     assert.ok(free(q.x,q.y,3));
    }
   }
  }
 }
 assert.equal(seen.size,11);
 const hero={x:180,y:200,r:9,speed:111};
 assert.equal(threats.plan('lava',0,36,hero,{targets:[hero],free:(x,y)=>x===180&&y===200},0),null);
})

test('environmental impacts survive serialization, apply once and release the attack slot',()=>{
 const threats=app.VBRoomThreats,hero={x:180,y:200,r:9,speed:111};
 const input={kind:'catacomb',floor:16,elite:true,blocked:false};
 let now=0,hits=0,cues=0;
 const world={targets:[hero],key:()=>0,clock:()=>now,free:()=>true,line:()=>true,damage:()=>hits++,cue:()=>cues++,impact(){}};
 let state={next:0,turn:0,active:null};
 threats.tick(state,{...input,blocked:true},world,now);
 assert.equal(state.active,null);
 threats.tick(state,input,world,now);
 assert.equal(cues,1);assert.ok(threats.engaged(state,now));
 now=state.active.impact-.01;threats.tick(state,input,world,now);assert.equal(hits,0);
 now+=.011;threats.tick(state,input,world,now);assert.equal(hits,1);
 state=JSON.parse(JSON.stringify(state));
 now+=.12;threats.tick(state,input,world,now);assert.equal(hits,1);
 now+=.5;threats.tick(state,input,world,now);assert.equal(state.active,null);
})

test('a lava meteor announces the second impact afresh and checks escape from the new position',()=>{
 const threats=app.VBRoomThreats,hero={x:180,y:200,r:9,speed:111};
 const input={kind:'lava',floor:36};
 let now=0,hits=0,cues=0;
 const world={targets:[hero],key:()=>0,clock:()=>now,free:()=>true,line:()=>true,damage:()=>hits++,cue:()=>cues++,impact(){}};
 const state={next:0,turn:3,active:null};
 threats.tick(state,input,world,now);
 const first=state.active;assert.equal(first.id,'meteor');
 now=first.impact+.01;threats.tick(state,input,world,now);assert.equal(hits,1);
 hero.x=115;
 now=first.until+.01;threats.tick(state,input,world,now);
 assert.equal(cues,2);assert.equal(hits,1);
 assert.ok(state.active.impact>now+1&&threats.escape(state.active,hero,world));
 now=state.active.impact+.01;threats.tick(state,input,world,now);
 now=state.active.until+.01;threats.tick(state,input,world,now);
 assert.equal(state.active,null);assert.equal(hits,2);
})

test('authored PixelLab textures and separate props are present at native resolution',()=>{
 const imported=app.VBChapterImports
 for(const [key,room] of Object.entries(imported.rooms)){
  const png=name=>readFileSync(new URL('chapter/rooms/'+name+'.png',folder))
  const floor=png(key);assert.equal(floor.readUInt32BE(16),256,key);assert.equal(floor.readUInt32BE(20),256,key)
  for(let i=0;i<(room.pieces||[]).length;i++){
   assert.ok(png(key+'-'+i).readUInt32BE(16)>0)
   assert.ok(png(key+'-'+i+'-shadow').readUInt32BE(16)>0)
  }
 }
})

test('ship-ready soundtrack selects real repo files and the cutscene cues are distinct',()=>{
 const {catalog,cue}=app.VBMusicCatalog
 for(const track of Object.values(catalog)){
  const file=readFileSync(new URL(track.path,folder))
  assert.ok(file.length>10000,track.name)
 }
 assert.equal(cue({mode:'dungeon',floor:45,boss:'yannick',solar:true}),'solar')
 assert.equal(cue({mode:'dungeon',floor:38,boss:'portier'}),'portier')
 assert.equal(cue({mode:'dungeon',floor:67,boss:'nameless',clear:true}),null)
})
