import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const base = new URL('../public/valebrume/ultimate/', import.meta.url)
const read = file => readFileSync(new URL(file, base), 'utf8')
const context = vm.createContext({})
for (const file of ['blops.js', 'ground-loot.js', 'undead.js', 'expansion.js', 'progression.js', 'chapter/pve.js', 'twins.js', 'jonathan.js']) {
  vm.runInContext(read(file), context)
}
const B = context.VBBlops
const plain = value => JSON.parse(JSON.stringify(value))
const dead = species => ({ hp: 0, [species in context.VBUndead.catalogue ? 'undead' : 'blop']: species })
function sequence(...values) {
  let count = 0
  const rng = () => {
    assert.ok(count < values.length, 'unexpected extra random draw')
    return values[count++]
  }
  rng.count = () => count
  return rng
}

test('ground loot preserves the exact instance through a reload and cannot be collected twice', () => {
  const ground = context.VBGroundLoot
  let bag = B.normalize()
  let run = {}
  const player = { x: 30, y: 30, r: 9 }
  const blocked = () => false
  const passable = () => true
  const mob = dead('rose')
  const place = item => ground.place(run, 1, item, { x: 170, y: 170 }, player, 5, blocked, passable)
  const rng = sequence(0, 0, .99995)
  const [card, item] = B.collectKillLoot(bag, mob, 1, 0, rng, 1, place)
  assert.equal(card.cardId, 'rose')
  assert.equal(bag.cards.rose, 1)
  assert.equal(bag.gear.length, 0)
  const [drop] = ground.roomDrops(run, 1)
  assert.equal(drop.item, item)
  assert.equal(drop.x, player.x)
  assert.equal(B.grade(item).name, 'Abyssal')
  assert.equal(ground.roomDrops(run, 2).length, 0)
  assert.equal(ground.pickup(run, 1, bag, player, 5.2, passable).length, 0)
  assert.equal(B.collectKillLoot(bag, mob, 1, 0, rng, 1, place).length, 0)
  run = plain(run)
  bag = B.normalize(plain(bag))
  ground.restore(run, 1, bag)
  const [picked] = ground.pickup(run, 1, bag, player, 6, passable)
  assert.deepEqual(plain(picked), plain(item))
  assert.equal(bag.gear[0], picked)
  assert.equal(ground.pickup(run, 1, bag, player, 7, passable).length, 0)
  ground.restore({ groundLoot: { floor: 1, drops: [drop] } }, 1, bag)
  assert.equal(bag.gear.length, 1)
})

test('equipment illustrations follow the template and real Unique grade', () => {
  const ground = context.VBGroundLoot
  const bag = B.normalize()
  const [common] = B.collectKillLoot(bag, dead('rose'), 1, 0, sequence(.99, 0, 0))
  const [abyssal] = B.collectKillLoot(bag, dead('rose'), 1, 0, sequence(.99, 0, .99995))
  const [unique] = B.collectKillLoot(bag, { hp: 0, twin: 'jole' }, 20, 0, sequence(.99, 0))
  assert.equal(ground.artPath(common), ground.artPath(abyssal))
  assert.notEqual(ground.artPath(common), ground.artPath(unique))
  assert.deepEqual([common, abyssal, unique].map(item => B.grade(item).name), ['Commun', 'Abyssal', 'Unique'])
  const expected = [...Object.values(B.equipment), ...Object.values(B.twinEquipment)].map(item => item.id)
  assert.deepEqual(Object.keys(ground.art).sort(), expected.sort())
  for (const { path, pixelLabId, frame } of Object.values(ground.art)) {
    const png = readFileSync(new URL(path, base))
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    if (pixelLabId.startsWith('gallery:')) {
      assert.ok(Number.isInteger(frame) && frame >= 0 && frame < 64)
      assert.equal(png.readUInt32BE(16), 32)
      assert.equal(png.readUInt32BE(20), 32)
    }
  }
})

test('one equipment check per dead monster, with no rarity draw on failure', () => {
  const bag = B.normalize()
  const mob = dead('rose')
  const rng = sequence(.5, .004)
  assert.deepEqual(plain(B.collectKillLoot(bag, mob, 1, 0, rng)), [])
  assert.equal(rng.count(), 2) // card and eligibility
  assert.deepEqual(plain(B.collectKillLoot(bag, mob, 1, 0, rng)), [])
  assert.equal(bag.gear.length, 0)
  for (const flags of [{ hp: 1 }, { hp: 0, summoned: true }, { hp: 0, jonathanSummon: true }, { hp: 0, dummy: true }, { hp: 0, jonathan: true }]) {
    assert.equal(B.collectKillLoot(bag, { blop: 'rose', ...flags }, 1, 0, sequence()).length, 0)
  }
})

