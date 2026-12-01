// Anzalone: original approved sprite sheet, palette-indexed local PNG.
// Cells: 48 x 64, ground line 61; row 0 idle, row 1 walk,
// row 2 two attack directions, row 3 hit/hit/sit/dead.
export const ANZALONE_VERSION='anzalone-atlas-v1'
export const ANZALONE_CELL=[48,64]
let atlas=null,loading=null
export const anzaloneArtKey=()=>atlas?ANZALONE_VERSION:'procedural'
export function preloadAnzalone(){
 if(atlas)return Promise.resolve(true)
 if(loading)return loading
 if(typeof Image==='undefined')return Promise.resolve(false)
 loading=new Promise(resolve=>{
  const image=new Image()
  image.onload=()=>{if(image.naturalWidth===960&&image.naturalHeight===256)atlas=image;resolve(!!atlas)}
  image.onerror=()=>resolve(false)
  image.src=(import.meta.env?.BASE_URL||'/')+'valebrume/actors/anzalone-atlas.png'
 })
 return loading
}
export function supportsAnzalone(role,appearance={},careerId=null){
 // The approved Anzalone sheet is the default main warrior costume, independent
 // of inventory. Its baked sword and shield are cosmetic, never granted items.
 // Other professions and remote generic avatars retain their own renderers.
 return role==='warrior'&&appearance.useAnzalone!==false&&(!careerId||careerId==='novice'||careerId==='super_novice'||careerId==='metier_0'||careerId.startsWith('branche_0_'))
}
export const anzaloneReady=()=>!!atlas
export function anzalonePose(dir,step,action){
 const d=((Math.trunc(dir)||0)%8+8)%8,flip=d>=5,heading=flip?8-d:d,f=Math.max(0,Math.trunc(step)||0)
 if(action==='attack'){
  // Existing six 70ms combat frames: impact remains at frame 3 / 210ms.
  return {row:2,col:(heading>=3?4:0)+[0,0,1,2,2,3][Math.min(5,f)],flip}
 }
 if(action==='hit')return {row:3,col:Math.min(1,f),flip}
 if(action==='sit')return {row:3,col:2,flip}
 if(action==='dead')return {row:3,col:3,flip}
 return {row:action==='walk'?1:0,col:heading*4+(action==='walk'?Math.floor(f/2)%4:f%4),flip}
}
export function anzaloneFrame(dir,step,action){
 if(!atlas)return null
 const {row,col,flip}=anzalonePose(dir,step,action),c=document.createElement('canvas');c.width=64;c.height=80
 const g=c.getContext('2d');g.imageSmoothingEnabled=false
 if(flip){g.translate(64,0);g.scale(-1,1)}
 // The fixed origin keeps feet on the old composer's ground line (77).
 g.drawImage(atlas,col*48,row*64,48,64,2,0,60,80)
 return c
}
