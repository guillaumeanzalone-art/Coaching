(function(root){
'use strict';

const statues={
 violet:{name:'Blop Violet',floor:8,parts:4,stat:'damage',value:.03,label:'+3 % de dégâts',display:[565,874]},
 rouge:{name:'Roi Blop Rouge',floor:15,parts:5,stat:'hp',value:.05,label:'+5 % de PV maximum',display:[602,895]},
 jole:{name:'Joé',floor:20,parts:5,stat:'crit',value:.03,label:'+3 points de critique',display:[624,924]},
 noan:{name:'Noan',floor:20,parts:5,stat:'heal',value:.03,label:'+3 % de soins reçus',display:[876,878]},
 gwer:{name:'Gwerotaur',floor:30,parts:6,stat:'mastery',value:.05,label:'+5 % de maîtrise maximum',display:[893,909]},
 portier:{name:'Alexandre Portier',floor:38,parts:6,stat:'mastery',value:.03,label:'+3 % de maîtrise maximum',display:[927,975]},
 jonathan:{name:'Jonathan',floor:30,parts:6,stat:'ultimate',value:.05,label:'+5 % de dégâts de l’ultime',display:[893,943]},
};
const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
const hp=[1,1.10,1.21,1.34,1.48,1.63,1.79,1.96,2.14,2.33,2.54];
const damage=[1,1.08,1.16,1.24,1.33,1.43,1.54,1.65,1.77,1.90,2.04];
const gear=[1,1.2,1.4,1.65,2,2.4,2.8,3.3,3.8,4.4,5];
const targets=[15,15,20,20,25,25,30,30,30,30,30];
const difficulties=hp.map((value,rank)=>Object.freeze({
 rank,name:rank?'Tourment '+roman[rank]:'Normal',hp:value,damage:damage[rank],gear:gear[rank],target:targets[rank],
 eliteAffix:rank>=3,eliteSpeed:rank>=6?1+(rank-5)*.025:1,
 extra:rank>=7?1:0,eliteExtra:rank>=10?2:rank>=4?1:0,
}));
const maxLevel=60;
const clemence={rooms:3,extra:2};
const integer=(n,max=1e8)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
const difficulty=n=>difficulties[integer(n,difficulties.length-1)];
const ids=Object.keys(statues);
const pieces=(items,total)=>Array.isArray(items)?[...new Set(items.filter(n=>Number.isSafeInteger(n)&&n>=0&&n<total))].sort((a,b)=>a-b):[];

function normalize(raw,oldNormalDepth=0){
 const bricks={};
 for(const [id,d] of Object.entries(statues)){
  const found=pieces(raw?.bricks?.[id]?.found,d.parts);
  const placed=pieces(raw?.bricks?.[id]?.placed,d.parts).filter(n=>found.includes(n));
  if(found.length)bricks[id]={found,placed};
 }
 const records={};
 for(const d of difficulties){
  const saved=raw?.records?.[d.rank];
  if(integer(saved?.depth))records[d.rank]={depth:integer(saved.depth),seconds:integer(saved.seconds)};
 }
 const receipts={};
 for(const [key,items] of Object.entries(raw?.receipts||{})){
  if(!/^[a-f0-9-]{36}$/i.test(key)||!Array.isArray(items))continue;
  receipts[key]=ids.filter(id=>items.includes(id));
 }
 return {version:1,bricks,records,receipts,normalLegacy:integer(raw?.normalLegacy??oldNormalDepth),level:Math.max(1,integer(raw?.level,9999)),selected:difficulty(raw?.selected).rank};
}
const statueState=(s,id)=>s.bricks[id]||{found:[],placed:[]};
const complete=(s,id)=>statueState(s,id).placed.length===statues[id].parts;
function regions(id){
 const count=statues[id].parts,maxColumns=count<=6?2:Math.ceil(Math.sqrt(count));
 const height=Math.ceil(count/maxColumns),columnsAtTop=count%maxColumns||maxColumns;
 const edge=(index,total)=>Math.round(index*96/total);
 return Array.from({length:height},(_,row)=>{
  const columns=row===0?columnsAtTop:maxColumns;
  return Array.from({length:columns},(_,column)=>{
   const x=edge(column,columns),y=edge(row,height);
   return [x/96,y/96,(edge(column+1,columns)-x)/96,(edge(row+1,height)-y)/96];
  });
 }).flat();
}
function grant(s,id){
 if(!Object.hasOwn(statues,id))return null;
 const entry=statueState(s,id), next=Array.from({length:statues[id].parts},(_,i)=>i).find(i=>!entry.found.includes(i));
 if(next===undefined)return null;
 entry.found.push(next);s.bricks[id]=entry;return {id,index:next};
}
function place(s,id,index){
 if(!Object.hasOwn(statues,id))return false;
 const entry=statueState(s,id);
 if(!entry.found.includes(index)||entry.placed.includes(index))return false;
 entry.placed.push(index);return true;
}
function bonuses(s){
 const out={damage:0,hp:0,crit:0,heal:0,mastery:0,ultimate:0};
 for(const [id,d] of Object.entries(statues))if(complete(s,id))out[d.stat]+=d.value;
 return out;
}
function bossId(e,floor){
 if(!e||e.type!=='boss'||e.summoned||e.jonathanSummon||e.secret||e.dummy)return null;
 const id=e.statueId||e.blop||e.twin||(e.gwer?'gwer':e.jonathan?'jonathan':null);
 return id&&Object.hasOwn(statues,id)&&(statues[id].floor===floor||id==='gwer'&&e.gwer&&floor===25)?id:null;
}
function guestBricks(s,receipt){
 if(!receipt||typeof receipt.id!=='string'||!/^[a-f0-9-]{36}$/i.test(receipt.id)||!Array.isArray(receipt.brickBosses))return [];
 if(ids.every(id=>statueState(s,id).found.length>=statues[id].parts))return [];
 const out=[],seen=s.receipts[receipt.id]||[];
 for(const id of ids){
  if(!receipt.brickBosses.includes(id)||seen.includes(id))continue;
  seen.push(id);
  const piece=grant(s,id);if(piece)out.push(piece);
 }
 if(seen.length)s.receipts[receipt.id]=seen;
 return out;
}
function conquered(s,rank){return Math.max(s.records[rank]?.depth||0,rank===0?s.normalLegacy:0)}
function unlocked(s,rank){
 if(rank===0)return true;
 if(s.level<maxLevel||!difficulties[rank])return false;
 return difficulties.slice(0,rank).every(d=>conquered(s,d.rank)>=d.target);
}
function record(s,run){
 if(run.training||run.challenge||run.side||run.nightmare||run.start!==1)return false;
 const rank=difficulty(run.torment).rank,depth=integer(run.deepestCleared),seconds=Math.max(1,integer(Math.floor(run.seconds||0)));
 const before=s.records[rank];
 if(!depth||before&&(before.depth>depth||before.depth===depth&&before.seconds<=seconds))return false;
 s.records[rank]={depth,seconds};return true;
}
function clemenceOffered(floor,seed){
 return floor>=4&&((Math.imul((seed>>>0)^Math.imul(floor,0x27d4eb2d),0x85ebca6b)>>>0)%9===4);
}
root.VBEndgame={statues,difficulties,difficulty,maxLevel,clemence,normalize,statueState,regions,complete,grant,place,bonuses,bossId,guestBricks,conquered,unlocked,record,clemenceOffered};
})(globalThis);
