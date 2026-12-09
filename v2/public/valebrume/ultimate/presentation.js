(function(root){
'use strict';
// These shims are scoped to the game document, including embedded WebViews.
if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(object,key)=>Object.prototype.hasOwnProperty.call(object,key),configurable:true,writable:true});
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(index){
 const n=Math.trunc(index)||0,position=n<0?this.length+n:n;
 return position>=0&&position<this.length?this[position]:undefined;
},configurable:true,writable:true});
if(root.Element&&!root.Element.prototype.replaceChildren)Object.defineProperty(root.Element.prototype,'replaceChildren',{
 value:function(...children){
  const fragment=this.ownerDocument.createDocumentFragment();
  fragment.append(...children);
  while(this.firstChild)this.removeChild(this.firstChild);
  this.appendChild(fragment);
 },configurable:true,writable:true
});
const defaults=Object.freeze({
 music:true,sfx:true,master:85,musicVolume:65,sfxVolume:85,particles:75,
 shake:true,animations:true,damage:true,quality:'normal',stickSize:100,buttons:100,opacity:92,stickPosition:'corner'
});
const limits={master:[0,100],musicVolume:[0,100],sfxVolume:[0,100],particles:[0,100],stickSize:[75,125],buttons:[80,115],opacity:[35,100]};
function preferences(raw,legacy=true){
 const result={...defaults,music:legacy,sfx:legacy};
 for(const key of ['music','sfx','shake','animations','damage']){
  if(typeof raw?.[key]==='boolean')result[key]=raw[key];
 }
 for(const [key,[low,high]] of Object.entries(limits)){
  if(Number.isFinite(raw?.[key]))result[key]=Math.max(low,Math.min(high,Math.round(raw[key])));
 }
 if(['low','normal','high'].includes(raw?.quality))result.quality=raw.quality;
 if(raw?.stickPosition==='inset')result.stickPosition='inset';
 return result;
}
function applyOptions(options){
 const node=root.document.documentElement;
 if(!node)return;
 node.dataset.uiMotion=options.animations?'on':'off';
 node.dataset.stickPosition=options.stickPosition;
 for(const [name,n] of [['stick-scale',options.stickSize],['buttons-scale',options.buttons],['controls-opacity',options.opacity]]){
  node.style.setProperty('--'+name,String(n/100));
 }
}
function landscape(width,height){return width/height>=1.15;}
function worldView(width,height,world,actor,{landscapeHeight=385,portraitHeight=500,lookX=0,lookY=0}={}){
 const wide=landscape(width,height),scale=height/(wide?landscapeHeight:portraitHeight);
 const spanX=width/scale,spanY=height/scale,x=world.x||0,y=world.y||0;
 const edge=(target,start,extent,span)=>span>=extent?start+(extent-span)/2:Math.min(start+extent-span,Math.max(start,target-span/2));
 const left=edge(actor.x+(actor.fx||0)*lookX,x,world.width,spanX);
 const top=edge(actor.y-lookY+(actor.fy||0)*lookX*.65,y,world.height,spanY);
 return {landscape:wide,scale,left,top,right:left+spanX,bottom:top+spanY,width:spanX,height:spanY};
}
function view(width,height,indoor=false){
 const wide=landscape(width,height);
 // Fixed combat rooms retain their collision coordinates and whole visible arena.
 const roomHeight=wide?(indoor?386:350):500;
 const centerY=wide?(indoor?248:245):250;
 const scale=Math.min(height/roomHeight,width/360);
 return {landscape:wide,scale,x:(width-360*scale)/2,y:height/2-centerY*scale,width:width/scale,height:height/scale};
}
function surface(canvas,g,quality){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const dpr=Math.min(root.devicePixelRatio||1,quality==='low'?1:quality==='high'?2:1.5);
 const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
 return {width,height,w,h,dx:width/Math.max(1,w),dy:height/Math.max(1,h)};
}
const surround=new Map();
function backdrop(g,width,height,tone){
 const key=tone==='cimetery'?'grave-ground':'crypt-ground';
 if(!surround.has(key)&&typeof root.Image==='function')surround.set(key,Object.assign(new root.Image(),{src:'dungeon-art/'+key+'.png'}));
 const image=surround.get(key);
 g.fillStyle='#242530';g.fillRect(0,0,width,height);
 if(!image?.complete||!image.naturalWidth||!g.createPattern)return;
 const pattern=g.createPattern(image,'repeat');
 if(pattern){g.save();g.fillStyle=pattern;g.globalAlpha=.48;g.fillRect(0,0,width,height);g.restore();}
}
function prepare(canvas,g,quality,indoor=false,tone='crypt'){
 const {width,height}=surface(canvas,g,quality);
 const frame=view(width,height,indoor);
 backdrop(g,width,height,tone);
 g.setTransform(frame.scale,0,0,frame.scale,Math.round(frame.x),Math.round(frame.y));
 return frame;
}
function fullscreen(){
 if(root.parent!==root.window){root.parent.postMessage({type:'vb-ultimate-presentation',action:'toggle'},root.location.origin);return}
 const doc=root.document;
 if(doc.fullscreenElement){void doc.exitFullscreen?.()?.catch(()=>{});return}
 const request=doc.documentElement?.requestFullscreen;
 if(!request)return;
 Promise.resolve(request.call(doc.documentElement)).then(()=>root.screen.orientation?.lock?.('landscape')).catch(()=>{});
}
function send(action){
 if(root.parent===root.window)return false;
 root.parent?.postMessage?.({type:'vb-ultimate-presentation',action},root.location.origin);
 return !!root.parent?.postMessage;
}
function guard(app){
 if(!app?.addEventListener)return;
 if(root.parent&&root.parent!==root)root.addEventListener?.('message',e=>{
  if(e.source!==root.parent||e.origin!==root.location.origin||e.data?.type!=='vb-ultimate-safe-area')return;
  for(const edge of ['top','right','bottom','left']){
   const amount=e.data.insets?.[edge];
   if(Number.isFinite(amount)&&amount>=0&&amount<=120)root.document.documentElement.style.setProperty('--vb-parent-'+edge,amount+'px');
  }
 });
 for(const event of ['contextmenu','dblclick','dragstart','gesturestart','gesturechange']){
  app.addEventListener(event,e=>e.preventDefault(),{passive:false});
 }
 app.addEventListener('selectstart',e=>{
  if(!e.target?.closest?.('input,textarea,[contenteditable]'))e.preventDefault();
 });
 app.addEventListener('touchstart',e=>{
  // Older WebViews can cancel both pointers when a second finger joins a native gesture.
  const control=e.target?.closest?.('#stick,#basicAttack')||e.target?.closest?.('#activeSkill,#dodge');
  if(control||e.touches.length>1&&e.target?.id==='game')e.preventDefault();
 },{passive:false});
}
root.VBPresentation={defaults,preferences,applyOptions,landscape,worldView,view,surface,prepare,fullscreen,send,guard};
})(globalThis);
