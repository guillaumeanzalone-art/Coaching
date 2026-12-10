/* Jumeaux de la Crypte — réglages et attaques, sans moteur distinct. */
(function(root){
'use strict';
const FLOOR=20;
const pve=root.VBChapterPve,rules=pve.twins;
const CONFIG={jole:{name:'Joé',damage:10,r:16,first:.94,...rules.jole},noan:{name:'Noan',damage:14,r:16,first:1.65,...rules.noan}};
const dialogue=[
 ['jole','Tu sais que je suis extrêmement riche ?'],
 ['jole',"Enfin… techniquement. Parce qu'Orangecoca me prend tout."],
 ['jole',"La prêtresse Kaoutar m'a parlé d'une récompense absolument gigantesque si on arrivait à t'éliminer."],
 ['jole',"Noan, prépare-toi. Aujourd'hui, on devient millionnaires !"],
 ['noan',"Joé, tu comprends pas, moi j'ai vraiment besoin de cet argent."],
 ['noan',"Je suis endetté jusqu'au cou ! Ma copine fait 47 kilos et le Roi Démon veut la manger pour Thanksgiving !"],
 ['noan','Faut absolument que je la nourrisse avant !'],
 ['noan',"Attends… mais c'est quoi ces tours ?!"],
 ['noan',"C'est lui ?! La prêtresse Kaoutar m'avait pas dit qu'il était aussi gigantesque !"],
 ['noan','Désolé mon grand, mais si je te bats, je rembourse mon crédit et je sauve ma copine.'],
 ['noan','PRÉPARE-TOI À BOUFFER !'],
];
const rageLines={
 noan:"JOÉ ! MAIS QUI VA M'AIDER À REMBOURSER MES DETTES MAINTENANT ?!",
 jole:"NOAN ! TU M'AVAIS MÊME PAS REMBOURSÉ LE RESTAURANT !",
};
const patterns={
 squadron:{label:'Escadrille de Joé',steps:['fan']},
 storm:{label:'Tempête aérienne',steps:['crosswind','crosswind','crosswind']},
 circle:{label:'Vol circulaire',steps:['orbit']},
 gold:{label:'Investissement risqué',steps:['gold'],interrupt:16},
 rain:{label:'Pluie de burgers',steps:['burger','burger','burger']},
 delivery:{label:'Livraison express',steps:['charge']},
 buffet:{label:'Buffet à volonté',steps:['pizza','fries','burger']},
 debt:{label:'Dette alimentaire',steps:['heal'],interrupt:1},
 thanksgiving:{label:'Thanksgiving',steps:['feast','feast','feast']},
 airlift:{label:'Livraison aérienne',steps:['cargo','burger','burger'],duo:true},
 bankruptcy:{label:'Faillite générale',steps:['crosswind','pizza','fan','feast'],duo:true},
 interception:{label:'Interception aérienne',steps:['fan','gold','orbit']},
 turbulence:{label:'Turbulences',steps:['orbit','crosswind']},
 service:{label:'Service express',steps:['charge','fries','feast']},
 serviceDuo:{label:'Service en plein vol',steps:['charge','fan','feast'],duo:true},
 clearance:{label:'Dernier décollage',steps:['crosswind','fan','gold','orbit','fan']},
 gargantua:{label:'Menu gargantuesque',steps:['charge','fries','burger','charge','feast']},
 liquidation:{label:'Liquidation totale',steps:['crosswind','charge','fan','feast','gold'],duo:true},
};
const order={jole:['squadron','storm','circle','gold'],noan:['rain','delivery','buffet','debt','thanksgiving']};
const isAirStep=step=>['fan','crosswind','cargo','gold','orbit'].includes(step);
const motion={
 fan:{clip:'fan',event:'releaseProjectile',recovery:.3},
 crosswind:{clip:'command',event:'releaseProjectile',recovery:.32},
 cargo:{clip:'command',event:'releaseProjectile',recovery:.32},
 orbit:{clip:'orbit',event:'releaseProjectile',recovery:.36},
 gold:{clip:'gold',event:'releaseProjectile',recovery:.46},
 burger:{clip:'burger',event:'releaseProjectile',recovery:.33,flight:.38,arc:33},
 pizza:{clip:'pizza',event:'releaseProjectile',recovery:.33,flight:.31,arc:22},
 fries:{clip:'fries',event:'releaseProjectile',recovery:.33,flight:.34,arc:28},
 charge:{clip:'charge',event:'startDash',recovery:.42},
 heal:{clip:'heal',event:'completeHeal',recovery:.35},
 feast:{clip:'ritual',event:'applyDamage',recovery:.34},
};
const directions=['south','south-east','east','north-east','north','north-west','west','south-west'];
const direction=(dx,dy)=>(Math.round(Math.atan2(dx,dy)/(Math.PI/4))+8)%8;
const handOffsets=[[13,6],[17,0],[20,-2],[13,-7],[-10,-9],[-14,-8],[-19,-2],[-16,1]];
// The ground position drives collisions. The muzzle has a separate visual height.
function hand(actor,face,clip){
 const own=root.VBTwinClipData?.[actor.twin]?.[clip]?.hands?.[directions[face]];
 const [x,y,height]=own||[...handOffsets[face],24];
 return {x:actor.x+x,y:actor.y+y,height};
}
function release(actor,cast,emit){
 if(actor.cast!==cast||actor.hp<=0||cast.queued||cast.waitingForPlanes||cast.waitingForFood||cast.released||cast.time>1e-8)return false;
 const action=motion[cast.step];
 if(!action)return false;
 cast.released=true;
 emit(action.event,action);
 return true;
}
const GRID={boss:{w:72,h:72,baseline:66},projectile:{w:18,h:18}};
const isTwin=e=>Object.hasOwn(CONFIG,e?.twin);
function create(kind,id,x,y){const d=CONFIG[kind];return {id,type:'boss',twin:kind,x,y,r:d.r,hp:d.hp,max:d.hp,speed:d.speed,damage:d.damage,cd:d.first,slow:0,cast:null,phase:0,flash:0,release:0,rageFlash:0,enraged:false}}
function resolveRage(enemies){const twins=enemies.filter(isTwin),living=twins.filter(e=>e.hp>0);
 if(!twins.some(e=>e.hp<=0)||living.length!==1||living[0].enraged)return null;
 const e=living[0],d=CONFIG[e.twin];e.enraged=true;e.damage=d.damage*2;e.speed=d.speed*1.35;e.rageFlash=.38;return e
}
function lane(x,y,angle,width,free){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 let tx=x,ty=y,length=0;
 while(length<420&&free(tx+dx*3,ty+dy*3,2)){tx+=dx*3;ty+=dy*3;length+=3}
 return {kind:'line',x,y,tx,ty,dx,dy,width,length};
}
const defaultArena={x:22,y:108,w:316,h:292};
function circle(x,y,radius,food,b){
 return {kind:'circle',x:Math.max(b.x+24,Math.min(b.x+b.w-24,x)),y:Math.max(b.y+24,Math.min(b.y+b.h-26,y)),radius,food};
}
function pick(actor,duoCount,hasPartner,secondPhase=false,tactical){
 const rank=pve.rank(actor);
 if(hasPartner&&duoCount>1&&duoCount%(secondPhase?3:4)===2){
  if(duoCount===2)return 'airlift';
  if(rank>=2&&duoCount%2===0)return 'liquidation';
  return duoCount%2?'bankruptcy':'serviceDuo';
 }
 const list=order[actor.twin];
 let id=list[(actor.patternIndex||0)%list.length];
 actor.patternIndex=(actor.patternIndex||0)+1;
 if(rank>=2&&actor.patternIndex%3===0)id=actor.twin==='jole'?'clearance':'gargantua';
 else if(rank>=1&&actor.patternIndex%2===0&&id!=='debt')id=actor.twin==='jole'?'interception':'service';
 if(id==='debt'&&actor.hp>actor.max*.82)id='thanksgiving';
 if(tactical&&duoCount%3!==0){
  const {distance,still}=tactical,urgent=secondPhase||actor.enraged;
  const choice=actor.twin==='jole'
   ?distance<rules.closeRange?'turbulence':still>=rules.stationary?'interception':distance>rules.longRange?'gold':null
   :distance>rules.longRange?'delivery':still>=rules.stationary||urgent&&distance<rules.closeRange?'service':null;
  if(choice&&choice!==actor.lastPattern)id=choice;
 }
 actor.lastPattern=id;
 return id;
}
function pressured(e){return pve.rank(e)>0}
function open(e,now,length=rules.opening){e.twinOpeningUntil=now+length;e.cd=length}
function incoming(e,amount,now){return e?.twinOpeningUntil>now?amount*1.22:amount}
function stage(actor,target,id,index,free,b=defaultArena){
 const def=patterns[id],steps=def?.steps;if(!steps)return null;
 const extra=actor.enraged&&steps.length>=3&&steps.length<5?1:0;
 if(index>=steps.length+extra)return null;
 const step=steps[index%steps.length];
 const {x,y}=actor,angle=Math.atan2(target.y-y,target.x-x),face=direction(target.x-x,target.y-y);
 const rage=actor.enraged,damage=Math.min(19,Math.round(actor.damage*(rage?.75:1)));
 const muzzle=hand(actor,face,motion[step].clip);
 const point=free(muzzle.x,muzzle.y,3)?muzzle:{x,y,height:muzzle.height};
 const rank=pve.rank(actor),faster=rage||rank>0;
 const windup=rage?rules.warningRage:rules.warnings[rank];
 const cast={kind:'twin-pattern',pattern:id,step,index,label:def.label,damage,enraged:rage,interrupt:def.interrupt||0,
  stagger:0,time:windup,zones:[],face,origin:point};
 if(step==='fan'){
  const angles=rage?[-.52,-.26,0,.26,.52]:[-.30,0,.30];
  const aim=Math.atan2(target.y-point.y,target.x-point.x);
  cast.zones=angles.map(offset=>lane(point.x,point.y,aim+offset,6,free));
 }else if(step==='crosswind'||step==='cargo'){
  const horizontal=index%2===0, offsets=rage?[-58,0,58]:[-36,36],sign=index%4<2?1:-1;
  cast.zones=offsets.map(offset=>horizontal
   ?lane(sign>0?b.x+2:b.x+b.w-2,Math.max(b.y+17,Math.min(b.y+b.h-13,target.y+offset)),sign>0?0:Math.PI,7,free)
   :lane(Math.max(b.x+16,Math.min(b.x+b.w-16,target.x+offset)),sign>0?b.y+2:b.y+b.h-2,sign>0?Math.PI/2:-Math.PI/2,7,free));
 }else if(step==='orbit'){
  cast.time=Math.max(.96,1.30-rank*.09-(rage?.1:0));
  const count=rage?6:4,offset=angle+.35;
  cast.zones=Array.from({length:count},(_,i)=>{
   const a=offset+i*Math.PI*2/count;
   return lane(Math.max(b.x+3,Math.min(b.x+b.w-3,x+Math.cos(a)*25)),Math.max(b.y+3,Math.min(b.y+b.h-4,y+Math.sin(a)*25)),a,5,free);
  });
 }else if(step==='gold'){
  cast.time=Math.max(1.16,1.48-rank*.08-(rage?.08:0));cast.damage=22;
  cast.interrupt=Math.max(cast.interrupt,16);
  cast.zones=[lane(point.x,point.y,Math.atan2(target.y-point.y,target.x-point.x),12,free)];
 }else if(step==='charge'){
  cast.time=Math.max(.68,.89-rank*.05-(rage?.04:0));
  const ray=lane(x,y,angle,actor.r+7,(px,py)=>free(px,py,actor.r)),distance=Math.min(faster?215:189,ray.length);
  cast.zones=[{...ray,tx:x+ray.dx*distance,ty:y+ray.dy*distance,length:distance}];
 }else if(step==='heal'){
  cast.time=1.65;
 }else if(step==='feast'){
  cast.time=faster?.8:1;
  cast.zones=[circle(target.x,target.y,30,'burger',b),circle(target.x+(index%2?-1:1)*64,target.y-40,24,'pizza',b)];
 }else{
  cast.zones=[circle(target.x,target.y,rage?29:25,step,b)];
 }
 if(step!=='heal'&&(index+rank)%3===2)cast.time+=.16;
 cast.max=cast.time;
 return cast;
}
function pose(e){return {row:e.enraged?1:0,col:e.twinDash||e.release>0?2:e.cast?1:0}}
root.VBTwins={FLOOR,CONFIG,rules,GRID,dialogue,rageLines,patterns,motion,directions,direction,hand,release,isAirStep,isTwin,create,resolveRage,pose,pick,stage,pressured,open,incoming};
})(globalThis);
