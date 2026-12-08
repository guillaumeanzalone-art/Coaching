(function(root){
'use strict';
const names=['Clairière irrégulière','Clairière circulaire','Clairière octogonale','Le Coude','Le Trident','La Croisée','La Grande Lisière','L’Allée des racines','Les Alcôves','Les Deux Bosquets','Le Ruisseau','Le Pont des Malices','Les Étangs enchantés','Le Cercle des ruines','Les Sentiers jumeaux'];
const stage=f=>f===8?'violet':f===15?'king':f<=3?'glade':f<=7?'grove':f<=11?'ruins':'royal';
const title={glade:'La Clairière des Malices',grove:'Le Bosquet farceur',violet:'Le Repaire du Blop Violet',ruins:'Les Ruines englouties',royal:'Le Domaine royal',king:'Le Trône du Roi Blop'};
const hash=(a,b)=>{let n=(a^Math.imul(b,0x9e3779b9))>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);return (n^(n>>>15))>>>0};
const absolute=(bounds,x,y)=>[Math.round(bounds.x+x*bounds.w),Math.round(bounds.y+y*bounds.h)];
function free(room,x,y,r){
 const b=room.forest?.bounds||room.chapter.bounds;
 if(x-r<b.x||x+r>b.x+b.w||y-r<b.y||y+r>b.y+b.h)return false;
 for(const o of room.blocks){
  const dx=x-Math.max(o.x,Math.min(x,o.x+o.w)),dy=y-Math.max(o.y,Math.min(y,o.y+o.h));
  if(dx*dx+dy*dy<r*r)return false;
 }
 return true;
}
const step=16;
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]];
function survey(room,r=20){
 const geometry=room.forest||room.chapter,b=geometry.bounds,cols=Math.floor(b.w/step)+1,rows=Math.floor(b.h/step)+1;
 const pos=id=>[b.x+id%cols*step,b.y+Math.floor(id/cols)*step];
 const index=(x,y)=>Math.round((y-b.y)/step)*cols+Math.round((x-b.x)/step);
 const seen=new Set(),queue=[];
 const add=id=>{seen.add(id);queue.push(id)};
 const entry=index(...geometry.entry);
 if(!free(room,...pos(entry),r))return null;
 add(entry);
 for(let i=0;i<queue.length;i++){
  const id=queue[i],[x,y]=pos(id),col=id%cols,row=Math.floor(id/cols);
  for(const [dx,dy] of neighbors){
   const nx=col+dx,ny=row+dy,next=ny*cols+nx;
   if(nx<0||nx>=cols||ny<0||ny>=rows||seen.has(next))continue;
   if(free(room,x+dx*step,y+dy*step,r)&&free(room,x+dx*step/2,y+dy*step/2,r))add(next);
  }
 }
 if(![108,124,178,214,248].every(x=>seen.has(index(x,140))))return null;
 const spawns=queue.map(pos).filter(([x,y])=>y>=b.y+80&&y<=b.y+b.h-124&&Math.abs(x-180)<Math.min(260,b.w*.38));
 return {spawns,seen,has:(x,y)=>seen.has(index(x,y))};
}
function construct(f,seed,shape,elite,boss=false){
 const phase=stage(f),tone=phase==='violet'?'deadwood':'canopy';
 const width=boss?(f===8?480:544):elite?832:640+64*Math.min(2,Math.floor((f-1)/5));
 const height=boss?(f===8?336:368):elite?544:448+32*Math.min(2,Math.floor((f-1)/5));
 const bounds={x:180-width/2,y:108,w:width,h:height};
 const blocks=[],props=[],bridges=[],gel=[];
 const place=(kind,x,y,size,hit=0)=>{
  const [px,py]=absolute(bounds,x,y);
  props.push({kind,x:px,y:py,size});
  if(hit)blocks.push({x:px-hit,y:py-hit*.6,w:hit*2,h:hit*1.1,kind:'trunk'});
 };
 const bank=(x,y,w,h,kind)=>{
  const [px,py]=absolute(bounds,x,y);
  blocks.push({x:px,y:py,w:Math.round(w*width),h:Math.round(h*height),kind});
 };
 const woods=(x,y,w,h)=>bank(x,y,w,h,'brush');
 const pond=(x,y,w,h)=>bank(x,y,w,h,'water');
 const prototype=[
  ()=>{woods(0,.05,.17,.27);woods(.84,.72,.16,.28);pond(.70,.40,.15,.22)},
  ()=>{for(const x of [0,.82])for(const y of [0,.77])woods(x,y,.18,.23);pond(.73,.38,.16,.24)},
  ()=>{for(const x of [0,.86])for(const y of [0,.84])woods(x,y,.14,.16);place('pillar',.70,.57,96,12)},
  ()=>{woods(0,0,.24,.63);pond(.69,.61,.18,.22)},
  ()=>{woods(0,.34,.22,.52);woods(.78,.32,.22,.52);place('boulder',.60,.53,64,15)},
  ()=>{for(const x of [0,.83])for(const y of [.08,.66])woods(x,y,.17,.24);place('log',.32,.42,72,15)},
  ()=>{pond(0,0,.23,.22);place('roots',.76,.56,112,22);place('boulder',.24,.60,64,17)},
  ()=>{woods(0,.10,.27,.68);woods(.75,.11,.25,.68);place('boulder',.43,.57,64,15)},
  ()=>{for(const y of [.23,.52,.73]){woods(0,y,.19,.09);woods(.81,y,.19,.09)}},
  ()=>{woods(0,.45,.30,.15);woods(.69,.45,.31,.15);place('pinkMushrooms',.35,.20,90,16)},
  ()=>{pond(0,.41,.38,.115);pond(.61,.44,.39,.115);pond(.72,.12,.17,.15)},
  ()=>{pond(0,.41,.40,.15);pond(.60,.41,.40,.15);bridges.push({x:180,y:bounds.y+height*.485,w:width*.20,h:height*.15})},
  ()=>{pond(.11,.18,.21,.23);pond(.70,.41,.22,.25);pond(.14,.66,.15,.15)},
  ()=>{place('stoneCircle',.50,.47,104,30);place('pillar',.70,.24,98,17);place('pillar',.30,.65,98,17)},
  ()=>{woods(.40,.27,.20,.27);pond(.07,.55,.18,.25);woods(.82,.22,.18,.16)}
 ];
 if(boss){
  const violet=f===8;
  for(const side of [.10,.90]){
   for(const y of [.29,.50,.75])place(violet?'deadwood':'canopy',side,y,112,14);
   place(violet?'amethyst':'royalMushrooms',side<.5?.22:.78,.41,80,10);
  }
  place(violet?'amethyst':'roots',.5,-.035,violet?100:160);
  for(const x of [.18,.80])gel.push({x,y:.22,r:.16});
 }else{
  prototype[shape]();
  for(let i=0;i<16;i++){
   const h=hash(seed,i+f*113),x=i%2?.94-(h%6)/100:.055+(h%6)/100,y=.11+Math.floor(i/2)*.116;
   place(i%5===0?(phase==='ruins'?'pillar':tone):i%3===0?(phase==='royal'?'royalMushrooms':'pinkMushrooms'):tone,x,y,72+h%32,9);
  }
  for(const [i,x,y] of [[0,.22,.14],[1,.77,.24],[2,.20,.79],[3,.78,.85],[4,.20,.56],[5,.77,.61]]){
   const kind=phase==='ruins'&&i%2?'pillar':phase==='royal'?'royalMushrooms':i%2?'crystal':'boulder';
   const [px,py]=absolute(bounds,x,y);
   if(!blocks.some(b=>px>b.x-18&&px<b.x+b.w+18&&py>b.y-18&&py<b.y+b.h+18))place(kind,x,y,kind==='pillar'?90:60,12);
  }
  if(f>=6&&f<=10)gel.push({x:.18,y:.30,r:.10},{x:.85,y:.64,r:.11});
 }
 return {id:'forest-'+f+'-'+seed+'-'+shape,layout:boss?'forest-'+phase:'forest-'+shape,
  name:boss?title[phase]:title[phase]+' · '+names[shape],mapArt:'forest',blocks,
  forest:{bounds,entry:[180,bounds.y+bounds.h-44],phase,seed,props,bridges,gel,elite,boss}};
}
function layout(f,seed,previous,elite=false){
 const boss=f===8||f===15,grain=hash(seed,f);
 for(let i=0;i<names.length;i++){
  const shape=(grain+i)%names.length;
  const room=construct(f,grain,shape,elite,boss);
  if(room.layout===previous&&!boss)continue;
  const valid=survey(room,boss?24:20);
  if(!valid)continue;
  const candidates=valid.spawns.sort(([x,y],[a,b])=>hash(grain,x*127+y)-hash(grain,a*127+b));
  const spawn=[];
  for(const p of candidates){
   if(spawn.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=42))spawn.push(p);
   if(spawn.length===14)break;
  }
  if(spawn.length>=10)return {...room,spawn};
 }
 throw Error('Aucun plan forestier jouable pour l’étage '+f);
}
root.VBForestLayout={layout,stage,free,survey,names};
})(globalThis);
