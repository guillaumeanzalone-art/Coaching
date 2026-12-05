import assert from 'node:assert/strict'
import test from 'node:test'
import { cutDayOffset, cutDaySummary, cutGauge, cutMilestones, cutNutrients, cutWeightStatus } from '../src/cut-v2-model.js'

const assignment = {
  time_zone: 'Europe/Paris',
  weigh_in_at: '2026-12-04T08:00:00Z',
  start_kg: 100,
  target_kg: 94,
  plan: { milestones: [{ label: 'Vérifier le matériel', offset_hours: -24 }] },
}

test('moving the weigh-in moves every relative deadline, while schedule days use event time zone', () => {
  assert.equal(new Date(cutMilestones(assignment)[0].at).toISOString(), '2026-12-03T08:00:00.000Z')
  const moved = { ...assignment, weigh_in_at: '2026-12-06T09:30:00Z' }
  assert.equal(new Date(cutMilestones(moved)[0].at).toISOString(), '2026-12-05T09:30:00.000Z')
  assert.equal(cutDayOffset(assignment, Date.parse('2026-12-03T23:15:00Z')), 0)
})

test('daily totals retain unknown nutrients and calculate salt in grams', () => {
  const time = '2026-12-04T09:00:00Z'
  const entries = [
    { id: 'a', kind: 'water', occurred_at: time, payload: { ml: 250 } },
    { id: 'b', kind: 'food', occurred_at: time, payload: cutNutrients({ basis: 100, sodium_mg: 400, fiber_g: null }, 50) },
  ]
  const summary = cutDaySummary(assignment, entries, Date.parse(time))
  assert.equal(summary.water_ml, 250)
  assert.equal(summary.recovery_ml, 250)
  assert.equal(summary.sodium_mg, 200)
  assert.equal(summary.salt_g, 0.5)
  assert.equal(cutGauge(summary.fiber_g, { min: 5 }, summary.unknownFiber), 'partial')
  assert.equal(cutGauge(250, { min: 500 }), 'below')
  assert.equal(cutGauge(250, { min: 200, max: 300 }), 'within')
  assert.equal(cutGauge(250, { max: 200 }), 'above')
})

test('weight remaining and planned body-weight change use recorded mass', () => {
  const result = cutWeightStatus(assignment, [{ payload: { kg: 98 } }])
  assert.deepEqual(result, { latest: 98, remaining: 4, plannedPercent: 6, lost: 2 })
})
