(function(root){
'use strict';
const attack=(label,clip,event,frame,wait,rest,params={})=>({label,clip,event,frame,wait,rest,...params});
const twins={
 jole:{hp:650,speed:64},
 noan:{hp:820,speed:72},
 opening:.88,interruptOpening:1.40,
 warnings:[.83,.76,.70,.65],warningRage:.65,chargeSpeed:365,chargeRageSpeed:410,
 planeSpeed:208,planeRageSpeed:232,goldSpeed:264,followUpGap:.13,
 stationary:.69,longRange:145,closeRange:59,
};
const thresholds=[.75,.50,.25];
const bossTuning={
 violet:{hp:1.50,speed:1.22},rouge:{hp:1.65,speed:1.28},
 jole:{hp:1.80,speed:1.32},noan:{hp:1.85,speed:1.30},jonathan:{hp:1.55,speed:1.26},
 portier:{hp:1.75,speed:1.33},yannick:{hp:1.90,speed:1.29},
 celia:{hp:1.55,speed:1.22},flop:{hp:1.60,speed:1.34},louis:{hp:1.65,speed:1.31},jester:{hp:1.75,speed:1.26},
 serena:{hp:1,speed:1.28},nameless:{hp:1,speed:1},
};
const defaultBoss={hp:1.50,speed:1.23};
const phaseClock=[
 {gap:.13,open:1.00,warning:.94,pace:1,count:2},
 {gap:.11,open:.96,warning:.89,pace:1.025,count:3},
 {gap:.10,open:.91,warning:.84,pace:1.04,count:4},
 {gap:.09,open:.88,warning:.81,pace:1.045,count:5},
];
function boss(e){return bossTuning[e.chapterKind||e.twin||e.blop||(e.jonathan?'jonathan':e.secret)]||defaultBoss}
function rank(e){return phase({thresholds},e.hp/Math.max(1,e.max))}
function cadence(e){return phaseClock[rank(e)]}
function tempo(e){return boss(e).speed*cadence(e).pace}
const portier={
 hp:2760,speed:81,thresholds,recovery:[.99,.92,.86,.82],
 rotations:[[0,1,2,3,5],[1,3,5,0,2],[5,6,3,0,1],[6,0,3,5,2]],
 chains:[{0:[4],1:[7],2:[7],3:[7],5:[0]}, {0:[8,4],1:[4,7],2:[1],3:[7,0],5:[0,6]}, {0:[6,4,7],1:[4,8],3:[5,7],5:[7,4],6:[4,8]}, {6:[7,5,8,4],0:[8,6,4],3:[7,1],5:[4,8],2:[6,7]}],
 pressure:{near:4,far:1,still:3},
};
const sun={
 thresholds,recovery:[1.12,1.06,1.02,.90],
 rotations:[[0,2,1,7,3,4,5,6],[2,5,3,4,8,7,1],[2,5,3,4,8,7,1],[9,3,2,7,8,4,1]],
 chains:[{}, {}, {2:[1,4],5:[8,6],3:[6],7:[4,8]}, {9:[3,2,8,10],3:[8,4,10],2:[6,8,9],7:[4,8,10],8:[9,10]}],
 pressure:{near:5,far:3,still:2},
};
const human={
 thresholds,recovery:[.99,.92,.96,.96],rotations:[[0,1,2,3],[3,4,2,1],[3,4,2,1],[3,4,2,1]],chains:[{0:[1],1:[0],2:[1],3:[1]},{3:[2,1],4:[0,2],1:[3],2:[4,1]},{},{}],
 pressure:{near:2,far:1,still:3},
};
const profiles={
 jonathan:{
  rotations:[[0,1,2,3,4],[1,4,2,0],[4,3,5,0],[5,0,4,3]],
  chains:[{0:[2],1:[2]},{1:[5,2],4:[1,2]},{4:[3,1,2],5:[0,2],0:[3,1]},{5:[0,2,4,1],0:[3,1,2],4:[5,2]}],
  pressure:{near:1,far:0,still:4},
 },
 celia:{
  rotations:[[0,2,1,3],[2,1,4,0],[4,2,3,1],[4,3,2,1]],
  chains:[{0:[2]},{2:[1,4]},{4:[2,0,3]},{4:[2,1,3,2],3:[4,2,1]}],pressure:{near:4,far:2,still:1},
 },
 flop:{
  rotations:[[0,1,2],[2,0,3],[3,1,2,0],[3,2,1]],
  chains:[{0:[2]},{2:[0,1]},{3:[2,0,1]},{3:[2,1,0,2],2:[3,1]}],pressure:{near:3,far:2,still:1},
 },
 louis:{
  rotations:[[0,1,2],[3,0,1],[3,1,2],[3,2,1]],
  chains:[{0:[1]},{3:[0,1]},{3:[0,2,1]},{3:[0,1,2,1],2:[3,0,1]}],pressure:{near:3,far:0,still:2},
 },
 jester:{
  rotations:[[0,1,2],[1,3,2],[3,0,2],[3,2,1]],
  chains:[{0:[2]},{1:[0,3]},{3:[0,1,2]},{3:[1,0,2,1],2:[3,0]}],pressure:{near:2,far:0,still:1},
 },
 serena:{
  rotations:[[0,1,2],[1,3,0],[3,2,4],[4,3,2]],
  chains:[{0:[1]},{1:[3,2]},{3:[0,2,4]},{4:[1,3,0,2],3:[2,0,1]}],pressure:{near:2,far:1,still:4},
 },
};
const moves={
 portier:[
  attack('Flatulence infernale','ignite','cone',5,.80,.85,{length:136,arc:.64,reach:230,back:true,burn:true,scale:.98}),
  attack('Propulsion intestinale','propel','dash',4,.78,.85,{length:294,velocity:423,stagger:true,reach:360,trail:true}),
  attack('Les enfants du gaz','summon','summon',5,.96,1.1,{reach:350,radius:45}),
  attack('Réaction en chaîne','wave','chain',5,.96,.94,{radius:36,reach:350,ticks:3,cadence:[.57,.72],heavy:true}),
  attack('Retour de flamme','fury','pulse',6,1.26,1.18,{radius:77,reach:122,burn:true,scale:1.07,heavy:true}),
  attack('Bond du fourneau','wave','leap',5,.90,1.1,{radius:52,reach:202,burn:true,heavy:true}),
  attack('Deuxième poussée','propel','dash',4,.73,.85,{length:230,velocity:432,stagger:true,reach:315,trail:true}),
  attack('Haleine basse','ignite','cone',5,.70,.9,{length:112,arc:.47,reach:145,back:true,burn:true,scale:.88}),
  attack('Fausse propulsion','propel','evade',3,.63,.24,{reach:230}),
 ],
 yannick:[
  attack('Frappe retenue','punch','cone',4,.80,.9,{length:50,arc:.68,reach:64,scale:.69}),
  attack('Projectile de chaleur','heat','shot',5,.82,.86,{reach:310,scale:.61}),
  attack('Onde de chaleur','transform','pulse',5,1.06,1.1,{radius:62,reach:97,scale:.60,heavy:true}),
  attack('Feinte du midi','punch','double',4,.79,1.09,{length:62,radius:35,arc:.65,reach:145,cadence:[.70],scale:.68}),
  attack('Pas de côté','move','evade',3,.62,.24,{reach:125}),
 ],
 solar:[
  attack('Sphère solaire','beam','shot',5,.86,.92,{reach:360,velocity:162,scale:.92}),
  attack('Lame solaire','blade','shot',5,.80,.92,{reach:355,velocity:179,fx:'blade',radius:16}),
  attack('Jugement de midi','pillar','chain',5,1.02,1.1,{radius:35,reach:365,ticks:3,cadence:[.58,.74],heavy:true}),
  attack('Rayon du zénith','beam','beam',5,1.28,1.17,{length:330,width:20,reach:370,scale:1.17,heavy:true}),
  attack('Explosion coronale','blast','pulse',5,1.16,1.18,{radius:94,reach:138,heavy:true}),
  attack('Aura écrasante','aura','pulse',5,.85,.85,{radius:66,reach:120,scale:.75}),
  attack('Coup du Zénith','blade','cone',5,.73,1.09,{length:98,arc:.64,reach:120,scale:1.23}),
  attack('Marche inexorable','move','dash',4,.78,1.04,{length:145,velocity:180,reach:188,scale:.82}),
  attack('Méridienne','beam','beam',5,.77,.94,{length:285,width:13,reach:345,scale:.88}),
  attack('Couronne ascendante','aura','annulus',5,1.20,1.12,{inner:51,radius:112,reach:176,scale:1.05,heavy:true}),
  attack('Éclipse du zénith','beam','beam',6,1.43,1.14,{length:325,width:19,reach:365,scale:1.18,heavy:true}),
 ],
 serena:[
  attack('Sceptre boréal','frost-cast','cone',5,.79,1,{length:92,arc:.68,reach:130,damageType:'darkResist'}),
  attack('Éclats de couronne','frost-cast','shot',5,.87,1,{count:3,interval:.25,reach:350,velocity:192,damageType:'darkResist'}),
  attack('Couronne de givre','frost-cast','annulus',5,1.15,1,{inner:49,radius:102,reach:145,slow:true,damageType:'darkResist'}),
  attack('Pas royal','base','blink',0,.67,.23,{reach:360}),
  attack('Audience glaciale','frost-cast','chain',5,1.11,1,{radius:34,reach:360,ticks:3,cadence:[.59,.78],slow:true,damageType:'darkResist'}),
 ],
};
const special=attack('La Déflagration du siècle','fury','chain',6,1.34,1.76,{radius:43,reach:999,ticks:4,
 cadence:[.52,.68,.53,.74],fx:'blast',scale:1.33,line:'Celle-là, elle va être légendaire !',heavy:true});
const rules={portier,yannick:human,solar:sun,...Object.fromEntries(
 Object.entries(profiles).map(([id,rule])=>[id,{thresholds,recovery:[1.06,1.00,.94,.88],...rule}])
)};
const dodge={untrainedCooldown:2.55,threatsFrom:16,threatsTo:45};
const ordinary={echoWarning:.50,echoGap:.30,heavyOpening:.76,stationary:.78};
const fx={hitPose:.055,telegraphHeavy:'#ffd68d',telegraphQuick:'#ff9d74',opening:'#9be2c8',maxImpacts:8};
function phase(rule,ratio){return rule.thresholds.filter(value=>ratio<=value).length}
function impactTime(cast,index){
 let time=cast.ends;
 for(let i=0;i<index;i++)time+=cast.cadence?.[i]||cast.interval||(cast.event==='double'?.42:.43);
 return time;
}
function pool(limit){
 const active=new Set(),spare=[];
 return {
  take(){
   if(active.size>=limit)return {};
   const value=spare.pop()||{};
   active.add(value);return value;
  },
  reclaim(entries){
   for(const value of active)if(!entries.includes(value)){
    active.delete(value);
    spare.push(value);
   }
  },
 };
}
root.VBChapterPve={twins,portier,moves,special,rules,dodge,ordinary,fx,phase,impactTime,boss,rank,cadence,tempo,pool};
})(globalThis);
