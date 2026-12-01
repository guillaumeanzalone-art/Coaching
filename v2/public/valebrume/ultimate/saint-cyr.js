(function createHub(root){
'use strict';
const W=960,H=540,bridge=[[462,232],[538,232],[628,540],[372,540]],path=[[474,215],[586,215],[558,170],[502,170]],connector=[[462,232],[538,232],[586,215],[474,215]];
function inside(x,y,poly){let side=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(c)<1e-7)continue;const s=Math.sign(c);if(side&&s!==side)return false;side=s}return true}
const free=(x,y)=>inside(x,y,bridge)||inside(x,y,path)||inside(x,y,connector);
const near=p=>p.y<=195&&Math.hypot(p.x-530,p.y-168)<=30;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function camera(w,h,p){const scale=Math.max(w/W,h/H),playH=h>w?h-Math.min(120,h*.28):h;return {scale,x:clamp(p.x*scale-w/2,0,W*scale-w),y:clamp(p.y*scale-(playH-10),0,Math.max(0,H*scale-playH))}}
let decor=null,glints=[],dust=[];
function init(){if(decor)return;decor=new Image();let seed=71,rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};dust=Array.from({length:20},()=>({x:rand()*W,y:60+rand()*440,p:rand()*6.28,r:.6+rand()*1.5}));decor.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(decor,0,0);const a=g.getImageData(0,0,W,H).data;let tries=0;while(glints.length<80&&tries++<18000){let x=Math.floor(12+rand()*936),y=Math.floor(220+rand()*310);if(free(x,y))continue;let ok=true;for(const [dx,dy] of [[0,0],[-2,0],[2,0],[0,2],[0,-2]]){let i=((y+dy)*W+x+dx)*4,r=a[i],gg=a[i+1],b=a[i+2];if(!(gg>r+6&&b>r+3&&b>=gg*.72&&r<100)){ok=false;break}}if(ok)glints.push({x,y,p:rand()*6.28,s:.5+rand()*2.2})}};decor.src=root.VBSaintCyrArt}
function draw(canvas,g,p,actors,heroArt,clock){
init();const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#41492d';g.fillRect(0,0,w,h);const c=camera(w,h,p);g.save();g.translate(-c.x,-c.y);g.scale(c.scale,c.scale);g.imageSmoothingEnabled=true;if(decor.complete&&decor.naturalWidth){g.drawImage(decor,0,0,W,H);const ext=(c.y+h)/c.scale-H;if(ext>0){g.save();g.translate(0,H*2);g.scale(1,-1);g.drawImage(decor,0,H-Math.min(H,ext+1),W,Math.min(H,ext+1),0,H-Math.min(H,ext+1),W,Math.min(H,ext+1));g.restore()}}
for(const a of glints){g.fillStyle='rgba(184,239,222,'+Math.max(0,Math.sin(clock*1.6+a.p))*.55+')';g.fillRect(a.x,a.y,a.s,.8)}
for(const a of dust){g.fillStyle='rgba(255,230,157,'+(.16+.15*Math.sin(clock+a.p))+')';g.beginPath();g.arc(a.x+Math.sin(clock*.26+a.p)*10,a.y+Math.cos(clock*.19+a.p)*9,a.r,0,Math.PI*2);g.fill()}
g.imageSmoothingEnabled=false;for(const a of actors.sort((a,b)=>a.actor.y-b.actor.y)){const v=a.actor,s=1+.2*clamp((v.y-170)/370,0,1);g.save();g.translate(v.x,v.y);g.scale(s,s);g.translate(-v.x,-v.y);heroArt(v,a.role);g.restore()}g.restore();g.setTransform(1,0,0,1,0,0);
}
root.VBSaintCyr={free,near,camera,draw};
})(globalThis);
