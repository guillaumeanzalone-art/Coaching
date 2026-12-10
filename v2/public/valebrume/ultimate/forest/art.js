(function(root){
'use strict';
const assets=root.VBForestAssets;
const images=new Map();
const request=name=>{
 if(!images.has(name)&&typeof root.Image==='function')images.set(name,Object.assign(new root.Image(),{src:'forest/'+name+'.png'}));
 return images.get(name);
};
const get=name=>{
 const image=request(name);
 return image?.complete&&image.naturalWidth?image:null;
};
const pixel=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
const inside=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const rand=(x,y,n=0)=>((Math.imul(x+41,73856093)^Math.imul(y+17,19349663)^n)>>>0)%997/997;
const tones={ground:'saturate(.73) brightness(.92)',brush:'saturate(.64) brightness(.77)'};
const tintedAtlases=new Map();
const layers=new Map();
function atlas(tiles,tone){
 const src=get(tiles);
 if(!src||!tone)return src;
 const key=tiles+':'+tone;
 if(tintedAtlases.has(key))return tintedAtlases.get(key);
 const tinted=root.document?.createElement('canvas');
 if(!tinted)return src;
 tinted.width=src.naturalWidth;tinted.height=src.naturalHeight;
 const ctx=tinted.getContext('2d');
 if(!ctx||!('filter' in ctx))return src;
 // Apply the original colour treatment once per atlas. A filter on every
 // drawImage makes a new room expensive to rasterize, even in a cached layer.
 ctx.filter=tones[tone];
 ctx.drawImage(src,0,0);
 tintedAtlases.set(key,tinted);
 return tinted;
}
function tile(g,tiles,mask,x,y,tone){
 const src=atlas(tiles,tone);
 if(!src)return false;
 const [sx,sy]=assets.tiles[tiles].cells[mask];
 g.drawImage(src,sx,sy,16,16,x,y,16,16);
 return true;
}
function waterTile(g,wet,stone,x,y){
 if(wet!==15)return tile(g,stone?'ruins':'water',wet,x,y);
 // The shared full-water cell in the export contains grass. Reuse an
 // uninterrupted water patch from the same forest Wang atlas for the centre.
 const img=get(stone?'ruins':'brush');
 if(!img)return false;
 const [sx,sy]=stone?[5,40]:[8,0];
 for(const dy of [0,8])for(const dx of [0,8])g.drawImage(img,sx,sy,8,8,x+dx,y+dy,8,8);
 return true;
}
function mask(x,y,match){
 return 8*match(x,y)+4*match(x+16,y)+2*match(x,y+16)+match(x+16,y+16);
}
function* paint(g,room){
 const {bounds:b,seed,phase,gel,bridges}=room.forest,blocks=room.blocks;
 const water=blocks.filter(o=>o.kind==='water'),brush=blocks.filter(o=>o.kind==='brush');
 const moss=x=>phase==='royal'||phase==='king'?x>.24:x>.55;
 function liquid(x,y){return water.some(o=>inside(o,x,y))}
 function tangle(x,y){
  return x<b.x+10||x>b.x+b.w-10||y>b.y+b.h-8||
   y<b.y-4&&Math.abs(x-180)>110||brush.some(o=>inside(o,x,y));
 }
 function corruption(x,y){
  return gel.some(p=>Math.hypot((x-b.x)/b.w-p.x,((y-b.y)/b.h-p.y)*1.45)<p.r);
 }
 function grass(x,y){
  const trail=180+Math.sin((y-b.y)/67)*22,open=room.forest.boss?95:43+11*Math.sin(y*.049);
  const fork=b.y+b.h*.55+Math.sin(x*.021)*26;
  const path=Math.abs(x-trail)<open||Math.abs(y-fork)<34-Math.abs(x-180)*.055&&Math.abs(x-180)<b.w*.27;
  return !path&&Math.sin(x*.027+seed%9)*Math.cos(y*.020)*.6+Math.sin(y*.055)*.15>-.43;
 }
 const toned=phase==='ruins'||phase==='royal'||phase==='king';
 for(let y=b.y-64;y<b.y+b.h+48;y+=16){
  for(let x=b.x-48;x<b.x+b.w+48;x+=16){
   const wet=water.length&&mask(x,y,liquid);
   if(wet){if(!waterTile(g,wet,toned,x,y))pixel(g,x,y,16,16,'#256874');continue;}
   if(mask(x,y,tangle)){if(!tile(g,'brush',0,x,y,'brush'))pixel(g,x,y,16,16,'#25472b');continue;}
   const sick=gel.length&&mask(x,y,corruption);
   if(sick){if(!tile(g,'gel',15^sick,x,y,'ground'))pixel(g,x,y,16,16,'#543e69');continue;}
   const floor=mask(x,y,grass),choice=rand(x,y,seed);
   const ok=toned&&floor===0&&moss(choice)?tile(g,'ruins',0,x,y,'ground')
    :floor===15&&choice>.76?tile(g,'rock',0,x,y,'ground'):tile(g,'trail',floor,x,y,'ground');
   if(!ok)pixel(g,x,y,16,16,floor>7?'#446343':'#756444');
   if(choice>.96){
    pixel(g,x+4,y+11,1,3,'#637d44');
    pixel(g,x+3,y+10,3,1,phase==='royal'?'#deb06b':'#d48eaa');
   }
  }
  yield;
 }
 for(const bridge of bridges){
  const {x,y,w,h}=bridge;
  pixel(g,x-w/2-2,y-h/2,w+4,h,'#4a4733');
  for(let dy=-h/2;dy<h/2;dy+=7){
   pixel(g,x-w/2+3,y+dy,w-6,6,'#a67d50');
   pixel(g,x-w/2+9,y+dy+1,w-18,1,'#c7a773');
  }
  for(const side of [-1,1]){
   pixel(g,x+side*(w/2-3),y-h/2,4,h,'#6e5639');
   for(let dy=-h/2;dy<h/2+1;dy+=16)pixel(g,x+side*(w/2-3)-2,y+dy,7,5,'#c0a477');
  }
 }
 if(room.forest.elite){
  g.save();g.strokeStyle='#c77757aa';g.setLineDash([6,14]);g.lineWidth=2;
  g.beginPath();g.ellipse(180,b.y+b.h*.46,79,51,0,0,Math.PI*2);g.stroke();g.restore();
 }
 const hue=phase==='violet'?'#2618323c':phase==='king'?'#74412030':phase==='ruins'?'#29393125':null;
 if(hue)pixel(g,b.x-48,b.y-64,b.w+96,b.h+112,hue);
}
function groundLayer(room){
 const b=room.forest.bounds;
 const ready=Object.keys(assets.tiles).map(k=>Number(!!get(k))).join('');
 const key=room.id+':'+Number(room.forest.elite)+':'+ready;
 const prior=layers.get(key);
 if(prior){
  layers.delete(key);layers.set(key,prior);
  return prior;
 }
 const buffer=root.document?.createElement('canvas'),layer=buffer?.getContext('2d');
 if(!layer)return null;
 buffer.width=b.w+96;buffer.height=b.h+112;
 layer.imageSmoothingEnabled=false;
 layer.translate(48-b.x,64-b.y);
 const entry={buffer,task:paint(layer,room)};
 if(layers.size>=3)layers.delete(layers.keys().next().value);
 layers.set(key,entry);
 return entry;
}
function preload(room){
 Object.keys(assets.tiles).forEach(request);
 for(const {kind} of room.forest.props)request(kind);
}
function warm(room,deadline){
 if(Object.keys(assets.tiles).some(k=>request(k)?.complete===false))return false;
 const entry=groundLayer(room);
 if(!entry?.task)return true;
 do{
  if(entry.task.next().done){entry.task=null;return true;}
 }while(deadline.timeRemaining()>3);
 return false;
}
function drawGround(g,room){
 const b=room.forest.bounds,entry=groundLayer(room),pending=entry?entry.task:paint(g,room);
 if(pending)while(!pending.next().done){}
 if(entry){entry.task=null;g.drawImage(entry.buffer,b.x-48,b.y-64);}
}
function props(room,camera){
 return room.forest.props.filter(o=>o.x+o.size>=camera.left&&o.x-o.size<=camera.right&&o.y>=camera.top-20&&o.y-o.size<=camera.bottom);
}
function drawProp(g,o,player){
 const img=get(o.kind);
 if(!img)return;
 const w=o.size,h=Math.round(w*img.naturalHeight/img.naturalWidth);
 const px=Math.round(o.x-w/2),py=Math.round(o.y-h*.89);
 g.save();
 g.fillStyle='#192e2472';g.beginPath();g.ellipse(o.x,o.y,w*.25,Math.max(3,Math.floor(w*.05)),0,0,Math.PI*2);g.fill();
 if(player.y<o.y&&player.y>py+8&&Math.abs(player.x-o.x)<w*.36)g.globalAlpha=.54;
 g.drawImage(img,px,py,w,h);g.restore();
}
function drawDoors(g,doors,clock){
 for(const d of doors){
  const x=Math.round(d.x);
  pixel(g,x-18,76,36,33,'#202a23');
  const roots=get('roots');
  if(roots){g.drawImage(roots,x-46,45,62,64);g.drawImage(roots,x-14,48,61,60)}
  const color=d.color||'#c6b778';
  pixel(g,x-15,102,30,1,color);
  for(let i=0;i<5;i++){
   const y=95-((clock*9+i*5)%24);
   pixel(g,x-9+i*4,y,2,2,color+'b5');
  }
  root.VBRunUI?.drawIcon(g,d.icon,x-8,83,16);
  g.fillStyle='#f6ecc8';g.font='bold 8px monospace';g.textAlign='center';
  g.fillText(d.id==='return'?'Amore':d.name,x,70);
 }
}
function ambient(g,room,clock,density,camera){
 if(density<=0)return;
 const b=room.forest.bounds,color=room.forest.phase==='violet'?'#d296fba4':'#f0efa389';
 for(const o of room.blocks)if(o.kind==='water'&&o.x+o.w>camera.left&&o.x<camera.right&&o.y+o.h>camera.top&&o.y<camera.bottom){
  for(let i=0;i<Math.max(1,Math.floor(density*6));i++){
   const x=o.x+((i*37+clock*4)%Math.max(1,o.w-16));
   const y=o.y+8+i*26%Math.max(1,o.h-11);
   pixel(g,x,y,8,1,'#9be9e789');pixel(g,x+3,y+2,9,1,'#81d6df4a');
  }
 }
 for(let i=0;i<Math.round(22*density);i++){
  const x=b.x+20+(i*79+clock*(3+i%3))%(b.w-40),y=b.y+14+(59*i)%(b.h-28)+Math.sin(clock*1.3+i)*8;
  if(x>=camera.left&&x<=camera.right&&y>=camera.top&&y<=camera.bottom){
   pixel(g,x,y,2,2,color);
   if(i%5===0)pixel(g,x+Math.round(Math.sin(clock*10)),y-1,3,1,'#f3afd492');
  }
 }
}
function camera(w,h,room,actor,previous,smooth=true){
 const b=room.forest?.bounds||room.chapter.bounds;
 const scale=Math.min(h/(w/h>=1.15?(room.chapter?410:350):462),w/326);
 const halfX=w/(2*scale),halfY=h/(2*scale);
 const aim=(value,lo,hi,half)=>lo+half>hi-half?(lo+hi)/2:clamp(value,lo+half,hi-half);
 const x=aim(actor.x+(actor.fx||0)*18,b.x-48,b.x+b.w+48,halfX);
 const y=aim(actor.y-18+(actor.fy||0)*15,b.y-59,b.y+b.h+42,halfY);
 const factor=previous?.room?.id===room.id&&smooth?.16:1;
 const cx=(previous?.x??x)+(x-(previous?.x??x))*factor,cy=(previous?.y??y)+(y-(previous?.y??y))*factor;
 return {room,scale,x:cx,y:cy,left:cx-halfX,right:cx+halfX,top:cy-halfY,bottom:cy+halfY};
}
root.VBForestArt={preload,warm,drawGround,props,drawProp,drawDoors,ambient,camera};
})(globalThis);
