// Original, deterministic material art. Generated once per WebGL scene mount.
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const palettes={
 grass:['#6d8951','#577341','#8ba765','#a0b875'],
 stone:['#98968a','#77786f','#b7b3a2','#d1cbb8'],
 wall:['#d6c6a6','#a99879','#e7d8bd','#f0e2c6'],
 roof:['#a15345','#653b36','#bf7355','#d39168'],
 wood:['#77543c','#513a2b','#98734d','#b29165'],
 leaf:['#568044','#355936','#78a155','#a2b66e'],
 ruins:['#777982','#505560','#9a9ba8','#b9b8bf']
}
export function paintMaterial(g,kind,size=256){
 const p=palettes[kind]||palettes.grass,r=rng(317+kind.length*71)
 g.fillStyle=p[0];g.fillRect(0,0,size,size)
 const s=size/256;g.save();g.scale(s,s)
 // Scattered small clusters rather than uniform high-frequency noise.
 for(let i=0;i<3200;i++){g.globalAlpha=.12+r()*.28;g.fillStyle=p[1+Math.floor(r()*3)];const x=Math.floor(r()*256),y=Math.floor(r()*256);g.fillRect(x,y,1+Math.floor(r()*4),1+Math.floor(r()*3))}
 g.globalAlpha=1
 if(kind==='roof'){
  for(let row=0;row<12;row++)for(let col=-1;col<9;col++){
   const x=col*32+(row%2)*16,y=row*22
   g.fillStyle=p[Math.floor(r()*3)];g.fillRect(x+1,y+1,30,20)
   g.fillStyle=p[3];g.globalAlpha=.55;g.fillRect(x+3,y+2,26,2)
   g.globalAlpha=1;g.fillStyle=p[1];g.fillRect(x+1,y+19,30,2);g.fillRect(x+29,y+4,2,15)
   g.fillStyle='#edb58a';g.globalAlpha=.18;g.fillRect(x+5,y+5,3,12);g.globalAlpha=1
  }
 }else if(kind==='stone'||kind==='ruins'){
  for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
   const x=col*64+(row%2)*32,y=row*32
   g.fillStyle=p[Math.floor(r()*3)];g.fillRect(x+1,y+1,62,30)
   g.fillStyle=p[3];g.globalAlpha=.55;g.fillRect(x+3,y+2,57,2);g.fillRect(x+2,y+4,2,24)
   g.globalAlpha=1;g.fillStyle=p[1];g.fillRect(x+2,y+29,61,2);g.fillRect(x+61,y+3,2,26)
   g.globalAlpha=.3;g.fillRect(x+8+r()*32,y+10,9+r()*12,1);g.globalAlpha=1
  }
 }else if(kind==='wood'){
  for(let x=0;x<256;x+=32){g.fillStyle=p[1];g.fillRect(x,0,2,256);g.fillStyle=p[3];g.globalAlpha=.35;g.fillRect(x+2,0,2,256);g.globalAlpha=1}
  for(let i=0;i<70;i++){const x=r()*256;g.strokeStyle=p[1];g.globalAlpha=.28;g.lineWidth=.6+r();g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x-3,70,x+5,170,x,256);g.stroke()}
  g.globalAlpha=1
 }else if(kind==='wall'){
  // Plaster: soft marks, not another brick wall.
  for(let i=0;i<180;i++){g.globalAlpha=.13;g.fillStyle=p[i%2?1:3];g.fillRect(r()*256,r()*256,2+r()*13,1+r()*4)}g.globalAlpha=1
 }
 g.restore()
}
export function regionStyle(region,biome){
 if(region==='sable'||biome==='sand')return 'sand'
 if(region==='port'||biome==='coast'||region==='marsh')return 'coast'
 if(region==='frost'||biome==='mountain'||region==='stonewatch')return 'mountain'
 if(region==='ruins'||biome==='crypt'||region.startsWith('dungeon-'))return 'crypt'
 if(region==='capital'||biome==='city')return 'city'
 return 'woodland'
}
export function paintGroundDetails(g,n,style){
 const r=rng(821+style.length*91),u=n/48
 // Painted floor relief stays completely flat: no new colliders.
 g.save()
 if(style==='crypt'||style==='city'){
  const spacing=style==='crypt'?1.5:1.0,step=u*spacing
  for(let j=0;j<Math.ceil(n/step);j++)for(let i=-1;i<Math.ceil(n/step);i++){
   const x=i*step+(j%2)*step*.5,y=j*step
   g.globalAlpha=.18;g.fillStyle=r()<.5?'#212734':'#f2dfbc';g.fillRect(x+1,y+1,step-2,step-2)
   g.globalAlpha=.38;g.fillStyle='#34343b';g.fillRect(x,y+step-1,step,1);g.fillRect(x+step-1,y,1,step)
  }
  g.globalAlpha=1
  if(style==='crypt'){
   const cx=(11+12)*u,cy=(10+12)*u
   g.strokeStyle='#b8a78d66';g.lineWidth=u*.06
   for(const radius of [1.35,1.52]){g.beginPath();g.arc(cx,cy,radius*u,0,Math.PI*2);g.stroke()}
   for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(cx+Math.cos(a)*u*1.35,cy+Math.sin(a)*u*1.35);g.lineTo(cx+Math.cos(a)*u*1.7,cy+Math.sin(a)*u*1.7);g.stroke()}
  }
 }else if(style==='sand'){
  for(let i=0;i<550;i++){const x=r()*n,y=r()*n;g.strokeStyle=i%2?'#f0d7a24a':'#916f4b35';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+u*.3,y-u*.14,x+u*.72,y);g.stroke()}
 }else if(style==='mountain'||style==='coast'){
  for(let i=0;i<420;i++){const x=r()*n,y=r()*n;g.fillStyle=style==='mountain'?'#dce2df35':'#c6e1d738';g.fillRect(x,y,1+r()*5,1+r()*2)}
 }
 g.restore()
}
export function houseTrim({x,z,w,d,height,roofRise=1.22,chimney=false},style='woodland',variant=0){
 const out=[],put=(material,dx,y,dz,width,h,depth,tint)=>out.push({material,x:x+dx,y,z:z+dz,w:width,h,d:depth,tint})
 const wood=style==='city'?[.84,.77,.69]:[.94,.88,.77],stone=style==='sand'?[1.12,1.02,.82]:[.9,.94,.98],front=d/2+.065,side=w/2+.035
 const glass=style==='coast'?[.23,.54,.60]:style==='city'?[.23,.42,.53]:[.26,.39,.43]
 for(const dx of [-w*.32,w*.32]){
  // Shutters, sill, lintel and small coloured glass panes.
  for(const off of [-.29,.29])put('wood',dx+off,1.02,front,.12,.58,.055,wood)
  put('stone',dx,.91,front,.66,.08,.14,stone)
  put('wood',dx,1.62,front,.66,.075,.09,wood)
  for(const off of [-.105,.105])put('flat',dx+off,1.09,front+.065,.15,.17,.012,glass)
 }
 for(const dz of [-d*.37,d*.37])put('wood',side,.29,dz,.085,height-.39,.12,wood)
 put('wood',side,height-.22,0,.08,.11,d,wood)
 put('wood',0,height-.15,front,w,.12,.10,wood)
 put('stone',0,1.48,front,.86,.10,.12,stone)
 // Distinct ridge cap and roof colour on the existing roof footprint.
 put('roof',0,height+roofRise-.03,0,w+.30,.10,.18,variant%2?[.86,.94,1.03]:[1.12,.96,.78])
 if(chimney)put('stone',w*.24,height+1.54,-.15,.49,.10,.51,stone)
 return out
}
