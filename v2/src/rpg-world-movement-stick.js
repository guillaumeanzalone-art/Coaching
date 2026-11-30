// Screen-space stick mapped through the actual camera, with a circular dead zone.
export function movementStick(dx,dy,radius,project,pick,origin){
 const n=Math.hypot(dx,dy),dead=radius*.18
 if(n<=dead||radius<=0)return null
 const a=project(origin.x,origin.y,0),b=pick(a.x+dx/n*32,a.y+dy/n*32)
 if(!b)return null
 const x=b.x-origin.x,y=b.y-origin.y,len=Math.hypot(x,y)
 if(len<1e-7)return null
 const speed=Math.min(1,(n-dead)/(radius-dead))
 return {x:x/len*speed,y:y/len*speed}
}
// Sweep short segments, rejecting diagonal corner cuts and allowing wall sliding.
export function moveOnGrid(origin,delta,walkable){
 let x=origin.x,y=origin.y
 const count=Math.max(1,Math.ceil(Math.hypot(delta.x,delta.y)/.15)),dx=delta.x/count,dy=delta.y/count
 const valid=(nx,ny)=>{
  const a=Math.round(x),b=Math.round(y),c=Math.round(nx),d=Math.round(ny)
  return walkable(c,d)&&(a===c||b===d||walkable(c,b)&&walkable(a,d))
 }
 for(let i=0;i<count;i++){
  if(valid(x+dx,y+dy)){x+=dx;y+=dy}
  else{if(valid(x+dx,y))x+=dx;if(valid(x,y+dy))y+=dy}
 }
 return {x,y}
}
export function createMovementStick(button,{onTake,onRelease,blocked,vector}){
 const knob=button.querySelector('[data-move-knob]')
 let held=null,offset={x:0,y:0}
 function move(e){
  if(held!==e.pointerId)return
  e.preventDefault();e.stopPropagation()
  const r=button.getBoundingClientRect(),radius=r.width*.35,x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,n=Math.hypot(x,y),k=n>radius?radius/n:1
  offset={x:x*k,y:y*k,radius};knob.style.transform='translate('+offset.x+'px,'+offset.y+'px)'
 }
 function down(e){
  e.preventDefault();e.stopPropagation()
  if(held!==null||blocked()||e.pointerType!=='touch'&&e.button!==0)return
  held=e.pointerId;button.setPointerCapture(held);onTake();move(e)
 }
 function cancel(){
  if(held===null)return
  const id=held;held=null;offset={x:0,y:0};knob.style.transform=''
  if(button.hasPointerCapture(id))button.releasePointerCapture(id)
  onRelease()
 }
 function up(e){if(held===e.pointerId){e.preventDefault();e.stopPropagation();cancel()}}
 const click=e=>{e.preventDefault();e.stopPropagation()}
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,click}
 for(const [k,f] of Object.entries(events))button.addEventListener(k,f)
 return {active:()=>held!==null, direction:()=>held!==null&&!blocked()?vector(offset):null,cancel,dispose:()=>{cancel();for(const [k,f] of Object.entries(events))button.removeEventListener(k,f)}}
}
