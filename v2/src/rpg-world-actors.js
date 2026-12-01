import {preloadAnzalone,anzaloneFrame,anzaloneArtKey,supportsAnzalone} from './rpg-world-anzalone.js'
import {equipmentProfile} from './rpg-world-gear-visuals.js'
import {createTextureCache} from './rpg-world-render-budget.js'
import {CAREER_BY_ID} from './rpg-world-careers.js'
import {actorPixels,newActorPose,ACTOR_PALETTE,ACTOR_CELL,ACTOR_ART_VERSION} from './rpg-world-actor-art.js'
import {actorPose,drawEquipmentPiece,drawWeapon,appearanceKey} from './rpg-world-equipment.js'
// Original Team GA sprite composer: pre-rendered pixel layers and eight screen headings.
// Design references: roBrowserLegacy EntityWalk / EntityComposer and BornRok SpriteComposer.
// No third-party sprites, ACT files, textures or code are embedded.
const cache = createTextureCache(256,()=>{})
export const WORLD_HEADINGS = ['S','SW','W','NW','N','NE','E','SE']
export function worldHeading(dx,dy) {
  const sx=dx-dy,sy=dx+dy
  if(!sx&&!sy)return 0
  return (Math.round(Math.atan2(-sx,sy)/(Math.PI/4))+8)%8
}
const palettes={
  warrior:{metal:'#bac3d0',dark:'#53667c',cloth:'#9e423e',trim:'#f0c27b',hair:'#41312e'},
  archer:{metal:'#e0c08a',dark:'#3b614c',cloth:'#68864b',trim:'#ebd99d',hair:'#6c432c'},
  mage:{metal:'#b9a1e7',dark:'#433d74',cloth:'#7568b8',trim:'#eac27f',hair:'#ddd4c0'},
  npc:{metal:'#dbc797',dark:'#775878',cloth:'#9a6d85',trim:'#f9df96',hair:'#584034'},
}
// Original pixel-grid layers, with the same 64×80 footprint as the previous actor.
const bodyLayers=createTextureCache(384,()=>{})
const tint=(hex,k)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')
function careerPalette(role,career){
 const base=palettes[role]||palettes.warrior;if(!career)return base
 return {...base,cloth:career.color,dark:tint(career.color,.62),metal:tint(career.color,1.24),trim:career.rank>=2?'#edbd79':'#d5b894'}
}
function careerColors(role,career){
 if(!career||career.rank===0)return ACTOR_PALETTE
 const colors=[...ACTOR_PALETTE],c=career.color
 const indices=role==='archer'?[28,29,30,31,32]:[18,19,20,21,22]
 for(const [i,shade] of indices.map((i,j)=>[i,[.48,.70,1,1.25,1.48][j]]))colors[i]=tint(c,shade)
 return colors
}
// Tailoring is part of the costume, never a second weapon or a fake equipped item.
function careerTrim(c,career,pose){
 if(!career)return
 const {cx,shoulderY,flip,side,archer,rear,bob}=pose
 const family=Number(/(?:metier|branche)_(\d+)/.exec(career.id)?.[1]),color=career.color,dark=tint(color,.62),light=tint(color,1.24),gold='#edbd79'
 c.save();if(flip){c.translate(64,0);c.scale(-1,1)}
 const poly=(pts,fill)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#302331';c.lineWidth=1;c.stroke()}
 const y=shoulderY
 if(family===2&&!rear){ // merchant's apron, pockets and working belt
  poly([[cx-7,y+7],[cx+7,y+7],[cx+9,y+21],[cx-8,y+21]],dark)
  c.fillStyle=light;c.fillRect(cx-6,y+14,5,5);c.fillRect(cx+2,y+14,5,5);c.fillStyle=gold;c.fillRect(cx-2,y+9,4,2)
 }else if(family===3){ // thief's narrow scarf and hood edge
  poly([[cx-10,y-4],[cx+9,y-4],[cx+7,y+1],[cx-5,y+4],[cx-10,y+1]],dark)
  c.fillStyle=light;c.fillRect(cx-5,y,8,1)
  if(career.rank>=2){c.fillStyle=dark;c.fillRect(cx-10,10+bob,3,12);c.fillRect(cx+7,10+bob,3,10)}
 }else if(career.rank===0&&!rear){ // simple novice tunic
  poly([[cx-8,y+2],[cx+8,y+2],[cx+6,y+15],[cx-6,y+15]],color);c.fillStyle=light;c.fillRect(cx-1,y+4,2,11)
 }
 if(career.rank>=2){c.fillStyle='#302331';c.fillRect(cx+(archer?5:8),y-4,side?5:8,5);c.fillStyle=gold;c.fillRect(cx+(archer?6:9),y-3,side?3:6,2)}
 if(career.rank===3){c.fillStyle='#ffdf96';c.fillRect(cx-2,y+8,3,3);c.fillRect(cx-1,y+11,1,3)}
 c.restore()
}
function pixelLayer(role,dir,step,action,layer,career){
 const key=[ACTOR_ART_VERSION,role,dir,step,action,layer,career?.id||'-'].join(':');return bodyLayers.get(key,()=>{
 const c=document.createElement('canvas');[c.width,c.height]=ACTOR_CELL
 const g=c.getContext('2d'),image=g.createImageData(c.width,c.height),data=actorPixels(role,dir,step,action,layer)
 const rgb=careerColors(role,career).map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)))
 for(let i=0;i<data.length;i++)if(data[i])image.data.set([...rgb[data[i]],255],i*4)
 g.putImageData(image,0,0);return c})
}
function newFrame(role,dir,step,action,a,career){
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=80
 const c=canvas.getContext('2d'),p=newActorPose(role,dir,step,action),ids=a.items||{}
 c.imageSmoothingEnabled=false
 function inPose(fn){c.save();if(p.flip){c.translate(64,0);c.scale(-1,1)}fn();c.restore()}
 function coat(back){drawEquipmentPiece(c,back?'coat-back':'coat-front',p.cx,p.shoulderY+15,{sx:p.side?.68:p.archer?.82:1,sy:.91,angle:p.stride*.008,itemId:ids.armor})}
 function weapon(){
  if(!a.weapon)return
  const bow=a.weapon.startsWith('bow-'),sword=a.weapon==='sword'
  const angle=action==='attack'?(bow?[.22,.08,0,0,.13,.20]:sword?[.36,.82,1.10,-1.40,-.85,-.55]:[0,.4,.7,-.8,-.4,0])[step]:sword?-.55:p.stride*.012
  const grip=bow?(a.weapon==='bow-wood'?24:27):24
  drawEquipmentPiece(c,a.weapon,p.handX,p.handY,{itemId:ids.weapon,angle,sx:bow?-.78:sword?.70:.86,sy:bow?.77:sword?.70:.86,anchorX:grip,anchorY:bow?24:sword?31:30,tension:bow&&action==='attack'&&(step===1||step===2)?{x:p.drawX,y:p.drawY}:null})
  if(bow&&action==='attack'&&step<3){
   // Release on frame 3 at 210 ms, exactly when the existing combat event fires.
   drawEquipmentPiece(c,'arrow',p.handX+4,p.handY,{sx:-.58,sy:.54})
  }
 }
 inPose(()=>{if(a.armor==='travel-coat')coat(true)})
 c.drawImage(pixelLayer(role,dir,step,action,'body',career),0,0)
 // Career tailoring is drawn before the real armour, not as a second equipped item.
 if(career?.rank>=1)careerTrim(c,career,p)
 inPose(()=>{
  if(a.armor==='travel-coat'&&!p.rear)coat(false)
  if(a.armor==='vest')drawEquipmentPiece(c,'vest',p.cx,p.shoulderY+13,{sx:p.archer?.75:1,sy:.8,itemId:ids.armor})
  if(a.accessory==='charm'&&!p.rear)drawEquipmentPiece(c,'charm',p.cx,p.shoulderY+5,{sx:.48,sy:.48,itemId:ids.accessory})
  weapon()
 })
 c.drawImage(pixelLayer(role,dir,step,action,'near',career),0,0)
 inPose(()=>{const armor=equipmentProfile(ids.armor);if(a.armor==='vest'&&armor?.rarity>=3){const x=p.shoulderX,y=p.shoulderY;c.fillStyle=armor.dark;c.fillRect(x-4,y-4,9,5);c.fillStyle=armor.mid;c.fillRect(x-3,y-5,7,5);c.fillStyle=armor.light;c.fillRect(x-2,y-5,5,1);c.fillStyle=armor.accent;c.fillRect(x-1,y-2,3,1)}if(a.accessory==='crown')drawEquipmentPiece(c,'crown',p.headX,p.headY-6,{sx:.83,sy:.83,anchorY:15,itemId:ids.accessory})})
 return canvas
}
export function makeActorFrame(role,dir,step,action,appearance={},careerId=null){
  const career=CAREER_BY_ID[careerId]
  if(supportsAnzalone(role,appearance,careerId)){
    void preloadAnzalone()
    const frame=anzaloneFrame(dir,step,action)
    if(frame){
      const ids=appearance.items||{},weapon=equipmentProfile(ids.weapon),armor=equipmentProfile(ids.armor),g=frame.getContext('2d')
      // Recolour only the two steel and burgundy swatches when actual gear changes.
      const recolor=weapon&&!weapon.starter||armor&&!armor.starter||career?.rank>=2
      if(recolor){
        const image=g.getImageData(0,0,64,80),px=image.data
        const parse=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
        const steel=weapon&&!weapon.starter?[parse(weapon.mid),parse(weapon.light)]:null
        const cloth=armor&&!armor.starter?[parse(armor.dark),parse(armor.mid)]:career?.rank>=2?[parse(tint(career.color,.65)),parse(career.color)]:null
        for(let i=0;i<px.length;i+=4){if(!px[i+3])continue
          const k=(px[i]<<16)|(px[i+1]<<8)|px[i+2],color=k===0x5f7a94?steel?.[0]:k===0xa9bed0?steel?.[1]:k===0x7a2230?cloth?.[0]:k===0xa8384a?cloth?.[1]:null
          if(color)px.set(color,i)
        }
        g.putImageData(image,0,0)
      }
      if(action!=='dead'&&action!=='sit'){
        if(appearance.accessory==='crown')drawEquipmentPiece(g,'crown',32,20,{sx:.65,sy:.65,anchorY:15,itemId:ids.accessory})
        else if(appearance.accessory==='charm'&&!(dir>=3&&dir<=5))drawEquipmentPiece(g,'charm',32,43,{sx:.35,sy:.35,itemId:ids.accessory})
      }
      return frame
    }
  }
  if(!['idle','walk','attack'].includes(action)){action='idle';step=0}
  if(role==='archer'||role==='warrior')return newFrame(role,dir,step,action,appearance,career)
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=80
  const composite=canvas.getContext('2d'),pal=careerPalette(role,career),pose=actorPose(dir,step,action)
  const {rear,side,flip,stride,bob,swing}=pose,ids=appearance.items||{}
  let c,layer
  function nextLayer(){if(layer)composite.drawImage(layer,0,0);layer=document.createElement('canvas');layer.width=64;layer.height=80;c=layer.getContext('2d');c.imageSmoothingEnabled=false;c.translate(flip?64:0,0);c.scale(flip?-1:1,1);c.translate(side?-3:0,bob)}
  nextLayer()
  if(appearance.armor==='travel-coat')drawEquipmentPiece(c,'coat-back',32+stride*.14,47,{sx:side?.77:1,sy:.91,itemId:ids.armor})
  nextLayer()
  const outline='#302c34',skin='#d9a47c',light='#ffe2b0'
  function poly(points,fill,stroke=outline,width=1.6){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke()}}
  function oval(x,y,rx,ry,fill,stroke=outline,width=1.5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
  function line(points,color,width){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}
  const leftX=side?27:24,rightX=side?36:39
  // Distinct limb silhouettes in walk frames, feet stay near ground.
  for(const [x,delta] of [[leftX,stride],[rightX,-stride]]){
    poly([[x-5,51],[x+5,51],[x+4+delta*.35,64],[x+4+delta*.65,71],[x-5+delta*.65,71],[x-5+delta*.35,64]],pal.dark)
    poly([[x-5+delta*.65,66],[x+4+delta*.65,66],[x+6+delta*.65,73],[x+3+delta*.65,76],[x-7+delta*.65,76],[x-7+delta*.65,72]],'#5a4138')
    line([[x-4+delta*.65,68],[x+3+delta*.65,68]],'#b68c5a',1.4)
  }
  poly([[21,29],[42,29],[46,55],[40,60],[25,58],[17,54]],pal.cloth)
  poly([[21,31],[42,31],[41,49],[36,54],[26,52],[22,46]],pal.dark)
  poly([[23,33],[40,33],[39,43],[32,47],[24,43]],pal.metal)
  line([[25,35],[32,36],[38,35]],'#eee5cf',1.8)
  line([[20,50],[43,50]],'#45343a',5)
  poly([[29,47],[35,47],[35,53],[29,53]],pal.trim)
  if(rear){
    poly([[20,30],[42,30],[48,58],[38,55],[33,60],[24,56],[15,58]],pal.cloth)
    line([[31,33],[32,55]],pal.trim,2)
    line([[20,33],[18,52]],'#ffffff25',1.5)
  }
  if(career?.id.startsWith('metier_5')||career?.id.startsWith('branche_5_')){poly([[26,31],[38,31],[37,53],[32,58],[27,53]],pal.cloth);line([[32,33],[32,51]],pal.trim,2);line([[28,38],[36,38]],pal.trim,2)}
  if(career?.rank>=2){line([[23,32],[30,34],[39,32]],'#edbd79',2);if(career.rank===3)poly([[30,38],[34,38],[34,42],[30,42]],'#ffdf96')}
  nextLayer()
  if(appearance.armor==='travel-coat')drawEquipmentPiece(c,rear?'coat-back':'coat-front',32+stride*.10,47,{sx:side?.77:1,sy:.91,itemId:ids.armor})
  else if(appearance.armor==='vest')drawEquipmentPiece(c,'vest',32,45,{sx:.86,sy:.8,itemId:ids.armor})
  if(appearance.accessory==='charm'&&!rear)drawEquipmentPiece(c,'charm',32,36,{sx:.48,sy:.48,itemId:ids.accessory})
  if(rear||side)drawWeapon(c,appearance.weapon,pose,step,action,ids.weapon)
  nextLayer()
  poly([[20,31],[13,34],[13,43+swing*.4],[18,47+swing*.5],[23,41],[24,33]],pal.dark)
  oval(17,35,5,4,pal.metal);oval(17,47+swing*.5,3.5,4,skin)
  poly([[42,31],[49,34],[50,44-swing*.7],[45,48-swing*.7],[40,42]],pal.dark)
  oval(46,35,5,4,pal.metal);oval(46,47-swing*.7,3.5,4,skin)
  // Face, asymmetrical swept hair and distinct rear / side poses.
  oval(32,19,13,14,pal.hair)
  if(!rear){
    oval(side?29:32,22,side?9:11,11,skin)
    poly([[19,19],[20,11],[26,5],[39,7],[46,14],[44,23],[40,18],[36,12],[29,16],[24,19],[22,24]],pal.hair)
    line([[23,11],[29,8],[37,9]],'#ffffff40',1.7)
    oval(side?25:27,22,1.65,2.3,'#34303a',null);if(!side)oval(36,22,1.65,2.3,'#34303a',null)
    oval(side?25:27,21.5,.6,.6,light,null);if(!side)oval(36,21.5,.6,.6,light,null)
    line([[30,28],[34,28]],'#a95f5b',1)
    oval(41,25,2.7,3.8,skin)
  }else{poly([[20,16],[24,7],[38,6],[45,13],[44,27],[39,32],[24,29]],pal.hair);line([[25,11],[33,9],[40,13]],'#ffffff40',1.8)}
  if(role==='mage'){poly([[14,14],[24,11],[29,0],[38,5],[42,11],[52,14],[47,18],[18,18]],pal.dark);line([[17,15],[48,15]],pal.trim,2.5)}
  if(role==='warrior'){poly([[20,15],[22,8],[30,4],[40,8],[45,16],[42,20],[22,20]],pal.metal);line([[24,10],[31,7],[39,10]],'#f6edd4',2);line([[31,5],[31,16]],pal.dark,2)}
  if(role==='archer'){poly([[19,16],[20,9],[28,5],[41,10],[45,17],[38,21],[23,20]],pal.dark);line([[22,12],[36,9],[45,4]],pal.trim,2)}
  nextLayer()
  if(!rear&&!side)drawWeapon(c,appearance.weapon,pose,step,action,ids.weapon)
  // Repaint the gripping hand over the grip in every direction; all layers use the same pose.
  if(appearance.weapon)oval(pose.handX,pose.handY,3.5,4,skin)
  if(appearance.accessory==='crown')drawEquipmentPiece(c,'crown',32,13,{sx:.83,sy:.83,anchorY:15,itemId:ids.accessory})
  composite.drawImage(layer,0,0)
  return canvas
}
export function drawWorldActor(ctx,x,y,{role='warrior',dir=0,step=0,action='idle',scale=1.5,appearance={},careerId=null}={}){
  const key=[ACTOR_ART_VERSION,anzaloneArtKey(),role,dir,step,action,appearanceKey(appearance),appearance.useAnzalone===false?'generic':'hero',careerId].join(':')
  const img=cache.get(key,()=>makeActorFrame(role,dir,step,action,appearance,careerId))
  const factor=scale*.64
  ctx.save();ctx.imageSmoothingEnabled=false
  ctx.drawImage(img,Math.round(x-32*factor),Math.round(y-77*factor),64*factor,80*factor)
  ctx.restore()
}
export const WORLD_SKILLS=Object.freeze({
  warrior:{name:'Frappe lourde',detail:'Double attaque',cost:12,cooldown:2600,range:1.8,multiplier:2.5,color:'#f8ba68'},
  archer:{name:'Tir précis',detail:'Tir à distance',cost:12,cooldown:2400,range:5,multiplier:2.3,color:'#b1ed89'},
  mage:{name:'Éclair arcanique',detail:'Magie à distance',cost:16,cooldown:2900,range:5.5,multiplier:2.8,color:'#b5a6ff'},
})
export const worldSkill=role=>WORLD_SKILLS[role]||WORLD_SKILLS.warrior
export const worldLevel=xp=>Math.floor(Math.sqrt(Math.max(0,xp)/50))+1
export const worldLevelThreshold=level=>50*Math.max(0,level-1)**2
