/* Original 248 PixelLab frames. Palette variants share the same animation atlas. */
(function(root){
'use strict';
const colors=Object.freeze({rose:0,rouge:16,orange:42,ambre:65,cyan:190,bleu:238,violet:290,vert:126});
const ranges=Object.freeze({idle:[0,1],hit:[1,3],burst:[4,9],walk:[13,6],attack:[19,6],death:[25,6]});
const CELL=40,W=1240,H=320,source=typeof root.Image==='function'?new root.Image():null,cache=new Map();
if(source)source.src='new-art/blops/animations.webp';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const has=color=>Object.hasOwn(colors,color);
const ready=()=>source?.complete&&source.naturalWidth===W&&source.naturalHeight===H;
function recolor(r,g,b,shift){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
 // Leave black eyes, neutral gray smoke and white reflections untouched.
 if(!shift||max<26||delta<10||r<g||r<b)return [r,g,b];
 let hue=((g-b)/delta*60+shift+360)%360;
 const c=delta,x=c*(1-Math.abs(hue/60%2-1)),m=min;
 const rgb=hue<60?[c,x,0]:hue<120?[x,c,0]:hue<180?[0,c,x]:hue<240?[0,x,c]:hue<300?[x,0,c]:[c,0,x];
 return rgb.map(v=>Math.round(v+m));
}
function sheet(color){
 if(!has(color)||!ready())return null;
 if(color==='rose')return source;
 if(cache.has(color))return cache.get(color);
 try{
 const c=root.document.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
 const image=ctx.getImageData(0,0,W,H),d=image.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const rgb=recolor(d[i],d[i+1],d[i+2],colors[color]);d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2]}
 ctx.putImageData(image,0,0);cache.set(color,c);return c;
 }catch{return null}
}
function facing(dx,dy,prior=0){return Math.hypot(dx,dy)>.001?(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8:prior}
function pose(e,t,reduced=false){
 let kind='idle',progress=0;
 if(e.rush){kind='attack';progress=.5+((t*8)%1)*.49}
 else if(e.cast){kind='attack';progress=clamp(1-e.cast.time/Math.max(.001,e.cast.max),0,1)*.8}
 else if(t<(e.blopReleaseUntil||0)){kind='attack';progress=.8+.2*clamp(1-(e.blopReleaseUntil-t)/.16,0,1)}
 else if(t<(e.blopHitUntil||0)||e.flash>0){kind='hit';progress=clamp(1-(e.blopHitUntil?t<e.blopHitUntil?e.blopHitUntil-t:0:e.flash)/.20,0,.999)}
 else if(e.blopMoving){kind='walk';progress=((e.blopWalk||0)%1+1)%1}
 const [start,count]=ranges[kind],index=reduced?(kind==='walk'?0:Math.floor(count/2)):Math.min(count-1,Math.floor(progress*count));
 return {kind,col:start+index,row:((e.blopFace||0)%8+8)%8};
}
const size=e=>e.type==='boss'?(e.blop==='rouge'?100:80):e.blop==='ambre'?56:48;
function drawFrame(g,color,row,col,x,y,s){
 const img=sheet(color);if(!img)return false;
 g.save();g.imageSmoothingEnabled=false;g.drawImage(img,col*CELL,row*CELL,CELL,CELL,Math.round(x-s/2),Math.round(y-s*.8),s,s);g.restore();return true;
}
function draw(g,e,t){
 if(!has(e.blop)||!ready())return false;
 const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,a=pose(e,t,reduced),c=e.cast;
 if(!c&&!e.rush||reduced)return drawFrame(g,e.blop,a.row,a.col,e.x,e.y,size(e));
 const progress=c?clamp(1-c.time/c.max,0,1):1;
 let x=e.x,y=e.y,sx=1+.22*progress,sy=1-.26*progress;
 if(e.rush){sx=1.29;sy=.78}
 else if(c?.kind==='gel-jump'){
  x=c.fromX+(c.x-c.fromX)*progress;y=c.fromY+(c.y-c.fromY)*progress;
  g.fillStyle='#1d192b90';g.beginPath();g.ellipse(x,y,18,6,0,0,Math.PI*2);g.fill();
  y-=Math.sin(progress*Math.PI)*67;sx=.91;sy=1.15;
 }else if(c?.kind==='gel-wave'&&e.gelMove?.id==='burst'){sx=sy=1+.25*progress}
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(sx,sy);
 const drew=drawFrame(g,e.blop,a.row,a.col,0,0,size(e));g.restore();return drew;
}
function update(e,oldX,oldY,wasCast,focus,t,dt){
 const dx=e.x-oldX,dy=e.y-oldY;
 e.blopMoving=Math.hypot(dx,dy)>.04;
 if(e.cast){
 const c=e.cast,angle=Number.isFinite(c.angle)?c.angle:null;
 e.blopFace=facing(Number.isFinite(c.dx)?c.dx:angle!==null?Math.cos(angle):focus.x-e.x,Number.isFinite(c.dy)?c.dy:angle!==null?Math.sin(angle):focus.y-e.y,e.blopFace||0);
 }else if(e.blopMoving){e.blopFace=facing(dx,dy,e.blopFace||0);e.blopWalk=((e.blopWalk||0)+Math.hypot(dx,dy)/18)%1}
 else if(!wasCast)e.blopFace=facing(focus.x-e.x,focus.y-e.y,e.blopFace||0);
 if(wasCast&&!e.cast)e.blopReleaseUntil=t+.16;
}
function death(e,t){const kind=e.type==='boss'||e.id%2===0?'burst':'death',duration=kind==='burst'?.72:.48;return {kind:'blop-death',blop:e.blop,row:e.blopFace||0,x:e.x,y:e.y,r:e.r,size:size(e),anim:kind,t:duration,max:duration,at:t,color:root.VBBlops?.colors[e.blop]?.color||'#ef9d9c'}}
const starts=new WeakMap();
function drawDeath(g,e,now){
 if(!ready()||!has(e.blop))return false;
 // Presentation runs to completion even when the last kill opens a level-up modal.
 const elapsed=Math.max(0,e.max-e.t),start=starts.get(e)??(now-elapsed*1000);starts.set(e,start);
 const age=Math.max(elapsed,(now-start)/1000);
 if(age>=e.max)return true;
 const [first,count]=ranges[e.anim]||ranges.death;
 const frame=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?Math.floor(count/2):Math.min(count-1,Math.floor(age/e.max*count));
 g.save();g.globalAlpha=Math.min(1,(e.max-age)/.10);const ok=drawFrame(g,e.blop,e.row,first+frame,e.x,e.y,e.size);g.restore();return ok;
}
root.VBBlopArt={has,ready,colors,ranges,recolor,facing,pose,size,draw,drawFrame,update,death,drawDeath};
})(globalThis);
