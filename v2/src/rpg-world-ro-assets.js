/**
 * Local RO-compatible sprite importer. Format references:
 * https://github.com/MrAntares/roBrowserLegacy/blob/master/src/Loaders/Sprite.js
 * https://github.com/MrAntares/roBrowserLegacy/blob/master/src/Loaders/Action.js
 * https://github.com/uaOpenKore/BornRok/blob/main/src/world/SpriteComposer.cpp
 *
 * Original implementation of the binary formats; no game assets are bundled.
 * User-selected files are decoded locally, never uploaded. SPR 1.1–2.1,
 * ACT 2.0–2.5. GRF archives and full GND/RSW maps are not supported here.
 */
function reader(buffer) {
  const v=new DataView(buffer);let p=0
  function take(n){if(!Number.isSafeInteger(n)||n<0||p+n>v.byteLength)throw Error('Fichier tronqué ou invalide.');const a=p;p+=n;return a}
  return {u8:()=>v.getUint8(take(1)),u16:()=>v.getUint16(take(2),true),u32:()=>v.getUint32(take(4),true),i32:()=>v.getInt32(take(4),true),f32:()=>v.getFloat32(take(4),true),skip:n=>take(n),bytes:n=>new Uint8Array(buffer,take(n),n),pos:()=>p}
}
function bounded(n,max,label){if(n>max||n<0||!Number.isInteger(n))throw Error(label+' invalide.');return n}
function header(r,a,b){if(r.u8()!==a||r.u8()!==b)throw Error('Format de fichier incorrect.');const minor=r.u8(),major=r.u8();return major*10+minor}
export function decodeRoSpr(buffer){
  const r=reader(buffer),version=header(r,83,80)
  if(version<11||version>21)throw Error('Version SPR non prise en charge (1.1 à 2.1).')
  const indexed=bounded(r.u16(),2048,'Nombre de sprites'),rgba=version>11?bounded(r.u16(),2048,'Nombre de sprites RGBA'):0
  if(indexed+rgba===0)throw Error('SPR vide.')
  const frames=[];let budget=0
  function dimensions(){const width=bounded(r.u16(),2048,'Largeur'),height=bounded(r.u16(),2048,'Hauteur');budget+=width*height;if(budget>16000000)throw Error('SPR trop volumineux.');return {width,height}}
  for(let i=0;i<indexed;i++){
    const {width,height}=dimensions(),size=width*height
    let data
    if(version<21)data=r.bytes(size)
    else{
      const encoded=r.bytes(r.u16());data=new Uint8Array(size);let out=0
      for(let j=0;j<encoded.length;j++){
        const v=encoded[j]
        if(v!==0){if(out>=size)throw Error('RLE SPR invalide.');data[out++]=v}
        else{if(++j>=encoded.length)throw Error('RLE SPR tronqué.');const count=encoded[j]||2;out+=count;if(out>size)throw Error('RLE SPR invalide.')}
      }
      if(out!==size)throw Error('Taille SPR RLE incohérente.')
    }
    frames.push({width,height,data,type:0})
  }
  for(let i=0;i<rgba;i++){const {width,height}=dimensions();frames.push({width,height,data:r.bytes(width*height*4),type:1})}
  if(indexed&&(buffer.byteLength<1024||r.pos()>buffer.byteLength-1024))throw Error('Palette SPR manquante.')
  const palette=indexed?new Uint8Array(buffer,buffer.byteLength-1024,1024):null
  return {indexed,frames,palette}
}
export function decodeRoAct(buffer){
  const r=reader(buffer),version=header(r,65,67)
  if(version<20||version>25)throw Error('Version ACT non prise en charge (2.0 à 2.5).')
  const count=bounded(r.u16(),256,'Nombre d’actions');r.skip(10);const actions=[];let total=0
  for(let i=0;i<count;i++){
    const n=bounded(r.u32(),1024,'Nombre d’images'),frames=[]
    for(let j=0;j<n;j++){
      r.skip(32);const nLayers=bounded(r.u32(),128,'Nombre de couches');total+=nLayers
      if(total>100000)throw Error('ACT trop volumineux.')
      const layers=[]
      for(let k=0;k<nLayers;k++){
        const x=r.i32(),y=r.i32(),index=r.i32(),mirror=!!r.i32(),color=Array.from(r.bytes(4))
        const sx=r.f32(),sy=version>=24?r.f32():sx,angle=r.i32(),type=r.i32()
        if(version>=25)r.skip(8)
        if(Number.isFinite(sx)&&Number.isFinite(sy)&&Math.abs(sx)<=16&&Math.abs(sy)<=16&&Math.abs(x)<8192&&Math.abs(y)<8192)layers.push({x,y,index,mirror,color,sx,sy,angle,type})
      }
      r.skip(4)
      if(version>=23){const anchors=bounded(r.i32(),128,'Nombre d’ancrages');r.skip(anchors*16)}
      frames.push(layers)
    }
    actions.push({frames,delay:150})
  }
  if(version>=21){const sounds=bounded(r.i32(),4096,'Nombre de sons');r.skip(sounds*40)}
  if(version>=22)for(const a of actions){const delay=r.f32()*25;a.delay=Number.isFinite(delay)?Math.max(35,Math.min(1000,delay)):150}
  return actions
}
function frameCanvas(frame,palette){
  if(!frame.width||!frame.height)return null
  const c=document.createElement('canvas');c.width=frame.width;c.height=frame.height
  const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height)
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const i=y*c.width+x,j=i*4
    if(frame.type===0){const idx=frame.data[i],p=idx*4;img.data[j]=palette[p];img.data[j+1]=palette[p+1];img.data[j+2]=palette[p+2];img.data[j+3]=idx?255:0}
    else{const p=((c.height-1-y)*c.width+x)*4;img.data[j]=frame.data[p+3];img.data[j+1]=frame.data[p+2];img.data[j+2]=frame.data[p+1];img.data[j+3]=frame.data[p]}
  }
  ctx.putImageData(img,0,0);return c
}
const packs=new Map(),textures=new Map()
export const RO_ROLES=['warrior','archer','mage','npc','slime','wolf','golem']
export function hasRoAsset(role){return packs.has(role)||textures.has(role)}
async function database(){
  if(typeof indexedDB==='undefined')return null
  return new Promise((resolve,reject)=>{const req=indexedDB.open('ga-ro-local-graphics',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('assets'))req.result.createObjectStore('assets')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
}
async function saveLocal(key,value){
  const db=await database();if(!db)return
  try{await new Promise((resolve,reject)=>{const tx=db.transaction('assets','readwrite');tx.objectStore('assets').put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
}
function createPack(spr,act,role){
  const data=decodeRoSpr(spr),actions=decodeRoAct(act)
  if(actions.length<8)throw Error('ACT : huit directions minimum attendues.')
  return {data,actions,role,cache:new Map()}
}
export async function importRoActor(role,sprFile,actFile){
  if(!RO_ROLES.includes(role)||!sprFile||!actFile)throw Error('Choisis un rôle et les deux fichiers SPR et ACT correspondants.')
  if(sprFile.size>32000000||actFile.size>8000000)throw Error('Fichiers trop volumineux.')
  const [spr,act]=await Promise.all([sprFile.arrayBuffer(),actFile.arrayBuffer()])
  const pack=createPack(spr,act,role);await saveLocal('actor:'+role,{spr,act});packs.set(role,pack)
}
const TERRAIN=['grass','road','ruins','tree','house']
export async function importRoTexture(role,file){
  if(!TERRAIN.includes(role)||!file||file.size>8000000)throw Error('Texture absente ou trop volumineuse.')
  const image=await createImageBitmap(file)
  if(image.width>2048||image.height>2048){image.close();throw Error('Texture trop grande (2048 px maximum).')}
  try{await saveLocal('texture:'+role,file)}catch(e){image.close();throw e}
  textures.get(role)?.close();textures.set(role,image)
}
export async function restoreRoAssets(){
  const db=await database();if(!db)return 0
  try{
    const entries=await new Promise((resolve,reject)=>{const tx=db.transaction('assets','readonly'),req=tx.objectStore('assets').openCursor(),out=[];req.onsuccess=()=>{const cursor=req.result;if(!cursor){resolve(out);return}out.push([cursor.key,cursor.value]);cursor.continue()};req.onerror=()=>reject(req.error)})
    for(const [key,value] of entries)try{
      const [type,role]=String(key).split(':')
      if(type==='actor'&&RO_ROLES.includes(role)&&!packs.has(role))packs.set(role,createPack(value.spr,value.act,role))
      if(type==='texture'&&TERRAIN.includes(role)&&!textures.has(role))textures.set(role,await createImageBitmap(value))
    }catch{}
    return packs.size+textures.size
  }finally{db.close()}
}
export async function clearRoAssets(){
  const db=await database()
  if(db)try{await new Promise((resolve,reject)=>{const tx=db.transaction('assets','readwrite');tx.objectStore('assets').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}
  packs.clear();for(const img of textures.values())img.close();textures.clear()
}
export function drawRoActor(ctx,role,x,y,{dir=0,action='idle',moving=false,now=0,scale=1.25}={}){
  const pack=packs.get(role);if(!pack)return false
  const isMob=['slime','wolf','golem'].includes(role)
  const group=action==='attack'?(isMob?2:5):moving?1:0
  const index=group*8+(dir%8),a=pack.actions[index]||pack.actions[dir%8]||pack.actions[0]
  if(!a?.frames.length)return false
  const layers=a.frames[Math.floor(now/a.delay)%a.frames.length];let drawn=false
  for(const l of layers){
    if(l.index<0||!l.sx||!l.sy)continue
    const id=l.index+(l.type===1?pack.data.indexed:0),frame=pack.data.frames[id];if(!frame)continue
    if(!pack.cache.has(id))pack.cache.set(id,frameCanvas(frame,pack.data.palette))
    const bitmap=pack.cache.get(id);if(!bitmap)continue
    ctx.save();ctx.translate(x+l.x*scale,y+l.y*scale-18*scale);ctx.rotate(l.angle*Math.PI/180);ctx.scale((l.mirror?-1:1)*l.sx*scale,l.sy*scale);ctx.globalAlpha=l.color[3]/255;ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);ctx.restore();drawn=true
  }
  return drawn
}
export function drawRoTexture(ctx,role,x,y,w,h){
  const image=textures.get(role);if(!image)return false
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(image,x,y,w,h);ctx.restore();return true
}
