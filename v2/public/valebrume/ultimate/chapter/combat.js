(function(root){
'use strict';
const roster=root.VBChapterRoster,pve=root.VBChapterPve;
const PI=Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const bearing=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const at=(origin,dir,length)=>({x:origin.x+Math.cos(dir)*length,y:origin.y+Math.sin(dir)*length});
const attack=(label,clip,event,frame,wait,rest,params={})=>({label,clip,event,frame,wait,rest,...params});
const moves={
 magmablob:[attack('Saut de magma','hop','leap',7,.66,.72,{reach:95,radius:29,scale:.82})],
 imp:[attack('Boule de feu','cast','shot',6,.73,.85,{reach:190}),attack('Repli','evade','evade',3,.29,.85,{reach:39})],
 salamander:[attack('Ruée reptilienne','rush','dash',3,.69,.90,{length:101,velocity:265,reach:127}),attack('Souffle de feu','breath','cone',5,.78,1.04,{length:90,arc:.55,reach:95,burn:true})],
 soul:[attack('Volée calcinée','volley','shot',4,.76,.9,{reach:200,count:3,interval:.12}),attack('Disparition','blink','blink',7,.64,.55,{reach:300})],
 obsidian:[attack('Taille et frappe verticale','combo','double',3,.68,1.23,{length:62,radius:28,arc:.92,reach:66}),attack('Garde d’obsidienne','guard','guard',6,.70,.90,{reach:57}),attack('Estoc','thrust','cone',5,.84,1.13,{length:75,arc:.29,reach:85})],
 basalt:[attack('Écrasement de basalte','idle','pulse',6,1.24,1.58,{radius:55,reach:65,scale:1.16}),attack('Projection de roche','idle','shot',6,1.10,1.4,{reach:171,velocity:125,fx:'rock'})],
 lion:[attack('Bond du Zénith','move','leap',5,.77,1.08,{radius:38,reach:145}),attack('Rugissement solaire','idle','pulse',6,.94,1.20,{radius:63,reach:69}),attack('Rayon du Zénith','idle','beam',6,1.06,1.25,{length:177,width:13,reach:180})],
 jonathan:[attack('Charge du Gwerotaur','windup','dash',8,1.05,1.05,{length:286,velocity:330,follow:'charge',stagger:true,reach:350}),attack('Double coup de cornes','horns','double',4,.87,1.38,{length:72,radius:34,arc:.99,reach:96}),attack('Piétinement sismique','stomp','pulse',5,.92,1.5,{radius:87,reach:124}),attack('Rugissement maudit','roar','pulse',8,1.12,1.35,{radius:118,reach:142,damageType:'darkResist',slow:true,scale:.83}),attack('Bond écrasant','smash','leap',8,1.13,1.71,{reach:240,radius:69})],
 ...pve.moves,
 celia:[attack('Discours du néant','base','well',5,1.10,1.36,{radius:46,reach:350,ticks:2,damageType:'darkResist',line:'Le problème, c’est que le problème n’est pas le problème !'}),attack('Rébellion','base','well',5,.93,1.28,{radius:43,reach:350,ticks:3,damageType:'darkResist',line:'Je suis contre le fait d’être contre !'}),attack('Machine Gun Mode','base','shot',4,.86,1.18,{reach:350,count:5,interval:.17,velocity:175,damageType:'darkResist',scale:.72}),attack('Insurrection','base','insurrection',4,1.14,1.82,{radius:42,reach:350,ticks:2,damageType:'darkResist',scale:.76})],
 flop:[attack('Caisse projetée','coin','shot',5,.78,1.03,{reach:230,velocity:158,fx:'crate',radius:8,damageType:'physicalResist'}),attack('Pluie de caisses','coin','chain',5,1.05,1.32,{radius:35,reach:275,ticks:3,fx:'crate',damageType:'physicalResist'}),attack('Rush de l’inventaire','coin','dash',4,.76,1.16,{length:170,velocity:300,reach:230,damageType:'physicalResist'})],
 louis:[attack('En fait, je vais par là','base','dash',5,.92,1.14,{length:189,velocity:264,reach:250}),attack('Non, par ici','base','double',4,.88,1.25,{length:82,radius:35,arc:.95,reach:100}),attack('Tu crois que c’est ça ?','base','chain',4,.97,1.45,{radius:38,reach:350,ticks:3,damageType:'darkResist'})],
 jester:[attack('Le Roi des Neiges','laugh','shot',5,.86,1.13,{reach:310,count:3,damageType:'darkResist'}),attack('Jonglage royal','laugh','chain',5,1.14,1.4,{radius:45,reach:350,ticks:3}),attack('Couronne glaciale','laugh','pulse',5,1.1,1.43,{radius:99,reach:145,damageType:'darkResist',slow:true})],
};
const special=pve.special;
moves.jonathan.push(attack('Charge feinte','windup','evade',5,.69,.36,{reach:260}));
moves.celia.push(attack('Éclipse du Vide','base','annulus',4,1.16,1.08,{radius:100,inner:46,reach:132,damageType:'darkResist',heavy:true}));
for(const move of moves.celia){move.clip='void-cast';move.frame=5;}
moves.flop.push(attack('Caisse piégée','coin','leap',5,1.06,1.14,{radius:43,reach:180,damageType:'physicalResist',heavy:true}));
moves.louis.push(attack('Contre-pied','base','evade',4,.67,.24,{reach:230}));
moves.jester.push(attack('Caprice du Roi des Neiges','laugh','annulus',5,1.20,1.15,{radius:116,inner:54,reach:171,damageType:'darkResist',slow:true,heavy:true}));
const translations={
 jonathan:['Anzalone : Jonathan ? Camille m’avait parlé de tes massages de pieds.','Jonathan : RRRRRAAH !'],
 portier:['Anzalone : Portier ? Mais qu’est-ce que tu fous là ?','Portier : Attends, regarde ce que j’arrive à faire !'],
 yannick:['Yannick : On est vraiment obligés de se battre ?'],
 celia:['Célia : Si on avance en reculant, finalement on avance quand même !'],
 flop:['Flop : Tout sur la dernière caisse. Tu vas voir, je maîtrise !'],
 nameless:['Le Sans-Nom : SIX-SEVEN !','Anzalone : Mais t’es qui, toi ?','Le Sans-Nom : Bah je suis un de tes athlètes !','Anzalone : Absolument pas.'],
 louis:['Louis : Tu crois que c’est ça, mais en fait c’est pas ça. Tu penses que le Roi Démon c’est ça, mais en fait…','Anzalone : En fait, je m’en fous que tu me donnes les réponses, j’ai envie de te péter la gueule, point.'],
 jester:['Maxence : Vous tremblez devant le véritable Roi Démon !','Anzalone : C’est la couronne du Roi Blop…'],
 serena:['Serena : Approche. Je veux voir ce que tu sais faire.'],
};
const introFor=id=>id==='portier'?3.55:id==='nameless'?4.8:id==='louis'?4.5:translations[id]?2.6:0;
const cooldown=(t,u)=>Math.max(0,(t||0)-u);
function make(data,id,x,y,now,{summoned=false,owner=null}={}){
 const boss=Object.prototype.hasOwnProperty.call(data,'id'),kind=boss?data.id:Object.keys(roster.lava).find(k=>roster.lava[k]===data);
 return {id,x,y,chapterKind:kind,statueId:boss?kind:null,type:boss?'boss':'wolf',name:data.name,r:data.r,
  max:data.hp,hp:data.hp,damage:data.damage,speed:data.speed,theme:data.theme,artScale:data.scale,summoned,chapterOwner:owner,
  cd:.8+(id%5)*.11,slow:0,flash:0,chapter:{dir:PI/2,turn:0,born:now,intro:introFor(kind),transitioned:false}};
}
function asset(e){return e.chapterKind==='yannick'&&e.chapter.solar?'solar':e.chapterKind;}
function deathDuration(e){
 if(e.chapterKind==='yannick')return 2.45;
 if(e.chapterKind==='nameless')return 1.65;
 if(e.chapterKind==='portier')return 2.25;
 if(e.chapterKind==='flop'||e.chapterKind==='jester')return 4.1;
 if(e.chapterKind==='jonathan')return 1.58;
 return e.chapterKind==='magmablob'?1.0:.87;
}
function dead(e,t){
 if(e.chapter.deadAt!=null)return;
 delete e.chapter.action;delete e.chapter.dash;delete e.chapter.guardUntil;delete e.chapter.wells;delete e.chapter.chain;
 e.chapter.deadAt=t;e.chapter.deadEnd=t+deathDuration(e);
}
function kept(e,t){return e.chapter?.deadEnd>t;}
function protectedActor(e,t){const s=e.chapter;return !!s&&(t<s.born+s.intro||t<(s.changeUntil||0));}
function incoming(e,attacker,raw,t){
 const s=e.chapter;if(!s)return raw;
 if(s.vulnerableUntil>t)raw*=1.24;
 if(e.chapterKind==='yannick'&&!s.transitioned)return Math.min(raw,Math.max(0,e.hp-Math.ceil(e.max*.5)));
 if(s.guardUntil>t&&Math.abs(bearing(angle(e,attacker),s.dir))<.8)return Math.max(1,raw*.32);
 return raw;
}
function hurt(e,now){
 const s=e.chapter;
 if(e.chapterKind==='yannick'&&!s.transitioned&&e.hp<=Math.ceil(e.max*.5)){
  s.transitioned=true;s.changeAt=now;s.changeUntil=now+2.25;
  delete s.action;delete s.dash;delete s.chain;delete s.openingUntil;delete s.vulnerableUntil;
 }
 if(e.hp>0&&!s.action&&!s.dash)s.hitAt=now;
}
function point(a,e,focus,length=Infinity){
 const delta=Math.min(length,dist(e,focus));
 for(let d=delta;d>9;d-=8){
  const pos=at(e,angle(e,focus),d);
  if(a.free(pos.x,pos.y,e.r)&&a.line(e,pos))return pos;
 }
 return {x:e.x,y:e.y};
}
function dashEnd(a,e,dir,length){
 let last={x:e.x,y:e.y};
 for(let n=4;n<=length;n+=4){
  const v=at(e,dir,n);if(!a.free(v.x,v.y,e.r))return {pos:last,wall:true};
  last=v;
 }
 return {pos:last,wall:false};
}
function start(e,m,focus,a,now){
 const s=e.chapter,dir=angle(e,focus),origin={x:e.x,y:e.y};
 s.dir=m.back?dir+PI:dir;
 const aim=m.back?dir:s.dir;
 const q={...m,at:now,ends:now+m.wait,aim,dir,origin,castRadius:m.radius||0,idx:0};
 if(m.event==='dash')Object.assign(q,dashEnd(a,e,aim,m.length));
 if(m.event==='leap'||m.event==='double')q.pos=point(a,e,focus,m.reach);
 if(m.event==='beam'||m.event==='shot')q.pos=dashEnd(a,e,aim,m.length||m.reach).pos;
 if(m.event==='shot'&&m.count>1)q.lanes=Array.from({length:m.count},(_,i)=>dashEnd(a,e,shotAngle(e,q,i),m.reach).pos);
 if(m.event==='evade')q.pos=dashEnd(a,e,aim+(s.turn%2?1:-1)*PI*.62,46).pos;
 if(m.event==='blink'){
  const positions=[aim+.9,aim-.9,aim+PI,aim+.45].map(d=>at(focus,d,87));
  q.pos=positions.find(p=>a.free(p.x,p.y,e.r)&&a.targets().every(v=>dist(v,p)>45))||origin;
 }
 if(['chain','well','insurrection'].includes(m.event)){
  const axis=angle(e,focus);
  q.zones=[{x:focus.x,y:focus.y},at(focus,axis+1.25,77),at(focus,axis-1.25,89),at(e,axis,44)]
   .slice(0,m.ticks||3).map((p,i)=>({...point(a,e,p,255),radius:m.radius,index:i}));
  q.zones=q.zones.filter((p,i,all)=>all.findIndex(v=>dist(v,p)<26)===i);
  if(m===special)q.zones.push({x:e.x,y:e.y,radius:45,index:q.zones.length});
  if(m.label==='Réaction en chaîne')q.drift=point(a,e,at(e,dir+PI/2,64));
 }
 s.action=q;e.moving=false;
 return q;
}
function shotAngle(e,q,index){
 const spread=q.count>1?(index-(q.count-1)/2)*(e.chapterKind==='celia'?.13:.19):0;
 return q.aim+spread;
}
function shot(e,q,a,index=0){
 const dir=shotAngle(e,q,index),velocity=q.velocity||157,pos=at(e,dir,e.r+3);
 a.shot(e,pos,dir,velocity,q.radius||6,q.damageType||'fireResist',q.scale||1,q.fx);
}
function shapeHit(e,q,a,kind,center,radius,arc){
 const r=radius||q.radius||q.length;
 for(const p of a.targets()){
  if(!a.line(kind==='beam'?q.origin:center,p))continue;
  const relative=Math.abs(bearing(angle(center,p),q.aim));
  const distance=dist(center,p);
  const inside=kind==='beam'?lineDistance(p,q.origin,q.pos)<q.width+p.r:
   distance<=r+p.r&&(kind!=='cone'||relative<=arc||distance<p.r+2)
    &&(kind!=='annulus'||distance+p.r>=q.inner);
  if(inside)a.damage(p,e.damage*(q.scale||1),q.damageType||'fireResist',q);
 }
}
function lineDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,k=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(p.x-a.x-dx*k,p.y-a.y-dy*k);
}
function fireAction(e,q,a,now,index){
 const s=e.chapter,origin=q.origin;
 switch(q.event){
  case 'shot':shot(e,q,a,index);break;
  case 'pulse':case 'cone':case 'beam':case 'annulus':{
   shapeHit(e,q,a,q.event,origin,q.radius||q.length,q.arc);
   if(q.event==='annulus')a.impact?.(origin,q.radius,true,e.theme);
   else{
    const center=q.event==='cone'?at(origin,q.aim,(q.length||55)*.46):origin;
    a.effect(q.event==='cone'?'cone':'blast',center,Math.min(132,q.radius||q.length||60),q.aim);
    if(q.pve)a.impact?.(center,Math.min(96,(q.radius||q.length||60)*.65),!!q.heavy,e.theme);
   }
   break;
  }
  case 'leap':
   a.move(e,q.pos.x-e.x,q.pos.y-e.y);
   shapeHit(e,q,a,'pulse',e,q.radius);
   a.effect('blast',e,q.radius*1.5);
   if(q.pve)a.impact?.(e,q.radius,true,e.theme);
   break;
  case 'double':
   if(index===0){
    shapeHit(e,q,a,'cone',origin,q.length,q.arc);
    if(q.pve)a.impact?.(at(origin,q.aim,q.length*.45),q.length*.45,false,e.theme);
   }else{
    shapeHit(e,q,a,'pulse',q.pos,q.radius);a.effect('blast',q.pos,q.radius*1.6);
    if(q.pve)a.impact?.(q.pos,q.radius,true,e.theme);
   }
   break;
  case 'dash':{
   const distance=dist(e,q.pos);
   s.dash={...q,start:now,until:now+distance/q.velocity,hits:[],nextFx:now};
   if(q.trail)a.effect('blast',e,68);
   if(q.pve)a.impact?.(e,37,false,e.theme);
   break;
  }
  case 'chain':case 'well':case 'insurrection':{
   const zone=q.zones[index];if(!zone)break;
   shapeHit(e,q,a,'pulse',zone,zone.radius);
   a.effect(q.event==='chain'?(q.fx||'blast'):'gas',zone,zone.radius*1.65);
   if(q.pve)a.impact?.(zone,zone.radius,true,e.theme);
   if(q.event!=='chain')(s.wells||(s.wells=[])).push({...zone,until:now+2.2});
   if(q.event==='insurrection')shot(e,{...q,aim:q.aim+(index-.5)*.42,velocity:183},a);
   break;
  }
  case 'summon':a.effect('smoke',e,81);a.summon(e,3);break;
  case 'evade':{
   const pos=q.pos||dashEnd(a,e,q.aim+PI,43).pos;
   a.effect('trail',e,34,q.aim);a.move(e,pos.x-e.x,pos.y-e.y);break;
  }
  case 'blink':a.effect('smoke',e,53);e.x=q.pos.x;e.y=q.pos.y;if(!q.pve)s.turn=0;s.afterBlink=true;a.effect('smoke',e,46);break;
  case 'guard':s.guardUntil=now+q.rest;break;
 }
}
function deadTick(e,a,now){
 const s=e.chapter;
 if(e.chapterKind==='magmablob'&&!e.summoned&&!s.finalBlast&&now>=s.deadAt+.63){
  s.finalBlast=true;
  const q={scale:.70};
  shapeHit(e,q,a,'pulse',e,32);
  a.effect('blast',e,53);
 }
 if(e.chapterKind==='nameless'&&!s.wallHit){
  if(s.deathDir==null)s.deathDir=angle(a.targets()[0]||at(e,0,10),e);
  const old={x:e.x,y:e.y},d=at(e,s.deathDir,13);
  a.move(e,d.x-e.x,d.y-e.y);
  if(dist(e,old)<2||now>=s.deadAt+.51){s.wallHit=true;a.effect('smoke',e,27);}
 }
 if(e.chapterKind==='portier'&&!s.lastPuff&&now>=s.deadAt+.85){s.lastPuff=true;a.effect('smoke',at(e,s.dir+PI,13),22);}
 if(e.chapterKind==='yannick'&&now>=s.deadAt+1.23&&now>=(s.ashesAt||0)){
  s.ashesAt=now+.25;a.effect('smoke',{x:e.x,y:e.y-14},50+Math.floor((now-s.deadAt)*8));
 }
}
function expose(e,now,time){
 const s=e.chapter;
 s.openingUntil=now+time;s.vulnerableUntil=s.openingUntil;e.cd=0;e.moving=false;
}
function completePattern(e,q,now,a){
 const rule=pve.rules[asset(e)],s=e.chapter;
 if(s.chain?.length){
  e.cd=pve.cadence(e).gap;
  return;
 }
 if(e.chapterKind==='celia'&&s.turn%3===0){
  delete s.wells;a.clearProjectiles(e);s.exposedUntil=now+4;s.vulnerableUntil=s.exposedUntil;
  return;
 }
 a.clearProjectiles?.(e,true);
 expose(e,now,q.label===special.label?q.rest:rule.recovery[s.phase||0]);
}
function chapterPattern(e,focus,a,now,rule,range){
 const s=e.chapter,set=moves[asset(e)],phase=pve.phase(rule,e.hp/e.max);
 if(phase>(s.phase||0)){
  s.phase=phase;s.phaseAt=now;s.chain=[];s.phaseGapUntil=now+.54;e.moving=false;
  if(a.phase)a.phase(e,phase);
  a.effect('smoke',e,49);a.impact?.(e,64,true,e.theme);
 }
 if(s.phaseGapUntil>now||s.openingUntil>now)return;
 if(e.cd>0||a.threatActive?.())return;
 if(e.chapterKind==='portier'&&phase===3&&!s.usedSpecial){
  s.usedSpecial=true;s.chain=[];
  start(e,special,focus,a,now).pve=true;
  return;
 }
 const follow=!!s.chain?.length,rotation=rule.rotations[phase];
 let id=follow?s.chain[0]:rotation[s.turn%rotation.length];
 if(!follow&&s.turn>2&&s.turn%3!==2){
  const pressure=rule.pressure;
  const response=focus.still>.70?pressure.still:range>157?pressure.far:range<59?pressure.near:null;
  if(response!=null&&response!==s.lastMove&&range<=set[response].reach)id=response;
 }
 const canUse=move=>range<=move.reach&&(!['shot','beam','cone'].includes(move.event)||a.line(e,focus));
 if(!canUse(set[id])){
  if(follow&&(s.followUntil||0)<=0)s.followUntil=now+.29;
  if(follow&&s.followUntil>now)return;
  const alternate=rotation.find(k=>k!==s.lastMove&&canUse(set[k]));
  if(alternate==null)return;
  id=alternate;
 }
 delete s.followUntil;
 const next=set[id],rhythm=pve.cadence(e);
 if(follow)s.chain.shift();
 else {s.turn++;s.chain=[...(rule.chains[phase][id]||[])].slice(0,rhythm.count-1);}
 s.lastMove=id;
 const delay=((s.turn+id*3+phase)%5===0?.19:(s.turn+id)%4===0?.10:0);
 const q=start(e,next,focus,a,now);
 q.wait=Math.max(.56,next.wait*rhythm.warning+delay);q.ends=q.at+q.wait;q.pve=true;
}
function think(e,dt,a){
 const now=a.clock(),s=e.chapter;
 if(e.hp<=0){deadTick(e,a,now);return;}
 const targets=a.targets().filter(p=>p.hp>0);
 const focus=targets.reduce((closest,p)=>!closest||dist(e,p)<dist(e,closest)?p:closest,null);
 if(!focus)return;
 e.flash=cooldown(e.flash,dt);e.slow=cooldown(e.slow,dt);
 if(now<s.born+s.intro){
  if(e.chapterKind==='portier'&&!s.introImpact&&now>=s.born+2.43){
   s.introImpact=true;const breach=at(e,s.dir+PI,48);
   a.effect('blast',breach,152,s.dir+PI);a.effect('smoke',breach,91);a.impact?.(breach,82,true,e.theme);a.shake(.22);
  }
  return;
 }
 if(s.wells){
  s.wells=s.wells.filter(w=>w.until>now);
  for(const w of s.wells)for(const p of targets)if(dist(p,w)<w.radius*1.08&&!p.dash&&a.line(w,p)){
   const v=at(p,angle(p,w),Math.min(36*dt,dist(p,w)));a.move(p,v.x-p.x,v.y-p.y);
  }
 }
 if(s.changeUntil){
  if(now<s.changeUntil)return;
  s.solar=true;delete s.changeUntil;e.r=24;e.artScale=.90;s.turn=0;e.cd=.54;s.phase=pve.rank(e);s.phaseAt=now;
  a.effect('blast',e,142);a.impact?.(e,83,true,e.theme);
 }
 if(s.dash){
  const q=s.dash, old={x:e.x,y:e.y},remaining=dist(e,q.pos);
  const next=at(e,angle(e,q.pos),Math.min(q.velocity*dt,remaining));
  a.move(e,next.x-e.x,next.y-e.y);
  for(const p of targets){
   const key=a.targetKey(p);
   if(!q.hits.includes(key)&&lineDistance(p,old,e)<e.r+p.r+3&&a.line(e,p)){
    q.hits.push(key);a.damage(p,e.damage*(q.scale||1),q.damageType||'fireResist',q);
   }
  }
  if(q.trail&&now>=q.nextFx){q.nextFx=now+.10;a.effect('trail',old,30,q.aim);}
  if(now>=q.until||remaining<1||dist(e,old)<.2){
   delete s.dash;
   if(q.wall&&q.stagger){
    s.staggerUntil=now+1.95;s.vulnerableUntil=s.staggerUntil;e.cd=0;delete s.chain;
    a.effect('smoke',e,58);a.shake(.12);if(q.pve)a.impact?.(e,54,true,e.theme);
   }else if(q.pve)completePattern(e,q,now,a);
  }
  return;
 }
 if(s.staggerUntil>now||s.exposedUntil>now)return;
 const q=s.action;
 if(q){
  if(q.drift&&now<q.ends){
   const step=at(e,angle(e,q.drift),Math.min(dist(e,q.drift),e.speed*dt));
   a.move(e,step.x-e.x,step.y-e.y);
  }
  const count=['chain','well','insurrection'].includes(q.event)?q.zones.length:q.event==='double'?2:q.count||1;
  while(q.idx<count&&now+1e-6>=pve.impactTime(q,q.idx)){
   fireAction(e,q,a,now,q.idx);q.idx++;
   if(q.pve)s.impactAt=now;
  }
  if(q.idx>=count){
   if(q===s.action){s.lastClip={clip:q.clip,at:now,frame:q.frame};delete s.action;}
   e.cd=q.rest;
   if(q.pve&&!s.dash)completePattern(e,q,now,a);
  }
  return;
 }
 if(e.chapterKind==='nameless')return;
 e.cd-=dt;
 const kind=asset(e),set=moves[kind]||[],rule=pve.rules[kind],range=dist(e,focus);
 if(rule){
  chapterPattern(e,focus,a,now,rule,range);
  if(s.action||s.phaseGapUntil>now||s.openingUntil>now)return;
 }else{
  let next=set[s.turn%set.length];
  if(e.chapterKind==='imp')next=set[range<38?1:0];
  if(e.chapterKind==='soul'&&s.afterBlink)next=set[0];
  if(e.cd<=0&&next&&range<=next.reach){s.turn++;s.afterBlink=false;start(e,next,focus,a,now);return;}
 }
 const wantsDistance=['imp','soul','celia'].includes(e.chapterKind),min=wantsDistance?67:e.type==='boss'?47:35;
 if(range>min+13||wantsDistance&&range<min-15){
  const dir=angle(e,focus)+(range<min?PI:0),old={x:e.x,y:e.y};
  const pace=rule?pve.tempo(e):1;
  a.pursue(e,Math.cos(dir),Math.sin(dir),e.speed*pace*(e.slow>0?.68:1),dt,range<min?null:focus);
  e.moving=dist(e,old)>.05;
  if(e.moving)s.dir=angle(old,e);
 }else e.moving=false;
}
function pose(e,now){
 const s=e.chapter;let kind=asset(e),key='idle',frame=0,alpha=1;
 const art=root.VBChapterArt;
 if(e.hp<=0){
  const age=now-s.deadAt;
  if(e.chapterKind==='yannick'&&age>1.18){kind='yannick';key='idle';frame=0;alpha=Math.max(0,1-(age-1.18)/1.27);}
  else{key=e.chapterKind==='magmablob'?'burst':'death';frame=art.sequence(kind,key,age);if(!art.assets[kind]?.clips[key])alpha=Math.max(.08,1-age/deathDuration(e));}
 }else if(s.changeUntil){key='transform';frame=art.sequence(kind,key,now-s.changeAt);}
 else if(s.dash){key=s.dash.follow||s.dash.clip;frame=art.sequence(kind,key,now-s.dash.start,true);}
 else if(s.staggerUntil>now){key=kind==='jonathan'?'stagger':'hurt';frame=art.sequence(kind,key,now-(s.staggerUntil-1.95));}
 else if(s.action){
  const q=s.action;key=q.clip;
  const last=q.idx?pve.impactTime(q,q.idx-1):q.at,end=pve.impactTime(q,q.idx);
  frame=q.pve&&q.idx&&now<s.impactAt+pve.fx.hitPose?q.frame:Math.max(0,Math.min(q.frame-1,Math.floor((now-last)/(end-last)*q.frame)));
 }else if(s.lastClip&&now<s.lastClip.at+.38){
  key=s.lastClip.clip;frame=s.lastClip.frame+art.sequence(kind,key,Math.max(0,now-s.lastClip.at-pve.fx.hitPose));
 }
 else if(e.moving){key='move';frame=art.sequence(kind,key,now,true);}
 else if(s.hitAt!=null&&now<s.hitAt+.25){key='hurt';frame=art.sequence(kind,key,now-s.hitAt);}
 else if(now<s.born+s.intro&&kind==='portier'&&now>s.born+1.6){key='ignite';frame=now<s.born+2.43?Math.min(4,art.sequence(kind,key,now-s.born-1.6)):5+art.sequence(kind,key,now-s.born-2.43);}
 else if(now<s.born+s.intro&&kind==='jonathan'&&now>s.born+.75){key='roar';frame=art.sequence(kind,key,now-s.born-.75);}
 else if(kind==='serena'){key='regal';frame=art.sequence(kind,key,now-s.born,true);}
 else if(kind==='louis'&&s.vulnerableUntil>now){key='clip-5095cea4';frame=art.sequence(kind,key,now-(s.lastClip?.at??now));}
 else frame=art.sequence(kind,key,now,true);
 return {kind,key,frame,alpha};
}
function speech(e,now){
 const s=e.chapter;
 if(now<s.born+s.intro){
  const lines=translations[e.chapterKind];
  return lines?.[Math.min(lines.length-1,Math.floor((now-s.born)/s.intro*lines.length))];
 }
 if(s.changeUntil>now)return 'Il est midi.';
 if(e.hp<=0&&s.deadEnd>now){
  if(e.chapterKind==='portier')return 'Ah merde… J’ai plus de gaz.';
  if(e.chapterKind==='jonathan'&&now>s.deadAt+.60)return 'Camille… mes pieds…';
  if(e.chapterKind==='flop')return now<s.deadAt+1.9?'Anzalone : Alors, la malédiction est levée ?':'Flop : Quelle malédiction ? Je suis juste parti dans mon délire. Faut que j’aille m’excuser auprès de ma femme.';
  if(e.chapterKind==='jester'&&now>s.deadAt+.64)return 'Kaoutar : Roi des Neiges, c’était un surnom. Je vais faire mon rapport au véritable Roi Démon.';
 }
 if(s.exposedUntil>now)return 'Mais pourquoi je fais tout ça, en fait ?';
 return s.action?.line;
}
root.VBChapterCombat={make,think,dead,kept,protectedActor,incoming,hurt,pose,speech,moves,special,point,dashEnd,asset,lineDistance};
})(globalThis);
