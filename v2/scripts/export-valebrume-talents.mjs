// Run from any directory: node v2/scripts/export-valebrume-talents.mjs
import {mkdir,writeFile} from 'node:fs/promises'
import {deflateSync} from 'node:zlib'
import {TALENT_PALETTE as PALETTE,TALENT_ICONS as ICON_IDS,TALENT_COLS as ICON_COLS,TALENT_CELL as ICON_CELL,talentAtlas as iconAtlas} from '../src/rpg-world-talent-art.js'
const dir=new URL('../public/valebrume/talents/',import.meta.url)
await mkdir(dir,{recursive:true})
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function crc(bytes){let c=~0;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function chunk(name,data){const b=Buffer.concat([Buffer.from(name),Buffer.from(data)]);return Buffer.concat([u32(data.length),b,u32(crc(b))])}
function png(width,height,data){
 const raw=Buffer.alloc((width+1)*height)
 for(let y=0;y<height;y++)raw.set(data.subarray(y*width,(y+1)*width),y*(width+1)+1)
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,3,0,0,0])])),chunk('PLTE',Buffer.from(PALETTE.flatMap(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))))),chunk('tRNS',Buffer.from([0,...PALETTE.slice(1).map(()=>255)])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
const {width,height,data}=iconAtlas()
await writeFile(new URL('icons.png',dir),png(width,height,data))
for(const [i,id] of ICON_IDS.entries()){
 const piece=new Uint8Array(ICON_CELL*ICON_CELL),x=i%ICON_COLS*ICON_CELL,y=Math.floor(i/ICON_COLS)*ICON_CELL
 for(let j=0;j<ICON_CELL;j++)piece.set(data.subarray((y+j)*width+x,(y+j)*width+x+ICON_CELL),j*ICON_CELL)
 await writeFile(new URL(id+'.png',dir),png(ICON_CELL,ICON_CELL,piece))
}
console.log('Exported transparent icon atlas and '+ICON_IDS.length+' individual 32px icons.')
