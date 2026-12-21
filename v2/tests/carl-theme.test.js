import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getAthlete } from '../src/athletes.js'
import { athleteSprite, athleteSpriteHtml } from '../src/athlete-sprites.js'
import { athleteThemeStyle, getAthleteTheme } from '../src/athlete-themes.js'
import { renderCinematicAthleteBanner } from '../src/athlete-cinematic-banner.js'

const file = path => readFileSync(new URL(path, import.meta.url))

test('Carl is registered under one coaching slug with no invented programme or weight', () => {
  const carl = getAthlete('carl')
  assert.equal(carl.cloudSlug, 'carl')
  assert.equal(carl.programKey, 'carl')
  assert.equal(carl.bodyWeight, null)
  assert.equal(carl.blockCount, 0)
  assert.equal(carl.profileImage, '/athlete-sprites/carl.png')
  assert.equal(athleteSprite('Carl').avatar, carl.profileImage)
  assert.match(athleteSpriteHtml('carl'), /athlete-sprites\/carl\.png/)
})

test('Carl uses a unique canyon palette and the same avatar in the cinematic banner', () => {
  const theme = getAthleteTheme('carl')
  assert.equal(theme.variant, 'carl-canyon-strength')
  assert.match(athleteThemeStyle(theme), /--athlete-accent:#f4a652/)
  const html = renderCinematicAthleteBanner(theme, 'carl', 'Carl')
  assert.match(html, /athlete-banners\/carl-cinematic\.webp/)
  assert.match(html, /athlete-sprites\/carl\.png/)
  assert.match(html, /<h2>Carl<\/h2>/)
  const art = file('../public/athlete-banners/carl-cinematic.webp')
  assert.equal(art.toString('ascii', 0, 4), 'RIFF')
  assert.equal(art.toString('ascii', 8, 12), 'WEBP')
  assert.ok(art.length < 200000)
})

test('Carl avatar uses the native 96-pixel APNG format and a reduced-motion still', () => {
  const apng = file('../public/athlete-sprites/carl.png')
  assert.equal(apng.readUInt32BE(16), 96)
  assert.equal(apng.readUInt32BE(20), 96)
  const chunks = []
  for (let p = 8; p + 12 <= apng.length;) {
    const length = apng.readUInt32BE(p)
    const type = apng.toString('ascii', p + 4, p + 8)
    chunks.push(type)
    if (type === 'acTL') {
      assert.equal(apng.readUInt32BE(p + 8), 4)
      assert.equal(apng.readUInt32BE(p + 12), 0)
    }
    p += length + 12
  }
  assert.ok(chunks.includes('acTL'))
  assert.equal(chunks.filter(type => type === 'fcTL').length, 4)
  const still = file('../public/athlete-sprites/carl-still.png')
  assert.equal(still.readUInt32BE(16), 96)
  assert.match(file('../src/athlete-sprites-motion.css').toString(), /carl\.png.*carl-still\.png/)
})
