import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getAthleteTheme } from '../src/athlete-themes.js'
import { renderCinematicAthleteBanner } from '../src/athlete-cinematic-banner.js'
import { athleteSprite } from '../src/athlete-sprites.js'

const read = path => readFileSync(new URL(path, import.meta.url))
const css = read('../src/theme-athlete-cinematic.css').toString('utf8')
const training = read('../src/training.js').toString('utf8')

test('Marvin retains his sprite and has the new cinematic western landscape', () => {
  const theme = getAthleteTheme('marvin')
  assert.equal(theme.variant, 'marvin-cinematic-banner')
  assert.equal(theme.heroImage, '/athlete-banners/marvin-cinematic.webp')
  assert.equal(athleteSprite('marvin').avatar, '/athlete-sprites/marvin.png')
  assert.equal(getAthleteTheme('guillaume').variant, 'anzalone-celestial-pantheon')
  assert.equal(getAthleteTheme('noe').variant, 'noe-wakfu-skybound')
  const html = renderCinematicAthleteBanner(theme, 'marvin', 'Marvin')
  assert.match(html, /athlete-cinematic-art/)
  assert.doesNotMatch(html, /athlete-cinematic-sprite|Wanted|<button/)
})

test('Western landscape is a local optimized WebP, with responsive pixel rendering', () => {
  const art = read('../public/athlete-banners/marvin-cinematic.webp')
  assert.equal(art.toString('ascii', 0, 4), 'RIFF')
  assert.equal(art.toString('ascii', 8, 12), 'WEBP')
  assert.ok(art.length < 200000)
  assert.match(css, /aspect-ratio: 792 \/ 336/)
  assert.match(css, /object-fit: cover/)
  assert.match(css, /image-rendering: pixelated/)
  assert.match(training, /renderRestTimerDock\(\)/)
  assert.match(training, /renderSbdPrPanel\(\)/)
})
