import test from 'node:test'
import assert from 'node:assert/strict'
import { accessorySetAction } from '../src/training-ux.js'
import { buildWorkoutSetPayload, remoteRowToLocalState } from '../src/workout-sync.js'

test('accessoire : VALIDER et SKIP sont indépendants, annulables et corrigeables', () => {
  assert.equal(accessorySetAction('pending','toggle'),'done')
  assert.equal(accessorySetAction('done','toggle'),'pending')
  assert.equal(accessorySetAction('failed','toggle'),'done')
  assert.equal(accessorySetAction('pending','skip-set'),'failed')
  assert.equal(accessorySetAction('failed','skip-set'),'pending')
  assert.equal(accessorySetAction('done','skip-set'),'failed')
  assert.equal(accessorySetAction('pending','other'),null)
})

test('accessoire : état synchronisé sans RPE obligatoire, conservant la charge', () => {
  const payload = (status) => buildWorkoutSetPayload({
    athleteSlug: 'test-athlete', athleteName: 'Test', programKey: 'test-block',
    weekIndex:0, dayIndex:0,setIndex:0,exercise:{type:'ac',name:'Pull over',id:'ac1'},
    sourceSet:{reps:'12',loadRange:'10-15'},setState:{load:'12,5',rpe:'',status},
  })
  const validated=payload('done'), skipped=payload('failed'), pending=payload('pending')
  assert.equal(validated.completed,true)
  assert.equal(validated.set_outcome,'success')
  assert.equal(validated.rpe,null)
  assert.equal(validated.load_kg,12.5)
  assert.deepEqual(remoteRowToLocalState(validated),{load:'12.5',rpe:'',status:'done'})
  assert.equal(skipped.set_outcome,'failed')
  assert.equal(remoteRowToLocalState(skipped).status,'failed')
  assert.equal(pending.completed,false)
  assert.equal(remoteRowToLocalState(pending).status,'pending')
})
