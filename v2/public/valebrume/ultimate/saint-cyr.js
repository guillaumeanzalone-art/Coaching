(function createHub(root){
'use strict';
// Native art coordinates. Three world units per source pixel; district offsets
// are included in the existing player position, including coop snapshots.
const UNIT=3, zones={
 square:{name:'Saint Cyr · Place du village',file:'square.png',ox:0,w:320,h:320,
  land:[[0,0],[198,0],[198,42],[207,55],[222,59],[230,72],[230,251],[224,263],[214,268],[119,268],[113,260],[110,240],[105,220],[0,220]],
  blocks:[[0,0,124,27],[0,27,34,40],[39,4,118,98],[0,64,62,153],[149,135,172,157],[201,188,222,204],[6,185,20,199]],
  links:[{x:176,y:10,to:'lou',arrival:[157,292],name:'Maison de Lou'},{x:9,y:164,to:'quay',arrival:[176,109],name:'Quartier des maisons'}]},
 lou:{name:'Saint Cyr · Jardin de Lou',file:'lou-garden.png',ox:1200,w:320,h:320,
  land:[[110,36],[259,36],[270,53],[270,225],[277,245],[289,253],[320,261],[320,320],[56,320],[56,115],[64,100],[93,91],[104,75]],
  blocks:[[202,126,276,213],[143,123,167,154],[63,136,82,151],[83,151,98,162],[181,204,196,219]],
  links:[{x:157,y:309,to:'square',arrival:[176,27],name:'Place du village'}],door:[239,220]},
 quay:{name:'Saint Cyr · Quartier des maisons',file:'quay.png',ox:2400,w:192,h:144,
  land:[[0,89],[192,89],[192,117],[153,117],[146,112],[102,112],[94,116],[63,116],[58,120],[0,120]],
  blocks:[[30,91,41,98],[51,98,60,101],[126,91,146,98],[164,84,175,99]],
  links:[{x:182,y:106,to:'square',arrival:[25,164],name:'Place du village'}]}
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const point=(id,x,y)=>({x:zones[id].ox+x*UNIT,y:y*UNIT});
function zoneAt(p){return Object.entries(zones).find(([,z])=>p.x>=z.ox&&p.x<z.ox+z.w*UNIT&&p.y>=0&&p.y<z.h*UNIT)?.[0]||null}
function local(p,id=zoneAt(p)){return id?{x:(p.x-zones[id].ox)/UNIT,y:p.y/UNIT}:null}
function inPoly(x,y,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,ay]=poly[i],[bx,by]=poly[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}return inside}
function free(x,y,r=9){const id=zoneAt({x,y});if(!id)return false;const z=zones[id],q=local({x,y},id),rad=Math.min(4,Math.max(1,r/UNIT));if(id==='lou'&&Math.hypot(q.x-218,q.y-230)<rad+4)return false;return [[0,0],[rad,0],[-rad,0],[0,rad],[0,-rad],[rad*.707,rad*.707],[-rad*.707,rad*.707],[rad*.707,-rad*.707],[-rad*.707,-rad*.707]].every(([dx,dy])=>{const a=q.x+dx,b=q.y+dy;return inPoly(a,b,z.land)&&!z.blocks.some(([x1,y1,x2,y2])=>a>=x1&&a<=x2&&b>=y1&&b<=y2)})}
const spawn=()=>point('square',165,181), houseExit=()=>point('lou',239,220);
const lou=Object.freeze({...point('lou',218,230),id:'lou',name:'Lou',symbol:'◆',color:'#e4c08a'});
const refuge=point('square',160,169);
function near(p){return zoneAt(p)==='square'&&Math.hypot(p.x-refuge.x,p.y-refuge.y)<=34}
function nearLou(p){return zoneAt(p)==='lou'&&Math.hypot(p.x-lou.x,p.y-lou.y)<=35}
function nearHouse(p){return zoneAt(p)==='lou'&&Math.hypot(p.x-houseExit().x,p.y-houseExit().y)<=27}
function link(p){const id=zoneAt(p);if(!id)return null;const q=local(p,id);return zones[id].links.find(l=>Math.hypot(q.x-l.x,q.y-l.y)<=9)||null}
function travel(p){const l=link(p);if(!l)return null;const q=point(l.to,...l.arrival);return free(q.x,q.y)?q:null}
function allySpawn(p){for(const [dx,dy] of [[15,0],[-15,0],[0,15],[0,-15]])if(free(p.x+dx,p.y+dy))return {x:p.x+dx,y:p.y+dy};return {x:p.x,y:p.y}}
function name(p){return zones[zoneAt(p)]?.name||zones.square.name}
function camera(w,h,p){const id=zoneAt(p)||'square',z=zones[id],mw=z.w*UNIT,mh=z.h*UNIT,scale=Math.max(.65,Math.min(1.35,w/(150*UNIT),h/(160*UNIT))),q=zoneAt(p)?p:spawn();return {id,scale,x:mw*scale<=w?(mw*scale-w)/2:clamp((q.x-z.ox)*scale-w/2,0,mw*scale-w),y:mh*scale<=h?(mh*scale-h)/2:clamp(q.y*scale-h*.53,0,mh*scale-h)}}
const images={};function art(id){if(!images[id]){const img=new Image();img.src='town/'+zones[id].file;images[id]=img}return images[id]}
function draw(canvas,g,p,actors,heroArt,clock){
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#21465a';g.fillRect(0,0,w,h);
 const c=camera(w,h,p),z=zones[c.id],img=art(c.id);g.save();g.translate(-c.x,-c.y);g.scale(c.scale,c.scale);g.imageSmoothingEnabled=false;
 if(img.complete&&img.naturalWidth===z.w&&img.naturalHeight===z.h)g.drawImage(img,0,0,z.w*UNIT,z.h*UNIT);else{g.fillStyle='#658953';g.beginPath();z.land.forEach(([x,y],i)=>i?g.lineTo(x*UNIT,y*UNIT):g.moveTo(x*UNIT,y*UNIT));g.closePath();g.fill()}
 function marker(x,y,label){g.fillStyle='#10232dcc';g.fillRect(x*UNIT-8,y*UNIT-4,16,8);g.fillStyle='#f4ddaa';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(label,x*UNIT,y*UNIT-12)}
 for(const l of z.links)marker(l.x,l.y,l.name);if(z.door)marker(...z.door,'Maison');if(c.id==='square')marker(160,169,'Services du village');
 g.translate(-z.ox,0);
 const visible=actors.filter(a=>zoneAt(a.actor)===c.id).map(a=>({y:a.actor.y,draw:()=>heroArt(a.actor,a.role)}));
 if(c.id==='lou')visible.push({y:lou.y,draw:()=>root.VBArt.drawStation(g,lou,clock,nearLou(p))});
 visible.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
 g.restore();g.setTransform(1,0,0,1,0,0);
}
root.VBSaintCyr={free,near,nearLou,nearHouse,lou,link,travel,spawn,houseExit,allySpawn,name,zoneAt,point,camera,draw};
})(globalThis);
