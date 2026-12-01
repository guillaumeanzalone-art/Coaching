/* Jonathan — boss encounter on top of the existing combat simulation. */
(function(root){
'use strict';
const CONFIG={floor:30,hp:720,speed:22,radius:29,palmDamage:22,stompDamage:26,palmTime:.95,stompTime:1.15,palmRange:105,palmHalfAngle:.66,stompRadius:62,cooldown:1.9,normalChance:.20,miniChance:.02,summonCooldown:2,warning:.5,normalCap:4,miniCap:1,miniId:'violet'};
const COLORS=['vert','rose','rouge','orange','ambre','cyan','bleu','violet'];
const DIALOGUES=["Malo m'a tué et me voilà mort, mon frère blanc à moi, grâce à la magie noire je suis devenu blanc, qui suis-je ?","Aller au Bombay c'est GWER? Je vais tout recracher et devorer vos pieds"];
function create(id,x,y,coop=false){const hp=Math.round(CONFIG.hp*(coop?1.35:1));return {id,type:'boss',jonathan:true,x,y,r:CONFIG.radius,hp,max:hp,speed:CONFIG.speed,damage:CONFIG.palmDamage,cd:1.3,slow:0,cast:null,phase:0,flash:0,release:0,stage:1,transitioned:false,active:false,bag:[],pending:null,lastSummon:null}}
function shuffle(rng){const bag=[...COLORS];for(let i=bag.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}return bag}
function phaseAfterHit(e){if(e.hp>0&&e.hp<=e.max/2&&!e.transitioned){e.transitioned=true;e.stage=2;e.active=false;e.cast=null;e.release=0;e.cd=1.3;return true}return false}
function roll(e,now,enemies,findSpot,rng=Math.random,miniExists=true,direct=true){
 if(!direct||!e.active||e.stage!==2||e.hp<=0||e.pending||e.lastSummon!==null&&now-e.lastSummon<CONFIG.summonCooldown)return null;
 const n=rng(),kind=n<CONFIG.normalChance?'normal':n<CONFIG.normalChance+CONFIG.miniChance?'mini':null;
 if(!kind)return null;
 const alive=enemies.filter(a=>a.hp>0&&a.jonathanSummon===kind).length;
 if(alive>=(kind==='normal'?CONFIG.normalCap:CONFIG.miniCap)||kind==='mini'&&!miniExists)return null;
 const spot=findSpot(kind);if(!spot)return null;
 if(kind==='normal'&&!e.bag.length)e.bag=shuffle(rng);
 const color=kind==='normal'?e.bag[0]:CONFIG.miniId;
 e.pending={kind:'jonathan-summon',summon:kind,color,x:spot.x,y:spot.y,radius:kind==='mini'?23:17,time:CONFIG.warning,max:CONFIG.warning};return e.pending
}
function complete(e,now,spawn){const q=e.pending;if(!q)return false;e.pending=null;if(e.hp<=0||!spawn(q))return false;if(q.summon==='normal')e.bag.shift();e.lastSummon=now;return true}
function cast(e,target){e.phase++;const palm=e.phase%2===1,time=palm?CONFIG.palmTime:CONFIG.stompTime;return {kind:palm?'jonathan-cone':'circle',x:e.x,y:e.y,angle:Math.atan2(target.y-e.y,target.x-e.x),half:CONFIG.palmHalfAngle,radius:palm?CONFIG.palmRange:CONFIG.stompRadius,time,max:time,damage:palm?CONFIG.palmDamage:CONFIG.stompDamage}}
function hits(a,c){const dx=a.x-c.x,dy=a.y-c.y,dist=Math.hypot(dx,dy);if(dist>c.radius+a.r)return false;if(c.kind!=='jonathan-cone'||dist<=a.r)return true;const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-c.angle),Math.cos(Math.atan2(dy,dx)-c.angle));return Math.abs(delta)<=c.half+Math.asin(Math.min(1,a.r/dist))}
function pose(e){return {row:e.stage===2?1:0,col:e.pending?2:e.cast?.kind==='circle'?2:e.cast||e.release>0?1:0}}
root.VBJonathan={CONFIG,COLORS,DIALOGUES,create,phaseAfterHit,roll,complete,cast,hits,pose};
})(globalThis);
