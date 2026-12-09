(function(root){
'use strict';
const techniques=[
 ['seismic','Frappe sismique','⊙'],['thrust','Estoc perçant','↟'],['mark','Marque du chasseur','◎'],
 ['warCry','Cri de guerre','✺'],['parry','Parade au bouclier','⛨'],['charge','Charge','➤'],['spectral','Frappe spectrale','✦'],
];
const slots=Object.freeze(['primary']);
const lessonPath=Object.freeze(Array.from({length:10},(_,i)=>'force-'+(i+1)));
const hasTechnique=(id,known)=>techniques.some(([key])=>key===id)&&known(id);
function normalize(raw,known){
 const assignments={};
 for(const slot of slots){
  const choice=raw?.loadout?.[slot];
  assignments[slot]=hasTechnique(choice,known)?choice:null;
 }
 if(!raw?.loadout)assignments.primary=techniques.find(([id])=>known(id))?.[0]||null;
 const lesson=Number.isInteger(raw?.lesson)&&raw.lesson>=1&&raw.lesson<=4?raw.lesson:0;
 return {assignments,lesson};
}
function equip(tree,slot,id,known){
 if(!slots.includes(slot)||id!==null&&!hasTechnique(id,known))return false;
 tree.loadout[slot]=id;
 if(tree.lesson===2&&slot==='primary'&&id==='seismic')tree.lesson=3;
 return true;
}
function startLesson(tree,wallet,hasNode,nodes){
 if(tree.lesson!==0)return false;
 const needed=nodes.reduce((total,node)=>total+(lessonPath.includes(node.id)&&!hasNode(node.id)?node.cost:0),0);
 wallet.essence=Math.max(needed,wallet.essence);
 tree.lesson=1;
 return true;
}
root.VBSkillLoadout={techniques,slots,lessonPath,normalize,equip,startLesson};
})(globalThis);
