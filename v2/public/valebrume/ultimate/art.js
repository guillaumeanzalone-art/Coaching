/* Original procedural pixel-art silhouettes for the expansion. */
(function art(root){
'use strict';
const bossKinds={35:'titan',40:'mother',45:'king',50:'watcher',55:'devourer',60:'nameless'};
const palettes={cinder:['#291b20','#593b35','#a54e37','#f18748','#ffdb83'],demon:['#2c2029','#773d3b','#b95d47','#eea269','#fff0a7'],flare:['#512b35','#b3462d','#ec7239','#ffb54e','#fff3ae'],hollow:['#1e2138','#3a4267','#6776a6','#a2b9d1','#d4f4ff'],shade:['#1a192e','#3d3158','#7663a1','#b49cda','#f0dcff'],prism:['#222a43','#455e83','#749bc5','#a6dcf3','#f0feff']};
function drawEnemy(g,e,clock,floor){const kind=e.expansionKind||((e.type==='boss'&&e.theme)?bossKinds[floor]:null);if(!kind&&!e.dummy)return false;g.save();g.translate(Math.round(e.x),Math.round(e.y));let c=palettes[kind]||palettes[floor<=45?'cinder':'shade'],[dark,mid,base,light,glow]=c;
const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},p=(pts,color)=>{g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()},oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()};
const boss=!!bossKinds[floor]&&e.type==='boss'&&!e.dummy,bob=Math.round(Math.sin(clock*5+e.id)*2),walk=e.cast?0:Math.round(Math.sin(clock*8+e.id)*3),pulse=Math.sin(clock*5+e.id);
oval(0,1,e.r+6,5,'#12141b99');if(e.elite){g.strokeStyle='#e2b875';g.lineWidth=1;g.beginPath();g.ellipse(0,1,e.r+8,7,0,0,Math.PI*2);g.stroke()}
if(e.flash>0)g.globalAlpha=.76;
function stone(x,y,w,h){r(x,y,w,h,dark);r(x+2,y+2,w-4,h-4,base);r(x+2,y+2,w-4,3,light);r(x+w-4,y+4,2,h-7,mid)}
function eye(x,y,w=4){r(x,y,w,2,glow)}
function crystal(x,y,w,h){p([[x,y-h],[x+w,y-h*.45],[x+w*.55,y],[x-w*.55,y],[x-w,y-h*.45]],dark);p([[x,y-h+2],[x+w-2,y-h*.45],[x,y-2],[x-w+2,y-h*.45]],base);p([[x,y-h+2],[x,y-2],[x-w+2,y-h*.45]],light);r(x-1,y-h*.55,2,h*.2,glow)}
function flame(x,y,w,h){p([[x-w,y],[x-w-2,y-h*.42],[x-w*.55,y-h*.64],[x-3,y-h*.47],[x+2,y-h],[x+w*.7,y-h*.57],[x+w,y-h*.25],[x+w-2,y]],mid);p([[x-w*.7,y-2],[x-w*.5,y-h*.43],[x+2,y-h*.73],[x+w*.65,y-h*.36],[x+w*.45,y-2]],light);p([[x-3,y-2],[x-3,y-h*.3],[x+2,y-h*.48],[x+5,y-2]],glow)}
function humanoid(hood=false){r(-9,-12+walk,7,12,dark);r(3,-12-walk,7,12,dark);r(-7,-12+walk,4,8,mid);r(4,-12-walk,4,8,base);p([[-13,-11],[-10,-33],[10,-33],[13,-11],[5,-7],[-5,-7]],dark);p([[-10,-12],[-7,-31],[7,-31],[10,-12],[0,-9]],base);r(-3,-29,6,16,mid);r(-17,-31,6,15,mid);r(11,-31,6,15,mid);if(hood){p([[-12,-33],[0,-49],[12,-33],[6,-26],[-6,-26]],dark);p([[-9,-34],[0,-45],[9,-34],[4,-28],[-4,-28]],base);r(-6,-35,12,8,dark)}else{stone(-9,-46,18,16)}eye(-6,-34);eye(2,-34)}
if(e.dummy){r(-3,-32,6,34,'#674530');r(-15,-4,30,5,'#92704b');r(-19,-29,38,5,'#a67a4c');oval(0,-29,13,15,'#3c2922');oval(0,-29,11,13,'#c6a575');oval(0,-29,7,9,'#984d3e');oval(0,-29,3,4,'#ecd6a2');r(-4,-49,8,8,'#997653')}
else if(kind==='cinder'){for(const [x,y,w,h] of [[-13,-15+walk,11,15],[3,-15-walk,11,15],[-17,-42,34,30],[-27,-35,12,21],[15,-35,12,21],[-11,-55,22,17]])stone(x,y,w,h);p([[-4,-40],[4,-33],[-2,-27],[7,-18],[1,-28],[-6,-32]],glow);eye(-7,-47);eye(3,-47);r(-20,-32,3,6,light);r(18,-29,3,6,light)}
else if(kind==='demon'){humanoid();p([[-9,-43],[-17,-56],[-4,-48]],dark);p([[9,-43],[17,-56],[4,-48]],dark);p([[-12,-26],[-26,-37],[-20,-13],[-13,-16]],mid);p([[12,-26],[26,-37],[20,-13],[13,-16]],mid);p([[9,-9],[21,-5],[27,-14],[24,-1],[13,1]],light)}
else if(kind==='flare'){g.translate(0,bob-5);flame(0,-5,15,36);flame(-15,-4,4,13);flame(15,-7,4,12);eye(-6,-19);eye(3,-19)}
else if(kind==='hollow'){humanoid();crystal(0,-14,8,22);stone(-21,-37,11,21);stone(10,-37,11,21);crystal(-16,-32,5,12);crystal(16,-32,5,12)}
else if(kind==='shade'){g.translate(0,bob);p([[-15,-3],[-10,-28],[-12,-40],[0,-55],[12,-40],[10,-28],[15,-3],[5,-10],[0,-1],[-5,-10]],dark);p([[-11,-6],[-7,-30],[-8,-39],[0,-48],[8,-39],[7,-30],[11,-6],[0,-15]],base);r(-7,-39,14,9,dark);eye(-5,-36,3);eye(2,-36,3);p([[9,-14],[23,-29],[20,-13],[12,-9]],light)}
else if(kind==='prism'){g.translate(0,bob-5);crystal(0,-3,15,38);crystal(-20,-8,5,15);crystal(20,-8,5,15);r(-4,-23,8,5,dark);eye(-3,-22,6)}
else if(boss){g.scale(1.35,1.35);
 if(kind==='titan'){for(const [x,y,w,h] of [[-14,-16,12,16],[3,-16,12,16],[-20,-44,40,31],[-30,-39,13,24],[17,-39,13,24],[-13,-59,26,19]])stone(x,y,w,h);flame(0,-42,10,18);eye(-8,-49,5);eye(3,-49,5)}
 else if(kind==='mother'){p([[-26,-2],[-16,-37],[-10,-45],[10,-45],[16,-37],[26,-2]],dark);flame(0,-2,23,53);stone(-10,-60,20,20);eye(-6,-49);eye(2,-49);flame(-26,-13,7,30);flame(26,-13,7,30)}
 else if(kind==='king'){humanoid();p([[-12,-46],[-15,-61],[-5,-55],[0,-65],[5,-55],[15,-61],[12,-46]],light);r(-14,-49,28,4,glow);p([[15,-6],[15,-55],[21,-67],[25,-55],[22,-6]],dark);p([[17,-17],[18,-55],[21,-63],[23,-55],[20,-17]],glow)}
 else if(kind==='watcher'){g.translate(0,bob);crystal(0,-4,22,61);oval(0,-33,14,10,dark);oval(0,-33,10,6,light);oval(0,-33,4,5,glow);for(let i=0;i<5;i++){const a=i*6.283/5+clock*.4;crystal(Math.cos(a)*33,-21+Math.sin(a)*10,5,14)}}
 else if(kind==='devourer'){p([[-29,-8],[-24,-30],[-14,-48],[0,-57],[14,-48],[24,-30],[29,-8],[13,0],[-13,0]],dark);p([[-25,-9],[-21,-30],[-12,-44],[12,-44],[21,-30],[25,-9]],base);oval(0,-25,17,15,dark);for(let i=-12;i<=12;i+=6){p([[i-2,-38],[i+3,-38],[i,-31]],glow);p([[i-2,-12],[i+3,-12],[i,-19]],light)}eye(-13,-43);eye(9,-43)}
 else{p([[-26,0],[-18,-35],[-13,-49],[0,-66],[13,-49],[18,-35],[26,0],[10,-8],[0,2],[-10,-8]],dark);p([[-20,-5],[-13,-36],[0,-60],[13,-36],[20,-5],[0,-19]],mid);r(-11,-43,22,15,dark);eye(-7,-37,4);eye(3,-37,4);crystal(0,-12,8,18);g.strokeStyle=glow;g.globalAlpha=.45+.15*pulse;g.beginPath();g.arc(0,-40,34,Math.PI,Math.PI*2);g.stroke()}
}
g.restore();g.save();g.translate(Math.round(e.x),Math.round(e.y));if(!boss&&!e.dummy){const h=kind==='cinder'?63:kind==='shade'?61:kind==='hollow'?56:51;if(e.hp<e.max||e.flash>0||e.cast){r(-16,-h,32,4,'#16171c');r(-15,-h+1,30*Math.max(0,e.hp/e.max),2,e.elite?'#e1ba76':'#da8875')}if(e.cast){r(-1,-h-9,2,5,'#ffb56e');r(-1,-h-2,2,2,'#ffb56e')}}if(e.burnUntil>clock)r(-e.r,-5,3,3,'#ff8b45');if(e.poisonUntil>clock)r(e.r-2,-5,3,3,'#9bdb71');g.restore();return true}
root.VBArt={drawEnemy,bossKinds};
})(globalThis);
