import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {CLASSES,nodesFor,migrateProgress,chooseClass,unlockNode,availablePoints,assignSkill,selectedSkill,statsFor,movementSpeed,physicalDefense,damageFor} from '../src/rpg-world-progression.js'
import {talentState,talentComparison} from '../src/rpg-world-progression-ui.js'
import {TALENT_ICONS,talentAtlas} from '../src/rpg-world-talent-art.js'
function fresh(role){const p=migrateProgress({});chooseClass(p,role);p.earned=20;return p}
test('all branches have active and passive talents and valid prerequisite links',()=>{
 for(const [role,c] of Object.entries(CLASSES)){
  const p=fresh(role)
  assert.ok(TALENT_ICONS.includes(role))
  for(const b of c.branches){
   assert.ok(b.nodes.some(n=>n.ability));assert.ok(b.nodes.some(n=>Object.keys(n.stats).length))
   for(const n of b.nodes){assert.ok(TALENT_ICONS.includes(n.id));if(n.requires){assert.equal(talentState(p,n.id).accessible,false);assert.equal(unlockNode(p,n.id),false)}}
  }
  for(const n of nodesFor(role)){assert.equal(unlockNode(p,n.id),true);if(n.ability){assert.ok(assignSkill(p,n.id));assert.equal(selectedSkill(p),n.ability)}}
  assert.equal(availablePoints(p),20-nodesFor(role).length)
  const restored=migrateProgress({valebrume:JSON.parse(JSON.stringify(p))})
  assert.deepEqual(restored.nodes,p.nodes);assert.equal(restored.activeSkill,p.activeSkill);assert.equal(availablePoints(restored),availablePoints(p));assert.deepEqual(statsFor(restored),statsFor(p))
 }
})
test('real passive stats, guard expiry and mobility; no duplicated bonuses or points',()=>{
 const w=fresh('warrior'),before=statsFor(w).defense
 assert.deepEqual(talentComparison(w,'w_guard'),[{key:'defense',before,after:before+3}])
 assert.ok(unlockNode(w,'w_guard'));assert.ok(unlockNode(w,'w_wall'));assert.ok(unlockNode(w,'w_stance'));assert.ok(assignSkill(w,'w_stance'))
 assert.equal(physicalDefense(w,{value:6,until:5000},4999),before+9)
 assert.equal(physicalDefense(w,{value:6,until:5000},5000),before+3)
 const a=fresh('archer'),speed=movementSpeed(a),dmg=damageFor(a,0)
 for(const id of ['a_range','a_snare','a_stride','a_speed','a_double','a_precision'])assert.ok(unlockNode(a,id))
 assert.ok(Math.abs(movementSpeed(a)-speed*1.15)<1e-9);assert.equal(damageFor(a,0),dmg+3)
 const restored=migrateProgress({valebrume:a});assert.equal(unlockNode(restored,'a_stride'),false);assert.equal(movementSpeed(restored),movementSpeed(a));assert.equal(availablePoints(restored),availablePoints(a))
})
test('transparent PNG matches editable icon pixels',async()=>{
 const {width,height,data}=talentAtlas(),png=await readFile(new URL('../public/valebrume/talents/icons.png',import.meta.url)),chunks={}
 assert.equal(TALENT_ICONS.length,18);assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height)
 for(let at=8;at<png.length;){const len=png.readUInt32BE(at),name=png.toString('ascii',at+4,at+8);(chunks[name]||=[]).push(png.subarray(at+8,at+8+len));at+=len+12}
 assert.equal(chunks.tRNS[0][0],0);const raw=inflateSync(Buffer.concat(chunks.IDAT))
 for(let y=0;y<height;y++)assert.deepEqual(raw.subarray(y*(width+1)+1,(y+1)*(width+1)),Buffer.from(data.subarray(y*width,(y+1)*width)))
})
