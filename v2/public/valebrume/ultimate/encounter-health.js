(function(root){
'use strict';
// PV solo, à équipement constant. Aucun coefficient ne lit les stats du héros.
const config={
 blops:{rose:44,orange:54,ambre:112,cyan:49,bleu:62,vert:54},
 undead:{squelette:70,goule:81,spectre:62,revenant:142},
 expansion:{cinder:153,demon:106,flare:97,hollow:186,shade:137,prism:119},
 common:{slime:36,wolf:46,wisp:34,boss:410},
 bosses:{8:520,15:760,25:1680,30:3280,35:2220,40:2420,45:2630,50:2840,55:3050,60:3260,65:3480,70:3650,75:3820},
 twins:Object.fromEntries(['jole','noan'].map(key=>[key,root.VBChapterPve.twins[key].hp])),
 secret:{sentinel:[385,7,6],oracle:[665,9,16]},
 side:{grove:590,crypt:1120,rift:1740},
 ordinary:{growth:.009,cap:.36,anchors:{blop:1,undead:11,cinder:31,void:46,other:1}},
 elite:{escort:1.10,leaderMinimum:345,leaderPerFloor:24,leaderMaxFloor:35,resistantBaseFactor:2.7},
 endless:{from:60,base:3260,perFloor:12,capIncrease:1320},
 nightmare:{ordinary:1.17},coop:1.35,summoned:.65,
 jonathanSummons:{mini:245,rouge:48,violet:43},
};
function growth(base,floor,anchor){return base*(1+Math.min(config.ordinary.cap,Math.max(0,floor-anchor)*config.ordinary.growth))}
function baseHealth(e,floor,side,nightmare){
 const c=config,a=c.ordinary.anchors;
 if(e.chapterKind){
  const R=root.VBChapterRoster,definition=R.lava[e.chapterKind];
  if(definition)return growth(definition.hp,floor,definition.first);
  const boss=R.custom(floor);if(boss?.id===e.chapterKind)return boss.hp;
 }
 if(e.twin)return c.twins[e.twin];
 if(e.jonathan)return c.bosses[30];
 if(e.secret&&c.secret[e.secret]){
  const [base,perFloor,start]=c.secret[e.secret];return base+Math.max(0,floor-start)*perFloor;
 }
 if(e.type==='boss'){
  if(side&&c.side[side])return c.side[side];
  if(floor<=60||nightmare){if(c.bosses[floor])return c.bosses[floor]}
  if(floor>c.endless.from)return c.endless.base+Math.min((floor-c.endless.from)*c.endless.perFloor,c.endless.capIncrease);
 }
 if(e.blop&&c.blops[e.blop])return growth(c.blops[e.blop],floor,a.blop);
 if(e.undead&&c.undead[e.undead])return growth(c.undead[e.undead],floor,a.undead);
 if(e.expansionKind&&c.expansion[e.expansionKind])return growth(c.expansion[e.expansionKind],floor,['cinder','flare','demon'].includes(e.expansionKind)?a.cinder:a.void);
 return growth(c.common[e.type]||c.common.slime,floor,a.other);
}
function hp(e,floor,{coop=false,side=null,nightmare=false,eliteAffix=1,tormentHealth=1}={}){
 const c=config;
 let max=baseHealth(e,floor,side,nightmare);
 if(e.chapterKind==='nameless')return 1;
 if(e.type==='boss'&&!e.summoned)max*=root.VBChapterPve.boss(e).hp;
 if(e.summoned)max*=c.summoned;
 else if(e.champion)max=Math.max(max*c.elite.resistantBaseFactor,c.elite.leaderMinimum+Math.min(floor,c.elite.leaderMaxFloor)*c.elite.leaderPerFloor)*eliteAffix;
 else if(e.elite)max*=c.elite.escort*eliteAffix;
 if(nightmare&&e.type!=='boss'&&!e.summoned)max*=c.nightmare.ordinary;
 if(coop)max*=c.coop;
 return Math.max(1,Math.round(max*tormentHealth));
}
function apply(e,floor,options,preserve=false){
 if(e.dummy||e.jonathanSummon)return e;
 const ratio=preserve&&Number.isFinite(e.max)&&e.max>0?e.hp/e.max:1;
 e.max=hp(e,floor,options);
 e.hp=ratio<=0?0:Math.min(e.max,Math.max(1,Math.round(e.max*ratio)));
 return e;
}
root.VBEncounterHealth={version:4,config,hp,apply};
})(globalThis);
