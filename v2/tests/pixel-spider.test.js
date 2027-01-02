import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { athletes } from '../src/athletes.js'
import { QUICK_RPE_VALUES } from '../src/training-ux.js'
import { RPE_VALUES } from '../src/watch-workout.mjs'
import {
  PixelAvatar, PixelBadge, PixelExercise, PixelInput, PixelProgressBar, PixelSetRow, PixelTimer,
} from '../src/pixel-spider.js'

test('Pixel Spider • les sprites personnalisés restent ceux du profil', () => {
  for (const athlete of athletes) {
    if (!athlete.profileImage) continue
    const url = PixelAvatar(athlete.cloudSlug || athlete.id).match(/src="([^"]+)"/)[1]
    assert.equal(url, athlete.profileImage)
  }
  assert.match(PixelAvatar('qa-inconnu'), /avatar_default.png/)
})

test('Pixel Spider • exercices, commandes et médailles utilisent des PNG individuels', () => {
  for (const [markup, size] of [
    ...['SQ','BN','DL'].map(code=>[PixelExercise(code),48]),
    ...[1,2,3].map(rank=>[PixelBadge(rank),32]),
    [PixelTimer('in_progress'),32], [PixelTimer('completed'),32],
  ]) {
    const path = markup.match(/src="([^"]+)"/)[1]
    const png = readFileSync(new URL('../public'+path,import.meta.url))
    assert.equal(png.readUInt32BE(16),size,path)
    assert.equal(png.readUInt32BE(20),size,path)
  }
  assert.equal(PixelBadge(4),'')
  assert.equal(PixelBadge(null),'')
  assert.match(PixelExercise('AC'), /community-pr/)
})

test('Pixel Spider • progression et distinction entre échec et série passée', () => {
  for (const [completed,total,stage,value] of [[0,0,'ready',0],[2,3,'active',67],[3,3,'done',100]]) {
    const bar = PixelProgressBar({completed,total})
    assert.ok(bar.includes(`data-stage="${stage}"`))
    assert.ok(bar.includes(`aria-valuenow="${value}"`))
  }
  assert.match(PixelSetRow(0,false,true,true), /Échec/)
  assert.match(PixelSetRow(0,false,true,false), /Passée/)
  assert.match(PixelSetRow(1,true,false,true), /Série 2.*Validée/)
})

test('Pixel Spider • charge éditable uniquement si autorisée et RPE compatibles avec la séance', () => {
  const field = {id:'qa',value:'127.5',placeholder:'kg',index:0}
  assert.match(PixelInput(field), /readonly/)
  const html = PixelInput({...field,canEdit:true})
  assert.doesNotMatch(html, /readonly/)
  assert.match(html, /data-action="load" data-set-id="qa"/)
  assert.match(html, /value="127.5"/)
  assert.deepEqual(QUICK_RPE_VALUES,RPE_VALUES.filter(v=>v>=7))
})
