(function(root){
'use strict';
const sentinel={
 name:'La Sentinelle Colon Beau oubliée',room:'Chambre de l’Oubliée',reward:30,
 blessing:"Bénédiction de l'Oubliée",
 description:"La Sentinelle t'a transmis les secrets des trésors oubliés. Tes chances de butin sont doublées jusqu'à la fin de ton expédition.",
 mark:{x:180,y:200},exit:{x:180,y:129},
 blocks:[{x:48,y:167,w:24,h:17},{x:288,y:167,w:24,h:17},{x:59,y:291,w:28,h:14},{x:273,y:291,w:28,h:14}],
};
const lou={
 paliers:[5,8,10,15,20,25,30,35,40,45,50,55,60],
 greeting:["Ah, c'est encore toi.","T'as ramené ton chat au moins ?","Bon, tu veux aller où ? Je connais des raccourcis dans ce foutu donjon."],
 poor:"Bah non. J't'ai dit que j'étais pas une pigeonne. Reviens quand t'auras de quoi payer.",
 bought:"Voilà. Essaie de pas crever dans les trente premières secondes, ce serait dommage.",
 twins:["Ces deux-là ? Même pour organiser un combat à trois, ils arrivent à oublier quelqu'un.","Noan pense qu'à bouffer et Joé pense qu'à son argent. Tu m'étonnes qu'ils se soient fait démonter."],
 visit:["T'avais vraiment rien de mieux à faire ?","Bon… tu peux rester cinq minutes. Mais me parle pas trop."],
 know:["Quand tu passes assez de temps ici, tu finis par savoir quelles pierres sonnent creux.","J'ai fait le tour pendant que Joé comptait ses pièces. C'est pour ça que c'est moi qui vends les raccourcis."],
 comments:['Ça colle aux bottes. Fais avec.','Les morts causent déjà moins que Joé et Noan.','Si tu sens le brûlé, bouge.','Fais pas le malin. Même les murs sont bizarres ici.'],
};
const price=start=>Number.isSafeInteger(start)&&lou.paliers.includes(start-1)?start-1:null;
function shortcutAllowed(save,start){
 const stop=price(start),x=save.expansion;
 return stop!==null&&save.rescues?.lou?.done===true&&x.cleared>=stop&&lou.paliers.every(n=>n>stop||!root.VBBlops.bossFloor(n)||x.bosses.includes(n));
}
function migrateLou(save){
 if(save.louStoryVersion===1)return;
 const x=save.expansion;
 // Old shortcuts recorded completed mandatory checkpoints in `cleared`.
 for(const n of lou.paliers)if(n<=x.cleared&&root.VBBlops.bossFloor(n)&&!x.bosses.includes(n))x.bosses.push(n);
 const milestone=root.VBTwins.FLOOR;
 if(!save.rescues.lou&&(x.bosses.includes(milestone)||x.lifetimeCleared>=milestone||x.codex.jole?.kills>0&&x.codex.noan?.kills>0))save.rescues.lou={done:true};
 save.louStoryVersion=1;
}
const img=typeof root.Image==='function'?Object.assign(new root.Image(),{src:'sentinel/colon-beau.webp'}):null;
const ready=()=>img?.complete&&img.naturalWidth===1024&&img.naturalHeight===128;
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
function drawSentinel(g,e,t){
 if(!ready())return false;
 const face=e.sentinelFace||0,pulse=e.cast?Math.sin((1-e.cast.time/e.cast.max)*Math.PI):0;
 const lift=reduced()||e.dormant?0:Math.round(Math.sin(t*(e.sentinelMoving?12:5))*(e.sentinelMoving?2:1));
 g.save();g.imageSmoothingEnabled=false;
 g.fillStyle='#141823bf';g.beginPath();g.ellipse(e.x,e.y-1,24,7,0,0,Math.PI*2);g.fill();
 if(pulse>0){g.strokeStyle='#c1eaff';g.lineWidth=1;g.beginPath();g.ellipse(e.x,e.y,25+8*pulse,7+2*pulse,0,0,Math.PI*2);g.stroke()}
 if(e.flash>0)g.globalAlpha=.77;
 g.drawImage(img,face*128,0,128,128,Math.round(e.x)-64,Math.round(e.y)-106-lift,128,128);
 g.restore();return true;
}
function sentinelFacing(e,dx,dy){
 e.sentinelMoving=Math.hypot(dx,dy)>.025;
 if(e.sentinelMoving)e.sentinelFace=(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;
}
function polygon(g,points,color){
 g.fillStyle=color;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
}
function crystal(g,x,y,h){
 polygon(g,[[x-h*.28,y],[x-h*.23,y-h*.73],[x+h*.08,y-h],[x+h*.31,y-h*.65],[x+h*.28,y]],'#254b70');
 polygon(g,[[x-h*.17,y-2],[x-h*.16,y-h*.69],[x+h*.08,y-h],[x+h*.1,y-h*.55],[x+h*.06,y-3]],'#5bc8ed');
 polygon(g,[[x+h*.07,y-h*.91],[x+h*.24,y-h*.64],[x+h*.15,y-4],[x+h*.07,y-4]],'#3a83b9');
 g.fillStyle='#b8f1ff';g.fillRect(Math.round(x+h*.03),Math.round(y-h*.83),2,Math.round(h*.23));
}
function drawRuins(g,t,state){
 const motion=reduced()?0:t,r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
 r(0,0,360,500,'#111627');r(22,108,316,292,'#293047');
 for(let y=107;y<400;y+=15)for(let x=22;x<338;x+=20){
  const hash=((x*9587)^(y*5839))>>>0;
  r(x,y,19,14,['#30384e','#34394f','#2b354b','#353d53'][hash%4]);
  if(hash%9===0){r(x+6,y+5,7,1,'#515770');r(x+12,y+6,1,3,'#212b43')}
 }
 for(const x of [22,62,102,142,182,222,262,302]){
  r(x,84,38,33,'#202940');r(x+2,86,35,3,'#404a63');r(x+34,99,3,14,'#171e35');
  r(x,398,38,12,'#1c243a');
 }
 for(const side of [0,1]){
  const left=side?315:22;
  r(left,108,23,292,'#252d42');r(left+4,111,15,285,'#323d54');
  for(let y=116;y<393;y+=23){r(left+4,y,15,2,'#19253a');r(left+8,y+3,7,1,'#46516a')}
  const x=side?283:77;
  for(let i=0;i<15;i++){
   const y=95+i*5,dx=(side?1:-1)*Math.round(i*i*.07);
   r(x+dx,y,6,5,'#1a2030');r(x+dx+1,y+1,4,2,i%2?'#576075':'#71768c');
  }
 }
 for(const [x,y] of [[60,172],[297,172],[73,296],[287,296]]){
  r(x-17,y,34,8,'#20293e');r(x-13,y-5,26,6,'#424d64');
  crystal(g,x-4,y,24);crystal(g,x+10,y-1,17);crystal(g,x-14,y,12);
 }
 g.save();g.strokeStyle='#366b96';g.lineWidth=2;g.setLineDash([6,3]);g.beginPath();g.ellipse(180,206,65,35,0,0,Math.PI*2);g.stroke();g.restore();
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,x=180+Math.cos(angle)*62,y=206+Math.sin(angle)*34;
  r(x-3,y-2,6,1,'#6093ac');r(x,y-4,1,7,'#6093ac');
 }
 r(161,99,38,27,'#0e192c');r(162,100,36,3,'#607594');r(170,121,20,8,'#2a4460');
 if(state!=='fighting'){
  r(176,125,8,2,'#91c7e4');g.textAlign='center';g.fillStyle='#bdedf9';g.font='bold 10px Georgia';g.fillText('Poursuivre',180,96);
  if(state==='waiting'){g.fillStyle='#92c6df';g.fillText('Défi · +30 essences et butin ×2',180,264)}
 }
 for(let i=0;i<24;i++){
  const x=55+(i*83)%254,y=112+((i*71-motion*(5+(i%3)*3))%270+270)%270;
  r(x+Math.sin(motion+i)*4,y,i%4===0?2:1,i%4===0?2:1,i%3?'#3d7599':'#8accf2');
 }
}
root.VBEncounters={sentinel,lou,price,shortcutAllowed,migrateLou,drawSentinel,sentinelFacing,drawRuins};
})(globalThis);
