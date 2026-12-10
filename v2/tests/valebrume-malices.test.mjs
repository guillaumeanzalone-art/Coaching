import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const engine = new URL('../public/valebrume/ultimate/', import.meta.url)
const runtime = vm.createContext({})
for (const file of ['blops.js', 'undead.js', 'expansion.js', 'chapter/pve.js', 'encounter-health.js', 'combat-flow.js', 'twins.js', 'jonathan.js', 'forest/assets.js', 'forest/layout.js', 'forest/art.js', 'cards/assets.js', 'collection.js', 'happenings.js','monster-data.js','monsters/cinder.js','monster-motion.js']) {
  vm.runInContext(readFileSync(new URL(file, engine), 'utf8'), runtime)
}
const { VBBlops: B, VBForestLayout: F, VBForestArt: A, VBHappenings: H, VBExpansion: X, VBCollection: C, VBCombatFlow: flow } = runtime

test('forest plans are deterministic and all fifteen geometries have connected spawns and exits', () => {
  const geometric = new Set()
  for (let seed = 0; seed < 64; seed++) {
    let previous
    for (let floor = 1; floor <= 15; floor++) {
      const elite = seed % 4 === 0 && floor !== 8 && floor !== 15
      const plan = F.layout(floor, seed, previous, elite)
      const survey = F.survey(plan)
      assert.equal(JSON.stringify(plan), JSON.stringify(F.layout(floor, seed, previous, elite)))
      assert.notEqual(plan.layout, previous)
      assert.ok(survey)
      for (const [x, y] of plan.spawn) assert.ok(survey.has(x, y) && F.free(plan, x, y, 20))
      for (const x of [108, 124, 178, 214, 248]) assert.ok(survey.has(x, 140))
      for (const water of plan.blocks.filter(box => box.kind === 'water')) {
        assert.equal(F.free(plan, water.x + water.w / 2, water.y + water.h / 2, 9), false)
      }
      if (plan.forest.boss) assert.ok(F.free(plan, 180, 177, floor === 8 ? 20 : 25))
      else geometric.add(plan.layout)
      previous = plan.layout
    }
  }
  assert.equal(geometric.size, 15)
})

test('the forest camera pans without changing world coordinates or zoom during a room', () => {
  const plan = F.layout(4, 17, null, true)
  const start = { x: 180, y: plan.forest.entry[1], fx: 0, fy: -1 }
  const old = A.camera(844, 390, plan, start)
  const moved = A.camera(844, 390, plan, { x: 180, y: 145, fx: 0, fy: -1 }, old)
  assert.equal(moved.scale, old.scale)
  assert.ok(moved.y < old.y && moved.y > 145)
  assert.equal(start.y, plan.forest.entry[1])
})

