import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const root = new URL('../public/valebrume/ultimate/', import.meta.url)
const context = vm.createContext({})
for (const name of ['combat-flow.js','amore.js','rescues.js','saint-cyr.js','new-art/weapon-anchors.js']) {
  vm.runInContext(readFileSync(new URL(name, root), 'utf8'), context)
}
const { VBCombatFlow: flow, VBSaintCyr: town, VBAmore: map, VBWeaponAnchors: anchors } = context

test('mastery has distinct overshoot thresholds and recoverable slowdowns', () => {
  const p = { mastery: 11 }
  assert.equal(flow.spend(p, 1, 0), false)
  assert.equal(flow.spend(p, 1, 0), true)
  assert.equal(flow.moveScale(p), .75)
  assert.equal(flow.attackScale(p), .85)
  p.mastery = 34.9
  flow.recover(p, .005, 2, { combat: true })
  assert.equal(p.overshoot, true)
  flow.recover(p, .2, 2.2, { combat: true })
  assert.equal(p.overshoot, false)
  assert.equal(flow.moveScale(p), 1)
  for (let i=0;i<1000;i++) flow.recover(p,.016,9,{sanctuary:true})
  assert.equal(p.mastery,100)
})

test('the same tree skills progressively unlock 1 through 5 strikes', () => {
  const unlocks = ['reverse','whirl','seismic','forceUltimate']
  for (let n=0;n<=4;n++) {
    const has = id => unlocks.slice(0,n).includes(id)
    assert.equal(flow.comboLimit(has),n+1)
  }
  const p={face:7,fx:1,fy:1,overshoot:false}
  const start = flow.startSwing(p,2,{style:'gloves',limit:5})
  assert.equal(start.face,7)
  assert.ok(start.impact>2&&start.end>start.impact)
  assert.equal(flow.startSwing(p,start.end,{style:'gloves',limit:5}).move.name,'Direct')
  assert.equal(flow.startSwing(p,12,{style:'gloves',limit:5}).move.name,'Jab')
  flow.cancel(p)
  assert.equal(p.flowSwing,null)
  assert.equal(p.flowChain,null)
})

test('every weapon frame has a grip in all eight directions', () => {
  const counts={idle:1,walk:6,run:8,dash:6,sword:9,kick:6}
  for (const [kind,count] of Object.entries(counts)) {
    assert.equal(anchors[kind].length,8,kind)
    for (const [direction,poses] of anchors[kind].entries()) {
      assert.equal(poses.length,count)
      assert.equal(poses.every(([x,y,a,z])=>Math.abs(x)<44&&y>-76&&y<0&&Number.isFinite(a)&&z===+(direction>=3&&direction<=5)),true)
      if (count>1) assert.ok(new Set(poses.map(JSON.stringify)).size>1,kind)
    }
  }
})

test('the river blocks movement and old and new Amore destinations remain reachable', () => {
  const unit=6,stride=400,start=town.spawn()
  const q=[[Math.round(start.x/unit),Math.round(start.y/unit)]],seen=new Set()
  for (let i=0;i<q.length;i++) {
    const [x,y]=q[i]
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const a=x+dx,b=y+dy,id=b*stride+a
      if (seen.has(id)||!town.free(a*unit,b*unit,9)) continue
      seen.add(id);q.push([a,b])
    }
  }
  assert.ok(map.W>1136&&map.H>848)
  assert.equal(town.free(1058,540,9),false)
  assert.equal(town.free(map.pond.x,map.pond.y,9),false)
  for (const bridge of map.bridges) {
    const y=bridge.y+bridge.h/2
    for(let x=bridge.x+12;x<bridge.x+bridge.w-12;x+=6)assert.equal(town.free(x,y,9),true)
    assert.ok(bridge.h>=56)
  }
  assert.equal(town.free(town.fountain.x,town.fountain.y-31),false)
  for (const actor of [...town.stations,town.celia,town.flop]) {
    assert.equal(town.free(actor.approach.x,actor.approach.y,9),true,actor.id)
    assert.ok(q.some(([x,y])=>Math.hypot(x*unit-actor.approach.x,y*unit-actor.approach.y)<11),actor.id)
  }
  assert.ok(q.some(([x,y])=>x*unit>1220&&y*unit>660),'forge bank loop')
  const lou=town.stations.find(s=>s.id==='lou')
  assert.notEqual(town.stationNear(lou.approach,{})?.id,'lou')
  assert.equal(town.stationNear(lou.approach,{lou:{done:true}})?.id,'lou')
  assert.equal(town.free(lou.x,lou.y,9,{}),true)
  assert.equal(town.free(lou.x,lou.y,9,{lou:{done:true}}),false)
})

test('Amore terrain and bridges share the actual banks and every Wang atlas includes all corners', () => {
  const sandbox={window:{}}
  vm.runInNewContext(readFileSync(new URL('town/amore-v4/tiles.js',root),'utf8'),sandbox)
  const tiles=sandbox.VBAmoreTiles
  assert.deepEqual(Object.keys(tiles),['river','dirt','join','plaza','torment','wild'])
  for(const [name,{cells}] of Object.entries(tiles)){
    const png=readFileSync(new URL('town/amore-v4/'+name+'.png',root))
    assert.equal(new Set(cells.map(JSON.stringify)).size,16,name)
    assert.equal(png.readUInt32BE(16),64)
    assert.equal(png.readUInt32BE(20),64)
    for (const [x,y] of cells) assert.ok(x%16===0&&y%16===0&&x<64&&y<64)
  }
  for(const bridge of map.bridges){
    const x=1061,y=bridge.y+bridge.h/2
    assert.equal(map.groundAt(x,y),'water')
    assert.equal(map.terrain(x,y),true)
    assert.equal(map.terrain(x,bridge.y),false)
  }
  assert.equal(map.groundAt(567,662),'torment')
})
