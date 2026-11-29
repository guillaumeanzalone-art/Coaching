import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {ICON_IDS,ICON_CELL,ICON_COLS,ICON_PALETTE,iconAtlas,recipeIconId,itemIconId} from '../src/rpg-world-forge-icons.js'
import {RECIPES,craft,canCraft,STANDARD_RATES,ADVANCED_RATES} from '../src/rpg-world-crafting.js'
import {ITEMS} from '../src/rpg-world-items.js'
import {recipeOutcomes} from '../src/rpg-world-progression-ui.js'
import {migrateProgress,chooseClass,addItem} from '../src/rpg-world-progression.js'
test('19 transparent 32px icons are identical to committed atlas source and nine distinct recipe silhouettes',async()=>{
 const {width,height,data}=iconAtlas(),png=await readFile(new URL('../public/valebrume/forge/icons.png',import.meta.url))
 assert.equal(width,128);assert.equal(height,160);assert.equal(png.readUInt32BE(16),width);assert.equal(png.readUInt32BE(20),height)
 const chunks={};for(let at=8;at<png.length;){const len=png.readUInt32BE(at),name=png.toString('ascii',at+4,at+8);(chunks[name]||=[]).push(png.subarray(at+8,at+8+len));at+=len+12}
 assert.equal(chunks.tRNS[0][0],0);assert.equal(chunks.PLTE[0].length,ICON_PALETTE.length*3)
 const raw=inflateSync(Buffer.concat(chunks.IDAT))
 for(let y=0;y<height;y++)assert.deepEqual(raw.subarray(y*(width+1)+1,(y+1)*(width+1)),Buffer.from(data.subarray(y*width,(y+1)*width)))
 const masks=new Set()
 for(const r of Object.values(RECIPES)){
  const index=ICON_IDS.indexOf(recipeIconId(r.id));assert.ok(index>=0)
  const mask=[];for(let y=0;y<ICON_CELL;y++)for(let x=0;x<ICON_CELL;x++)mask.push(Number(data[(Math.floor(index/ICON_COLS)*ICON_CELL+y)*width+index%ICON_COLS*ICON_CELL+x]>0))
  assert.ok(mask.includes(0)&&mask.includes(1));masks.add(mask.join(''))
  for(const {index,rate,item} of recipeOutcomes(r))if(rate>0){assert.equal(item,ITEMS['forge_'+r.id+'_'+index]);assert.equal(itemIconId('forge_'+r.id+'_'+index),r.id)}
 }
 assert.equal(masks.size,Object.keys(RECIPES).length)
})
test('recipe preview reads unchanged rates and real outcomes, no RNG until existing craft',()=>{
 for(const r of Object.values(RECIPES)){
  const p=migrateProgress({});chooseClass(p,r.role)
  assert.equal(canCraft(p,1000,r.id),false)
  assert.deepEqual(recipeOutcomes(r).map(x=>x.rate),r.id.startsWith('royal_')?ADVANCED_RATES:STANDARD_RATES)
  const before=JSON.stringify(p)
  recipeOutcomes(r);assert.equal(JSON.stringify(p),before)
  for(const [id,n] of Object.entries(r.ingredients))addItem(p,id,n)
  let count=0;const out=craft(p,r.cost,r.id,()=>{count++;return .97})
  assert.equal(count,1);assert.equal(out.coins,0);assert.equal(out.item,ITEMS[out.entry.id]);assert.equal(itemIconId(out.entry.id),r.id)
  assert.equal(craft(p,0,r.id,()=>{throw Error('unexpected RNG')}),null)
 }
})
