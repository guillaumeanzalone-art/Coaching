/* Jumeaux de la Crypte — réglages et attaques, sans moteur distinct. */
(function(root){
'use strict';
const FLOOR=20;
const CONFIG={jole:{name:'Jolé',hp:100,damage:8,speed:30,r:16,first:1.15,prepare:.65,cooldown:2.1,projectileSpeed:155},noan:{name:'Noan',hp:100,damage:12,speed:26,r:16,first:2.3,prepare:.85,cooldown:2.5,radius:29}};
const GRID={boss:{w:72,h:72,baseline:66},projectile:{w:18,h:18}};
const isTwin=e=>Object.hasOwn(CONFIG,e?.twin);
function create(kind,id,x,y){const d=CONFIG[kind];return {id,type:'boss',twin:kind,x,y,r:d.r,hp:d.hp,max:d.hp,speed:d.speed,damage:d.damage,cd:d.first,slow:0,cast:null,phase:0,flash:0,release:0,rageFlash:0,enraged:false}}
function resolveRage(enemies){const twins=enemies.filter(isTwin),living=twins.filter(e=>e.hp>0);
 if(!twins.some(e=>e.hp<=0)||living.length!==1||living[0].enraged)return null;
 const e=living[0],d=CONFIG[e.twin];e.enraged=true;e.damage=d.damage*2;e.speed=d.speed*1.35;e.rageFlash=.38;return e
}
function prepare(e,target,free){const d=CONFIG[e.twin],common={time:d.prepare,max:d.prepare,damage:e.damage,enraged:e.enraged};
 if(e.twin==='noan')return {...common,kind:'twin-burger',x:target.x,y:target.y,radius:d.radius};
 const angle=Math.atan2(target.y-e.y,target.x-e.x),lines=[-.28,0,.28].map(offset=>{const a=angle+offset,dx=Math.cos(a),dy=Math.sin(a);let x=e.x,y=e.y;for(let i=0;i<160;i++){if(!free(x+dx*3,y+dy*3,2))break;x+=dx*3;y+=dy*3}return {x:e.x,y:e.y,tx:x,ty:y,dx,dy,width:5}});
 return {...common,kind:'twin-fan',x:e.x,y:e.y,lines}
}
function planes(c){return c.lines.map(l=>({x:l.x,y:l.y,vx:l.dx*CONFIG.jole.projectileSpeed,vy:l.dy*CONFIG.jole.projectileSpeed,d:c.damage,ttl:3,enemy:true,r:5,twinProjectile:'plane',enraged:c.enraged}))}
function pose(e){return {row:e.enraged?1:0,col:e.cast?1:e.release>0?2:0}}
root.VBTwins={FLOOR,CONFIG,GRID,isTwin,create,resolveRage,prepare,planes,pose};
})(globalThis);
