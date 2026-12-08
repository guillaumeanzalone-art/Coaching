(function(root){
'use strict';
const rooms={
 combat:{name:'Monstre',color:'#b8ccd2',icon:0,desc:'Combat standard'},
 elite:{name:'Monstre élite',color:'#f5ad72',icon:1,desc:'Ennemis renforcés'},
 event:{name:'Événement',color:'#c7a7f1',icon:2,desc:'Rencontre imprévisible'},
 rest:{name:'Repos',color:'#a9e3b2',icon:3,desc:'Récupération de PV'},
 camille:{name:'Chez Camille',color:'#f5ca7a',icon:4,desc:'Marchande · salle sûre'},
 pact:{name:'Sanctuaire interdit',color:'#deadcf',icon:5,desc:'Pacte facultatif'},
 boss:{name:'Boss',color:'#f28d90',icon:6,desc:'Combat obligatoire'},
 treasure:{name:'Cache de forge',color:'#ead48e',icon:7,desc:'Poussières de forge'},
 secret:{name:'Passage secret',color:'#a5ccf7',icon:8,desc:'Gardien facultatif'},
 return:{name:'Retour au village',color:'#bce1d7',icon:9,desc:'Sécuriser les essences'},
 checkpoint:{name:'Palier',color:'#e4c9a1',icon:10,desc:'Passage obligatoire'},
};
rooms['biome-event']=rooms.event;
const room=(id,variant)=>variant==='sentinel'
 ?{...rooms.secret,name:'Chambre de l’Oubliée',desc:'Défi facultatif'}
 :rooms[id]||rooms.combat;
const powerIcons={Braise:13,Givre:14,Tempête:15,Vitalité:16,Venin:17,Bastion:18,Combat:12};
const artDirectory='ui/run-art/';
const schoolArt={Braise:'ember',Givre:'frost',Tempête:'storm',Vitalité:'vitality',Venin:'corruption',Bastion:'bastion',Combat:'mastery'};
const individualArt={
 w_blade:'sword-art',w_awake_blade:'sword-art',w_dash:'power-blade-dance',w_orbit:'sword-art',w_rage:'fist-art',
 w_awake_rage:'fist-art',w_quake:'fist-art',w_guard:'bastion',w_awake_guard:'bastion',w_survivor:'vitality',
 w_execute:'fusion-reaper',w_blood:'vitality',w_cataclysm:'ember',w_storm:'fusion-warstorm',w_reaper:'fusion-reaper',
 w_titan:'fusion-titan',polar:'fusion-polar',wildfire:'fusion-wildfire',venomstorm:'fusion-venomstorm',
 bloodstone:'fusion-bloodstone',frostfire:'fusion-frostfire',infernalTrail:'ember',riposte:'mastery',
 bloodCurse:'corruption',royalGuard:'bastion',emberBerserk:'fist-art',goldenCadence:'storm',desperate:'power-last-breath',
};
const weaponArt={ember:'fire',rime:'ice',fang:'blood',chain:'storm'};
const atlas=typeof root.Image==='function'?Object.assign(new root.Image(),{src:'ui/run-icons.png'}):null;
function node(tag,className='',content){
 const element=root.document.createElement(tag);
 if(className)element.className=className;
 if(content!==undefined)element.textContent=content;
 return element;
}
function art(name,className='run-art'){
 const image=node('img',className);
 image.src=artDirectory+name+'.png';image.alt='';image.draggable=false;
 return image;
}
function powerArt(power,school,weapon){
 const affinity=weaponArt[power.id],style=weapon==='gloves'?'fist':weapon==='sword'?'sword':null;
 const name=affinity&&style?'power-'+style+'-'+affinity:individualArt[power.id]||(power.category==='synergy'?'synergy':schoolArt[school])||'mastery';
 return art(name,'run-art power-art');
}
function cardType(power){return power.awakening?'awakening':power.requires?'fusion':'power'}
function icon(index){
 const node=root.document.createElement('span');
 node.className='run-icon';
 node.setAttribute('aria-hidden','true');
 node.style.setProperty('--icon-offset',String(-index));
 return node;
}
function drawIcon(g,index,x,y,size){
 if(!atlas?.complete||atlas.naturalWidth!==304)return;
 g.drawImage(atlas,index*16,0,16,16,Math.round(x),Math.round(y),size,size);
}
function progress(current,cap){
 const meter=root.document.createElement('span');
 meter.className='power-progress';
 meter.setAttribute('role','img');
 meter.setAttribute('aria-label',current+' rangs acquis sur '+cap+(current<cap?', prochain rang '+(current+1):''));
 for(let i=0;i<cap;i++){
  const slot=root.document.createElement('i');
  slot.dataset.state=i<current?'filled':i===current?'next':'empty';
  if(cap===3)slot.textContent=['I','II','III'][i];
  meter.append(slot);
 }
 return meter;
}
function timer(seconds){
 const elapsed=Math.max(0,Math.floor(seconds||0));
 return Math.floor(elapsed/60)+' min '+String(elapsed%60).padStart(2,'0')+' s';
}
function ledgerRow(list,kind,label,value){
 const row=node('div','run-ledger-row');row.style.setProperty('--row-order',list.children.length);
 const term=node('dt');term.append(art(kind),node('span','',label));
 row.append(term,node('dd','',value));list.append(row);
}
function result(panel,data){
 const heading=panel.querySelector('h2'),back=panel.querySelector('[data-action="town"]');
 const sheet=node('section','run-result-sheet');sheet.dataset.outcome=data.success?'win':'loss';
 const header=node('header','run-result-header');
 header.append(art(data.success?'victory':'defeat'),heading,art('separator','run-result-divider'));
 const stats=node('dl','run-ledger');
 ledgerRow(stats,'floor','Étage atteint',data.depth);
 if(data.torment)ledgerRow(stats,'floor','Difficulté',data.torment);
 ledgerRow(stats,'room','Salles conquises',data.rooms);
 ledgerRow(stats,'kill','Éliminations',data.kills);
 if(data.bosses!==null)ledgerRow(stats,'boss','Boss vaincus',data.bosses);
 ledgerRow(stats,'clock','Temps d’expédition',timer(data.seconds));
 if(data.combos)ledgerRow(stats,'kill','Combos de duo',data.combos);
 if(data.champions)ledgerRow(stats,'boss','Champions vaincus',data.champions);
 const rewards=node('section','run-reward-sheet');
 const rewardsHeading=node('h3','','Butin et récompenses');
 rewardsHeading.prepend(art('reward'));
 const loot=node('dl','run-ledger');
 ledgerRow(loot,'essence','Essences de victoire',data.earned);
 ledgerRow(loot,'essence','Butin sécurisé',data.deposited);
 if(!data.success)ledgerRow(loot,'empty-bag','Essences perdues',data.loot-data.secured);
 if(data.deposited<data.secured)ledgerRow(loot,'empty-bag','Plafond atteint',data.secured-data.deposited);
 if(data.records.length)ledgerRow(loot,'record','Nouveaux records',data.records.join(' · '));
 if(data.dust)ledgerRow(loot,'reward','Poussières de première conquête',data.dust);
 rewards.append(rewardsHeading,loot);
 if(data.findCount){
  const finds=node('details','run-result-finds');
  finds.append(node('summary','',data.findCount+' objet'+(data.findCount===1?' trouvé':'s trouvés')));
  const items=node('ul');
  for(const item of data.finds){
   const line=node('li');
   if(item.image){const img=node('img','run-art');img.src=item.image;img.alt='';line.append(img)}
   line.append(node('span','',item.name),node('small','',item.grade));
   items.append(line);
  }
  if(items.children.length)finds.append(items);
  rewards.append(finds);
 }
 back.classList.add('run-result-return');
 back.replaceChildren(art('amore'),node('strong','','Retour à Amore'));
 sheet.append(header,stats,rewards,back);
 panel.replaceChildren(sheet);
 heading.tabIndex=-1;heading.focus?.({preventScroll:true});
}
root.VBRunUI={room,icon,art,powerArt,cardType,drawIcon,progress,powerIcons,result};
})(globalThis);
