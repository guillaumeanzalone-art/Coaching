import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getAthleteTheme } from '../src/athlete-themes.js'
import { renderCinematicAthleteBanner } from '../src/athlete-cinematic-banner.js'
import { athleteSprite } from '../src/athlete-sprites.js'

const read = path => readFileSync(new URL(path, import.meta.url))
const training = read('../src/training.js').toString('utf8')
const main = read('../src/main.js').toString('utf8')
const css = read('../src/theme-athlete-cinematic.css').toString('utf8')

test('Camille has the new celestial theme and retains her existing sprite', () => {
  const camille = getAthleteTheme('camille')
  assert.equal(camille.variant, 'camille-celestial-sanctuary')
  assert.equal(camille.hideHeaderKicker, true)
  assert.equal(camille.heroImage, '/athlete-banners/camille-cinematic.webp')
  assert.equal(athleteSprite('camille').avatar, '/athlete-sprites/camille.png')
  assert.equal(getAthleteTheme('allan').variant, 'allan-crimson-trinity')
  assert.notEqual(getAthleteTheme('rudy').variant, camille.variant)
})

test('Camille banner uses a single original landscape with dynamic name and no character image', () => {
  const html = renderCinematicAthleteBanner(getAthleteTheme('camille'), 'camille', 'Camille')
  assert.match(html, /athlete-cinematic-art/)
  assert.match(html, /<h2>Camille<\/h2>/)
  assert.doesNotMatch(html, /athlete-cinematic-sprite|camille-sanctuaire-abysses|<button/)
  const art = read('../public/athlete-banners/camille-cinematic.webp')
  assert.equal(art.toString('ascii', 0, 4), 'RIFF')
  assert.equal(art.toString('ascii', 8, 12), 'WEBP')
  assert.ok(art.length < 200000)
})

test('The new landscape is used in training and profiles without programmes', () => {
  assert.match(training, /renderCinematicAthleteBanner\(athleteTheme, cloudAthleteSlug, program\.athlete\.name\)/)
  assert.match(main, /renderCinematicAthleteProfile\(theme, athlete\)/)
  assert.ok(main.indexOf("import './theme-spider.css'") < main.indexOf("import './theme-athlete-cinematic.css'"))
  assert.match(css, /\.training-page--cinematic-profile\[data-athlete-theme="camille"\]/)
  assert.match(css, /object-fit: cover/)
  assert.match(css, /image-rendering: pixelated/)
  assert.doesNotMatch(css, /camille-sanctuaire-abysses|https?:\/\//)
})