test('all eight conditional grades have the exact odds and thresholds', () => {
  const weights = [6500, 2200, 800, 300, 89, 100, 10, 1]
  assert.deepEqual(plain(B.rarity.map(grade => grade.weight)), weights)
  assert.equal(weights.reduce((a, b) => a + b), 10000)
  let start = 0
  weights.forEach((weight, i) => {
    assert.equal(B.rollRarity(() => (start + .5) / 10000), i)
    assert.equal(B.rollRarity(() => (start + weight - .5) / 10000), i)
    start += weight
  })
})

test('each monster drops only its own piece and records the exact attrait', () => {
  assert.equal(Object.keys(B.equipment).length, 12)
  for (const [species, template] of Object.entries(B.equipment)) {
    const bag = B.normalize()
    const rng = sequence(.8, 0, .99999, ...(species === 'rouge' ? [.9] : []))
    const [item] = B.collectKillLoot(bag, dead(species), 1, 0, rng)
    assert.equal(item.templateId, template.id)
    assert.equal(item.kind, template.kind)
    assert.equal(item.rarity, 7)
    assert.equal(B.curves[template.attrait].length, 8)
    assert.equal(item.attrait, B.curves[template.attrait][7])
    assert.deepEqual(plain(B.normalize(plain(bag)).gear), plain(bag.gear))
  }
  assert.equal(B.collectKillLoot(B.normalize(), { hp: 0, expansionKind: 'flare' }, 33, 99, sequence(.7)).length, 0)
})

test('only equipped relative bonuses affect the eligibility threshold; cards and grades are independent', () => {
  const bag = B.normalize()
  const [cape] = B.collectKillLoot(bag, dead('spectre'), 11, 0, sequence(.5, 0, .99999))
  const [hat] = B.collectKillLoot(bag, dead('rouge'), 15, 0, sequence(.5, 0, .9997, .8))
  assert.equal(B.stats(bag, 'warrior').equipmentDrop, 0)
  B.equip(bag, cape.id)
  B.equip(bag, hat.id)
  assert.equal(B.stats(bag, 'warrior').equipmentDrop, .5)
  assert.ok(Math.abs(B.equipmentRate(.005, .5) - .0075) < 1e-12)
  assert.equal(B.equipmentRate(.005, 500), 1)
  const cardOnly = B.collectKillLoot(bag, dead('rose'), 1, 0, sequence(.00049, .005))
  assert.deepEqual(plain(cardOnly), [{ kind: 'card', cardId: 'rose' }])
  const both = B.collectKillLoot(bag, dead('rose'), 1, .5, sequence(.00049, .005, .66))
  assert.equal(both[0].cardId, 'rose')
  assert.equal(both[1].rarity, 1)
  B.equip(bag, hat.id)
  assert.equal(B.stats(bag, 'warrior').equipmentDrop, .3)
})

test('migration preserves an old piece and its sockets while new gear stays stable through forging', () => {
  const bag = B.normalize({ cards: { rose: 5 }, seals: 2, gear: [
    { id: 'b1', kind: 'armor', color: 'rose', rarity: 3, cards: ['rose', 'cyan'] }
  ], equipped: { armor: 'b1' } })
  assert.equal(bag.gear.length, 1)
  assert.equal(bag.gear[0].legacy, true)
  assert.deepEqual(plain(bag.gear[0].cards), ['rose', 'cyan'])
  assert.equal(bag.cards.rose, 5)
  assert.equal(bag.cards.cyan, 0)
  assert.equal(bag.seals, 2)
  assert.equal(bag.equipped.armor, null)
  const [armor] = B.collectKillLoot(bag, dead('ambre'), 5, 0, sequence(.5, 0, 0))
  assert.equal(B.stats(bag, 'warrior').hpPct, 0)
  B.equip(bag, armor.id)
  assert.equal(B.stats(bag, 'warrior').hpPct, .02)
  assert.ok(B.unsocket(bag, 'b1', 1))
  assert.ok(B.socket(bag, armor.id, 'cyan'))
  const result = context.VBProgression.enchant({ blops: bag, essence: 100 }, armor.id, 0, false, () => 0)
  assert.equal(result.success, true)
  assert.equal(armor.rarity, 0)
  assert.equal(armor.attrait, .02)
  assert.deepEqual(plain(B.normalize(plain(bag))), plain(bag))
})

