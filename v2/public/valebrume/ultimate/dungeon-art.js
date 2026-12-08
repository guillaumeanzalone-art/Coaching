(function(root){
'use strict';
const themes={
 grotto:{ground:['#354a42','#3e5048','#43594e'],joint:'#273831',wall:'#576956',rim:'#758773',light:'#a1d9a8'},
 crypt:{ground:['#373648','#3d3c4e','#464152'],joint:'#2a2939',wall:'#57566b',rim:'#6d657d',light:'#b2c5e8'},
 graveyard:{ground:['#323b39','#3c4240','#444342'],joint:'#2a3432',wall:'#515a51',rim:'#667269',light:'#a9d8a1'},
};
const theme=f=>root.VBExpansion.isGraveyardFloor(f)?'graveyard':root.VBExpansion.isUndeadFloor(f)?'crypt':'grotto';
const files={
 'grave-prop':'dungeon-art/grave-prop.png',mausoleum:'dungeon-art/mausoleum.png',
 'crypt-coffin':'dungeon-art/crypt-coffin.png',altar:'dungeon-art/gwer-altar.png',
 tree:'dungeon-art/grave-tree.png',paving:'new-art/room/kit/1-10-room-tileset15.png',
 graveGround:'dungeon-art/grave-ground.png',cryptGround:'dungeon-art/crypt-ground.png'
};
const sprites=Object.fromEntries(Object.entries(files).map(([name,src])=>[name,typeof root.Image==='function'?Object.assign(new root.Image(),{src}):null]));
// PixelLab Wang sheet positions by the NW, NE, SW, SE corner mask.
const terrainCells=[6,10,7,9,5,1,14,8,2,4,11,15,3,13,0,12];
const ready=i=>i?.complete&&i.naturalWidth;
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const random=(x,y,n=0)=>((Math.imul(x+13,73856093)^Math.imul(y+17,19349663)^Math.imul(n,83492791))>>>0)%997/997;
function shape(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
function paving(g,x,y,f){
 const img=sprites.paving;
 if(!ready(img))return;
 g.save();g.globalAlpha=.82;
 for(let row=0;row<18;row++)for(let col=0;col<19;col++){
  const u=random(col,row,f),sx=u>.48?64:48,sy=u>.76?112:u>.3?96:80;
  g.drawImage(img,sx,sy,16,16,x+col*16,y+row*16,16,16);
 }
 g.restore();
}
function ground(g,f,grass){
 const img=grass?sprites.graveGround:sprites.cryptGround;
 if(!ready(img))return false;
 const moss=(x,y)=>Math.sin(x*.71+Math.cos(y*.6)+f)*Math.cos(y*.73+x*.24)+Math.sin(y*.19+f)*.48>.39;
 g.save();g.beginPath();g.rect(22,108,316,292);g.clip();
 g.globalAlpha=grass?.84:.72;
 for(let row=0;row<19;row++)for(let col=0;col<20;col++){
  const mask=grass?8*moss(col,row)+4*moss(col+1,row)+2*moss(col,row+1)+moss(col+1,row+1):0;
  const tile=terrainCells[mask];
  g.drawImage(img,tile%4*16,Math.floor(tile/4)*16,16,16,22+col*16,108+row*16,16,16);
 }
 g.restore();return true;
}
function stone(g,x,y,c){
 rect(g,x-2,y+2,11,3,'#151c25');
 rect(g,x,y-3,6,6,c);rect(g,x+1,y-4,4,2,'#aa948481');
}
function crystal(g,x,y,h,c){
 shape(g,x,y,10,3,'#1917257c');
 rect(g,x-2,y-h+3,4,h-1,c);rect(g,x-1,y-h,2,4,c);rect(g,x,y-h+3,1,h-6,'#decaffb3');
 rect(g,x+4,y-8,3,7,c);
}
function paint(g,f,room,elite){
 const current=theme(f),p=themes[current],grave=current==='graveyard';
 const ink=elite?'#d38b72':p.light;
 rect(g,0,0,360,500,grave?'#192726':current==='crypt'?'#211e2c':'#24252d');
 rect(g,21,106,318,297,p.joint);
 for(let y=108;y<400;y+=13)for(let x=22;x<338;x+=16){
  const n=random(x,y,f),w=Math.min(16,338-x),h=Math.min(13,400-y);
  rect(g,x,y,w-(grave?0:1),h-(grave?0:1),p.ground[Math.floor(n*3)]);
  if(n<.37){
   rect(g,x+3,y+3,4,1,p.joint);rect(g,x+6,y+4,3,1,p.joint);
   if(grave||current==='grotto')rect(g,x+9,y+8,1,3,n<.16?'#65715b':'#536852');
  }
 }
 if(grave||current==='crypt')ground(g,f,grave);
 else paving(g,28,110,f);
 if(current==='grotto'){
  for(let i=0;i<32;i++){
   const y=114+(i*29)%280,x=i%2?25+random(i,2,f)*17:316+random(i,2,f)*16;
   if(i%7===0)crystal(g,x,y,8+i%6,'#80afab');
   else stone(g,x,y,i%2?'#687c69':'#5f6c6d');
  }
 }
 if(current==='crypt'){
  for(const x of [37,320])for(const y of [162,213,286,381]){
   for(let i=0;i<3;i++)rect(g,x+i*4-4,y-i,2,3,'#b8b2a46e');
  }
  for(const x of [52,307])if(ready(sprites['crypt-coffin']))g.drawImage(sprites['crypt-coffin'],x-20,61,40,44);
 }
 for(const x of [18,337])rect(g,x,106,5,297,p.rim);
 for(const y of [106,400])rect(g,18,y,324,4,p.rim);
 if(grave&&ready(sprites.mausoleum))g.drawImage(sprites.mausoleum,f===30?100:129,f===30?17:50,f===30?160:102,f===30?100:64);
 for(const b of room?.blocks||[]){
  const {x,y,w,h}=b;
  rect(g,x+3,y+4,w,h,'#10172166');
  rect(g,x,y,w,h,p.wall);
  rect(g,x,y,w,3,p.rim);
  rect(g,x,y+h-3,w,3,p.joint);
  for(let px=x+6;px<x+w-4;px+=12)for(let py=y+9;py<y+h-7;py+=14){
   rect(g,px,py,7,1,p.joint);rect(g,px-2,py+1,2,1,p.rim);
  }
  const decoration=grave?sprites['grave-prop']:current==='crypt'?sprites['crypt-coffin']:null;
  if(!b.wall&&ready(decoration))g.drawImage(decoration,x+w/2-16,y+h/2-22,32,36);
  if(elite||current==='crypt'){
   rect(g,x+w/2-1,y+7,2,9,ink);rect(g,x+w/2-5,y+10,10,2,ink);
  }else if(!b.wall){
   rect(g,x+w-8,y+7,4,6,ink);rect(g,x+w-6,y+6,3,3,'#c7e4c8');
  }
 }
 if(grave){
  for(const x of [14,345]){
   for(let y=122;y<=392;y+=17){
    rect(g,x,y,3,12,'#586254');
    rect(g,x-1,y+2,5,1,'#849081');
   }
  }
  for(const [x,y] of [[43,111],[318,111],[45,411],[298,421],[51,427]]){
   if(ready(sprites['grave-prop']))g.drawImage(sprites['grave-prop'],x-12,y-17,24,24);
  }
  for(const [x,y] of [[52,112],[310,125],[42,442],[321,446]]){
   if(ready(sprites.tree)){g.drawImage(sprites.tree,x-24,y-47,48,48);continue}
   rect(g,x-2,y-31,5,32,'#332d37');rect(g,x-8,y-26,15,2,'#514448');rect(g,x+1,y-22,12,2,'#514448');
   rect(g,x-9,y-36,2,12,'#514448');rect(g,x+11,y-26,2,6,'#514448');
  }
  for(let i=0;i<32;i++){
   const x=27+random(7,i,f)*303,y=112+random(i,13,f)*280;
   if(i%4===0)stone(g,x,y,'#494c4a');
   else if(i%3===0)rect(g,x,y,8,1,'#737b5c77');
   else {rect(g,x,y,1,6,'#60685285');rect(g,x-3,y+1,2,3,'#6f775e85')}
  }
  if(f===25&&ready(sprites.altar)){
   g.drawImage(sprites.altar,147,65,66,66);
   for(const [x,y] of [[63,196],[297,196],[74,329],[287,329]])crystal(g,x,y,13,'#819d78');
  }
  if(f===30){
   for(const [x,y] of [[49,146],[310,146],[44,364],[315,364],[91,124],[268,124]])crystal(g,x,y,18,'#8e70ae');
   for(const x of [71,289])if(ready(sprites['grave-prop']))g.drawImage(sprites['grave-prop'],x-24,112,48,48);
  }
 }
 if(elite||f===25||f===30){
  const color=elite?'#ae624e':'#8c81a1';
  g.beginPath();g.ellipse(180,249,75,60,0,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=2;g.stroke();
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=180+Math.cos(a)*76,y=249+Math.sin(a)*61;
   rect(g,x,y,3,4,ink);rect(g,x-2,y+2,7,1,ink);
  }
 }
 for(const x of [31,328]){
  for(const y of [145,354]){rect(g,x-2,y,4,13,p.rim);rect(g,x-4,y-4,8,7,p.joint)}
 }
}
function ambient(g,f,t,elite,density=1){
 const current=theme(f),p=themes[current],ink=elite?'#faac7e':p.light;
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const time=reduced?0:t;
 for(const x of [31,328])for(const y of [145,354]){
  const wave=Math.sin(time*7+x+y),h=5+Math.round(wave*2);
  shape(g,x,y-6,9+wave,7,'rgba(197,171,122,.12)');
  rect(g,x-1,y-4-h,3,h,ink);
 }
 if(current==='graveyard')for(let i=0;i<Math.round(10*density);i++){
  const x=(time*(4+i%3)+i*63)%340+10,y=147+(i*29)%226;
  shape(g,x,y,21+i%4*3,2,'rgba(156,194,163,.08)');
  if(i%3===0)rect(g,x,y-11-Math.sin(time+i)*6,2,2,'#a4cda97f');
 }
 if(current==='graveyard'&&!reduced){
  for(let i=0;i<Math.round(5*density);i++){
   const x=(time*(10+i%3)+i*65)%332+14,y=227+Math.sin(time*1.1+i)*46+(i%2)*101;
   rect(g,x,y,3,1,'#a09b647d');rect(g,x+1,y-1,2,1,'#78695479');
  }
  const flight=(time+f*3)%23;
  if(density>.35&&flight<4.2)for(let i=0;i<2;i++){
   const x=17+flight*72-i*16,y=134-Math.sin(flight*.66)*31+i*12;
   const wing=Math.round(Math.sin(time*15+i)*3);
   rect(g,x,y,7,3,'#15141c');rect(g,x+5,y-1,4,2,'#24212a');
   rect(g,x-4,y+wing,7,2,'#211d26');rect(g,x+2,y-wing,6,2,'#211d26');
  }
 }
 if(current==='crypt')for(let i=0;i<Math.round(4*density);i++){
  const x=(i*81+time*5)%320+20;
  shape(g,x,117+Math.sin(i)*6,19,2,'rgba(166,169,193,.07)');
 }
 if(current==='grotto')for(let i=0;i<Math.round(8*density);i++){
  const y=111+i*39,tick=(time*.7+i*.29)%1;
  if(tick>.3)rect(g,24+tick*6,y,3,1,'#9ccfc472');
 }
}
root.VBDungeonArt={paint,ambient,theme,readyKey:()=>Object.values(sprites).map(x=>+!!ready(x)).join('')};
})(globalThis);
