(function(root){
'use strict';
const encounters=[
 {id:'altar',name:'L’Autel interdit',desc:'L’autel demande 18 % de tes PV maximum. Il renforce de 12 % tes dégâts directs pendant trois combats.',prop:'pillar',cost:.18},
 {id:'arena',name:'L’Arène oubliée',desc:'Survis à trois vagues en 70 secondes et remporte 14 essences.',prop:'stoneCircle',time:70,reward:14,waves:[['rose','orange'],['cyan','vert','orange'],['ambre','bleu','rose']]},
 {id:'mirror',name:'Le Miroir maudit',desc:'Bats ton double avant que le miroir se referme. Récompense de 18 essences.',prop:'amethyst',time:44,reward:18,waves:[['mirror']]},
 {id:'well',name:'Le Puits des âmes',desc:'Confie un quart de ton butin à risque au puits. Il peut te rendre ton offrande, plus un quart, et te soigner.',prop:'stoneCircle'},
 {id:'golden',name:'Le Blop doré',desc:'Rattrape le Blop avant sa fuite. Il garde 12 essences.',prop:'crystal',time:24,reward:12,waves:[['golden']]},
 {id:'agility',name:'L’Épreuve d’agilité',desc:'Traverse quatre balises en 22 secondes. Trois pièges encaissés mettent fin à l’épreuve.',prop:'log',time:22,reward:10},
 {id:'nest',name:'Le Nid royal',desc:'Défais les deux portées avant l’éclosion finale et gagne 16 essences.',prop:'royalMushrooms',time:58,reward:16,waves:[['ambre','rose','rose'],['bleu','cyan','orange','vert']]}
];
const byId=Object.fromEntries(encounters.map(e=>[e.id,e]));
function select(floor,seed){
 const token=Math.imul(seed^Math.imul(floor,0x85ebca6b),0xc2b2ae35)>>>0;
 // The old narrative Happenings still occupy half of this route’s visits.
 return token%2===0?encounters[(token>>>1)%encounters.length]:null;
}
function start(id,floor,clock,points=[]){
 const d=byId[id];
 return {id,floor,deadline:clock+d.time,turn:0,points:points.map(p=>({...p})),hits:0,index:0,pulseAt:clock+1.6,hazards:[]};
}
function finished(s,clock){
 const d=byId[s.id];
 if(s.id==='agility'&&s.index>=s.points.length)return true;
 if(s.hits>=3||clock>=s.deadline)return false;
 if(d.waves&&s.turn>=d.waves.length)return true;
 return null;
}
function risk(loot,seed,floor){
 const cost=Math.floor(loot*.25);
 const success=((Math.imul(seed^0xf2fa45f1,0x27d4eb2d)+floor)>>>0)%100<55;
 return {cost,success,payout:success?cost+Math.ceil(cost*.25):0};
}
root.VBHappenings={byId,select,start,finished,risk};
})(globalThis);
