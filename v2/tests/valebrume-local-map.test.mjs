import test from 'node:test'
import assert from 'node:assert/strict'
import {mapView,mapCell,createExploration,explorationKey,mapMarkers} from '../src/rpg-world-local-map.js'
test('map fits long prairie and zoom/pan inverse transforms are bounded',()=>{
 const view=mapView(545,113,480,240,16,{x:540,y:110})
 assert.ok(view.x>=0&&view.x+view.sw<=545&&view.y+view.sh<=113)
 const x=540,y=110
 assert.deepEqual(mapCell(view,view.ox+(x+.5-view.x)*view.scale,view.oy+(y+.5-view.y)*view.scale,545,113),{x,y})
 const overview=mapView(545,113,480,240)
 assert.equal(mapCell(overview,5,0,545,113),null)
})
test('fog reveals nearby sectors, persists independently by athlete and region, pins only explored cells',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
 const a=createExploration(storage,'a'),s=a.region('town',545,113)
 assert.equal(a.reveal(s,11,11),true);assert.equal(a.reveal(s,11,11),false)
 assert.ok(a.known(s,11,11));assert.equal(a.known(s,500,90),false)
 a.pin(s,{x:11,y:11});const b=createExploration(storage,'a'),t=b.region('town',545,113)
 assert.deepEqual(t.pin,{x:11,y:11});assert.ok(b.known(t,11,11))
 assert.equal(b.region('forest',23,19).cells.size,0)
 assert.equal(createExploration(storage,'b').region('town',545,113).cells.size,0)
 assert.ok(m.has(explorationKey('a')))
 b.pin(t,{x:500,y:90});assert.equal(t.pin,null)
})
test('unexplored bosses and portals are hidden, explored quest and boss markers reflect live actors',()=>{
 const a=createExploration({getItem:()=>null,setItem(){}},'x'),s=a.region('town',545,113)
 a.reveal(s,11,11)
 const markers=mapMarkers({player:{drawX:11,drawY:11},npcs:[{id:'guide',x:10,y:11}],portals:[{x:500,y:90,label:'exit'}],creatures:[{x:12,y:12,hp:3,eventBoss:true},{x:14,y:14,hp:0,boss:true}],quest:'!',exploration:a,state:s})
 assert.deepEqual(markers.map(m=>m.kind),['quest','boss','player'])
})
