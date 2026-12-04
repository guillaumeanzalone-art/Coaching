// Single registry for character art across coaching screens.
const IDS = 'alexandre clemosaurus duane gibertini hugo jolan kaoutar killian louis magicarpe malo marvin matthieu maxence metaknight noe rudy sarah saya serena benoit tom yann dorian clemence charles camille benjamin allan jonathan flop celia lucine guillaume janel lou timothee'.split(' ')
// Bump whenever the supplied art changes; native WebViews and browsers may retain old URLs.
export const ATHLETE_ART_VERSION = '20261204-loop-v6'
// Vite embeds the exact new WebP bytes in the JS. No HTTP image cache or public avatar path.
const BUNDLED_ART = import.meta.env ? import.meta.glob(['./assets/athlete-sprites/*/*.webp','./assets/athlete-sprites/*/*.svg'], {
  eager: true, query: '?inline', import: 'default'
}) : {}
const STATIC_ONLY = new Set(['jonathan', 'celia', 'timothee'])
const ALIASES = Object.freeze({
  anzalone:'guillaume',guillaumeanzalone:'guillaume',lucinebetume:'lucine',alexandreportier:'alexandre',portier:'alexandre',claramagicarpe:'magicarpe',
  claramagiclarpe:'magicarpe',magicapre:'magicarpe',clarametaknight:'metaknight',joe:'jolan',nolan:'noe',
  tomdeneuville:'tom',tomgibertini:'gibertini',yannick:'yann',clemencecamilli:'clemence',
  allanplanchenault:'allan',benjaminnaldi:'benjamin',lucinebethune:'lucine',theflop:'flop',
  tomg:'gibertini',clemosaurus:'clemosaurus'
})
const CHARACTERS = Object.freeze(Object.fromEntries(IDS.map(id => {
  const base = '/athlete-sprites/'+id+'/'
  return [id,Object.freeze({id,avatar:base+(id==='lou'?'idle.svg':'idle.webp'),
    animation:STATIC_ONLY.has(id)?null:base+(['lou','lucine'].includes(id)?'signature.svg':'signature.webp'),
    ...(id==='alexandre'?{gameBase:'/valebrume/ultimate/new-art/characters/portier/'}:{})})]
})))
function normalize(value){
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
}
export function athleteSprite(athlete){
  const values = athlete && typeof athlete==='object'
    ? [athlete.cloudSlug,athlete.athlete_slug,athlete.slug,athlete.id,athlete.name,athlete.athlete_name]
    : [athlete]
  for(const value of values){
    const key=normalize(value), id=Object.hasOwn(ALIASES,key)?ALIASES[key]:key
    if(Object.hasOwn(CHARACTERS,id))return CHARACTERS[id]
  }
  return null
}
function assetUrl(path){
  const bundled = BUNDLED_ART['./assets'+path]
  // Node-only metadata for tests; an application build must never use legacy URLs.
  if (!import.meta.env) return path + '?v=' + ATHLETE_ART_VERSION
  return typeof bundled === 'string' && bundled.startsWith('data:image/') ? bundled : ''
}
export function athleteSpriteUrl(athlete, {animate = true} = {}){
  const sprite = athleteSprite(athlete)
  if(!sprite)return ''
  return assetUrl((animate && !reducedMotion() && sprite.animation) || sprite.avatar) || assetUrl(sprite.avatar)
}
function reducedMotion(){return typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches}
export function athleteSpriteHtml(athlete){
  const sprite=athleteSprite(athlete)
  if(!sprite)return ''
  const src=athleteSpriteUrl(athlete)
  if(!src)return ''
  const safeSrc=src.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')
  const idleClass=!sprite.animation?' athlete-sprite--idle':''
  return '<img class="athlete-record-sprite'+idleClass+'" data-athlete-sprite="'+sprite.id+'" data-sprite-revision="'+ATHLETE_ART_VERSION+'" src="'+safeSrc+'" alt="" width="44" height="44" loading="lazy" decoding="async">'
}
let installed=false
export function installAthleteSpriteInteractions(){
  if(installed||typeof document==='undefined')return
  installed=true
  document.addEventListener('error',event=>{
    const img=event.target
    if(!img?.matches?.('img[data-athlete-sprite]'))return
    const sprite=athleteSprite(img.dataset.athleteSprite)
    if(sprite){
      const fallback=athleteSpriteUrl(sprite.id,{animate:false})
      if(fallback && img.getAttribute('src')!==fallback)img.src=fallback
      else img.remove()
    }
  },true)
}
