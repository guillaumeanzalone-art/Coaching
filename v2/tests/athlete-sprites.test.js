import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { athleteSprite, athleteSpriteHtml, athleteSpriteUrl, ATHLETE_ART_VERSION } from '../src/athlete-sprites.js'
const ids = 'alexandre clemosaurus duane gibertini hugo jolan kaoutar killian louis magicarpe malo marvin matthieu maxence metaknight noe rudy sarah saya serena benoit tom yann dorian clemence charles camille benjamin allan jonathan flop celia lucine'.split(' ')
test('every mapped athlete has its own existing idle and signature assets',()=>{
  const seen=new Set()
  for(const id of ids){
    const s=athleteSprite(id)
    assert.equal(s.id,id)
    assert(!seen.has(s.avatar));seen.add(s.avatar)
    assert(existsSync(new URL('../public'+s.avatar,import.meta.url)))
    assert(existsSync(new URL('../src/assets'+s.avatar,import.meta.url)))
    if(s.animation){
      assert(existsSync(new URL('../public'+s.animation,import.meta.url)))
      assert(existsSync(new URL('../src/assets'+s.animation,import.meta.url)))
    }
    else assert(['jonathan','celia','lucine'].includes(id))
    assert(athleteSpriteHtml(id).includes('data-athlete-sprite="'+id+'"'))
  }
  assert.equal(seen.size,33)
  assert.equal(ids.filter(id=>athleteSprite(id).animation).length,30)
})
test('aliases do not confuse twins, Claras or Toms',()=>{
  for(const [name,id] of [['Joé','jolan'],['Nolan','noe'],['Noé','noe'],['Clara Magicarpe','magicarpe'],['Clara Metaknight','metaknight'],['Tom Deneuville','tom'],['Tom Gibertini','gibertini'],['Yannick','yann'],['Alexandre Portier','alexandre'],['Benoît','benoit']])assert.equal(athleteSprite(name).id,id)
  assert.equal(athleteSprite({cloudSlug:'unknown',name:'Noé'}).id,'noe')
  assert.equal(athleteSprite('Clara'),null)
  assert.equal(athleteSprite('unknown'),null)
  assert.equal(athleteSpriteHtml('unknown'),'')
})

test('all new art uses a versioned URL and an explicit static fallback',()=>{
  for(const id of ids){
    const sprite=athleteSprite(id)
    assert.equal(athleteSpriteUrl(id,{animate:false}),sprite.avatar+'?v='+ATHLETE_ART_VERSION)
    assert.equal(athleteSpriteUrl(id), (sprite.animation||sprite.avatar)+'?v='+ATHLETE_ART_VERSION)
    assert(athleteSpriteHtml(id).includes(athleteSpriteUrl(id)))
  }
  assert.equal(athleteSpriteUrl('unknown'),'')
  assert(athleteSpriteUrl('allan',{replay:2}).endsWith('&replay=2'))
})

test('bundled sprites are byte-for-byte identical to the supplied art',()=>{
  for(const id of ids){
    const sprite=athleteSprite(id)
    for(const path of [sprite.avatar,sprite.animation].filter(Boolean)){
      assert.deepEqual(readFileSync(new URL('../src/assets'+path,import.meta.url)),readFileSync(new URL('../public'+path,import.meta.url)))
    }
  }
})
