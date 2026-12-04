// Shared character assets for coaching screens and future RPG integration.
const CHARACTERS=Object.freeze({
 alexandre:Object.freeze({avatar:'/avatar-alexandre.png?v=portier-20261204',gameBase:'/valebrume/ultimate/new-art/characters/portier/'})
})
export function athleteSprite(slug){
 const key=String(slug||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
 return CHARACTERS[key==='alexandreportier'||key==='portier'?'alexandre':key]||null
}
export function athleteSpriteHtml(slug){
 const sprite=athleteSprite(slug)
 return sprite?'<img class="athlete-record-sprite" src="'+sprite.avatar+'" alt="" width="44" height="44" loading="lazy" decoding="async">':''
}
