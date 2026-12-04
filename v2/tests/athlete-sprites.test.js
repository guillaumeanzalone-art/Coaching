import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { athleteSprite, athleteSpriteHtml, athleteSpriteUrl, ATHLETE_ART_VERSION } from '../src/athlete-sprites.js'
const ids = 'alexandre clemosaurus duane gibertini hugo jolan kaoutar killian louis magicarpe malo marvin matthieu maxence metaknight noe rudy sarah saya serena benoit tom yann dorian clemence charles camille benjamin allan jonathan flop celia lucine guillaume janel lou timothee'.split(' ')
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
    else assert(['jonathan','celia','timothee'].includes(id))
    assert(athleteSpriteHtml(id).includes('data-athlete-sprite="'+id+'"'))
  }
  assert.equal(seen.size,37)
  assert.equal(ids.filter(id=>athleteSprite(id).animation).length,34)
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
  assert(athleteSpriteHtml('allan').includes('data-sprite-revision="'+ATHLETE_ART_VERSION+'"'))
})

test('bundled sprites are byte-for-byte identical to the supplied art',()=>{
  for(const id of ids){
    const sprite=athleteSprite(id)
    for(const path of [sprite.avatar,sprite.animation].filter(Boolean)){
      assert.deepEqual(readFileSync(new URL('../src/assets'+path,import.meta.url)),readFileSync(new URL('../public'+path,import.meta.url)))
    }
  }
})

// Prevent the obsolete profile images from silently returning.
test('legacy athlete avatar files are absent and no longer referenced by the roster or RPG',()=>{
  const retired=["avatar-Matthieu.png","avatar-Maxence.png","avatar-Metaknight.png","avatar-Noe.png","avatar-alexandre.png","avatar-allan.webp","avatar-benjamin.webp","avatar-benoit.png","avatar-camille.webp","avatar-celia.png","avatar-charles.png","avatar-clemence.png","avatar-clemosaurus.png","avatar-dorian.png","avatar-duane.png","avatar-flop.png","avatar-gibertini.png","avatar-hugo.png","avatar-jolan.png","avatar-jonathan.png","avatar-kaoutar.png","avatar-killian.png","avatar-louis.png","avatar-lucine.png","avatar-magicapre.png","avatar-malo.png","avatar-marvin-v202.png","avatar-marvin.png","avatar-rudy.webp","avatar-sarah.webp","avatar-saya.png","avatar-serena.png","avatar-tom.png","avatar-yann.png"]
  const roster=readFileSync(new URL('../src/athletes.js',import.meta.url),'utf8')
  const rpg=readFileSync(new URL('../src/rpg.js',import.meta.url),'utf8')
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
  for(const name of retired){
    assert(!existsSync(new URL('../public/'+name,import.meta.url)),name)
    for(const source of [roster,rpg,main]) assert(!source.includes(name),name)
  }
  assert(!roster.includes('data:image/webp;base64,'))
})

test('roster never renders a legacy avatar and identifies the active art build',()=>{
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
  assert(main.includes('data-sprite-build'))
  assert(!main.includes('ATHLETE_CHOICE_AVATARS'))
  assert(!main.includes('/avatar-'))
  assert(main.includes('athleteSpriteHtml(athlete)'))
})

test('all signature animations loop forever and use their assigned individual art',()=>{
  for(const id of ids){
    const sprite=athleteSprite(id)
    if(!sprite.animation)continue
    const bytes=readFileSync(new URL('../src/assets'+sprite.animation,import.meta.url))
    if(sprite.animation.endsWith('.svg')){
      assert.match(bytes.toString('utf8'),/repeatCount="indefinite"/)
      continue
    }
    let count=0,loop=null
    for(let i=12;i+8<=bytes.length;){
      const size=bytes.readUInt32LE(i+4),tag=bytes.toString('ascii',i,i+4)
      if(tag==='ANIM')loop=bytes.readUInt16LE(i+12)
      if(tag==='ANMF')count++
      i+=8+size+(size%2)
    }
    assert.equal(loop,0,id+' must loop infinitely')
    assert(count>1,id+' must have multiple frames')
  }
  assert.equal(athleteSprite('Anzalone').id,'guillaume')
  assert.equal(athleteSprite('Lucine Bethune').id,'lucine')
  assert.equal(athleteSprite('Timothée').id,'timothee')
  assert(athleteSpriteHtml('timothee').includes('athlete-sprite--idle'))
  const css=readFileSync(new URL('../src/athlete-sprites.css',import.meta.url),'utf8')
  assert.match(css,/border-radius:0!important/)
  assert.match(css,/animation:athlete-sprite-idle 2s steps\(2,end\) infinite/)
})
