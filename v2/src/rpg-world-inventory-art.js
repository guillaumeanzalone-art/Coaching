import {equipmentProfile,gearPixelColor} from './rpg-world-gear-visuals.js'
import {ITEMS} from './rpg-world-items.js'
import {CELL,PIECES,PALETTE,pixelAtlas} from './rpg-world-equipment-art.js'
import {itemIconId} from './rpg-world-forge-icons.js'
export const BAG_FILTERS=[['all','Tout'],['equipment','Équipement'],['consumables','Consommables'],['materials','Matériaux']]
export function filterInventory(entries,p,filter='all',slot=null){
 return entries.filter(e=>{const i=ITEMS[e.id];if(slot)return i?.slot===slot&&(!i.classes.length||i.classes.includes(p.classId));return filter==='all'||(filter==='equipment'&&!!i?.slot)||(filter==='consumables'&&e.id==='potion')||(filter==='materials'&&!i?.slot&&e.id!=='potion')})
}
// Pixel-grid SVG: existing equipment art sampled directly, original material silhouettes
// drawn on a 32x32 integer grid. No external image dependency or smoothing.
const atlas=pixelAtlas(),cache=new Map()
function equipmentPixels(name,id){
 const profile=equipmentProfile(id)
 const k=PIECES.indexOf(name),pixels=new Array(1024).fill(null)
 if(k<0)return pixels
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const a=atlas.data[(Math.floor(k/4)*CELL+Math.floor((y+.5)*CELL/32))*atlas.width+k%4*CELL+Math.floor((x+.5)*CELL/32)];if(a)pixels[y*32+x]=gearPixelColor(profile,a,name)}
 return pixels
}
function materialPixels(id){
 const p=new Array(1024).fill(null),edge='#283139'
 const put=(x,y,c)=>{if(x>=0&&x<32&&y>=0&&y<32)p[y*32+x]=c}
 const rect=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c)}
 const poly=(pts,c)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){let inP=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[d,e]=pts[j];if((b>y+.5)!==(e>y+.5)&&x+.5<(d-a)*(y+.5-b)/(e-b)+a)inP=!inP}if(inP)put(x,y,c)}}
 if(id==='potion'){rect(11,3,10,5,edge);rect(13,4,6,3,'#d9b376');poly([[12,8],[20,8],[20,13],[25,17],[25,26],[21,29],[11,29],[7,26],[7,17],[12,13]],edge);poly([[13,9],[19,9],[19,14],[23,18],[23,25],[20,27],[12,27],[9,25],[9,18],[13,14]],'#d15c56');rect(11,19,3,6,'#f3a29a');rect(14,9,4,4,'#eee0c0');return p}
 if(/seed/.test(id)){for(const [x,y] of [[6,13],[17,6],[20,19],[11,23]]){poly([[x,y-3],[x+5,y],[x+5,y+4],[x+1,y+6],[x-2,y+2]],edge);poly([[x,y-1],[x+3,y],[x+3,y+3],[x+1,y+4],[x-1,y+2]],id==='root_seed'?'#b396db':'#d5bb79')}return p}
 if(/fang|thorn/.test(id)){poly([[6,5],[24,4],[26,9],[20,20],[8,28],[12,17],[9,10]],edge);poly([[9,7],[23,6],[24,9],[18,19],[11,25],[15,16]],id==='thorn'?'#90a675':'#e2d4b2');rect(11,7,7,2,'#f4e7c9');return p}
 if(/gel/.test(id)){poly([[5,24],[7,13],[12,8],[17,5],[25,12],[28,24],[23,28],[9,28]],edge);poly([[7,23],[9,14],[16,8],[23,14],[26,23],[22,26],[10,26]],id==='peat_gel'?'#93855d':'#83b86e');rect(12,12,5,3,'#d2e4b0');return p}
 if(id==='bark'){poly([[8,3],[23,5],[25,27],[11,29],[6,20]],edge);poly([[10,6],[21,7],[23,25],[12,27],[8,19]],'#986d49');rect(12,8,2,16,'#d0a072');rect(19,10,2,14,'#634d3c');return p}
 if(/ash|dust/.test(id)){poly([[3,24],[8,19],[12,21],[16,10],[21,15],[23,21],[29,25],[24,28],[7,28]],edge);poly([[6,24],[12,23],[16,13],[20,18],[22,23],[26,25],[22,26],[9,26]],id==='rune_dust'?'#b1a3d5':'#a3a7ae');rect(14,8,2,2,'#ded7eb');rect(22,12,2,2,'#ded7eb');return p}
 const c=id==='thorn_plate'?'#8f9f65':id==='arkane_shard'?'#be9de1':id==='basalt'?'#788299':'#a7a397'
 poly([[6,7],[16,3],[25,8],[28,18],[23,27],[10,29],[4,20]],edge);poly([[8,9],[16,5],[23,10],[25,18],[21,25],[11,27],[6,19]],c);poly([[8,9],[16,5],[19,13],[13,18],[6,19]],'#c5c5b4');poly([[19,13],[23,10],[25,18],[21,25],[13,18]],'#69727a');return p
}
export function inventoryIconPixels(id,{empty=false}={}){
 const i=ITEMS[id],model=empty?({weapon:'sword',armor:'vest',accessory:'charm'}[id]):i?.visual==='travel-coat'?'coat-front':i?.visual
 return model?equipmentPixels(model,empty?null:id):materialPixels(id)
}
export function inventoryIconSvg(id,{empty=false}={}){
 const key=id+':'+empty;if(cache.has(key))return cache.get(key)
 const pixels=inventoryIconPixels(id,{empty})
 let paths=new Map()
 for(let y=0;y<32;y++)for(let x=0;x<32;){const color=pixels[y*32+x];if(!color){x++;continue}let n=1;while(x+n<32&&pixels[y*32+x+n]===color)n++;const c=empty?'#84978e':color;paths.set(c,(paths.get(c)||'')+'M'+x+' '+y+'h'+n+'v1h-'+n+'z');x+=n}
 const svg='<svg viewBox="0 0 32 32" class="vb-local-item-art" aria-hidden="true" shape-rendering="crispEdges"'+(empty?' opacity=".45"':'')+'>'+[...paths].map(([c,d])=>'<path fill="'+c+'" d="'+d+'"/>').join('')+'</svg>';cache.set(key,svg);return svg
}
export function inventoryHasLocalIcon(id){return !!itemIconId(id)||!!ITEMS[id]}
