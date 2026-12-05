import { athletes } from './athletes.js'

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '')
}

const characters = new Map()
for (const athlete of athletes) {
  const sprite = { avatar: athlete.profileImage }
  if (athlete.id === 'alexandre') sprite.gameBase = '/valebrume/ultimate/new-art/characters/portier/'
  for (const key of [athlete.id, athlete.cloudSlug, athlete.name]) {
    if (key) characters.set(normalize(key), sprite)
  }
}
for (const [alias, id] of Object.entries({
  portier: 'alexandre', alexandreportier: 'alexandre', guillaumeanzalone: 'guillaume',
  lucinebethune: 'lucine', theflop: 'flop', clarametaknight: 'metaknight',
})) characters.set(alias, characters.get(id))

export function athleteSprite(slug) {
  return characters.get(normalize(slug)) || null
}

export function athleteSpriteHtml(slug) {
  const sprite = athleteSprite(slug)
  return sprite ? `<img class="athlete-record-sprite" src="${sprite.avatar}" alt="" width="44" height="44" loading="lazy" decoding="async">` : ''
}
