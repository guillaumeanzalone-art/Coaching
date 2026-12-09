(function(root){
'use strict';
const roster=root.VBChapterRoster;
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
 portier:[attack('Flatulence infernale','ignite','cone',5,.92,1.54,{length:136,arc:.64,reach:230,back:true,burn:true,fx:'cone',scale:1.03}),attack('Propulsion intestinale','propel','dash',4,.83,1.39,{length:290,velocity:368,stagger:true,reach:330,trail:true}),attack('Les enfants du gaz','summon','summon',5,1.12,1.65,{reach:350,radius:45}),attack('Réaction en chaîne','wave','chain',5,1.11,1.72,{radius:36,reach:350,fx:'blast',ticks:3})],
 yannick:[attack('Frappe retenue','punch','cone',4,.80,1.23,{length:50,arc:.68,reach:58,scale:.69}),attack('Projectile de chaleur','heat','shot',5,.88,1.32,{reach:200,scale:.61}),attack('Onde de chaleur','transform','pulse',5,1.01,1.36,{radius:55,reach:76,scale:.60})],
 solar:[attack('Sphère solaire','beam','shot',5,.95,1.06,{reach:305,velocity:148,scale:.92}),attack('Lame solaire','blade','shot',5,.93,1.06,{reach:315,velocity:155,fx:'blade',radius:16}),attack('Jugement de midi','pillar','chain',5,1.18,1.27,{radius:33,reach:350,ticks:3}),attack('Rayon du zénith','beam','beam',5,1.25,1.46,{length:300,width:20,reach:350,scale:1.27}),attack('Explosion coronale','blast','pulse',5,1.04,1.38,{radius:92,reach:136}),attack('Aura écrasante','aura','pulse',5,1.02,1.22,{radius:65,reach:120,scale:.75}),attack('Coup du Zénith','blade','cone',5,.84,1.36,{length:80,arc:.74,reach:96,scale:1.33}),attack('Marche inexorable','move','dash',4,.81,.94,{length:100,velocity:83,reach:165,scale:.72})],
 celia:[attack('Discours du néant','base','well',5,1.10,1.36,{radius:46,reach:350,ticks:2,damageType:'darkResist',line:'Le problème, c’est que le problème n’est pas le problème !'}),attack('Rébellion','base','well',5,.93,1.28,{radius:43,reach:350,ticks:3,damageType:'darkResist',line:'Je suis contre le fait d’être contre !'}),attack('Machine Gun Mode','base','shot',4,.86,1.18,{reach:350,count:5,interval:.17,velocity:175,damageType:'darkResist',scale:.72}),attack('Insurrection','base','insurrection',4,1.14,1.82,{radius:42,reach:350,ticks:2,damageType:'darkResist',scale:.76})],
 flop:[attack('Caisse projetée','coin','shot',5,.78,1.03,{reach:230,velocity:158,fx:'crate',radius:8,damageType:'physicalResist'}),attack('Pluie de caisses','coin','chain',5,1.05,1.32,{radius:35,reach:275,ticks:3,fx:'crate',damageType:'physicalResist'}),attack('Rush de l’inventaire','coin','dash',4,.76,1.16,{length:170,velocity:300,reach:230,damageType:'physicalResist'})],
 louis:[attack('En fait, je vais par là','base','dash',5,.92,1.14,{length:189,velocity:264,reach:250}),attack('Non, par ici','base','double',4,.88,1.25,{length:82,radius:35,arc:.95,reach:100}),attack('Tu crois que c’est ça ?','base','chain',4,.97,1.45,{radius:38,reach:350,ticks:3,damageType:'darkResist'})],
 jester:[attack('Le Roi des Neiges','laugh','shot',5,.86,1.13,{reach:310,count:3,damageType:'darkResist'}),attack('Jonglage royal','laugh','chain',5,1.14,1.4,{radius:45,reach:350,ticks:3}),attack('Couronne glaciale','laugh','pulse',5,1.1,1.43,{radius:99,reach:145,damageType:'darkResist',slow:true})],
};
const special=attack('La Déflagration du siècle','fury','chain',6,1.45,1.98,{radius:46,reach:999,ticks:4,fx:'blast',scale:1.38,line:'Celle-là, elle va être légendaire !'});
const portierFollowUp=attack('Retour de flamme','ignite','pulse',5,.78,1.09,{radius:77,reach:105,burn:true,fx:'blast',scale:.84});
const translations={
 jonathan:['Anzalone : Jonathan ? Camille m’avait parlé de tes massages de pieds.','Jonathan : RRRRRAAH !'],
 portier:['Anzalone : Portier ? Mais qu’est-ce que tu fous là ?','Portier : Attends, regarde ce que j’arrive à faire !'],
 yannick:['Yannick : On est vraiment obligés de se battre ?'],
 celia:['Célia : Si on avance en reculant, finalement on avance quand même !'],
 flop:['Flop : Tout sur la dernière caisse. Tu vas voir, je maîtrise !'],
 nameless:['Le Sans-Nom : SIX-SEVEN !','Anzalone : Mais t’es qui, toi ?','Le Sans-Nom : Bah je suis un de tes athlètes !','Anzalone : Absolument pas.'],
 louis:['Louis : Tu crois que c’est ça, mais en fait c’est pas ça. Tu penses que le Roi Démon c’est ça, mais en fait…','Anzalone : En fait, je m’en fous que tu me donnes les réponses, j’ai envie de te péter la gueule, point.'],
 jester:['Maxence : Vous tremblez devant le véritable Roi Démon !','Anzalone : C’est la couronne du Roi Blop…'],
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
 delete e.chapter.action;delete e.chapter.dash;delete e.chapter.guardUntil;delete e.chapter.wells;
 e.chapter.deadAt=t;e.chapter.deadEnd=t+deathDuration(e);
}
function kept(e,t){return e.chapter?.deadEnd>t;}
function protectedActor(e,t){const s=e.chapter;return !!s&&(t<s.born+s.intro||t<(s.changeUntil||0));}
function incoming(e,attacker,raw,t){
 const s=e.chapter;if(!s)return raw;
 if(e.chapterKind==='yannick'&&!s.transitioned)return Math.min(raw,Math.max(0,e.hp-Math.ceil(e.max*.5)));
 if(s.guardUntil>t&&Math.abs(bearing(angle(e,attacker),s.dir))<.8)return Math.max(1,raw*.32);
 if(s.vulnerableUntil>t)return raw*1.24;
 return raw;
}
function hurt(e,now){
 const s=e.chapter;
 if(e.chapterKind==='yannick'&&!s.transitioned&&e.hp<=Math.ceil(e.max*.5)){
  s.transitioned=true;s.changeAt=now;s.changeUntil=now+2.25;
  delete s.action;delete s.dash;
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
 if(m.event==='beam')q.pos=dashEnd(a,e,aim,m.length).pos;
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
}
function shot(e,q,a,index=0){
 const spread=q.count>1?(index-(q.count-1)/2)*(e.chapterKind==='celia'?.13:.19):0;
 const velocity=q.velocity||157,pos=at(e,q.aim+spread,e.r+3);
 a.shot(e,pos,q.aim+spread,velocity,q.radius||6,q.damageType||'fireResist',q.scale||1,q.fx);
}
function shapeHit(e,q,a,kind,center,radius,arc){
 const r=radius||q.radius||q.length;
 for(const p of a.targets()){
  if(!a.line(kind==='beam'?q.origin:center,p))continue;
  const relative=Math.abs(bearing(angle(center,p),q.aim));
  const inside=kind==='beam'?lineDistance(p,q.origin,q.pos)<q.width+p.r:
   dist(center,p)<=r+p.r&&(kind!=='cone'||relative<=arc||dist(center,p)<p.r+2);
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
  case 'pulse':case 'cone':case 'beam':{
   shapeHit(e,q,a,q.event,origin,q.radius||q.length,q.arc);
   a.effect(q.event==='cone'?'cone':'blast',q.event==='cone'?at(origin,q.aim,(q.length||55)*.46):origin,q.radius||q.length||60,q.aim);
   break;
  }
  case 'leap':
   a.move(e,q.pos.x-e.x,q.pos.y-e.y);
   shapeHit(e,q,a,'pulse',e,q.radius);
   a.effect('blast',e,q.radius*1.5);
   break;
  case 'double':
   if(index===0)shapeHit(e,q,a,'cone',origin,q.length,q.arc);
   else{shapeHit(e,q,a,'pulse',q.pos,q.radius);a.effect('blast',q.pos,q.radius*1.6);}
   break;
  case 'dash':{
   const distance=dist(e,q.pos);
   s.dash={...q,start:now,until:now+distance/q.velocity,hits:[],nextFx:now};
   if(q.trail)a.effect('blast',e,68);
   break;
  }
  case 'chain':case 'well':case 'insurrection':{
   const zone=q.zones[index];if(!zone)break;
   shapeHit(e,q,a,'pulse',zone,zone.radius);
   a.effect(q.event==='chain'?(q.fx||'blast'):'gas',zone,zone.radius*1.65);
   if(q.event!=='chain')(s.wells||(s.wells=[])).push({...zone,until:now+2.2});
   if(q.event==='insurrection')shot(e,{...q,aim:q.aim+(index-.5)*.42,velocity:183},a);
   break;
  }
  case 'summon':a.effect('smoke',e,81);a.summon(e,3);break;
  case 'evade':{
   const b=dashEnd(a,e,q.aim+PI,43).pos;a.move(e,b.x-e.x,b.y-e.y);break;
  }
  case 'blink':a.effect('smoke',e,53);e.x=q.pos.x;e.y=q.pos.y;s.turn=0;s.afterBlink=true;a.effect('smoke',e,46);break;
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
function think(e,dt,a){
 const now=a.clock(),s=e.chapter;
 if(e.hp<=0){deadTick(e,a,now);return;}
 const targets=a.targets().filter(p=>p.hp>0);
 const focus=targets.reduce((closest,p)=>!closest||dist(e,p)<dist(e,closest)?p:closest,null);
 if(!focus)return;
 e.flash=cooldown(e.flash,dt);e.slow=cooldown(e.slow,dt);
 if(now<s.born+s.intro){
  if(e.chapterKind==='portier'&&!s.introImpact&&now>=s.born+2.43){s.introImpact=true;a.effect('blast',at(e,s.dir+PI,52),152,s.dir+PI);a.effect('smoke',at(e,s.dir+PI,45),88);a.shake(.18);}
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
  s.solar=true;delete s.changeUntil;e.r=24;e.speed*=.85;e.artScale=.90;s.turn=0;e.cd=.75;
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
   if(q.wall&&q.stagger){s.staggerUntil=now+1.95;s.vulnerableUntil=s.staggerUntil;e.cd=0;a.effect('smoke',e,58);a.shake(.12);}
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
  const interval=q.interval||(q.event==='double'?.42:.43);
  while(q.idx<count&&now+1e-6>=q.ends+q.idx*interval){fireAction(e,q,a,now,q.idx);q.idx++;}
  if(q.idx>=count){
   if(q===s.action){s.lastClip={clip:q.clip,at:now,frame:q.frame};delete s.action;}
   e.cd=q.rest;
   if(q.label===special.label)s.vulnerableUntil=now+q.rest;
   if(e.chapterKind==='portier'&&q.label!==special.label&&q.label!==portierFollowUp.label){
    if(q.event==='cone'&&s.phase>0)s.afterIgnite=true;
    if(q.event!=='summon')e.cd=Math.max(.82,q.rest*(s.phase===2?.66:.83));
   }
   if(e.chapterKind==='celia'&&s.turn%4===0){
    delete s.wells;a.clearProjectiles(e);s.exposedUntil=now+4;s.vulnerableUntil=s.exposedUntil;
   }
   if(e.chapterKind==='yannick'&&s.solar&&e.hp/e.max<.20&&!q.followUp){
    const combo={'Jugement de midi':1,'Sphère solaire':3,'Marche inexorable':5,'Explosion coronale':6}[q.label];
    if(combo!=null){s.followUp=combo;e.cd=Math.max(.85,q.rest*.77);}
   }
  }
  return;
 }
 if(e.chapterKind==='nameless')return;
 e.cd-=dt;
 const set=moves[asset(e)]||[],range=dist(e,focus);
 if(e.chapterKind==='portier'){
  const phase=e.hp/e.max<.30?2:e.hp/e.max<.65?1:0;
  if(phase>(s.phase||0)){
   s.phase=phase;
   a.effect('smoke',e,34);
  }
 }
 if(e.cd<=0&&e.chapterKind==='portier'&&!s.usedSpecial&&e.hp/e.max<.30){s.usedSpecial=true;start(e,special,focus,a,now);return;}
 let next=set[s.turn%set.length];
 if(s.afterIgnite&&e.chapterKind==='portier'&&range<=portierFollowUp.reach)next=portierFollowUp;
 if(s.followUp!=null)next=set[s.followUp];
 if(e.chapterKind==='imp'&&range<38)next=set[1];
 else if(e.chapterKind==='imp')next=set[0];
 if(e.chapterKind==='soul'&&s.afterBlink)next=set[0];
 if(e.chapterKind==='jonathan'&&e.hp/e.max<.35&&s.turn%4===1)next=set[2];
 if(e.cd<=0&&next&&range<=next.reach){
  s.turn++;s.afterBlink=false;s.afterIgnite=false;start(e,next,focus,a,now);
  if(s.followUp!=null){s.action.followUp=true;delete s.followUp;}
  return;
 }
 const wantsDistance=['imp','soul','celia'].includes(e.chapterKind),min=wantsDistance?67:e.type==='boss'?47:35;
 if(range>min+13||wantsDistance&&range<min-15){
  const dir=angle(e,focus)+(range<min?PI:0),old={x:e.x,y:e.y};
  const pace=e.chapterKind==='portier'?1+(s.phase||0)*.08:1;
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
  frame=now<q.ends?Math.min(q.frame-1,Math.floor((now-q.at)/q.wait*q.frame)):q.frame+art.sequence(kind,key,now-q.ends);
 }else if(s.lastClip&&now<s.lastClip.at+.38){key=s.lastClip.clip;frame=s.lastClip.frame+art.sequence(kind,key,now-s.lastClip.at);}
 else if(e.moving){key='move';frame=art.sequence(kind,key,now,true);}
 else if(s.hitAt!=null&&now<s.hitAt+.25){key='hurt';frame=art.sequence(kind,key,now-s.hitAt);}
 else if(now<s.born+s.intro&&kind==='portier'&&now>s.born+1.6){key='ignite';frame=now<s.born+2.43?Math.min(4,art.sequence(kind,key,now-s.born-1.6)):5+art.sequence(kind,key,now-s.born-2.43);}
 else if(now<s.born+s.intro&&kind==='jonathan'&&now>s.born+.75){key='roar';frame=art.sequence(kind,key,now-s.born-.75);}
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
