import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const source = path => readFile(new URL(path, import.meta.url), 'utf8')

test('menu principal RPG seul, sans TCG ni ancien hub', async () => {
  const main = await source('../src/main.js')
  assert.match(main, /data-action="game"[^>]*>[\s\S]*?<strong>\s*Jeu\s*<\/strong>/)
  assert.match(main, /action\.dataset\.action === 'game'/)
  assert.match(main, /await renderRpgScreen\(renderHome\)/)
  assert.doesNotMatch(main, /mountTcgGame|renderTcgGameScreen|game-tcg|renderGameHubScreen|Salle d'arcade/)
  assert.doesNotMatch(main, /import\s*\{\s*mountTcgGame/)
})

test('fin de séance conserve les XP sans distribuer de nouveaux boosters TCG', async () => {
  const training = await source('../src/training.js')
  assert.doesNotMatch(training, /claimTcgWorkoutPack|flushTcgWorkoutPackOutbox|explainTcgAward|tcgPackNotice/)
  assert.match(training, /awardCompletedSetXp\(/)
  assert.match(training, /flushTrainingSessionOutbox\(setSyncStatus\)/)
  assert.match(training, /capturePrForFound\(/)
})

test('RPG historique conservé, contenus TCG archivés et calendrier toujours masqué', async () => {
  const [rpg, tcg, catalog, main, road] = await Promise.all([
    source('../src/rpg.js'),
    source('../src/tcg-game.js'),
    source('../src/tcg-catalog.js'),
    source('../src/main.js'),
    source('../RPG_ISOMETRIQUE_REFONTE.md'),
  ])
  assert.match(rpg, /export\s+(async\s+)?function\s+mountRpg\(/)
  assert.match(tcg, /RARITIES/)
  assert.match(catalog, /DECK_SIZE/)
  assert.match(main, /const ADVENT_CALENDAR_VISIBLE = false/)
  assert.match(road, /phase 0/i)
  assert.match(road, /migrations SQL/)
})
