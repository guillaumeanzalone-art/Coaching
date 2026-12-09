(function(root){
'use strict';
const tileDefs=root.VBChapterTiles;
const A=root.VBChapterArt;
const decorations={coffin:'../dungeon-art/crypt-coffin.png',altar:'../dungeon-art/gwer-altar.png',rock:'fx/rock.png',pillar:'../forest/pillar.png',obelisk:'../forest/crystal.png'};
const arenas=new Set([20,30,38,45]);
const navigation=new Map();
function enabled(f){return f>=16&&f<=45;}
function build(f,seed,elite,open=false){
 const [name,width,height,plan]=root.VBChapterRoomPlans[f],dedicated=arenas.has(f);
 const mirror=!dedicated&&((seed>>>0)%2===1),wide=elite&&!dedicated;
 const w=width+(wide?32:0),h=height;
 const b={x:180-w/2,y:108,w,h};
 const props=[];
 const blocks=(open?[]:plan).map(([left,top,w,h,key])=>{
  const x=180+(mirror?-left-w:left),y=b.y+top;
  if(decorations[key])props.push({x:x+w/2,y:y+h,key,w:Math.min(72,w+12)});
  return {x,y,w,h,wall:key==='wall'||key==='pillar'||key==='obelisk',lava:key==='pool'};
 });
 if(f===30)props.push({x:180,y:119,key:'altar',w:64});
 const variant=f>=31?'lava':f>=21?'depths':f===20?'crypt':'catacomb';
 const phase=f>=39?'Forteresse solaire':f>=31?'Cavernes incandescentes':f>=21?'Profondeurs maudites':'Cryptes oubliées';
 const layout='chapter-plan-'+f;
 return {id:layout+'-'+w+'-'+Number(mirror)+(open?'-open':''),layout,mapArt:'chapter',name:dedicated?name:phase+' · '+name,blocks,
  spawn:[],chapter:{bounds:b,entry:[180,b.y+h-36],variant,props,solar:f>=39&&f<=45}};
}
function slots(room){
 const G=root.VBForestLayout;
 if(!navigation.has(room.id)){
  if(navigation.size===64)navigation.delete(navigation.keys().next().value);
  navigation.set(room.id,G.survey(room,20));
 }
 const nav=navigation.get(room.id);if(!nav)return null;
 const seen=[];
 for(const p of [...room.spawn,...nav.spawns]){
  if(!nav.has(...p)||!G.free(room,...p,20)||seen.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<40))continue;
  seen.push(p);if(seen.length>=10)break;
 }
 return seen.length===10?{...room,spawn:seen}:null;
}
function layout(f,seed,previous,elite=false){
 const room=slots(build(f,seed,elite))||slots(build(f,seed,elite,true));
 if(!room)throw Error('Aucun plan jouable pour l’étage '+f);
 return room;
}
const layers=new Map();
function preload(f){
 if(!enabled(f))return;
 for(const key of f>=31?['lava']:['catacomb','depths','crypt'])A.image('terrain/'+key+'.png');
 for(const file of Object.values(decorations))A.image(file);
}
const layerPad=64;
function groundLayer(room){
 const {bounds:b,variant,solar}=room.chapter,d=tileDefs[variant],source=A.image('terrain/'+variant+'.png');
 const pad=layerPad,key=room.id+':'+Number(A.ready(source)||0);
 if(!layers.has(key)){
  const layer=root.document.createElement('canvas'),s=d.size;
  layer.width=b.w+2*pad;layer.height=b.h+2*pad;
  const ctx=layer.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.fillStyle=variant==='lava'?'#44291f':'#333136';ctx.fillRect(0,0,layer.width,layer.height);
  if(A.ready(source)){
   const upper=(x,y)=>{
    const inside=x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
    const blocked=room.blocks.some(o=>(variant!=='lava'||o.lava)&&x>o.x&&x<o.x+o.w&&y>o.y&&y<o.y+o.h);
    return variant==='lava'?inside&&!blocked:!inside||blocked;
   };
   for(let y=0;y<layer.height;y+=s)for(let x=0;x<layer.width;x+=s){
    const u=b.x-pad+x,v=b.y-pad+y;
    const mask=8*upper(u,v)+4*upper(u+s,v)+2*upper(u,v+s)+upper(u+s,v+s);
    const [sx,sy]=d.cells[mask];ctx.drawImage(source,sx,sy,s,s,x,y,s,s);
   }
  }
  if(solar){ctx.fillStyle='#ffae3720';ctx.fillRect(pad,pad,b.w,b.h);}
  if(layers.size>=4)layers.delete(layers.keys().next().value);
  layers.set(key,layer);
 }
 return layers.get(key);
}
function warm(f,seed,elite){
 if(enabled(f))groundLayer(layout(f,seed,null,elite));
}
function ground(g,room,camera,transformed=false){
 const {bounds:b,variant}=room.chapter;
 if(camera){
  g.fillStyle=variant==='lava'?'#211a20':'#191821';
  g.fillRect(camera.left,camera.top,camera.right-camera.left,camera.bottom-camera.top);
 }
 g.drawImage(groundLayer(room),b.x-layerPad,b.y-layerPad);
 if(transformed){
  g.fillStyle='#ffe3a82b';g.fillRect(b.x,b.y,b.w,b.h);
 }
}
function prop(g,o,p){
 const img=A.image(decorations[o.key]);if(!A.ready(img))return;
 const h=o.w*img.naturalHeight/img.naturalWidth;
 g.save();if(p.y<o.y&&p.y>o.y-h&&Math.abs(p.x-o.x)<o.w/2)g.globalAlpha=.55;
 g.drawImage(img,Math.round(o.x-o.w/2),Math.round(o.y-h),o.w,h);g.restore();
}
root.VBChapterRooms={enabled,layout,preload,warm,ground,prop};
})(globalThis);
