import test from 'node:test'
import assert from 'node:assert/strict'
import {ITEMS} from '../src/rpg-world-items.js'
import {PALETTE,PIECES,CELL,pixelAtlas} from '../src/rpg-world-equipment-art.js'
import {equipmentAppearance,appearanceKey} from '../src/rpg-world-equipment.js'
import {equipmentProfile,gearPixelColor} from '../src/rpg-world-gear-visuals.js'
import {inventoryIconPixels} from '../src/rpg-world-inventory-art.js'
test('all equipment profiles reference catalogue models and valid palette colors',()=>{
 for(const [id,i] of Object.entries(ITEMS)){
  const p=equipmentProfile(id)
  if(!i.slot){assert.equal(p,null);continue}
  assert.equal(p.model,i.visual);assert.equal(p.rarity,i.rarity)
  const model=i.visual==='travel-coat'?'coat-front':i.visual
  assert.ok(PIECES.includes(model))
  for(let k=1;k<PALETTE.length;k++)assert.match(gearPixelColor(p,k,model),/^#[0-9a-f]{6}$/i)
 }
})
test('actual equipped identities affect appearance cache and do not mutate save',()=>{
 const p={classId:'warrior',bag:[{uid:'one',id:'starter_sword'},{uid:'two',id:'arkane_blade'},{uid:'wrong',id:'wolf_bow'},{uid:'coat',id:'forest_mail'}],equipped:{weapon:'one',armor:'coat'}}
 let a=equipmentAppearance(p,p.classId,{details:true}),before=JSON.stringify(p)
 assert.equal(a.items.weapon,'starter_sword');assert.equal(a.items.armor,'forest_mail')
 assert.equal(JSON.stringify(p),before);assert.equal(a.weapon,'sword')
 p.equipped.weapon='two';let b=equipmentAppearance(p,p.classId,{details:true})
 assert.equal(b.weapon,a.weapon);assert.notEqual(appearanceKey(a),appearanceKey(b))
 p.equipped.weapon='wrong';b=equipmentAppearance(p,p.classId,{details:true});assert.equal(b.weapon,null);assert.equal(b.items.weapon,undefined)
 assert.deepEqual(equipmentAppearance(p),{weapon:null,armor:'vest',accessory:null})
})
test('inventory and worn equipment use the same material palette, not generic icons',()=>{
 const {width,data}=pixelAtlas(),p=equipmentProfile('arkane_blade'),model='sword',i=PIECES.indexOf(model),pixels=inventoryIconPixels(p.id)
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const k=data[(Math.floor(i/4)*CELL+Math.floor((y+.5)*CELL/32))*width+i%4*CELL+Math.floor((x+.5)*CELL/32)];assert.equal(pixels[y*32+x],k?gearPixelColor(p,k,model):null)}
 assert.notDeepEqual(pixels,inventoryIconPixels('starter_sword'))
 assert.notDeepEqual(inventoryIconPixels('moss_guard'),inventoryIconPixels('forest_mail'))
 assert.notDeepEqual(inventoryIconPixels('forge_sword_2'),inventoryIconPixels('forge_sword_5'))
})
