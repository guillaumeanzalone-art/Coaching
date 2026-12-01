import test from 'node:test'
import assert from 'node:assert/strict'
import {anzalonePose,supportsAnzalone} from '../src/rpg-world-anzalone.js'
test('all eight movement directions map to five original views, mirrored correctly',()=>{
 for(let dir=0;dir<8;dir++)for(let f=0;f<8;f++){
  const p=anzalonePose(dir,f,'walk');assert.equal(p.row,1);assert.equal(p.flip,dir>=5);assert.equal(p.col,Math.min(dir,8-dir)*4+Math.floor(f/2))
 }
 for(let dir=0;dir<8;dir++)for(let f=0;f<4;f++){const p=anzalonePose(dir,f,'idle');assert.equal(p.row,0);assert.equal(p.col,Math.min(dir,8-dir)*4+f)}
})
test('attack impact remains on existing combat frame three',()=>{
 for(let dir=0;dir<8;dir++){const a=Array.from({length:6},(_,f)=>anzalonePose(dir,f,'attack'));assert.deepEqual(a.map(p=>p.col%4),[0,0,1,2,2,3]);assert.equal(a[3].row,2)}
 assert.deepEqual(anzalonePose(0,1,'hit'),{row:3,col:1,flip:false});assert.equal(anzalonePose(0,0,'sit').col,2);assert.equal(anzalonePose(0,0,'dead').col,3)
})
test('main warrior and novice always use Anzalone, independent of equipped gear',()=>{
 assert.ok(supportsAnzalone('warrior',{weapon:'sword'},'metier_0'))
 assert.ok(supportsAnzalone('warrior',{weapon:'sword',armor:'vest'},'branche_0_1'))
 assert.ok(supportsAnzalone('warrior',{weapon:null},'metier_0'))
 assert.ok(supportsAnzalone('warrior',{},'novice'))
 assert.ok(supportsAnzalone('warrior',{},null))
 assert.ok(supportsAnzalone('warrior',{weapon:null},'branche_0_1_avance'))
 assert.equal(supportsAnzalone('archer',{weapon:'sword'}),false)
 assert.ok(supportsAnzalone('warrior',{weapon:'sword',armor:'travel-coat'},'metier_0'))
 assert.equal(supportsAnzalone('warrior',{useAnzalone:false},null),false)
 assert.equal(supportsAnzalone('mage',{},'metier_1'),false)
 assert.equal(supportsAnzalone('warrior',{weapon:'sword'},'metier_2'),false)
})
