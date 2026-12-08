(function(root){
'use strict';
const walls=(...values)=>values.map(([x,y,w,h])=>({x,y,w,h,wall:true}));
const pillars=(...centers)=>centers.map(([x,y])=>({x:x-10,y:y-10,w:20,h:20}));
const forms=[
 ['rectangle','Galerie de garde',()=>pillars([101,241],[259,241])],
 ['horizontal','Galerie des arches',()=>walls([22,151,46,54],[292,151,46,54],[22,295,46,40],[292,295,46,40])],
 ['vertical','Nef longue',()=>walls([22,153,65,194],[273,153,65,194])],
 ['croix','Carrefour des quatre veilles',()=>walls([22,154,77,65],[261,154,77,65],[22,281,77,60],[261,281,77,60])],
 ['angle','Coude des serments',()=>walls([22,148,104,121])],
 ['alcoves','Salle des niches',()=>walls([22,189,63,26],[22,267,59,25],[275,189,63,26],[279,267,59,25])],
 ['jumelee','Double salle',()=>walls([22,235,97,22],[241,235,97,22])],
 ['piliers','Forêt de piliers',()=>pillars([89,198],[269,198],[105,287],[251,287],[180,240])],
 ['ilot','Îlot central',()=>[{x:145,y:209,w:70,h:61}]],
 ['asymetrique','Salle brisée',()=>[...walls([22,185,69,46],[273,274,65,50]),...pillars([197,204],[146,297])]],
 ['lateraux','Passages latéraux',()=>walls([154,170,52,146])],
 ['octogone','Rotonde des veilles',()=>walls([22,148,78,27],[260,148,78,27],[22,175,38,27],[300,175,38,27],[22,294,39,26],[299,294,39,26],[22,320,77,25],[261,320,77,25])],
 ['ouverte','Esplanade',()=>[]],
 ['ruines','Vestiges du cloître',()=>[...walls([100,163,22,82],[237,258,23,75]),...pillars([255,193],[96,308])]],
 ['elite','Autel fracturé',()=>[...walls([22,206,64,41],[274,206,64,41]),...pillars([124,285],[236,285])]],
];
const radius=18, step=12, cols=30, rows=34;
const entry=[180,360],doors=[[120,132],[216,132],[180,132]],neighbors=[[1,0],[-1,0],[0,1],[0,-1]];
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
function free(blocks,x,y,r){
 return x-r>=22&&x+r<=338&&y-r>=108&&y+r<=400&&blocks.every(b=>
  (x-cap(x,b.x,b.x+b.w))**2+(y-cap(y,b.y,b.y+b.h))**2>=r*r);
}
function survey(blocks,r=radius){
 const q=[],open=new Uint8Array(cols*rows),seen=new Set();
 for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++)open[iy*cols+ix]=+free(blocks,ix*step,iy*step,r);
 const index=(x,y)=>Math.round(y/step)*cols+Math.round(x/step);
 const start=index(...entry);
 if(!open[start])return null;
 seen.add(start);q.push(start);
 for(let i=0;i<q.length;i++){
  const u=q[i],x=u%cols,y=Math.floor(u/cols);
  for(const [dx,dy] of neighbors){
   const nx=x+dx,ny=y+dy,v=ny*cols+nx;
   if(nx<0||nx>=cols||ny<0||ny>=rows||!open[v]||seen.has(v)||!free(blocks,(x+dx/2)*step,(y+dy/2)*step,r))continue;
   seen.add(v);q.push(v);
  }
 }
 if(!doors.every(([x,y])=>seen.has(index(x,y))))return null;
 if(q.length<125)return null;
 return {seen,slots:q.map(i=>[(i%cols)*step,Math.floor(i/cols)*step]).filter(([x,y])=>y>=156&&y<=324&&Math.hypot(x-180,y-365)>=62)};
}
function hash(seed,floor){
 let n=(seed^Math.imul(floor,0x9e3779b1))>>>0;
 n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);
 return (n^(n>>>15))>>>0;
}
function placement(surveyed,seed,count){
 const candidates=surveyed.slots.slice().sort(([x,y],[a,b])=>hash(seed,x*399+y)-hash(seed,a*399+b));
 const out=[];
 for(const p of candidates){
  if(out.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=39))out.push(p);
  if(out.length===count)return out;
 }
 return null;
}
const cache=new Map();
function layout(floor,seed,previous,elite=false){
 const seed32=hash(seed,floor);
 const ids=elite?[14,...Array.from({length:14},(_,i)=>(i+seed32)%14)]:Array.from({length:14},(_,i)=>(i+seed32)%14);
 const candidates=[...ids.filter(id=>forms[id][0]!==previous),12];
 for(const id of candidates){
  const [shape,name,geometry]=forms[id];
  for(let turn=0;turn<3;turn++){
   const variant=(seed32+turn)%3,key=id+':'+variant;
   let candidate=cache.get(key);
   if(candidate===undefined){
    const blocks=geometry().map(o=>{
     const x=variant===1?360-o.x-o.w:o.x;
     return {...o,x,y:o.wall||variant!==2?o.y:o.y+8};
    });
    const valid=survey(blocks);
    candidate=valid?{blocks,valid}:null;
    cache.set(key,candidate);
   }
   if(!candidate)continue;
   const spawn=placement(candidate.valid,seed32,10);
   if(!spawn)continue;
   return {id:'plan-'+key,layout:shape,name,blocks:candidate.blocks.map(o=>({...o})),spawn,mapArt:'cave-v1'};
  }
 }
 throw Error('Aucun plan de secours du Donjon Ultime ne satisfait les contraintes.');
}
root.VBDungeonLayouts={forms,free,survey,placement,layout};
})(globalThis);
