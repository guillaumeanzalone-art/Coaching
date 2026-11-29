// Original Team GA sprite composer: pre-rendered pixel layers and eight screen headings.
// Design references: roBrowserLegacy EntityWalk / EntityComposer and BornRok SpriteComposer.
// No third-party sprites, ACT files, textures or code are embedded.
const cache = new Map()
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
function makeFrame(role,dir,step,action){
  const canvas=document.createElement('canvas')
  canvas.width=40;canvas.height=48
  const c=canvas.getContext('2d')
  const pal=palettes[role]||palettes.warrior
  const rear=dir>=3&&dir<=5
  const side=dir===2||dir===6
  const flip=dir>=5
  c.translate(flip?40:0,0);c.scale(flip?-1:1,1)
  const pixel=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const poly=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
  const outline='#262733', skin='#e8b78c',light='#ffe1b4'
  const gait=[0,-2,0,2][step]||0,bob=step%2,ox=side?-2:0
  c.translate(ox,bob)
  // Boots, trousers, cloak and layered equipment.
  pixel(13,32+gait,6,10,outline);pixel(21,32-gait,6,10,outline)
  pixel(14,33+gait,4,6,pal.dark);pixel(22,33-gait,4,6,pal.dark)
  pixel(12,39+gait,7,3,'#493a35');pixel(21,39-gait,7,3,'#493a35')
  poly([[11,18],[29,18],[32,36],[8,36]],outline)
  poly([[12,19],[28,19],[30,34],[10,34]],pal.cloth)
  pixel(12,23,16,10,pal.dark)
  pixel(13,23,14,5,pal.metal);pixel(14,24,12,2,'#e4e0d5')
  pixel(12,31,16,3,'#3b353d');pixel(19,31,3,3,pal.trim)
  pixel(8,21,6,10,outline);pixel(9,22,4,7,pal.metal);pixel(10,29,3,3,skin)
  pixel(27,21,5,11,outline);pixel(28,22,3,8,pal.metal)
  if(rear){poly([[12,18],[28,18],[32,37],[8,37]],pal.cloth);pixel(18,19,4,14,pal.trim)}
  // Hair silhouette, face and directional details.
  pixel(13,6,14,2,outline);pixel(11,8,18,13,outline)
  pixel(12,8,16,7,pal.hair);pixel(13,14,14,8,rear?pal.hair:skin)
  pixel(14,10,5,2,'#ffffff22');pixel(12,12,3,6,pal.hair)
  if(!rear){pixel(15,15,side?4:3,2,light);pixel(15,17,2,2,outline);if(!side)pixel(23,17,2,2,outline);pixel(18,20,4,1,'#a56863')}
  if(role==='mage'){poly([[9,11],[15,9],[18,1],[24,7],[30,11]],outline);poly([[11,10],[16,8],[19,2],[23,8],[28,10]],pal.dark);pixel(11,10,18,2,pal.trim)}
  if(role==='warrior'){pixel(11,8,18,3,pal.metal);pixel(18,6,5,6,pal.metal);pixel(13,8,12,1,'#f6f4dc')}
  // Weapon layer tracks pose; attack has a raised silhouette.
  if(role==='warrior'){if(action==='attack'){pixel(30,9,3,19,outline);pixel(31,8,1,16,'#e6ebf3');pixel(27,23,8,3,pal.trim)}else{pixel(31,18,3,19,outline);pixel(32,18,1,15,'#e6ebf3');pixel(29,33,7,3,pal.trim)}}
  if(role==='archer'){c.strokeStyle='#69452a';c.lineWidth=3;c.beginPath();c.arc(31,25,9,-Math.PI/2,Math.PI/2);c.stroke();pixel(30,16,1,18,'#e9d6ad')}
  if(role==='mage'){pixel(31,15,2,24,'#79563d');pixel(29,9,6,7,outline);pixel(30,10,4,5,'#b4e8ff');pixel(31,10,2,2,'#fff')}
  return canvas
}
export function drawWorldActor(ctx,x,y,{role='warrior',dir=0,step=0,action='idle',scale=1.5}={}){
  const key=[role,dir,step,action].join(':')
  let img=cache.get(key)
  if(!img){img=makeFrame(role,dir,step,action);cache.set(key,img)}
  ctx.save();ctx.imageSmoothingEnabled=false
  ctx.drawImage(img,Math.round(x-20*scale),Math.round(y-43*scale),40*scale,48*scale)
  ctx.restore()
}
export const WORLD_SKILLS=Object.freeze({
  warrior:{name:'Frappe lourde',detail:'Double attaque',cost:12,cooldown:2600,range:1.8,multiplier:2.5,color:'#f8ba68'},
  archer:{name:'Double flèche',detail:'Tir à distance',cost:12,cooldown:2400,range:5,multiplier:2.3,color:'#b1ed89'},
  mage:{name:'Éclair arcanique',detail:'Magie à distance',cost:16,cooldown:2900,range:5.5,multiplier:2.8,color:'#b5a6ff'},
})
export const worldSkill=role=>WORLD_SKILLS[role]||WORLD_SKILLS.warrior
export const worldLevel=xp=>Math.floor(Math.sqrt(Math.max(0,xp)/50))+1
export const worldLevelThreshold=level=>50*Math.max(0,level-1)**2
