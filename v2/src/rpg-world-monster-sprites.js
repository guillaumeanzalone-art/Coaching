// Supplied Mousselet/Louvebrume sheets and original generated boss variants.
export const MONSTER_SHEETS=Object.freeze({
 slime:{cell:[44,49],anchor:49,size:[1.06,1.18]},
 wolf:{cell:[64,64],anchor:60,size:[1.55,1.55]},
 king:{cell:[96,96],anchor:90,size:[3.25,3.25]},
 'wolf-chief':{cell:[96,96],anchor:90,size:[2.65,2.65]},
 scarab:{cell:[48,48],anchor:46,size:[1.25,1.25]},fox:{cell:[48,48],anchor:46,size:[1.45,1.45]},frog:{cell:[48,48],anchor:46,size:[1.3,1.3]},mire:{cell:[48,48],anchor:46,size:[1.65,1.65]},sentinel:{cell:[48,48],anchor:46,size:[1.75,1.75]},wisp:{cell:[48,48],anchor:46,size:[1.35,1.35]}
})
export const MONSTER_ANIMATIONS=Object.freeze({
 idle:{row:0,count:4,ms:190},move:{row:1,count:6,ms:95},attack:{row:2,count:4,ms:140},hurt:{row:3,count:1,ms:160},death:{row:4,count:3,ms:160}
})
export function monsterSheet(kind){return kind==='ancient'?'king':Object.hasOwn(MONSTER_SHEETS,kind)?kind:null}
export function monsterFrame(m,now){
 if(m.deathAt!==undefined)return {action:'death',frame:Math.min(2,Math.max(0,Math.floor((now-m.deathAt)/160)))}
 if(m.hitAt>0&&now-m.hitAt<160)return {action:'hurt',frame:0}
 if(m.cast)return {action:'attack',frame:Math.max(0,Math.min(3,Math.floor((now-m.cast.start)/Math.max(1,m.cast.impact-m.cast.start)*4)))}
 if(m.attackAt>0&&now-m.attackAt<560)return {action:'attack',frame:Math.min(3,Math.floor((now-m.attackAt)/140))}
 const action=m.move?'move':'idle',a=MONSTER_ANIMATIONS[action]
 return {action,frame:Math.floor(now/a.ms)%a.count}
}
const images=new Map(),frames=new Map()
const url=kind=>(import.meta.env?.BASE_URL||'/')+'valebrume/monsters/'+kind+'.png'
export function preloadMonsterSheets(){
 if(typeof Image==='undefined')return Promise.resolve()
 return Promise.all(Object.keys(MONSTER_SHEETS).map(kind=>{
  if(images.has(kind))return images.get(kind).promise
  const img=new Image(),entry={img,loaded:false}
  entry.promise=new Promise(resolve=>{img.onload=()=>{entry.loaded=img.naturalWidth===MONSTER_SHEETS[kind].cell[0]*6&&img.naturalHeight===MONSTER_SHEETS[kind].cell[1]*5;resolve(entry.loaded)};img.onerror=()=>resolve(false)})
  images.set(kind,entry);img.src=url(kind);return entry.promise
 }))
}
export function sheetFrame(kind,action='idle',frame=0,flip=false){
 const key=monsterSheet(kind),a=MONSTER_ANIMATIONS[action],entry=images.get(key)
 if(!entry?.loaded||!a)return null
 const id=[key,action,frame,flip].join(':')
 if(frames.has(id))return frames.get(id)
 const {cell:[w,h],anchor}=MONSTER_SHEETS[key],c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d');g.imageSmoothingEnabled=false
 if(flip){g.translate(w,0);g.scale(-1,1)}
 // Fixed anchor; airborne movement in supplied sheets is retained.
 g.drawImage(entry.img,(frame%a.count)*w,a.row*h,w,h,0,h-anchor,w,h)
 frames.set(id,c);return c
}
