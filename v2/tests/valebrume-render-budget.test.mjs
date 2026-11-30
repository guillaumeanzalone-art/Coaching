import test from 'node:test'
import assert from 'node:assert/strict'
import {renderPixelRatio,growCapacity,visibleSprite,createTextureCache,MAX_SPRITE_TEXTURES} from '../src/rpg-world-render-budget.js'
test('mobile render budget reduces pixels while desktop keeps original cap',()=>{
 assert.equal(renderPixelRatio(390,3),1.5)
 assert.equal(renderPixelRatio(1200,3),1.75)
 assert.equal(renderPixelRatio(390,1),1)
 assert.equal(renderPixelRatio(390,3,.8),1.2000000000000002)
 assert.equal(growCapacity(0,300),512)
 assert.equal(growCapacity(512,510),512)
 assert.equal(growCapacity(512,1025),2048)
})
test('conservative sprite clipping keeps partially visible sprites and rejects distant ones',()=>{
 const project=(x,y,z)=>({x,y:y-z*20,depth:1})
 assert.equal(visibleSprite(project,20,50,1.52,1.34,390,500),true)
 assert.equal(visibleSprite(project,-20,50,1.52,1.34,390,500),true)
 assert.equal(visibleSprite(project,1000,50,1.52,1.34,390,500),false)
 assert.equal(visibleSprite(()=>({x:0,y:0,depth:-1}),0,0,1.52,1.34,390,500),false)
})
test('LRU keeps active texture, releases evictions and frees all on disposal',()=>{
 const disposed=[],cache=createTextureCache(2,t=>disposed.push(t))
 let builds=0
 const make=()=>++builds
 assert.equal(cache.get('a',make),1);assert.equal(cache.get('b',make),2)
 assert.equal(cache.get('a',make),1);assert.equal(cache.get('c',make),3)
 assert.deepEqual(disposed,[2]);assert.equal(cache.size(),2)
 cache.clear();assert.deepEqual(disposed,[2,1,3]);assert.equal(cache.size(),0)
 const large=createTextureCache(MAX_SPRITE_TEXTURES,()=>{})
 for(let i=0;i<1000;i++)large.get(i,()=>i)
 assert.equal(large.size(),MAX_SPRITE_TEXTURES)
})
