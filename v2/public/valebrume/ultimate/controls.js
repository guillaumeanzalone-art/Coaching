(function(root){
'use strict';
function pointer(element,{start,move,end},surface=root.window||root){
 let owner=null;
 function release(event){
  if(owner===null||event&&event.pointerId!==owner)return;
  const id=owner;
  owner=null;
  try{if(element.hasPointerCapture?.(id))element.releasePointerCapture(id)}catch{}
  end?.();
 }
 element.addEventListener('pointerdown',event=>{
  if(owner!==null||event.button>0||start(event)===false)return;
  owner=event.pointerId;
  event.preventDefault();
  try{element.setPointerCapture?.(owner)}catch{}
 });
 if(move)surface.addEventListener('pointermove',event=>{if(event.pointerId===owner)move(event)});
 for(const name of ['pointerup','pointercancel'])surface.addEventListener(name,release);
 element.addEventListener('lostpointercapture',release);
 return ()=>release();
}
function actionBuffer(){
 const queue=new Map();
 const priorities=['dodge','skill'];
 return {
  push(action,now,duration){queue.set(action,now+duration)},
  clear(){queue.clear()},
  consume(now,attempt){
   for(const action of priorities){
    if(!queue.has(action))continue;
    if(queue.get(action)<now){queue.delete(action);continue}
    const result=attempt(action);
    if(result!=='wait')queue.delete(action);
    if(result==='used')return true;
   }
   return false;
  },
 };
}
root.VBControls={pointer,actionBuffer};
})(globalThis);
