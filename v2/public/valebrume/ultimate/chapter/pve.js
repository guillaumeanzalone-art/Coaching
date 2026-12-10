(function(root){
'use strict';
const attack=(label,clip,event,frame,wait,rest,params={})=>({label,clip,event,frame,wait,rest,...params});
const twins={
 jole:{hp:650,speed:64},
 noan:{hp:820,speed:72},
 opening:1.22,interruptOpening:1.52,secondPhase:.58,speedUp:1.10,
 warningLate:.73,warningRage:.69,chargeSpeed:345,chargeRageSpeed:380,
 planeSpeed:196,planeRageSpeed:223,goldSpeed:254,followUpGap:.21,
 stationary:.69,longRange:145,closeRange:59,
};
const portier={
 hp:2760,speed:81,thresholds:[.66,.31],recovery:[1.15,1.10,1.03],quickRecovery:.40,pace:[1,1.07,1.15],
 rotations:[[0,1,2,3,5],[1,3,5,0,2],[5,6,3,0,1]],
 chains:[{}, {1:[4],3:[7],5:[0]}, {0:[6,4],1:[4],3:[5],5:[7,4],6:[4]}],
 pressure:{near:4,far:1,still:3},
};
const sun={
 thresholds:[.33,.16],recovery:[1.22,1.13,1.02],quickRecovery:.43,pace:[1,1.08,1.17],
 rotations:[[0,2,1,7,3,4,5,6],[2,5,3,4,8,7,1],[9,3,2,7,8,4,1]],
 chains:[{2:[1],7:[6]}, {2:[1,4],5:[8],3:[6],7:[4]}, {9:[3,2],3:[8,4],2:[6],7:[4,8],8:[9]}],
 pressure:{near:5,far:3,still:2},
};
const human={
 thresholds:[],recovery:[1.2],quickRecovery:.52,pace:[1],rotations:[[0,1,2,3]],chains:[{3:[1]}],
 pressure:{near:2,far:1,still:3},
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
 ],
 yannick:[
  attack('Frappe retenue','punch','cone',4,.80,.9,{length:50,arc:.68,reach:64,scale:.69}),
  attack('Projectile de chaleur','heat','shot',5,.82,.86,{reach:310,scale:.61}),
  attack('Onde de chaleur','transform','pulse',5,1.06,1.1,{radius:62,reach:97,scale:.60,heavy:true}),
  attack('Feinte du midi','punch','double',4,.79,1.09,{length:62,radius:35,arc:.65,reach:145,cadence:[.70],scale:.68}),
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
 ],
};
const special=attack('La Déflagration du siècle','fury','chain',6,1.34,1.76,{radius:43,reach:999,ticks:4,
 cadence:[.52,.68,.53,.74],fx:'blast',scale:1.33,line:'Celle-là, elle va être légendaire !',heavy:true});
const rules={portier,yannick:human,solar:sun};
const dodge={untrainedCooldown:2.55,threatsFrom:16,threatsTo:45};
const ordinary={echoWarning:.50,echoGap:.30,heavyOpening:.76,stationary:.78};
const fx={hitPose:.045,telegraphHeavy:'#ffd68d',telegraphQuick:'#ff9d74',opening:'#9be2c8',maxImpacts:6};
function phase(rule,ratio){return rule.thresholds.filter(value=>ratio<=value).length}
function impactTime(cast,index){
 let time=cast.ends;
 for(let i=0;i<index;i++)time+=cast.cadence?.[i]||cast.interval||(cast.event==='double'?.42:.43);
 return time;
}
root.VBChapterPve={twins,portier,moves,special,rules,dodge,ordinary,fx,phase,impactTime};
})(globalThis);
