(function(root){
'use strict';
const T=root.VBTwins;
const images=new Map();
const reduced=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function getImage(id,clip){
 const src='twins/animations/'+id+'-'+clip+'.png';
 if(!images.has(src)&&typeof root.Image==='function')images.set(src,Object.assign(new root.Image(),{src}));
 return images.get(src);
}
function preload(){
 for(const [id,clips] of Object.entries(root.VBTwinClipData||{})){
  for(const name of Object.keys(clips))getImage(id,name);
 }
}
function play(e,clip,clock,duration,face=e.visualFace||0,from=0){
 e.twinAnimation={clip,at:clock,duration,face,from};
}
function directionRow(clip,face){
 for(let offset=0;offset<=4;offset++){
  for(const angle of [(face+offset)%8,(face-offset+8)%8]){
   const dir=T.directions[angle],row=clip.directions.indexOf(dir);
   if(row!==-1)return {dir,row,mirror:false};
   const mirror=T.directions[(8-angle)%8],ref=clip.directions.indexOf(mirror);
   if(ref!==-1)return {dir:mirror,row:ref,mirror:true};
  }
 }
 return null;
}
function cueFrame(id,clip,face){
 const d=root.VBTwinClipData?.[id]?.[clip];
 if(!d)return 0;
 const {dir}=directionRow(d,face)||{};
 return d.cues?.[dir]??d.cue??Math.max(1,d.frames-2);
}
function pose(id,e,clock,fallen=false,talk=false,staticMotion=false){
 const clips=root.VBTwinClipData?.[id];
 if(!clips)return null;
 const a=e.twinAnimation,cast=e.cast;
 let key=e.enraged?'rage-idle':'idle',face=e.visualFace||0,frame=null;
 const moving=!!e.visualMoving&&!staticMotion;
 if(fallen){key='death';face=e.face??face;frame=staticMotion?Infinity:(clock-(e.at??clock-5))*1000}
 else if(talk){key='talk';frame=staticMotion?0:(root.performance?.now?.()||0)}
 else if(cast?.step&&!cast.queued&&!cast.waitingForPlanes&&!cast.waitingForFood){
  key=T.motion[cast.step]?.clip||key;
  face=cast.face??face;
  const progress=clamp(1-cast.time/Math.max(.01,cast.max),0,1);
  if(cast.step==='orbit')face=(face+Math.floor(progress*8))%8;
  const start=Math.max(0,cueFrame(id,key,face)-1);
  frame={index:Math.floor(progress*start)};
 }else if(a&&clock<a.at+a.duration&&clips[a.clip]){
  key=a.clip;face=a.face;const from=a.from||0;
  frame={index:from+Math.floor(clamp((clock-a.at)/a.duration,0,1)*(clips[key].frames-from))};
 }else if(moving){key=id==='noan'&&clips.run?'run':'walk';frame={index:Math.floor((e.visualWalk||0)/(id==='noan'?5:4))}}
 if(!clips[key])key='idle';
 const clip=clips[key],orientation=directionRow(clip,face);
 if(!orientation)return null;
 const {row,mirror}=orientation,timing=clip.frameMs||100;
 let index=frame&&typeof frame==='object'?frame.index:Math.floor((frame??clock*1000)/timing);
 if(fallen||talk||a?.clip===key||cast?.step&&!moving&&typeof frame==='object')index=talk?index%clip.frames:clamp(index,0,clip.frames-1);
 else index=((index%clip.frames)+clip.frames)%clip.frames;
 if(staticMotion&&!fallen&&!cast)index=0;
 return {key,clip,row,index,mirror,foot:clip.feet[row][index]};
}
function draw(g,id,e,clock,options={}){
 const selection=pose(id,e,clock,!!options.fallen,!!options.talk,reduced());
 if(!selection)return false;
 const {key,clip,row,index,mirror,foot}=selection,img=getImage(id,key);
 const [w,h]=clip.cell;
 if(!img?.complete||img.naturalWidth!==w*clip.frames||img.naturalHeight!==h*clip.directions.length)return false;
 g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(e.x),Math.round(e.y));
 if(mirror)g.scale(-1,1);
 g.drawImage(img,index*w,row*h,w,h,-Math.floor(w/2),-foot,w,h);
 g.restore();return true;
}
root.VBTwinAnimation={preload,play,cueFrame,pose,draw};
})(globalThis);
