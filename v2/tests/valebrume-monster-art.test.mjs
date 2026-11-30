import test from 'node:test'
import assert from 'node:assert/strict'
import {CUSTOM_MONSTERS,customMonsterKey,monsterArtPose,paintMonsterArt} from '../src/rpg-world-monster-art.js'
const poses=[['idle',4],['move',6],['attack',4],['hurt',1],['death',3]]
function recorder(){
 let matrix=[1,1,0,0],stack=[],points=[],commands=[]
 const point=(x,y)=>points.push([x*matrix[0]+matrix[2],y*matrix[1]+matrix[3]])
 const g={save(){stack.push([...matrix])},restore(){matrix=stack.pop()},translate(x,y){matrix[2]+=x*matrix[0];matrix[3]+=y*matrix[1]},scale(x,y){matrix[0]*=x;matrix[1]*=y},beginPath(){},closePath(){},moveTo:point,lineTo:point,fill(){commands.push(this.fillStyle)},fillRect(x,y,w,h){point(x,y);point(x+w,y+h);commands.push(this.fillStyle)}}
 return {g,points,commands,depth:()=>stack.length}
}
test('all custom monster poses and orientations draw finite bounded geometry',()=>{
 let count=0
 for(const key of Object.keys(CUSTOM_MONSTERS))for(const [action,n] of poses)for(let f=0;f<n;f++)for(const flip of [false,true]){
  const r=recorder();assert.equal(paintMonsterArt(r.g,key,action,f,flip),true)
  assert.equal(r.depth(),0);assert.ok(r.commands.length>8)
  for(const [x,y] of r.points){assert.ok(Number.isFinite(x)&&Number.isFinite(y));assert.ok(x>=0&&x<=64&&y>=0&&y<=72,key+' '+action+' '+f+' '+x+','+y)}
  count++
 }
 assert.equal(count,288)
})
test('species override generic kind without replacing existing sheet species',()=>{
 assert.equal(customMonsterKey({species:'crypt-shade',kind:'wolf'}),'crypt-shade')
 assert.equal(customMonsterKey({species:'crypt-archon',kind:'golem'}),'crypt-archon')
 assert.equal(customMonsterKey({species:'forest-wolf',kind:'wolf'}),null)
 assert.equal(customMonsterKey({species:'king',kind:'slime'}),null)
 assert.equal(customMonsterKey('golem'),'golem')
})
test('idle poses are deterministic, distinct designs and action-specific motion',()=>{
 const signatures=new Set()
 for(const key of Object.keys(CUSTOM_MONSTERS)){const a=recorder(),b=recorder();paintMonsterArt(a.g,key);paintMonsterArt(b.g,key);assert.deepEqual(a.points,b.points);assert.deepEqual(a.commands,b.commands);signatures.add(JSON.stringify([a.points,a.commands]))}
 assert.equal(signatures.size,Object.keys(CUSTOM_MONSTERS).length)
 assert.notEqual(monsterArtPose('attack',0).arm,monsterArtPose('attack',2).arm)
 assert.equal(monsterArtPose('death',2).fall,2)
})
