(function(root){
'use strict';
const doc=()=>root.document;
function el(tag,cls='',text){
 const node=doc().createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=String(text);
 return node;
}
const symbols={bag:0,equipment:1,sword:2,armor:3,hat:4,boots:5,cape:6,amulet:7,cards:8,consumable:9,materials:10,lock:11,essence:12,gloves:13,bow:14,staff:15,sort:16};
const aliases={dagger:'sword',axe:'sword',spear:'sword',crossbow:'bow',card:'cards',all:'bag',weapons:'sword',accessories:'amulet'};
function icon(kind){
 const i=el('span','arsenal-icon');
 i.style.setProperty('--icon-offset',String(-(symbols[aliases[kind]||kind]??0)));
 i.setAttribute('aria-hidden','true');
 return i;
}
function button(text,action,cls='',image){
 const b=el('button',cls);b.type='button';
 if(image)b.append(icon(image));
 if(text)b.append(el('span','',text));
 b.onclick=action;return b;
}
function illustration(entry){
 const src=root.VBGroundLoot?.artPath(entry.item);
 if(!src)return icon(entry.kind);
 const img=el('img','arsenal-icon arsenal-illustration');
 img.src=src;img.alt='';
 return img;
}
const category=[['all','Tout'],['weapons','Armes'],['armor','Armures'],['accessories','Accessoires'],['cards','Cartes'],['consumable','Consommables'],['materials','Matériaux']];
const titles={weapon:'Arme',armor:'Armure',hat:'Coiffe',boots:'Bottes',cape:'Cape',amulet:'Amulette'};
const statsLabels={hp:'PV max',damage:'Puissance',armor:'Armure',haste:'Cadence',speed:'Déplacement',crit:'Chance critique',critDamage:'Dégâts critiques',physicalResist:'Résistance physique',fireResist:'Résistance feu',darkResist:'Résistance Ténèbres',drop:'Bonus de drop',healing:'Soins reçus',steal:'Vol de vie',reduce:'Réduction des dégâts',range:'Portée',period:'Intervalle d’attaque'};
const format=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n);
const rates=new Set(['haste','crit','critDamage','physicalResist','fireResist','darkResist','drop','healing','steal','reduce']);
const amount=(key,n)=>format(rates.has(key)?n*100:n)+(rates.has(key)?' %':key==='period'?' s':'');
const selectedTone=(b,tone)=>b.style.setProperty('--item-tone',tone);
function entries(ctx){
 const B=root.VBBlops,bag=ctx.bag;
 const items=bag.gear.map((item,i)=>({
  id:item.id,item,kind:item.kind,name:B.name(item),color:B.grade(item).color,rarity:B.grade(item).name==='Unique'?8:item.rarity,
  enchant:item.enchant,quantity:1,order:i,group:B.weapons[item.kind]?'weapons':item.kind==='armor'?'armor':'accessories'
 }));
 for(const [id,value] of Object.entries(bag.cards)){
  if(value>0)items.push({id:'card:'+id,name:B.cards[id].name,card:id,color:'#c8abf0',kind:'cards',group:'cards',quantity:value,order:0});
 }
 for(const entry of ctx.supplies)if(entry.quantity>0)items.push(entry);
 return items;
}
function itemTile(entry,ctx,onClick){
 const b=button('',onClick,'arsenal-tile');
 selectedTone(b,entry.color||'#969898');
 b.append(illustration(entry));
 b.title=entry.name;
 b.setAttribute('aria-label',entry.name+(entry.quantity>1?' ×'+entry.quantity:''));
 if(entry.quantity>1)b.append(el('b','arsenal-quantity',entry.quantity));
 const item=entry.item;
 if(item){
  if(item.enchant)b.append(el('b','arsenal-enhancement','+'+item.enchant));
  if(ctx.bag.equipped[item.kind]===item.id)b.append(el('i','arsenal-equipped','✓'));
  if(item.fresh)b.append(el('i','arsenal-fresh'));
  if(item.locked)b.append(el('i','arsenal-lock', '◆'));
 }
 return b;
}
function statList(data,comparison){
 const list=el('dl','arsenal-stats');
 for(const [key,value] of Object.entries(data)){
  if(!statsLabels[key]||!Number.isFinite(value))continue;
  const delta=comparison?value-comparison[key]:0;
  list.append(el('dt','',statsLabels[key]));
  const valueEl=el('dd',delta>1e-8?'positive':delta<-1e-8?'negative':'',comparison?
   (Math.abs(delta)<1e-8?'—':(delta>0?'↑ +':'↓ ')+amount(key,delta)):amount(key,value));
  if(comparison&&key==='period')valueEl.className=delta<0?'positive':delta>0?'negative':'';
  list.append(valueEl);
 }
 return list;
}
function itemPage(entry,ctx,close,refresh){
 const box=el('section','arsenal-detail'),B=root.VBBlops;
 const head=el('header','arsenal-detail-head');
 head.append(illustration(entry),el('h3','',entry.name),button('Retour',close,'arsenal-close'));
 box.append(head);
 if(entry.card){
  const card=B.cards[entry.card];
  if(card.description)box.append(el('p','',card.description));
  box.append(el('p','',B.bonusText(card.bonus)),el('p','','Quantité : '+entry.quantity+' · Drop de base : '+format(card.rate*100)+' %'));
  return box;
 }
 if(!entry.item){box.append(el('p','','Quantité : '+entry.quantity));return box}
 const item=entry.item,grade=B.grade(item),info=B.itemInfo(item),template=info.template;
 const usable=!item.legacy&&B.usable(item.kind,ctx.role);
 selectedTone(box,grade.color);
 box.append(el('p','arsenal-rarity',grade.name+' · '+(B.weapons[item.kind]?.name||titles[item.kind]||item.kind)+' · Amélioration +'+item.enchant));
 if(!usable)box.append(el('p','arsenal-lore','Pièce de collection · incompatible avec Anzalone.'));
 box.append(el('p','',B.bonusText(info.base)||'Aucun bonus de base chiffré'),el('p','arsenal-attrait',info.attrait));
 if(template?.passive)box.append(el('strong','arsenal-passive',template.passive),el('p','',template.details));
 if(ctx.lore(info.source,item))box.append(el('p','arsenal-lore',ctx.lore(info.source,item)));
 if(info.source)box.append(el('p','','Origine : '+ctx.monster(info.source)+' · Drop de base : '+format(template.rate*100)+' % par élimination'));
 const active=ctx.bag.equipped[item.kind]===item.id;
 if(!active&&usable){
  const current=B.activeWeapon(ctx.bag,ctx.role);
  const different=B.weapons[item.kind]&&(current?.kind||ctx.defaultWeapon)!==item.kind;
  const before=ctx.stats(),next=ctx.compare(item.id);
  if(next){
   box.append(el('h4','','Si équipé'));
   if(different){
    box.append(el('p','','Styles différents : '+(B.weapons[current?.kind||ctx.defaultWeapon]?.name||'Mains nues')+' → '+B.weapons[item.kind].name+'. Portée '+before.range+' → '+next.range+' · intervalle '+amount('period',before.period)+' → '+amount('period',next.period)+'.'));
    delete next.range;delete next.period;
   }
   box.append(statList(next,before));
  }
 }
 box.append(el('h4','','Cartes '+item.cards.length+' / '+grade.slots));
 for(const [i,id] of item.cards.entries()){
  const card=B.cards[id],r=el('div','arsenal-card-row');
  if(card)r.append(el('span','',card.name+' · '+B.bonusText(card.bonus)),button('Retirer',()=>{if(ctx.unsocket(item.id,i))refresh()}));
  else r.append(el('span','','Carte ancienne conservée'));
  box.append(r);
 }
 if(!item.legacy&&item.cards.length<grade.slots){
  const available=Object.keys(B.cards).filter(id=>ctx.bag.cards[id]>0);
  if(available.length){
   const selector=el('select','arsenal-select'),label=el('label','arsenal-card-row');
   selector.setAttribute('aria-label','Carte à sertir');
   for(const id of available){const option=el('option','',B.cards[id].name+' ×'+ctx.bag.cards[id]);option.value=id;selector.append(option)}
   label.append(selector,button('Sertir',()=>{if(ctx.socket(item.id,selector.value))refresh()}));box.append(label);
  }
 }
 const actions=el('div','arsenal-actions');
 const equip=button(active?'Déséquiper':'Équiper',()=>{if(ctx.equip(item.id))refresh()},'','equipment');
 equip.disabled=!usable;actions.append(equip);
 const lock=button(item.locked?'Déverrouiller':'Verrouiller',()=>{ctx.lock(item);refresh()},'','lock');
 lock.setAttribute('aria-pressed',String(!!item.locked));actions.append(lock);
 if(ctx.canForge&&usable)actions.append(button('Améliorer',()=>ctx.forge(item.id),'','materials'));
 box.append(actions);
 return box;
}
function renderInventory(panel,ctx,state,firstTab='bag'){
 const B=root.VBBlops;
 state.tab=firstTab;
 let paint;
 function render(){
  const items=entries(ctx);
  const shell=el('div','arsenal-shell'),bar=el('header','arsenal-bar');
  const tabs=el('nav','arsenal-tabs');tabs.setAttribute('aria-label','Inventaire et équipement');
  for(const [kind,text] of [['equipment','Équipement'],['bag','Inventaire']]){
   const b=button(text,()=>{state.tab=kind;state.selected=null;render()},'',kind);
   b.setAttribute('aria-pressed',String(state.tab===kind));tabs.append(b);
  }
  bar.append(tabs);
  if(ctx.collection)bar.append(button('Album',ctx.collection,'arsenal-close','cards'));
  bar.append(button('Fermer',ctx.close,'arsenal-close'));
  shell.append(bar);
  const body=el('div','arsenal-body');body.dataset.tab=state.tab;
  const equipment=el('section','arsenal-equipment'),inventory=el('section','arsenal-inventory');
  const select=entry=>{state.selected=entry.id;if(entry.item?.fresh){delete entry.item.fresh;ctx.persist()}render()};
  const selected=items.find(e=>e.id===state.selected);
  if(selected){
   const list=el('section','arsenal-inventory arsenal-inventory-detail'),grid=el('div','arsenal-grid');
   for(const entry of items.filter(e=>state.category==='all'||e.group===state.category).slice(0,state.limit)){
    const tile=itemTile(entry,ctx,()=>select(entry));tile.setAttribute('aria-pressed',String(entry===selected));grid.append(tile);
   }
   list.append(grid);
   body.append(list,itemPage(selected,ctx,()=>{state.selected=null;render()},render));
   body.dataset.detail='true';
  }else{
   const frame=el('div','arsenal-character');
   const canvas=el('canvas','arsenal-portrait');canvas.width=112;canvas.height=112;
   canvas.setAttribute('aria-label','Aperçu du personnage');
   const turn=button('Pivoter',()=>{state.face=(state.face+1)%8;draw()},'arsenal-turn');
   frame.append(canvas,turn);
   const slots=el('div','arsenal-slots'),slotsList=[['weapon',B.activeWeapon(ctx.bag,ctx.role)],...['armor',...B.accessorySlots].map(kind=>[kind,ctx.bag.gear.find(e=>e.id===ctx.bag.equipped[kind])])];
   for(const [kind,item] of slotsList){
    const entry=item?items.find(e=>e.item===item):{kind:kind==='weapon'?'sword':kind,name:titles[kind],quantity:0};
    const slot=itemTile(entry,ctx,()=>{
     if(item)select(entry);else{state.category=kind==='weapon'?'weapons':kind==='armor'?'armor':'accessories';state.tab='bag';render()}
    });
    slot.append(el('small','arsenal-slot-name',titles[kind]));slots.append(slot);
   }
   const split=el('div','arsenal-stand');split.append(frame,slots);
   const data=ctx.stats();
   equipment.append(split,statList(data));
   if(data.cards)equipment.append(el('p','arsenal-bonus','Cartes · '+data.cards));
   if(data.gear)equipment.append(el('p','arsenal-bonus','Équipement · '+data.gear));
   if(data.set)equipment.append(el('p','arsenal-bonus','Ensemble · '+data.set+' · +12 % de dégâts'));
   const filters=el('nav','arsenal-categories');
   filters.setAttribute('aria-label','Catégories');
   for(const [id,label] of category){
    const b=button('',()=>{state.category=id;state.limit=60;render()},'',id);
    b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(state.category===id));filters.append(b);
   }
   const tools=el('label','arsenal-sort');tools.append(icon('sort'),el('span','','Trier'));
   const search=el('input','arsenal-search');
   search.type='search';search.placeholder='Rechercher un objet';search.setAttribute('aria-label','Rechercher un objet');
   search.value=state.search||'';
   search.oninput=()=>{state.search=search.value;state.limit=60;render();const field=panel.querySelector('.arsenal-search');field?.focus();field?.setSelectionRange(state.search.length,state.search.length)};
   const sort=el('select','arsenal-select');
   for(const [id,name] of [['rarity','Rareté'],['type','Type'],['date','Obtention'],['enchant','Amélioration']]){
    const opt=el('option','',name);opt.value=id;sort.append(opt);
   }
   sort.value=state.sort;sort.onchange=()=>{state.sort=sort.value;render()};tools.append(sort);
   const query=(state.search||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
   const visible=items.filter(e=>(state.category==='all'||e.group===state.category)&&e.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query));
   const order={rarity:(a,b)=>(b.rarity??-1)-(a.rarity??-1),type:(a,b)=>a.kind.localeCompare(b.kind),date:(a,b)=>(b.order??0)-(a.order??0),enchant:(a,b)=>(b.enchant||0)-(a.enchant||0)};
   visible.sort((a,b)=>order[state.sort](a,b)||a.name.localeCompare(b.name,'fr'));
   const grid=el('div','arsenal-grid');
   for(const entry of visible.slice(0,state.limit))grid.append(itemTile(entry,ctx,()=>select(entry)));
   for(let i=visible.length;i<20;i++)grid.append(el('span','arsenal-empty'));
   inventory.append(filters,search,tools,grid);
   if(visible.length>state.limit)inventory.append(button('Afficher davantage',()=>{state.limit+=60;render()}));
   body.append(equipment,inventory);
   const paintId=paint={};
   function draw(t=0){
    if(paint===paintId)ctx.preview(canvas,state.face,t);
   }
   draw();
   if(!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches&&root.requestAnimationFrame){
    let last=-100;
    const animate=t=>{
     if(paint!==paintId||!canvas.isConnected||!ctx.open())return;
     if(t-last>95){draw(t/1000);last=t}
     root.requestAnimationFrame(animate);
    };
    root.requestAnimationFrame(animate);
   }
  }
  shell.append(body);panel.replaceChildren(shell);
 }
 render();
}
function victory(panel,data){
 const content=el('div','victory-content'),header=el('header','victory-banner');
 header.append(el('span','victory-rune','◆'),el('h2','','Victoire'),el('span','victory-rune','◆'));
 const title=el('div','victory-title');
 title.append(el('strong','',data.name),el('span','','Étage '+data.floor));
 const rewards=el('div','victory-rewards');
 for(const [kind,amount,label] of [['essence',data.secured,'Essences acquises'],['bag',data.risk,'Butin à risque'],['equipment',data.yield+' %','Rendement actuel']]){
  const cell=el('div','victory-stat');cell.append(icon(kind),el('strong','',amount),el('small','',label));rewards.append(cell);
 }
 const gauge=el('div','victory-gauge');
 gauge.append(root.VBRunUI.progress(Math.min(data.streak,9),10),el('b','',(data.yield+15)+' % au prochain palier'));
 const choices=el('div','victory-choices');
 for(const [picture,kind,label,sub,extra,fn] of [
  ['amore-victory','lock','Retour en ville','Sécuriser le butin','+'+data.deposit+' essences mises à l’abri',data.return],
  ['depth-victory','equipment','Descendre','Défier les profondeurs','+15 points de rendement',data.descend]
 ]){
  if(!fn)continue;
  const b=button('',fn,'victory-card');
  const img=el('img');img.src='dungeon-art/'+picture+'.png';img.alt='';
  const caption=el('span','victory-card-caption');caption.append(icon(kind),el('strong','',label),el('small','',sub),el('b','',extra));
  b.append(img,caption);choices.append(b);
 }
 content.append(header,title,rewards,gauge,choices);
 if(data.collect)content.append(button('Ramasser le butin',data.collect,'victory-recover','bag'));
 panel.replaceChildren(content);
}
root.VBArsenalUI={icon,renderInventory,victory};
})(globalThis);
