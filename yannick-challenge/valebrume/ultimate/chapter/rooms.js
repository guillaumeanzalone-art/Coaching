(function(root){
'use strict';
const tileDefs=root.VBChapterTiles;
const A=root.VBChapterArt;
const decorations={coffin:'../dungeon-art/crypt-coffin.png',altar:'../dungeon-art/gwer-altar.png',rock:'fx/rock.png'};
const sizes=[[352,304],[384,320],[416,336],[448,352]];
const entrances={20:'Crypte des Jumeaux',30:'Sanctuaire du Gwerotaur',38:'Fournaise du Pyromane',45:'Sanctuaire du Zénith'};
const navigation=new Map();
function enabled(f){return f>=16&&f<=45;}
function build(f,seed,classic,elite){
 const dedicated=Object.prototype.hasOwnProperty.call(entrances,f),wIndex=elite?3:(f+seed>>>0)%sizes.length;
 const [w,h]=dedicated?(f===20?[432,336]:[480,368]):sizes[wIndex];
 const b={x:180-w/2,y:108,w,h};
 const point=(x,y)=>[Math.round(b.x+(x-22)*w/316),Math.round(b.y+(y-108)*h/292)];
 let blocks=dedicated?[{x:b.x+44,y:220,w:32,h:48,wall:true},{x:b.x+w-76,y:266,w:32,h:48,wall:true}]
  :classic.blocks.map(o=>{const [x,y]=point(o.x,o.y);return {...o,x,y:Math.max(y,165),w:Math.round(o.w*w/316),h:Math.round(o.h*h/292)};});
 const lava=f>=31;
 if(lava)blocks=blocks.map(o=>({...o,lava:!o.wall&&f!==45}));
 const props=blocks.filter(o=>!o.lava&&o.x>b.x+30&&o.x+o.w<b.x+b.w-30)
  .map(o=>({x:o.x+o.w/2,y:o.y+o.h,key:lava?'rock':'coffin',w:Math.min(52,o.w+9)}));
 if(f===30)props.push({x:180,y:119,key:'altar',w:64});
 const variant=f>=31?'lava':f>=21?'depths':f===20?'crypt':'catacomb';
 const phase=f>=39?'Forteresse solaire':lava?'Cavernes incandescentes':f>=21?'Profondeurs maudites':'Cryptes oubliées';
 return {id:'chapter-'+f+'-'+classic.id+'-'+w,layout:classic.layout,mapArt:'chapter',name:entrances[f]||phase+' · '+classic.name,blocks,
  spawn:classic.spawn.map(v=>point(...v)),chapter:{bounds:b,entry:[180,b.y+h-36],variant,props,solar:f>=39&&f<=45}};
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
 for(let i=0;i<5;i++){
  const classic=root.VBDungeonLayouts.layout(f,(seed+Math.imul(i,2654435761))>>>0,previous,elite);
  const room=slots(build(f,seed,classic,elite));
  if(room)return room;
 }
 const fallback={id:'open',layout:'ouverte',name:'Esplanade',blocks:[],spawn:[]};
 const room=slots(build(f,seed,fallback,elite));
 if(!room)throw Error('Aucun plan jouable pour l’étage '+f);
 return room;
}
let cache;
function preload(f){
 if(!enabled(f))return;
 for(const key of f>=31?['lava']:['catacomb','depths','crypt'])A.image('terrain/'+key+'.png');
 for(const file of Object.values(decorations))A.image(file);
}
function ground(g,room,camera,transformed=false){
 const {bounds:b,variant,solar}=room.chapter,d=tileDefs[variant],source=A.image('terrain/'+variant+'.png');
 const pad=64,key=room.id+':'+Number(A.ready(source)||0);
 if(cache?.key!==key){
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
  cache={key,layer};
 }
 if(camera){
  g.fillStyle=variant==='lava'?'#211a20':'#191821';
  g.fillRect(camera.left,camera.top,camera.right-camera.left,camera.bottom-camera.top);
 }
 g.drawImage(cache.layer,b.x-pad,b.y-pad);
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
root.VBChapterRooms={enabled,layout,preload,ground,prop};
})(globalThis);