test('encounter pools preserve mandatory bosses and shops are no longer offered', () => {
  for (let floor = 1; floor <= 15; floor++) {
    assert.ok(B.floors[floor].every(id => id in B.colors))
    assert.equal(context.VBUndead.waves[floor], undefined)
    assert.equal(context.VBExpansion.biome(floor), 0)
  }
  for (const floor of [16, 17, 18, 19, 21, 29]) {
    assert.equal(context.VBExpansion.biome(floor), 1)
    assert.ok(context.VBUndead.waves[floor].every(id => id in context.VBUndead.catalogue))
    assert.ok(context.VBExpansion.routeOptions(floor, 123, { solo: true }).every(route => route.id !== 'merchant'))
  }
  assert.equal(context.VBTwins.FLOOR, 20)
  assert.equal(context.VBJonathan.CONFIG.floor, 30)
  assert.ok([8, 15, 20, 25, 30].every(B.bossFloor))
  assert.ok(!context.VBExpansion.craftItem)
  const game = read('game.js')
  const normalGame = game.replace(/function openLootPreview\(\)\{[\s\S]*?\n\}/, '')
  assert.equal((normalGame.match(/B\.collectKillLoot\(/g) || []).length, 1)
  assert.doesNotMatch(game, /rewardChest\(|B\.grant\(|craftGear\(|merchantPanel\(/)
})

test('real combat grants one item for a kill and no extra item for clearing the room', () => {
  const noop = () => {}
  const makeElement = () => ({
    style: { setProperty: noop }, dataset: {}, children: [],
    classList: { add: noop, remove: noop, toggle: noop },
    getContext: () => new Proxy({}, { get: () => noop }), addEventListener: noop, setAttribute: noop,
    querySelector: () => ({}),
    append(...children) { this.children.push(...children) },
    replaceChildren(...children) { this.children = children },
  })
  const elements = new Map()
  const document = {
    body: makeElement(), createElement: makeElement, addEventListener: noop,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement())
      return elements.get(id)
    },
  }
  const window = { addEventListener: noop }
  const storage = new Map()
  const engine = vm.createContext({
    window, parent: window, document, URLSearchParams, Image: class {},
    location: { search: '', origin: 'https://test.invalid' },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    setInterval: noop, setTimeout: noop, requestAnimationFrame: noop, performance: { now: () => 0 },
  })
  for (const [, file] of read('index.html').matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)) {
    if (file !== 'game.js') vm.runInContext(read(file), engine)
  }
  const source = read('game.js').replace(/\}\)\(\);\s*$/, `
    globalThis.fixture = { begin, hit, roomCleared, state: () => ({ enemies, save, clear }),
      drops: pendingGroundLoot,
      walkToDrop: drop => { p.x = drop.x; p.y = drop.y; clock = drop.readyAt; pickupGroundLoot(); } };
  })();`)
  vm.runInContext(source, engine)
  const loot = engine.VBBlops.collectKillLoot
  let rolls = 0
  engine.VBBlops.collectKillLoot = (bag, enemy, floor, bonus, _rng, boost, place) => {
    rolls++
    return loot(bag, enemy, floor, bonus, sequence(.8, rolls === 1 ? 0 : .8, ...(rolls === 1 ? [.99] : [])), boost, place)
  }
  const { begin, hit, roomCleared, state, drops, walkToDrop } = engine.fixture
  begin()
  const [first, ...others] = state().enemies
  hit(first, 1000)
  hit(first, 1000)
  for (const enemy of others) hit(enemy, 1000)
  roomCleared()
  assert.equal(rolls, others.length + 1)
  assert.equal(state().clear, true)
  assert.equal(state().save.blops.gear.length, 0)
  assert.equal(drops().length, 1)
  const [drop] = drops()
  assert.deepEqual(JSON.parse([...storage.values()][0]).resume.run.groundLoot.drops, plain([drop]))
  walkToDrop(drop)
  walkToDrop(drop)
  assert.equal(drops().length, 0)
  assert.deepEqual(plain(state().save.blops.gear.map(item => [item.templateId, item.rarity])), [['rose-sword', 5]])
  const snapshot = JSON.parse([...storage.values()][0])
  assert.deepEqual(snapshot.blops.gear, plain(state().save.blops.gear))
})
