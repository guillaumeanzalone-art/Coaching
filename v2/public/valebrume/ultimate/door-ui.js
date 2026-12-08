(function(root){
'use strict';
const themes={
 combat:{title:'Monstre',desc:'Vague de monstres du biome.',art:'combat'},
 elite:{title:'Monstre élite',desc:'Une vague renforcée menée par un champion.',art:'elite'},
 rest:{title:'Repos',desc:'Une fontaine pour reprendre des forces.',art:'rest'},
 camille:{title:'Chez Camille',desc:'Achète des préparations temporaires pour cette expédition.',art:'camille'},
 pact:{title:'Sanctuaire interdit',desc:'Propose un pacte et une malédiction pendant trois combats.',art:'pact'},
 event:{title:'Événement',desc:'Une rencontre imprévisible qui peut modifier la suite de ton expédition.',art:'event'},
 'biome-event':{title:'Événement du biome',desc:'Une rencontre propre à cette région du donjon.',art:'event'},
 boss:{title:'Boss',desc:'Le gardien impose un combat obligatoire.',art:'boss'},
 checkpoint:{title:'Palier',desc:'Le passage obligatoire vers le prochain palier.',art:'combat'},
 treasure:{title:'Cache de forge',desc:'Fouille la cache pour récolter des matériaux de forge.',art:'treasure'},
 secret:{title:'Passage secret',desc:'Un gardien facultatif protège ce passage.',art:'secret'},
 return:{title:'Retour à Amore',desc:'Termine l’expédition et sécurise le butin.',art:'return'},
};
function presentation(route,data){
 const type=route.id==='merchant'?'camille':route.id;
 const theme=themes[type]||themes.combat;
 const details=[];
 if(type==='elite'){
  if(data.affix)details.push(data.affix.name+' · '+data.affix.desc);
  if(data.extraElite>0)details.push('Tourment · +'+data.extraElite+' '+(data.extraElite===1?'renfort':'renforts'));
 }else if(type==='rest')details.push('Soin de base · 22 % des PV max.');
 else if(type==='pact'){
  if(data.curse)details.push(data.curse.desc);
  details.push('Pacte accompli · 8 poussières');
 }else if(type==='treasure')details.push('Récompense · 3 poussières');
 else if(type==='return')details.push(data.deposit+' essences à sécuriser');
 return {...theme,title:route.variant==='sentinel'?'Chambre de l’Oubliée':theme.title,
  color:root.VBRunUI.room(type,route.variant).color,details,type};
}
function node(tag,className='',label){
 const el=root.document.createElement(tag);
 if(className)el.className=className;
 if(label!==undefined)el.textContent=label;
 return el;
}
function picture(src,className){
 const el=node('img',className);
 el.src=src;el.alt='';el.draggable=false;
 return el;
}
function button(className,label,fn){
 const el=node('button',className,label);
 el.type='button';el.onclick=fn;
 return el;
}
function render(panel,data){
 panel.classList.add('route-panel');
 const sheet=node('section','route-sheet');
 sheet.setAttribute('role','dialog');
 sheet.setAttribute('aria-modal','true');
 sheet.setAttribute('aria-labelledby','route-title');
 const head=node('header','route-head');
 const title=node('h2','','Choisis ta prochaine porte');
 title.id='route-title';title.tabIndex=-1;
 const context=node('p','route-context','Étage '+data.floor+' · Destination étage '+(data.floor+1));
 const closeTop=button('route-close-top','×',data.close);
 closeTop.setAttribute('aria-label','Fermer le menu des portes');
 head.append(picture('ui/run-art/room.png','route-crest'),title,context,closeTop);
 const choices=node('div','route-grid');
 choices.setAttribute('aria-label','Destinations disponibles');
 choices.dataset.count=String(data.routes.length);
 const cards=data.routes.map((route,i)=>{
  const info=presentation(route,data);
  const card=button('route-card',undefined,()=>data.select(route));
  card.dataset.action='route-'+route.id;
  card.dataset.roomType=info.type;
  card.style.setProperty('--route-tone',info.color);
  const copy=node('span','route-copy');
  const direction=route.x==null?'':data.routes.length===3?['À gauche','Au centre','À droite'][i]:i===0?'À gauche':'À droite';
  const display=node('span','route-illustration');
  display.append(picture('ui/door-art/'+info.art+'.png','route-picture'));
  if(direction)display.append(node('span','route-position',direction));
  copy.append(node('strong','route-name',info.title),node('span','route-desc',info.desc));
  for(const detail of info.details)copy.append(node('span','route-modifier',detail));
  card.append(display,copy,node('span','route-enter',route.id==='return'?'Retour au village':'Emprunter le passage'));
  choices.append(card);
  return card;
 });
 const footer=node('footer','route-footer');
 footer.append(node('p','route-help',data.pendingLoot?'Tu peux fermer pour ramasser le butin resté au sol.':'Tu peux reprendre ton exploration et choisir plus tard.'));
 const closeBottom=button('route-close-bottom','Fermer',data.close);
 footer.append(closeBottom);
 sheet.append(head,choices,footer);
 panel.replaceChildren(sheet);
 sheet.onkeydown=event=>{
  if(event.key==='Tab'){
   const first=closeTop,last=closeBottom;
   if(event.shiftKey&&(event.target===first||event.target===title)){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&event.target===last){event.preventDefault();first.focus();}
   return;
  }
  const i=cards.indexOf(event.target);
  if(i<0)return;
  const next=event.key==='Home'?0:event.key==='End'?cards.length-1:
   event.key==='ArrowRight'?(i+1)%cards.length:event.key==='ArrowLeft'?(i+cards.length-1)%cards.length:-1;
  if(next>=0){event.preventDefault();cards[next].focus();}
 };
 title.focus({preventScroll:true});
}
root.VBDoorUI={render,presentation};
})(globalThis);