test('forest rooms reuse tinted atlases and apply no filter to individual terrain tiles', () => {
  const canvases = []
  function context() {
    return {
      filter: 'none', draws: [],
      drawImage(source) { this.draws.push({ source, filter: this.filter }) },
      fillRect() {}, translate() {},
    }
  }
  const artRuntime = vm.createContext({
    Image: class { complete = true; naturalWidth = 64; naturalHeight = 64 },
    document: {
      createElement() {
        const ctx = context()
        const canvas = { getContext: () => ctx }
        canvases.push(canvas)
        return canvas
      },
    },
  })
  for (const file of ['forest/assets.js', 'forest/art.js']) {
    vm.runInContext(readFileSync(new URL(file, engine), 'utf8'), artRuntime)
  }

  const output = context()
  const room = F.layout(1, 21)
  const next = F.layout(2, 21, room.layout)
  artRuntime.VBForestArt.drawGround(output, room)
  const firstRoom = canvases[0]
  const atlases = canvases.slice(1)
  assert.ok(atlases.length > 1)
  for (const atlas of atlases) {
    const [{ filter }] = atlas.getContext().draws
    assert.match(filter, /^saturate\(/)
    assert.equal(atlas.getContext().draws.length, 1)
  }
  artRuntime.VBForestArt.drawGround(output, room)
  assert.equal(canvases.length, 1 + atlases.length)
  assert.equal(output.draws.at(-1).source, firstRoom)
  const art = artRuntime.VBForestArt
  const slice = { timeRemaining: () => 0 }
  art.preload(next)
  assert.equal(art.warm(next, slice), false)
  const nextRoom = canvases[atlases.length + 1]
  assert.equal(nextRoom.getContext().draws.length < firstRoom.getContext().draws.length, true)
  art.drawGround(output, room)
  assert.equal(output.draws.at(-1).source, firstRoom)
  let done = false
  for (let i = 0; i < 80 && !done; i++) done = art.warm(next, slice)
  assert.equal(done, true)
  const tileCount = nextRoom.getContext().draws.length
  art.drawGround(output, next)
  assert.equal(output.draws.at(-1).source, nextRoom)
  assert.equal(nextRoom.getContext().draws.length, tileCount)
  for (const roomCanvas of [firstRoom, nextRoom]) {
    const draws = roomCanvas.getContext().draws
    assert.ok(draws.length > 100)
    assert.ok(draws.every(({ filter }) => filter === 'none'))
    assert.ok(draws.some(({ source }) => atlases.includes(source)))
  }
})

test('album discovers old socketed cards and keeps discovery independently of inventory counts', () => {
  const bag = B.normalize()
  B.collectKillLoot(bag, { hp: 0, blop: 'rose' }, 1, 0, () => 0)
  const [item] = bag.gear
  assert.ok(B.socket(bag, item.id, 'rose'))
  delete bag.discoveredCards
  const migrated = B.normalize(JSON.parse(JSON.stringify(bag)))
  assert.equal(C.filters(migrated, 'rose').socketed, 1)
  assert.equal(C.filters(migrated, 'rose').available, 0)
  assert.equal(migrated.discoveredCards.rose, true)
  assert.ok(B.unsocket(migrated, item.id, 0))
  assert.equal(C.filters(migrated, 'rose').socketed, 0)
  assert.equal(C.filters(migrated, 'rose').available, 1)
  migrated.cards.rose = 0
  assert.equal(B.normalize(migrated).discoveredCards.rose, true)
})

test('the card registry matches the engine collection and references original PNGs', () => {
  const assets = runtime.VBCardAssets
  assert.equal(Object.keys(assets).length, Object.keys(B.cards).length + 1)
  for (const key of [...Object.keys(B.cards), 'frame']) {
    const bytes = readFileSync(new URL(assets[key].path, engine))
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG')
  }
  assert.equal(C.encounter('jole').floors[0], runtime.VBTwins.FLOOR)
  assert.equal(C.encounter('jonathan').hp, runtime.VBEncounterHealth.config.bosses[30])
  assert.ok(C.encounter('ambre').floors.includes(14))
  assert.deepEqual([...C.encounter('rouge').floors],[15])
  for(const species of ['squelette','goule','spectre','revenant']){
    const entry=C.encounter(species)
    assert.ok(entry.floors.every(f=>f>=16))
    assert.ok(!entry.areas.includes('forest'))
  }
})

test('Happening schedules, outcomes and costs survive a JSON snapshot', () => {
  assert.equal(Object.keys(H.byId).length, 7)
  const state = H.start('arena', 4, 12)
  state.turn = 2
  const restored = JSON.parse(JSON.stringify(state))
  assert.equal(H.finished(restored, 20), null)
  assert.equal(H.finished(restored, 82), false)
  restored.turn = 3
  assert.equal(H.finished(restored, 22), true)
  const agility = H.start('agility', 7, 0, [{ x: 2, y: 5 }])
  agility.hits = 3
  assert.equal(H.finished(agility, 16), false)
  const quote = H.risk(40, 6, 8)
  assert.equal(quote.cost, 10)
  assert.equal(quote.payout, quote.success ? 13 : 0)
})

test('evolutions use real max ranks and weapon profiles retain distinct ranges and cadence', () => {
  const run = { powers: new Set(['ember', 'blink']), ranks: { ember: 5, blink: 4 } }
  assert.equal(X.evolves(run, 'infernalTrail'), false)
  run.ranks.blink = 5
  assert.equal(X.evolves(run, 'infernalTrail'), true)
  const attack = style => flow.startSwing({fx: 1, fy: 0, face: 2}, 10, { style, limit: 3 })
  const axe = attack('axe'), dagger = attack('dagger'), spear = attack('spear')
  assert.ok(axe.end > dagger.end)
  assert.ok(spear.move.range > axe.move.range)
  assert.ok(axe.move.arc < spear.move.arc)
  assert.equal(dagger.impact > dagger.at, true)
})

test('the golem shows anticipation until the single fire impact and continues in its recovery frames', () => {
  const M = runtime.VBMonsterMotion
  const golem = { expansionKind:'cinder', x:140, y:140, speed:30, damage:24, r:17, cd:0 }
  let clock = 0, impacts = 0
  const player = { x:145, y:153, r:9 }
  const arena = {
    clock:()=>clock, targets:()=>[player], line:()=>true, free:()=>true, effect:()=>{},
    hurt:(actor, amount, damageType)=>{
      assert.equal(actor,player)
      assert.equal(amount,24)
      assert.equal(damageType,'fireResist')
      impacts++
    }
  }
  M.think(golem,.01,arena)
  assert.equal(golem.cast.monster,'magma-slam')
  assert.equal(M.getPose(golem,clock).frame,0)
  const windup=golem.cast.max
  clock=windup-.01
  M.think(golem,clock,arena)
  assert.equal(impacts,0)
  assert.ok(M.getPose(golem,clock).frame<6)
  clock+=.05
  M.think(golem,.05,arena)
  assert.equal(impacts,1)
  assert.equal(M.getPose(golem,clock).frame,6)
  M.think(golem,.05,arena)
  assert.equal(impacts,1)
  assert.equal(runtime.VBMonsterClips.cinder.attack.directions.length,8)
  const recovering = { ...golem, cast:null, monsterAfter:null }
  M.flinch(recovering,2)
  assert.equal(M.getPose(recovering,2.25).key,'hit')
  assert.equal(M.getPose(recovering,2.25).frame,3)
  const fallen = { ...golem, deathAt:3 }
  assert.equal(M.getPose(fallen,3.8,true).key,'death')
  assert.equal(M.getPose(fallen,3.8,true).frame,7)
})
