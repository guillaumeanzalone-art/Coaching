(function(root){
'use strict';
const art=Object.freeze({
 'rose-sword':{path:'ui/rose-sword.png',pixelLabId:'5cad9cc2-6ec0-4c2b-ac32-3858471d00a4'},
 'orange-gloves':{path:'ui/orange-gloves.png',pixelLabId:'gallery:1796554567647',frame:59},
 'ambre-armor':{path:'ui/ambre-armor.png',pixelLabId:'gallery:1796554194517',frame:1},
 'cyan-hat':{path:'ui/cyan-hat.png',pixelLabId:'gallery:1796553828110',frame:22},
 'bleu-boots':{path:'ui/bleu-boots.png',pixelLabId:'gallery:1796554278651',frame:17},
 'vert-gloves':{path:'ui/vert-gloves.png',pixelLabId:'gallery:1796554303434',frame:20},
 'violet-sword':{path:'ui/violet-sword.png',pixelLabId:'gallery:1796554369762',frame:12},
 'rouge-crown':{path:'ui/rouge-crown.png',pixelLabId:'gallery:1796554401002',frame:29},
 'bone-sword':{path:'ui/bone-sword.png',pixelLabId:'gallery:1796554438510',frame:49},
 'goule-gloves':{path:'ui/goule-gloves.png',pixelLabId:'gallery:1796554465305',frame:34},
 'spectral-cape':{path:'ui/spectral-cape.png',pixelLabId:'gallery:1796554471230',frame:34},
 'revenant-armor':{path:'ui/revenant-armor.png',pixelLabId:'gallery:1796554538360',frame:27},
 'orangecoca-heirloom':{path:'ui/orangecoca.png',pixelLabId:'97f9bc7b-18d0-4a61-b4f4-56653db734e7'},
 'demon-feast':{path:'ui/festin.png',pixelLabId:'cb269660-81c6-486f-952d-1bbe19458166'}
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const images=new Map();
function artPath(item){return Object.hasOwn(art,item?.templateId)?art[item.templateId].path:null}
function roomDrops(run,floor){
 return run?.groundLoot?.floor===floor&&Array.isArray(run.groundLoot.drops)?run.groundLoot.drops:[];
}
function place(run,floor,item,enemy,player,clock,free,lineClear){
 const drops=roomDrops(run,floor);
 const spot=at=>{
  for(const radius of [0,14,24,36,48])for(let i=0;i<(radius?8:1);i++){
   const x=Math.round(at.x+Math.cos(i*Math.PI/4)*radius);
   const y=Math.round(at.y+Math.sin(i*Math.PI/4)*radius);
   const pos={x,y};
   if(free(x,y,player.r)&&lineClear(at,pos)&&drops.every(drop=>distance(drop,pos)>=13))return pos;
  }
 };
 // The player position provides a reachable fallback for enemies killed at walls.
 const origin=free(enemy.x,enemy.y,player.r)?enemy:player;
 const pos=spot(origin)||spot(player)||{x:player.x,y:player.y};
 const drop={...pos,item,readyAt:clock+.45};
 if(run.groundLoot?.floor!==floor||run.groundLoot.drops!==drops)run.groundLoot={floor,drops};
 drops.push(drop);
 return drop;
}
function pickup(run,floor,bag,player,clock,lineClear){
 const drops=roomDrops(run,floor),picked=[];
 for(let i=drops.length-1;i>=0;i--){
  const drop=drops[i];
  if(clock<drop.readyAt||distance(player,drop)>player.r+9||!lineClear(player,drop))continue;
  if(!bag.gear.some(item=>item.id===drop.item.id)){
   bag.gear.push(drop.item);
   picked.push(drop.item);
  }
  drops.splice(i,1);
 }
 return picked;
}
function restore(run,floor,bag){
 const seen=new Set(bag.gear.map(item=>item.id));
 const drops=roomDrops(run,floor).filter(drop=>{
  if(!drop?.item||!Object.hasOwn(allTemplates,drop.item.templateId)||!/^[a-zA-Z0-9-]{1,80}$/.test(drop.item.id||'')||
   ![drop.x,drop.y,drop.readyAt].every(Number.isFinite)||!Number.isInteger(drop.item.rarity)||
   !root.VBBlops.rarity[drop.item.rarity]||!Array.isArray(drop.item.cards)||seen.has(drop.item.id))return false;
  seen.add(drop.item.id);
  const number=Number(/^b(\d+)$/.exec(drop.item.id)?.[1]);
  if(Number.isSafeInteger(number)&&number<Number.MAX_SAFE_INTEGER)bag.next=Math.max(bag.next,number+1);
  return true;
 });
 if(drops.length)run.groundLoot={floor,drops};
 else delete run.groundLoot;
}
const allTemplates=Object.fromEntries([...Object.values(root.VBBlops.equipment),...Object.values(root.VBBlops.twinEquipment)].map(item=>[item.id,true]));
function draw(g,drop,clock,motion,near){
 const {x,y,item}=drop;
 const grade=root.VBBlops.grade(item);
 const index=item.rarity,unique=grade.name==='Unique',abyssal=index===7&&!unique;
 const float=motion?Math.round(Math.sin(clock*4+y*.15)*2):0;
 const ring=(rx,ry,fill,stroke)=>{
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.stroke()}
 };
 g.save();
 g.imageSmoothingEnabled=false;
 ring(11,4,'#08090dc8');
 if(index>=5||unique){
  g.fillStyle=grade.color+'44';
  if(!unique&&!abyssal)g.fillRect(x-1,y-29,3,26);
  if(motion){
   g.fillStyle=unique?'#ffdab3':grade.color;
   g.fillRect(x-12,y-11+float,2,2);
   g.fillRect(x+10,y-19-float,2,2);
  }
 }
 ring(8+Math.min(index,5),4+Math.min(index,4),abyssal?'#0c1024':grade.color+'30',abyssal?'#72dff3':unique?'#df8745':grade.color);
 if(unique)ring(9,4,null,'#ffecce');
 const src=artPath(item);
 if(src&&!images.has(src)){const img=new root.Image();img.src=src;images.set(src,img)}
 const img=images.get(src);
 if(img?.complete&&img.naturalWidth){
  const size=24;
  g.drawImage(img,Math.round(x-size/2),Math.round(y-size+3+float),size,size);
 }else{
  g.fillStyle=grade.color;
  g.fillRect(x-2,y-9+float,5,5);
  g.fillRect(x-4,y-8+float,9,3);
 }
 if(near){
  g.font='bold 8px monospace';g.textAlign='center';g.textBaseline='bottom';
  g.lineWidth=3;g.strokeStyle='#171522';g.fillStyle='#fff5db';
  g.strokeText(grade.name,x,y-24);g.fillText(grade.name,x,y-24);
 }
 g.restore();
}
root.VBGroundLoot={art,artPath,roomDrops,place,pickup,restore,draw};
})(globalThis);
