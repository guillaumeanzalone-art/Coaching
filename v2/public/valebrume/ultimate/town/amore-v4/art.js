(function(root){
'use strict';
const A=root.VBAmore, art='town/amore-v4/', atlas=root.VBAmoreObjects, tileDefs=root.VBAmoreTiles;
const load=src=>Object.assign(new Image(),{src});
const im={
 objects:load(art+'objects.png'),house:load('town/amore-v2/house.png'),cottage:load('town/amore-v3/cottage.png'),
 louHouse:load(art+'louCottage.png'),forge:load('town/amore-v3/forge.png'),lucineHouse:load('town/lucine-house.png'),
 oak:load('town/amore-v2/tree.png'),canopy:load('forest/canopy.png'),shrine:load('town/amore-v2/shrine.png'),
 market:load('town/amore-v2/market.png'),crystal:load('forest/crystal.png'),
 ruins:load('forest/boulder.png'),shrub:load('town/amore-v3/bush.png'),dummy:load('town/amore-v3/dummy.png'),
 cat:load('town/rescues/aria-sun.png'),lanternLoop:load(art+'lantern-loop.png'),butterfly:load(art+'butterfly.png'),
 forgeSparks:load('endgame-art/build-sparks.png')
};
const tiles=Object.fromEntries(Object.keys(tileDefs).map(k=>[k,load(art+k+'.png')]));
const ready=i=>i?.complete&&i.naturalWidth;
const cell=A.tileSize,chunkSize=256,cache=new Map();
const cols=A.W/cell+1,rows=A.H/cell+1;
const nodes=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>A.groundAt(x*cell,y*cell)));
function sample(x,y){return nodes[y]?.[x]||'wild';}
function selection(x,y){
 const corners=[sample(x,y),sample(x+1,y),sample(x,y+1),sample(x+1,y+1)];
 const has=k=>corners.includes(k);
 let name='river',upper=k=>k!=='water';
 if(!has('water')){
  if(has('torment')){name='torment';upper=k=>k==='torment';}
  else if(has('pave')){name=has('dirt')?'join':'plaza';upper=k=>k==='pave';}
  else if(has('dirt')){name='dirt';upper=k=>k==='dirt';}
  else if(has('wild')&&tileDefs.wild){name='wild';upper=k=>k==='wild';}
 }
 const mask=corners.reduce((n,k,i)=>n+(upper(k)<<i),0);
 return [name,mask];
}
function terrainChunk(x,y){
 const key=x+':'+y;
 if(cache.has(key)){
  const found=cache.get(key);cache.delete(key);cache.set(key,found);return found;
 }
 if(!Object.values(tiles).every(ready))return null;
 const layer=document.createElement('canvas');layer.width=layer.height=chunkSize;
 const c=layer.getContext('2d');c.imageSmoothingEnabled=false;
 for(let j=0;j<chunkSize;j+=cell)for(let i=0;i<chunkSize;i+=cell){
  const [name,mask]=selection((x+i)/cell,(y+j)/cell),[sx,sy]=tileDefs[name].cells[mask];
  c.drawImage(tiles[name],sx,sy,cell,cell,i,j,cell,cell);
 }
 cache.set(key,layer);
 if(cache.size>24)cache.delete(cache.keys().next().value);
 return layer;
}
function dimensions(c,w,h){
 const left=c.left??c.x/c.scale,top=c.top??c.y/c.scale;
 return {left,top,right:left+w/c.scale,bottom:top+h/c.scale};
}
function ground(g,c,t,w,h){
 const {left,top,right,bottom}=dimensions(c,w,h);
 g.fillStyle='#414a32';g.fillRect(left-24,top-24,right-left+48,bottom-top+48);
 const view=g.getTransform();
 g.save();g.setTransform(1,0,0,1,0,0);
 const px=n=>Math.round(view.a*n+view.e),py=n=>Math.round(view.d*n+view.f);
 for(let y=Math.max(0,Math.floor(top/chunkSize)*chunkSize);y<Math.min(A.H,bottom+16);y+=chunkSize){
  for(let x=Math.max(0,Math.floor(left/chunkSize)*chunkSize);x<Math.min(A.W,right+16);x+=chunkSize){
   const image=terrainChunk(x,y);
   if(image)g.drawImage(image,px(x),py(y),px(x+chunkSize)-px(x),py(y+chunkSize)-py(y));
  }
 }
 g.restore();
 if(t&&ready(tiles.river))waterMotion(g,c,t,w,h);
 for(const b of A.bridges){
  if(A.onScreen(c,b.x+b.w/2,b.y+b.h/2,w,h)){
   const wide=b.kind==='bridgeStone',name=wide?'bridgex':'bridge';
   sprite(g,name,b.x+b.w/2,b.y+b.h,b.w);
  }
 }
}
function sprite(g,name,x,y,width,height,flip=false){
 const rect=atlas[name],image=rect?im.objects:im[name];
 if(!ready(image))return false;
 const [sx,sy,sw,sh]=rect||[0,0,image.naturalWidth,image.naturalHeight];
 const h=height||Math.round(sh*width/sw);
 if(flip){g.save();g.translate(Math.round(x),0);g.scale(-1,1);x=0;}
 g.drawImage(image,sx,sy,sw,sh,Math.round(x-width/2),Math.round(y-h),width,h);
 if(flip)g.restore();
 return true;
}
function wind(g,name,x,y,width,t){
 const rect=atlas[name],image=rect?im.objects:im[name];
 if(!ready(image))return;
 const [sx,sy,sw,sh]=rect||[0,0,image.naturalWidth,image.naturalHeight];
 const scale=width/sw,h=Math.round(sh*scale);
 const left=Math.round(x-width/2),top=Math.round(y-h);
 const b=Math.round(sh*.62);
 g.drawImage(image,sx,sy+b,sw,sh-b,left,top+Math.round(b*scale),width,h-Math.round(b*scale));
 for(let row=0;row<b;row+=6){
  const end=Math.min(b,row+6),y0=Math.round(row*scale),y1=Math.round(end*scale);
  const shift=Math.round((1-row/b)*Math.sin(t*1.6+x*.04)*2);
  if(y1>y0)g.drawImage(image,sx,sy+row,sw,end-row,left+shift,top+y0,width,y1-y0);
 }
}
const waterRows=[];
for(let y=cell;y<A.H-cell;y+=cell)for(let x=cell;x<A.W-cell;x+=cell){
 if((x*13+y*7)%73>9||A.bridges.some(b=>x>b.x-16&&x<b.x+b.w+16&&y>b.y&&y<b.y+b.h))continue;
 if([[-8,-5],[8,5]].every(([dx,dy])=>A.groundAt(x+dx,y+dy)==='water'))waterRows.push([x,y]);
}
function waterMotion(g,c,t,w,h){
 const [sx,sy]=tileDefs.river.cells[0];
 for(const [x,y] of waterRows){
  if(!A.onScreen(c,x,y,w,h,22))continue;
  const phase=(t*.46+x*.021+y*.005)%1,offset=Math.round(phase*7);
  g.globalAlpha=Math.sin(phase*Math.PI)*.25;
  g.drawImage(tiles.river,sx,sy+4,11,6,x+offset-8,y-2,11,6);
 }
 g.globalAlpha=1;
}
const catTrail=[[288,457],[272,469],[288,494],[330,484],[346,461],[321,450]];
function catAt(t){
 const phase=(t*.31)%catTrail.length,idx=Math.floor(phase),mix=Math.min(1,(phase-idx)*1.6);
 const [ax,ay]=catTrail[idx],[bx,by]=catTrail[(idx+1)%catTrail.length];
 return [ax+(bx-ax)*mix,ay+(by-ay)*mix,ax>bx,mix<1];
}
function dummy(g,d,active){
 if(d.louis&&root.VBChapterArt?.draw(g,'louis','base','south',0,d.x,d.y,.8))return;
 sprite(g,'dummy',d.x,d.y,38);
 if(active&&d.flash>0){g.save();g.globalAlpha=.52;g.filter='brightness(1.9)';sprite(g,'dummy',d.x,d.y,38);g.restore();}
}
function scenery(g,c,t,w,h,showDummies,{lucine=false,hugo=false,hero,louis=false}={}){
 const batch=[];
 const put=(name,x,y,width,foreground=false,flip=false)=>{
  if(!A.onScreen(c,x,y,w,h,width*1.35))return;
  batch.push({y,draw:()=>{
   const occluding=foreground&&hero&&hero.y<y&&hero.y>y-width&&Math.abs(hero.x-x)<width*.38;
   if(occluding){g.save();g.globalAlpha=.47;}
   if(name==='lantern'&&t&&ready(im.lanternLoop)){
    const frame=(Math.floor(t*4)+x)%4,h=Math.round(width*48/18);
    g.drawImage(im.lanternLoop,frame*18,0,18,48,x-Math.round(width/2),y-h,width,h);
   }else if(t&&(name==='banner'||name==='oak'&&x%3===1))wind(g,name,x,y,width,t);
   else sprite(g,name,x,y,width,null,flip);
   if(t&&name==='redCrystal'){
    const glow=Math.max(0,Math.sin(t*1.95+x*.04)-.82)*1.8;
    if(glow){g.save();g.globalAlpha=glow;g.globalCompositeOperation='screen';sprite(g,name,x,y,width);g.restore();}
   }
   if(occluding)g.restore();
  }});
 };
 for(const [name,x,y,width] of A.buildings)put(name,x,y,width,true);
 for(const [x,y,kind] of A.treePlots)put(kind?'canopy':'oak',x,y,kind?109:96,true,(x%3)===0);
 for(const [name,x,y,width,gate] of A.objects){
  if(gate==='hugo'&&!hugo)continue;
  if(name==='blueGarden'&&!lucine)put('shrub',x,y,width);
  else put(name,x,y,name==='lantern'?Math.round(width*.58):width);
 }
 for(const [i,[x,y]] of A.garden.entries())put(i%5===0?'blueGarden':i%3===0?'shrub':'planter',x,y,15+i%3*3);
 if(lucine){
  const [x,y,flip,moving]=catAt(t);
  if(A.onScreen(c,x,y,w,h))batch.push({y,draw:()=>{
   if(!ready(im.cat))return;
   const frames=Math.max(1,Math.floor(im.cat.naturalWidth/im.cat.naturalHeight)),s=im.cat.naturalHeight;
   const f=t&&frames>1?(moving?Math.floor(t*5)%frames:frames-1):0;
   g.save();g.translate(Math.round(x),Math.round(y));g.scale(flip?-1:1,1);
   if(root.VBFeet)root.VBFeet.draw(g,im.cat,s*f,0,s,s,0,0,1);
   else g.drawImage(im.cat,s*f,0,s,s,-s/2,-s,s,s);
   g.restore();
  }});
 }
 if(hugo&&A.onScreen(c,1254,327,w,h))batch.push({y:425,draw:()=>{
  g.save();g.globalAlpha=t?.36+Math.sin(t*1.4)*.1:.34;
  sprite(g,'smoke',1254+(t?Math.sin(t*.8)*4:0),325,18);g.restore();
 }});
 if(hugo&&t&&A.onScreen(c,1295,431,w,h)){
  const phase=(t*.8)%1;
  if(phase<.26)batch.push({y:438,draw:()=>{
   g.save();g.globalAlpha=(1-phase/.26)*.65;
   sprite(g,'forgeSparks',1295,423-phase*22,20);g.restore();
  }});
 }
 if(showDummies)for(const [i,d] of A.dummyPoints.entries())if(A.onScreen(c,d.x,d.y,w,h))batch.push({y:d.y,draw:()=>dummy(g,{...d,louis:louis&&i===0})});
 return batch;
}
function air(g,c,t,w,h,quality){
 if(!t||quality==='low')return;
 const y=243+Math.sin(t*.88)*30,x=100+(t*22)%1400;
 if(A.onScreen(c,x,y,w,h,15)){
  g.globalAlpha=.74;sprite(g,'bird',x,y,13+(Math.floor(t*7)%2)*2);g.globalAlpha=1;
 }
 for(const [x,y,phase] of [[268,435,2],[598,535,7],[863,1005,11]]){
  if(!A.onScreen(c,x,y,w,h,25))continue;
  const a=t*1.1+phase;
  sprite(g,'butterfly',x+Math.sin(a)*16,y-14+Math.cos(a*1.17)*8,10+Math.round(Math.abs(Math.cos(t*18))*6));
 }
}
root.VBAmoreArt={ground,scenery,dummy,selection,air,ready:()=>Promise.all([...Object.values(im),...Object.values(tiles)].map(img=>img.decode()))};
})(globalThis);

