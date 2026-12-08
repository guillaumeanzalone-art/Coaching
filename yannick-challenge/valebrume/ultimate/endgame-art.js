(function(root){
'use strict';

const assets='endgame-art/';
const path=name=>assets+name+'.png';
const images=new Map();
function image(name){
 if(!images.has(name)&&typeof root.Image==='function'){
  const img=new root.Image();img.src=path(name);images.set(name,img);
 }
 return images.get(name);
}
function prepareNpc(name){image(name);image(name+'-motion');if(name==='marvin'||name==='clara')root.VBChapterArt?.preload(name);}
function drawNpc(g,name,x,y,clock,size=64){
 const art=root.VBChapterArt;
 if(art&&(name==='marvin'||name==='clara')){
  const clip=clock?'gesture':'base',frame=art.sequence(name,clip,clock,true);
  if(art.draw(g,name,clip,'south',frame,x,y,size/64))return true;
 }
 const still=image(name),sheet=image(name+'-motion');
 if(clock&&sheet?.complete&&sheet.naturalWidth===576){
  const frame=Math.floor(clock*6)%9;
  if(root.VBFeet)root.VBFeet.draw(g,sheet,frame*64,0,64,64,x,y,size/64);
  else g.drawImage(sheet,frame*64,0,64,64,Math.round(x-size/2),Math.round(y-size),size,size);
  return true;
 }
 if(!still?.complete||!still.naturalWidth)return false;
 if(root.VBFeet)root.VBFeet.draw(g,still,0,0,64,64,x,y,size/64);
 else g.drawImage(still,Math.round(x-size/2),Math.round(y-size),size,size);
 return true;
}
function drawDisplay(g,id,x,y,complete=true){
 const base=image('pedestal'),statue=image(id);
 if(base?.complete&&base.naturalWidth)g.drawImage(base,x-34,y-39,68,45);
 if(complete&&statue?.complete&&statue.naturalWidth)g.drawImage(statue,x-30,y-76,60,60);
}
function displays(state,includeEmpty=false){
 const End=root.VBEndgame;
 return Object.entries(End.statues).flatMap(([id,statue])=>{
  const complete=End.complete(state,id);
  if(!statue.display||!complete&&!includeEmpty)return [];
  return [{id,x:statue.display[0],y:statue.display[1],complete}];
 });
}

function node(tag,cls='',text){const n=root.document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function picture(name,cls='endgame-image'){
 const n=node('img',cls);n.src=path(name);n.alt='';n.draggable=false;return n;
}
function sprite(name){
 const n=node('span','endgame-npc-sprite');n.dataset.actor=name;n.setAttribute('aria-hidden','true');return n;
}
function button(text,action,cls='endgame-button'){
 const n=node('button',cls,text);n.type='button';n.onclick=action;return n;
}
function workshop(panel,state,onPlace,onBack){
 const End=root.VBEndgame;
 let current=Object.keys(End.statues).find(id=>End.statueState(state,id).found.some(n=>!End.statueState(state,id).placed.includes(n)))||'violet';
 let hand=null,last=null;
 const title=node('h2','','Atelier des briques');
 const sheet=node('section','workshop-sheet'),nav=node('nav','workshop-statues'),display=node('div','workshop-display');
 const back=button('Retour à Clara',onBack);
 nav.setAttribute('aria-label','Statues de boss');
 sheet.append(nav,display);panel.replaceChildren(title,sheet,back);panel.classList.add('endgame-panel','vb-workshop');
 function render(){
  const definition=End.statues[current],entry=End.statueState(state,current),done=End.complete(state,current);
  const statue=picture(current,'workshop-ghost'),board=node('div','workshop-board');
  board.dataset.complete=String(done);statue.classList.toggle('is-complete',done);board.append(statue);
  nav.replaceChildren(...Object.entries(End.statues).map(([id,data])=>{
   const total=End.statueState(state,id).placed.length;
   const b=button(data.name,()=>{current=id;hand=null;last=null;render();display.querySelector('h3')?.focus()},'workshop-tab');
   b.prepend(picture(id));b.append(node('small','',total+'/'+data.parts));
   b.dataset.statue=id;b.setAttribute('aria-pressed',String(id===current));return b;
  }));
  if(!done)End.regions(current).forEach(([x,y,w,h],index)=>{
   const placed=entry.placed.includes(index);
   const slot=button('',()=>{
    if(hand!==index||!onPlace(current,index))return;
    last=index;hand=null;render();display.querySelector('.workshop-message').focus();
   },'workshop-slot');
   slot.dataset.slot=index;slot.dataset.placed=String(placed);slot.dataset.match=String(hand===index);
   slot.disabled=placed;slot.setAttribute('aria-label','Emplacement '+(index+1)+(placed?' · placé':''));
   for(const [key,value] of Object.entries({left:x,top:y,width:w,height:h}))slot.style[key]=value*100+'%';
   if(placed)slot.append(picture(current+'-piece-'+index));
   else slot.append(node('span','',index+1));
   if(last===index)slot.classList.add('recent');
   board.append(slot);
  });
  if(last!==null){
   const glow=picture('build-sparks','workshop-sparks');
   if(done)glow.classList.add('last-piece');
   board.append(glow);
  }
  const mat=node('div','workshop-assembly');mat.append(board,picture('pedestal','workshop-plinth'));
  const details=node('div','workshop-details'),heading=node('h3','',definition.name);heading.tabIndex=-1;
  const bonus=node('strong','workshop-bonus',definition.label+(done?' · actif':''));
  const progress=node('p','',entry.placed.length+' / '+definition.parts+' posées · '+entry.found.length+' récupérées');
  const hint=node('p','workshop-message',done?'Statue terminée. Elle est exposée à Amore.':hand!==null?'Choisis l’emplacement '+(hand+1)+'.':entry.found.some(i=>!entry.placed.includes(i))?'Choisis une pièce, puis son emplacement.':'Vaincs '+definition.name+' à l’étage '+definition.floor+' pour récupérer une pièce.');
  hint.tabIndex=-1;hint.setAttribute('role','status');
  const tray=node('div','workshop-tray');
  for(let i=0;i<definition.parts;i++){
   const found=entry.found.includes(i),placed=entry.placed.includes(i);
   const brick=button('',()=>{hand=hand===i?null:i;last=null;render();display.querySelector('[data-match="true"]')?.focus()},'workshop-piece');
   brick.disabled=!found||placed;brick.setAttribute('aria-pressed',String(hand===i));
   brick.setAttribute('aria-label','Pièce '+(i+1)+(placed?' · posée':found?' · disponible':' · manquante'));
   brick.append(picture(current+'-piece-'+i),node('span','',i+1));tray.append(brick);
  }
  details.append(heading,bonus,progress,tray,hint);
  if(last!==null)details.append(sprite('clara'));
  display.replaceChildren(mat,details);
 }
 render();
}
function emblem(rank){return rank===0?'torment-basic':rank>=8?'torment-apex':rank>=4?'torment-ascendant':'torment-emblem'}
function torment(panel,state,onSet,onBack){
 const End=root.VBEndgame;let focused=state.selected;
 const title=node('h2','','Marvin · Tourments'),controls=node('div','torment-choices'),content=node('section','torment-body');
 controls.setAttribute('aria-label','Difficultés du Donjon Ultime');
 panel.replaceChildren(title,controls,content,button('Retour à Amore',onBack));panel.classList.add('endgame-panel','vb-torment');
 function render(){
  const d=End.difficulty(focused),canChoose=End.unlocked(state,focused);
  controls.replaceChildren(...End.difficulties.map(tier=>{
   const b=button('',()=>{focused=tier.rank;render();controls.querySelector('[aria-pressed="true"]')?.focus()},'torment-medal');
   b.append(picture(emblem(tier.rank)),node('span','',tier.rank?tier.name.slice(9):'Normal'));
   b.dataset.tier=tier.rank;b.dataset.locked=String(!End.unlocked(state,tier.rank));
   b.dataset.conquered=String(End.conquered(state,tier.rank)>=tier.target);
   b.setAttribute('aria-pressed',String(focused===tier.rank));
   b.setAttribute('aria-label',tier.name+(tier.rank===state.selected?' · sélectionné':'')+(!End.unlocked(state,tier.rank)?' · verrouillé':''));return b;
  }));
  const host=node('div','torment-host');host.append(sprite('marvin'),node('strong','','Niveau permanent '+state.level));
  const sheet=node('div','torment-description'),numbers=node('dl','torment-numbers');
  const multiplier=n=>'×'+n.toLocaleString('fr-FR',{maximumFractionDigits:2});
  for(const [name,value] of [['PV ennemis',d.hp],['Dégâts ennemis',d.damage],['Drop équipement',d.gear]]){
   const line=node('div');line.append(node('dt','',name),node('dd','',multiplier(value)));numbers.append(line);
  }
  const previous=End.difficulty(d.rank-1);
  const goal=!d.rank?'Disponible dès le départ.':'Niveau permanent '+End.maxLevel+' et étage '+previous.target+' conquis en '+previous.name+'.';
  const conditions=[d.eliteAffix?'Affixe dans chaque salle élite':null,d.eliteSpeed>1?'Vitesse des élites '+multiplier(d.eliteSpeed):null,d.extra?'+'+d.extra+' monstre en salle ordinaire':null,d.eliteExtra?'+'+d.eliteExtra+' en salle élite':null].filter(Boolean).join(' · ');
  const depth=End.conquered(state,d.rank),record=state.records[d.rank];
  const set=button(d.rank===state.selected?'Sélection actuelle':'Choisir '+d.name,()=>{if(onSet(d.rank))render()});
  set.disabled=!canChoose||d.rank===state.selected;
  sheet.append(node('h3','',d.name),numbers,node('p','',goal),node('p','',conditions||'Rencontres standards.'),node('p','torment-record',depth?'Record solo · étage '+depth+' conquis'+(record?.depth===depth&&record.seconds?' en '+Math.floor(record.seconds/60)+' min '+record.seconds%60+' s':''):'Aucun étage conquis dans cette difficulté.'),set);
  content.replaceChildren(host,sheet);
 }
 render();
}
function townArtReady(state){
 const placed=state?displays(state).map(d=>d.id):[];
 const art=root.VBChapterArt;
 return Promise.all(['clara','marvin','pedestal',...placed].map(id=>image(id).decode()).concat(
  art?['clara','marvin'].map(id=>art.image(id+'/base.png').decode()):[]));
}
root.VBEndgameArt={path,prepareNpc,drawNpc,drawDisplay,displays,workshop,torment,townArtReady};
})(globalThis);
