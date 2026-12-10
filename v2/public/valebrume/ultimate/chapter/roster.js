(function(root){
'use strict';
const boss={
 8:{id:'violet',name:'Blop Violet',implemented:true},
 15:{id:'rouge',name:'Roi Blop Rouge',implemented:true},
 20:{id:'twins',name:'Les Jumeaux de la Crypte',implemented:true},
 30:{id:'jonathan',name:'Jonathan, Le vrai Gwerotaur',implemented:true,hp:3280,damage:29,speed:45,r:24,scale:.98,theme:'#c5afb9'},
 38:{id:'portier',name:'Alexandre Portier, le Pyromane fou',implemented:true,hp:root.VBChapterPve.portier.hp,damage:24,speed:root.VBChapterPve.portier.speed,r:19,scale:.9,theme:'#ff9d59'},
 45:{id:'yannick',name:'Yannick, le Démon du Soleil',implemented:true,hp:2630,damage:27,speed:45,r:16,scale:.91,theme:'#ffcd79'},
 55:{id:'celia',name:'Célia, Manipulatrice du Vide',implemented:true,hp:2250,damage:26,speed:62,r:16,scale:.76,theme:'#c882ef'},
 67:{id:'nameless',name:'Le Sans-Nom — 6-7',implemented:true,hp:1,damage:0,speed:0,r:14,scale:.74,theme:'#e5d4ad'},
 85:{id:'flop',name:'Flop / Honeypixel',implemented:true,hp:2880,damage:29,speed:77,r:15,scale:1.04,theme:'#f1ba70'},
 95:{id:'louis',name:'Louis',implemented:true,hp:3220,damage:31,speed:57,r:20,scale:1.04,theme:'#bf9dd1'},
 110:{id:'jester',name:'Maxence, le faux Roi Démon',implemented:true,hp:3720,damage:33,speed:60,r:18,scale:1.05,theme:'#83d9ec'},
 125:{id:'leviator',name:'Magicarpe / Léviator',implemented:false},
};
const unscheduled=[
 {id:'claraMetaknight',name:'Clara Metaknight',floor:null},
 {id:'dorian',name:'Dorian, le Chevalier blanc',floor:null,after:'leviator'},
 {id:'kaoutar',name:'Kaoutar, la Reine',floor:null,after:'dorian'},
];
const practice={serena:{id:'serena',name:'Serena, la Reine boréale',hp:4180,damage:27,speed:57,r:17,scale:.94,theme:'#8cd8f0'}};
const lava={
 magmablob:{name:'Magmablob',first:31,last:45,hp:94,damage:14,speed:55,r:11,scale:.81,theme:'#fd9c45'},
 imp:{name:'Diablotin des Braises',first:31,last:45,hp:108,damage:16,speed:65,r:11,scale:.70,theme:'#fb855d'},
 salamander:{name:'Salamandre infernale',first:32,last:45,hp:133,damage:18,speed:68,r:13,scale:.76,theme:'#fb9a4f'},
 soul:{name:'Âme calcinée',first:34,last:45,hp:111,damage:15,speed:47,r:11,scale:.70,theme:'#ffad58'},
 obsidian:{name:'Chevalier d’Obsidienne',first:35,last:45,hp:188,damage:24,speed:38,r:15,scale:.94,theme:'#f69d6c'},
 basalt:{name:'Colosse de Basalte',first:36,last:45,hp:261,damage:24,speed:32,r:20,scale:.70,theme:'#e59152'},
 lion:{name:'Lion du Zénith',first:42,last:44,hp:215,damage:23,speed:69,r:14,scale:.96,theme:'#ffcd72'},
};
const oldBossFloors=[25,35,40,45,50,55,60];
const bossFloor=(f,nightmare=false)=>boss[f]?.implemented===true||nightmare&&f>=65&&f%5===0;
const checkpoint=(f,nightmare=false)=>bossFloor(f,nightmare)||f>=5&&f%5===0;
const custom=f=>boss[f]?.implemented&&boss[f].hp?boss[f]:null;
const names=Object.fromEntries([...Object.values(boss).filter(b=>b.implemented&&b.hp).map(b=>[b.id,b.name]),...Object.entries(lava).map(([id,d])=>[id,d.name])]);
const attacks={
 magmablob:'Saut de magma · Déflagration de fin',imp:'Boule de feu · Saut arrière',salamander:'Ruée reptilienne · Souffle de feu',
 soul:'Disparition · Triple volley',obsidian:'Garde frontale · Taille et écrasement · Estoc',basalt:'Écrasement · Rocher volcanique',
 lion:'Bond · Rugissement solaire · Rayon',portier:'Propulsion · Bond du fourneau · Retour de flamme · Réaction en chaîne · Déflagration du siècle',
 jonathan:'Charge · Deux balayages · Piétinement · Rugissement · Bond',yannick:'Feinte du midi · Démon solaire · Méridienne · Jugement · Couronne ascendante',
 celia:'Trous noirs · Rafales · Insurrection · Pleurs',nameless:'Six-Seven · 1 PV',flop:'Caisses projetées · Pluie de caisses · Ruée',louis:'Feintes · Ruée · Contre-pied',
 jester:'Jonglage · Bombes · Vagues de givre',
};
function wave(f,elite,seed){
 const pools=[
  {from:31,groups:[['magmablob','imp','magmablob','imp'],['imp','magmablob','magmablob']]},
  {from:32,groups:[['salamander','magmablob','imp','magmablob'],['imp','salamander','magmablob','imp']]},
  {from:34,groups:[['salamander','soul','magmablob','imp'],['soul','salamander','magmablob','magmablob']]},
  {from:35,groups:[['obsidian','imp','soul','magmablob'],['obsidian','salamander','imp','magmablob']]},
  {from:36,groups:[['basalt','magmablob','imp'],['obsidian','soul','salamander','magmablob'],['salamander','imp','obsidian','magmablob']]},
  {from:42,groups:[['obsidian','soul','imp','magmablob'],['basalt','imp','salamander','magmablob'],['salamander','imp','obsidian','soul','magmablob']]},
 ];
 if(f<31||f>45)return [];
 let pool=pools[0];
 for(const candidate of pools){
  if(f<candidate.from)break;
  pool=candidate;
 }
 if(elite&&f>=42&&f<=44)return ['lion','imp','magmablob'];
 if(elite&&f>=36)return ['basalt','obsidian','imp'];
 const index=((Math.imul(seed,2246822519)^Math.imul(f,2654435761))>>>0)%pool.groups.length;
 return pool.groups[index].slice();
}
root.VBChapterRoster={boss,unscheduled,practice,lava,names,attacks,oldBossFloors,bossFloor,checkpoint,custom,wave};
})(globalThis);
