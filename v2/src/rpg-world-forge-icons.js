// Original editable 32×32 indexed pixels. Reuse the equipped weapon designs.
import {CELL,PIECES,PALETTE,pixelAtlas} from './rpg-world-equipment-art.js'
export const ICON_CELL=32
export const ICON_COLS=4
export const ICON_IDS=['sword','bow','staff','royal_sword','royal_bow','royal_staff','forest_bow','marsh_staff','stone_sword','gel','fang','flax','king_core','ancient_core','rune_root','mist_fur','glow_gland','guard_fragment','starter_bow']
export const ICON_ROWS=Math.ceil(ICON_IDS.length/ICON_COLS)
export const ICON_PALETTE=[...PALETTE,'#475a36','#6b9145','#9cb96b','#d7e0a3','#b9e5d4','#88b4a7','#567a87','#ecb571','#b69162','#875c43','#e2e8ec','#76818b','#5c6670']
export function iconAtlas(){
 const width=ICON_CELL*ICON_COLS,height=ICON_CELL*ICON_ROWS,data=new Uint8Array(width*height)
 const original=pixelAtlas();let ox=0,oy=0
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<32&&y>=0&&y<32)data[(oy+y)*width+ox+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(pts,k,w=1)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(w/2),Math.round(b+(d-b)*j/n)-Math.floor(w/2),w,w,k)}}
 const poly=(pts,k)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)inside=!inside}if(inside)put(x,y,k)}line([...pts,pts[0]],1)}
 const base=name=>{const i=PIECES.indexOf(name),x=i%4*CELL,y=Math.floor(i/4)*CELL;for(let j=0;j<32;j++)for(let k=0;k<32;k++){const v=original.data[(y+Math.floor((j+.5)*CELL/32))*original.width+x+Math.floor((k+.5)*CELL/32)];if(v)put(k,j,v)}}
 function draw(id,fn){const i=ICON_IDS.indexOf(id);ox=i%ICON_COLS*32;oy=Math.floor(i/ICON_COLS)*32;fn()}
 draw('sword',()=>base('sword'))
 draw('bow',()=>base('bow-recurve'))
 draw('staff',()=>base('staff'))
 draw('starter_bow',()=>base('bow-wood'))
 draw('royal_sword',()=>{poly([[16,1],[21,6],[19,9],[22,12],[19,15],[20,18],[17,22],[12,22],[11,18],[13,15],[10,12],[13,9],[12,6]],6);line([[16,4],[16,20]],18);line([[11,10],[14,13],[12,16],[16,18]],20,3);line([[21,10],[18,14],[20,17]],21,2);poly([[6,21],[13,19],[16,22],[20,19],[26,21],[23,24],[18,23],[17,29],[14,30],[13,23],[8,24]],19);line([[8,21],[12,21],[16,23],[21,21],[24,21]],22);rect(15,24,2,5,3)})
 draw('royal_bow',()=>{base('bow-moon');line([[8,5],[11,4],[13,2]],20,2);line([[8,25],[11,27],[14,29]],21,2);rect(18,12,3,3,22);rect(18,19,3,3,20)})
 draw('royal_staff',()=>{line([[15,12],[17,29]],1,5);line([[15,12],[17,29]],3,3);poly([[9,3],[13,6],[16,1],[19,6],[24,3],[23,14],[18,17],[12,16],[9,12]],19);poly([[16,5],[21,10],[16,15],[11,10]],21);rect(15,8,3,4,22);line([[12,17],[19,17]],15,2)})
 draw('forest_bow',()=>{base('bow-recurve');poly([[9,6],[4,2],[10,3],[14,5]],21);poly([[9,26],[4,30],[11,29],[14,26]],20);line([[17,9],[20,12],[18,16],[20,20],[16,24]],12,2);rect(17,15,3,3,15)})
 draw('marsh_staff',()=>{line([[16,13],[15,30]],1,5);line([[16,13],[15,30]],7,3);poly([[11,4],[16,1],[21,4],[23,9],[20,14],[12,14],[9,9]],25);poly([[16,3],[20,7],[19,12],[13,12],[12,7]],23);rect(15,6,3,4,18);line([[10,10],[7,13],[10,17],[16,18],[22,16],[25,12],[22,9]],8,2);rect(14,18,4,3,15)})
 draw('stone_sword',()=>{poly([[16,0],[20,4],[21,9],[19,12],[21,15],[19,20],[13,20],[11,16],[13,12],[11,9],[12,4]],30);line([[16,3],[16,18]],29,2);line([[19,7],[16,10],[18,13],[14,16]],31);line([[7,21],[25,21]],1,4);line([[8,21],[24,21]],15,2);rect(14,23,4,6,3);rect(13,29,6,2,15)})
 draw('gel',()=>{poly([[5,21],[7,12],[12,8],[16,5],[22,10],[26,14],[27,22],[23,26],[9,26]],20);poly([[8,19],[10,13],[16,10],[22,15],[24,21],[21,23],[10,23]],21);rect(12,13,4,2,22);rect(10,15,2,2,22)})
 draw('fang',()=>{poly([[9,3],[23,4],[24,12],[20,22],[12,28],[14,18],[10,11]],5);line([[13,6],[19,7],[19,14],[15,22]],6,2)})
 draw('flax',()=>{for(let i=0;i<5;i++)line([[5+i*4,5],[10+i*3,14],[7+i*4,27]],i%2?5:15,2);line([[5,13],[25,17]],3,3);line([[5,16],[25,19]],4,2)})
 draw('king_core',()=>{poly([[16,3],[26,10],[27,21],[16,29],[5,21],[6,10]],19);poly([[16,6],[23,11],[21,22],[16,25],[10,20],[9,11]],21);poly([[16,8],[20,14],[16,20],[12,14]],15);rect(15,12,2,3,18)})
 draw('ancient_core',()=>{poly([[7,8],[18,4],[25,10],[27,20],[19,28],[8,24],[4,16]],12);poly([[11,10],[19,8],[23,15],[18,23],[10,19]],20);line([[12,12],[19,15],[16,22]],22,2)})
 draw('rune_root',()=>{line([[16,3],[15,11],[18,18],[14,28]],1,7);line([[16,3],[15,11],[18,18],[14,28]],3,5);line([[15,12],[7,18],[4,24]],4,3);line([[18,18],[25,21],[27,27]],4,3);line([[16,7],[12,12],[18,15],[15,21]],17,2)})
 draw('mist_fur',()=>{poly([[6,5],[13,8],[18,4],[25,8],[23,15],[27,20],[22,27],[14,23],[7,27],[4,20],[8,13]],9);line([[10,8],[12,15],[9,21]],6,2);line([[18,7],[20,13],[17,22]],18,2)})
 draw('glow_gland',()=>{poly([[16,3],[24,9],[26,19],[21,27],[11,27],[6,19],[8,10]],25);poly([[16,8],[21,12],[22,19],[18,23],[12,21],[11,14]],23);rect(13,11,3,4,18);line([[9,22],[15,26],[22,23]],24,2)})
 draw('guard_fragment',()=>{poly([[9,4],[25,6],[27,15],[20,27],[7,23],[5,13]],30);poly([[11,8],[22,9],[22,16],[17,23],[10,20]],29);line([[16,8],[13,15],[18,17],[15,23]],31,2)})
 return {width,height,data}
}
export function recipeIconId(id){return ICON_IDS.includes(id)?id:null}
export function itemIconId(id){
 const recipe=/^forge_(.+)_\d+$/.exec(id||'')?.[1]
 if(recipe)return recipeIconId(recipe)
 if(id==='starter_sword')return 'sword'
 if(id==='starter_staff')return 'staff'
 if(id==='wolf_bow')return 'royal_bow'
 return ICON_IDS.includes(id)?id:null
}
