import {ITEMS} from './rpg-world-items.js'
import {CELL,PIECES,PALETTE,pixelAtlas} from './rpg-world-equipment-art.js'
export function equipmentAppearance(p,role=p?.classId){
 const visual={}
 for(const slot of ['weapon','armor','accessory']){
  const e=p?.bag?.find(e=>e.uid===p.equipped?.[slot]),i=ITEMS[e?.id]
  if(i?.slot===slot&&(!i.classes.length||i.classes.includes(role)))visual[slot]=i.visual||({weapon:role==='archer'?'bow-wood':role==='mage'?'staff':'sword',armor:'vest',accessory:'charm'}[slot])
  else visual[slot]=null
 }
 return visual
}
export const appearanceKey=a=>[a?.weapon||'-',a?.armor||'-',a?.accessory||'-'].join('/')
let atlas=null,loading=false
export function equipmentAtlas(){
 if(atlas)return atlas
 const {width,height,data}=pixelAtlas(),c=document.createElement('canvas');c.width=width;c.height=height
 const g=c.getContext('2d'),pixels=g.createImageData(width,height),colors=PALETTE.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)))
 for(let i=0;i<data.length;i++)if(data[i]){pixels.data.set([...colors[data[i]],255],i*4)}
 g.putImageData(pixels,0,0);atlas=c
 // The exported PNG contains exactly the same pixels. The synchronous local source is a first-frame fallback.
 if(!loading&&typeof Image!=='undefined'){loading=true;const img=new Image();img.onload=()=>{if(img.naturalWidth===width&&img.naturalHeight===height)atlas=img};img.src=(import.meta.env?.BASE_URL||'/')+'valebrume/equipment/atlas.png'}
 return atlas
}
export function drawEquipmentPiece(c,name,x,y,{angle=0,sx=1,sy=1,anchorX=24,anchorY=24}={}){
 const i=PIECES.indexOf(name);if(i<0)return
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));if(angle)c.rotate(angle);c.scale(sx,sy)
 c.drawImage(equipmentAtlas(),i%4*CELL,Math.floor(i/4)*CELL,CELL,CELL,-anchorX,-anchorY,CELL,CELL);c.restore()
}
export function actorPose(dir,step,action){
 const rear=dir>=3&&dir<=5,side=dir===2||dir===6,flip=dir>=5
 const stride=action==='walk'?([0,-7,0,7][step]||0):0,bob=action==='idle'&&step?-.5:0
 const swing=action==='attack'?([-9,-17,12,4][step]??0):stride*.65
 return {rear,side,flip,stride,bob,swing,handX:46,handY:47-swing*.7}
}
export function drawWeapon(c,weapon,pose,step,action){
 if(!weapon)return
 const bow=weapon.startsWith('bow-'),angle=action==='attack'?(bow?[-.25,-.55,.12,.08]:[-.7,-1.85,.8,.25])[step]||0:pose.swing*.015
 const anchorX=weapon==='bow-wood'?24:bow?27:24,anchorY=weapon==='sword'?31:weapon==='staff'?30:24
 drawEquipmentPiece(c,weapon,pose.handX,pose.handY,{angle,anchorX,anchorY,sx:bow?.80:.85,sy:bow?.78:.85})
 if(bow&&action==='attack'&&step<2)drawEquipmentPiece(c,'arrow',pose.handX-8,pose.handY,{angle,sx:.56,sy:.55})
}
