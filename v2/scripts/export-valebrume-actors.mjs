// Run from any directory: node v2/scripts/export-valebrume-actors.mjs
import {mkdir,writeFile} from 'node:fs/promises'
import {deflateSync} from 'node:zlib'
import {ACTOR_PALETTE as PALETTE,actorAtlas,actorPixels,newActorPose,ACTOR_CELL,ACTOR_ACTIONS,ACTOR_ART_VERSION} from '../src/rpg-world-actor-art.js'
const dir=new URL('../public/valebrume/actors/',import.meta.url)
await mkdir(dir,{recursive:true})
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
function crc(bytes){let c=~0;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function chunk(name,data){const b=Buffer.concat([Buffer.from(name),Buffer.from(data)]);return Buffer.concat([u32(data.length),b,u32(crc(b))])}
function png(width,height,data){
 const raw=Buffer.alloc((width+1)*height)
 for(let y=0;y<height;y++)raw.set(data.subarray(y*width,(y+1)*width),y*(width+1)+1)
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,3,0,0,0])])),chunk('PLTE',Buffer.from(PALETTE.flatMap(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))))),chunk('tRNS',Buffer.from([0,...PALETTE.slice(1).map(()=>255)])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
for(const role of ['archer','warrior'])for(const layer of ['body','near']){
 const {width,height,data}=actorAtlas(role,layer)
 await writeFile(new URL(role+'-'+layer+'.png',dir),png(width,height,data))
}
const preview=new Uint8Array(128*80)
for(const [i,role] of ['warrior','archer'].entries()){
 const body=actorPixels(role,1,0,'idle','body'),near=actorPixels(role,1,0,'idle','near')
 for(let y=0;y<80;y++)for(let x=0;x<64;x++){const n=y*64+x;preview[y*128+i*64+x]=near[n]||body[n]}
}
await writeFile(new URL('pilot-rest-comparison.png',dir),png(128,80,preview))
const anchors={version:ACTOR_ART_VERSION,cell:ACTOR_CELL,ground:[32,77],orientations:['S','SW','W','NW','N','NE','E','SE'],roles:{}}
for(const role of ['archer','warrior']){
 anchors.roles[role]={}
 for(const [action,n] of ACTOR_ACTIONS)anchors.roles[role][action]=Array.from({length:n},(_,step)=>Array.from({length:8},(_,dir)=>newActorPose(role,dir,step,action)))
}
await writeFile(new URL('pilot-anchors.json',dir),JSON.stringify(anchors,null,2))
console.log('Exported four transparent atlases, comparison and pose anchors.')
