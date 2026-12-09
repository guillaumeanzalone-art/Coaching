import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const folder=new URL('../public/valebrume/ultimate/',import.meta.url)
const app=vm.createContext({})
// Older Android WebViews do not provide these built-ins.
vm.runInContext('delete Array.prototype.findLast; delete Object.hasOwn',app)
for(const file of ['chapter/roster.js','chapter/animations.js','chapter/terrain.js','chapter/art.js','chapter/combat.js',
 'chapter/room-plans.js','chapter/rooms.js','dungeon-layouts.js','forest/layout.js','chapter/music.js','blops.js']){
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
 const shapes=new Set(),sizes=new Set()
 for(let seed=0;seed<18;seed++){
  let previous=null
  for(let f=16;f<=45;f++){
   const elite=(f+seed)%4===0
   const room=Rooms.layout(f,seed,previous,elite)
   assert.equal(JSON.stringify(room),JSON.stringify(Rooms.layout(f,seed,previous,elite)))
   const check=app.VBForestLayout.survey(room,18)
   assert.ok(check,'Unreachable gate on '+room.id)
   assert.ok(!room.id.endsWith('-open'),room.id)
   assert.ok(room.chapter.props.length>=1,room.id)
   for(const [x,y] of room.spawn)assert.ok(check.has(x,y)&&app.VBForestLayout.free(room,x,y,20),room.id)
   shapes.add(room.layout);sizes.add(room.chapter.bounds.w)
   previous=room.layout
  }
 }
 assert.equal(shapes.size,30);assert.ok(sizes.size>=4)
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
  effect:(...args)=>events.push(args),shake(){},summon:(...args)=>events.push(args),clearProjectiles(){shots.length=0},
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
