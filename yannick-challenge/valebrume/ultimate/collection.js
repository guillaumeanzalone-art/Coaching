(function(root){
'use strict';
const B=root.VBBlops,X=root.VBExpansion,U=root.VBUndead;
const color={rose:'#ff9db7',orange:'#f2a060',ambre:'#e4b66e',cyan:'#9ddae9',bleu:'#82c5f8',vert:'#a7d18b',violet:'#cca3f5',rouge:'#ffad7e'};
const zones={
 forest:'Forêt des Malices',crypt:'Catacombes oubliées',graveyard:'Profondeurs maudites',cinder:'Terres de Cendre',
 void:'Néant',nightmare:'Cauchemar',secret:'Rencontres secrètes',side:'Donjons secondaires'
};
const labels={
 slash:'Entaille d’os',bone:'Entaille chargée',claw:'Doubles griffes',pounce:'Bond empoisonné',
 orb:'Orbe de ténèbres',blink:'Téléportation',haunt:'Explosion spectrale',
 axe:'Coup de hache',crush:'Écrasement et onde de choc',armored:'Charge blindée',
 'gwer-crush':'Écrasement','gwer-charge':'Charge du Minotaure','gwer-curse':'Vague maudite',
 'magma-slam':'Poings de magma','magma-wave':'Onde de braise'
};
const bossAttacks={
 violet:'Splash gélatineux, pluie de poison, triple charge et saut de reproduction',
 rouge:'Déluge royal, Royaume empoisonné, Charge royale, Reproduction massive, Protection royale et Explosion du royaume',
 jole:'Escadrille, Tempête aérienne, Vol circulaire et Investissement risqué',
 noan:'Pluie de burgers, Livraison express, Buffet à volonté, Dette alimentaire et Thanksgiving'
};
const pct=new Intl.NumberFormat('fr-FR',{style:'percent',maximumFractionDigits:4});
const filters=(bag,id)=>{
 const available=bag.cards[id]||0;
 const socketed=bag.gear.reduce((n,item)=>n+item.cards.filter(card=>card===id).length,0);
 return {available,socketed,total:available+socketed,known:bag.discoveredCards?.[id]===true||available+socketed>0};
};
function encounter(id){
 const roster=root.VBChapterRoster;
 const custom=roster&&Object.entries(roster.boss).find(([,v])=>v.id===id&&v.implemented&&v.hp);
 const lava=roster?.lava[id];
 if(custom||lava){
  const floor=custom?Number(custom[0]):lava.first;
  const zone=floor<=30?'crypt':floor<=45?'cinder':'void';
  const floors=custom?[floor]:Array.from({length:lava.last-floor+1},(_,i)=>floor+i).filter(f=>!roster.custom(f));
  const sample={chapterKind:id,type:custom?'boss':'wolf'};
  return {zone,areas:[zone],floors,boss:!!custom,hp:root.VBEncounterHealth.hp(sample,floor),attacks:roster.attacks[id],cardId:B.cardForEnemy(sample,floor)};
 }
 const blop=Object.hasOwn(B.colors,id),undead=Object.hasOwn(U.catalogue,id);
 const floors=Object.entries(blop?B.floors:undead?U.waves:{}).filter(([,v])=>v?.includes(id)).map(([f])=>Number(f));
 const fixed={rouge:15,jole:root.VBTwins.FLOOR,noan:root.VBTwins.FLOOR,jonathan:root.VBJonathan.CONFIG.floor,gwer:25};
 const floor=fixed[id]||/^(boss|night)(\d+)$/.exec(id)?.[2];
 if(floor)floors.push(Number(floor));
 if(id==='spectre'||id==='revenant')floors.push(25);
 const unique=[...new Set(floors)].sort((a,b)=>a-b);
 const pack=Object.hasOwn(X.enemies,id)?X.enemies[id]:null;
 const zone=blop?'forest':undead?'crypt':Object.hasOwn(X.secrets,id)?'secret':Object.hasOwn(X.sideDungeons,id)?'side':
  id.startsWith('night')?'nightmare':floor>=46||['prism','shade','hollow'].includes(id)?'void':
  floor>=31||pack?'cinder':X.isGraveyardFloor(floor)?'graveyard':'crypt';
 const boss=id==='violet'||id==='rouge'||!!floor||zone==='secret'||zone==='side';
 const hpEntry=blop?{blop:id,type:boss?'boss':'slime'}:undead?{undead:id,type:U.catalogue[id].type}:
  id==='jole'||id==='noan'?{twin:id}:id==='jonathan'?{jonathan:true}:pack?{expansionKind:id,type:pack.type}:
  boss?{type:'boss',...(zone==='secret'?{secret:id}:{})}:null;
 const base=unique[0]||(zone==='cinder'?31:zone==='void'?46:null);
 const hp=hpEntry&&(base||zone==='side')?root.VBEncounterHealth.hp(hpEntry,base||3,{side:zone==='side'?id:null}):null;
 const attacks=bossAttacks[id]||root.VBMonsterMotion?.patterns[id]?.map(a=>labels[a.id]).join(', ')||
  (blop?'Projections de gelée et éclaboussures':null);
 const areas=undead?[...new Set(unique.map(f=>X.isGraveyardFloor(f)?'graveyard':'crypt'))]:[zone];
 const cardId=hpEntry&&base?B.cardForEnemy(hpEntry,base):null;
 return {zone,areas,floors:unique,boss,hp,attacks,cardId};
}
function dropLocation(id){
 const {areas,floors}=encounter(id);
 const position=floors.length?' · Étage'+(floors.length===1?' ':'s ')+floors.join(', '):'';
 return areas.map(zone=>zones[zone]).join(', ')+position;
}
function node(tag,cls='',text){
 const el=root.document.createElement(tag);el.className=cls;
 if(text!==undefined)el.textContent=String(text);
 return el;
}
function action(label,fn,cls='',disabled=false){
 const b=node('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b;
}
const manifest=()=>root.VBCardAssets||{};
function picture(id,{known=true,animated=false,card=true}={}){
 const frame=node('div','vb-collection-picture');
 frame.dataset.known=String(known);
 frame.style.setProperty('--collect-tone',color[id]||'#b9a2c6');
 const entry=known&&manifest()[id],bg=entry?.path;
 if(bg){const img=node('img','vb-collection-bg');img.src=bg;img.alt='';frame.append(img)}
 if(!known){frame.append(node('span','vb-collection-unknown','?'));return frame}
 if(!card||id!=='rose'){
  const actor=root.VBChapterArt?.assets[id];
  if(actor){
   const canvas=node('canvas','vb-collection-sprite');canvas.width=96;canvas.height=96;frame.append(canvas);
   const g=canvas.getContext('2d'),start=root.performance.now();
   const draw=t=>{if(!canvas.isConnected||!g)return;g.clearRect(0,0,96,96);const art=root.VBChapterArt;
    if(!art.draw(g,id,'idle','south',art.sequence(id,'idle',animated?(t-start)/1000:0,true),48,83,.78)||animated)root.requestAnimationFrame(draw);};
   root.requestAnimationFrame(draw);
  }else if(root.VBBossVisuals?.skins[id]){
   const img=node('img','vb-collection-sprite');img.src=root.VBBossVisuals.portrait(id);img.alt='';frame.append(img);
  }else if(B.colors[id]||U.catalogue[id]||id==='gwer'||id==='cinder'){
   const canvas=node('canvas','vb-collection-sprite');canvas.width=96;canvas.height=96;frame.append(canvas);
   const g=canvas.getContext('2d');const start=root.performance?.now()||0;let last=-250;
   const blopIdle=B.colors[id]&&root.VBBlopArt?.ranges.idle;
   const loop=animated&&(!blopIdle||blopIdle[1]>1);
   root.VBMonsterMotion?.preload(id==='cinder'?31:id==='gwer'?25:16);
   const draw=t=>{
    if(!canvas.isConnected||!g)return;
    if(t-last>100){
     last=t;g.clearRect(0,0,96,96);
     const now=loop?(t-start)/1000:0;
     const drawn=B.colors[id]
      ?root.VBBlopArt?.drawFrame(g,id,0,(blopIdle?.[0]||0)+Math.floor(now*4)%(blopIdle?.[1]||1),48,72,76)
      :root.VBMonsterMotion?.draw(g,{x:48,y:84,undead:id,gwer:id==='gwer',...(id==='cinder'?{expansionKind:id}:{}),monsterFace:0},now);
     if(drawn&&!loop)return;
    }
    if(loop||t-start<2600)root.requestAnimationFrame?.(draw);
   };
   root.requestAnimationFrame?.(draw);
  }
 }
 return frame;
}
function makeHeader(panel,title,description,back){
 const head=node('header','vb-collection-header');
 const text=node('div');text.append(node('h2','',title),node('p','',description));
 head.append(text,action('Retour',back,'vb-collection-return'));panel.replaceChildren(head);
}
function fact(list,label,value){
 const line=node('div');line.append(node('dt','',label),node('dd','',value));list.append(line);
}
function renderAlbum(panel,ctx,state={zone:'all',id:null}){
 const entries=Object.keys(B.cards),counts=Object.fromEntries(entries.map(id=>[id,filters(ctx.bag,id)]));
 const total=entries.filter(id=>counts[id].known).length;
 makeHeader(panel,'Album des monstres',total+' / '+entries.length+' cartes découvertes',ctx.back);
 const nav=node('nav','vb-collection-tabs');
 for(const [zone,label] of [['all','Toutes'],...Object.entries(zones).filter(([z])=>entries.some(id=>encounter(id).zone===z))]){
  const subset=entries.filter(id=>zone==='all'||encounter(id).zone===zone);
  const b=action(label+' '+subset.filter(id=>counts[id].known).length+'/'+subset.length,()=>{
   state.zone=zone;state.id=null;renderAlbum(panel,ctx,state);
  });
  b.setAttribute('aria-pressed',String(state.zone===zone));nav.append(b);
 }
 panel.append(nav);
 const split=node('div','vb-collection-split'),grid=node('div','vb-collection-grid');
 const ids=entries.filter(id=>state.zone==='all'||encounter(id).zone===state.zone);
 const selected=ids.includes(state.id)?state.id:ids.find(id=>counts[id].known)||ids[0];
 for(const id of ids){
  const data=counts[id],b=action('',()=>{state.id=id;renderAlbum(panel,ctx,state)},'vb-collection-card');
  b.setAttribute('aria-pressed',String(id===selected));
  b.append(picture(id,{known:data.known}),node('strong','',data.known?B.cards[id].name:'Carte inconnue'));
  if(data.known)b.append(node('small','',data.total+' exemplaire'+(data.total===1?'':'s')));
  grid.append(b);
 }
 const sheet=node('section','vb-collection-detail');
 split.append(grid,sheet);panel.append(split);
 if(!selected)return;
 const data=counts[selected],card=B.cards[selected];
 if(!data.known){sheet.append(node('h3','','Carte inconnue'),node('p','','Bats des monstres pour découvrir de nouvelles cartes.'));return}
 sheet.append(picture(selected),node('h3','',card.name));
 if(card.description)sheet.append(node('p','',card.description));
 sheet.append(node('p','vb-collection-effect',B.bonusText(card.bonus)));
 const stats=node('dl','vb-collection-facts');
 fact(stats,'Disponible',data.available);fact(stats,'Sertie',data.socketed);
 fact(stats,'Drop de base',pct.format(card.rate));sheet.append(stats);
 for(const item of ctx.bag.gear){
  for(const [index,id] of item.cards.entries())if(id===selected){
   sheet.append(action('Dessertir · '+B.name(item),()=>{if(ctx.unsocket(item.id,index))renderAlbum(panel,ctx,state)},'vb-card-action'));
  }
 }
 if(data.available){
  const slots=ctx.bag.gear.filter(item=>!item.legacy&&item.cards.length<B.grade(item).slots);
  if(slots.length)for(const item of slots){
   sheet.append(action('Sertir · '+B.name(item),()=>{if(ctx.socket(item.id,selected))renderAlbum(panel,ctx,state)},'vb-card-action'));
  }else sheet.append(node('p','','Aucun emplacement de carte libre.'));
 }
}
function renderBestiary(panel,ctx,state={zone:'all',id:null}){
 const entries=Object.entries(X.codex),seen=ctx.progress.codex;
 makeHeader(panel,'Codex des monstres',entries.filter(([id])=>seen[id]?.kills).length+' / '+entries.length+' créatures découvertes',ctx.back);
 const nav=node('nav','vb-collection-tabs');
 for(const [zone,label] of [['all','Tous'],...Object.entries(zones)]){
  const b=action(label,()=>{state.zone=zone;state.id=null;renderBestiary(panel,ctx,state)});
  b.setAttribute('aria-pressed',String(state.zone===zone));nav.append(b);
 }
 panel.append(nav);
 const group=entries.filter(([id])=>state.zone==='all'||encounter(id).areas.includes(state.zone));
 const selected=group.some(([id])=>id===state.id)?state.id:group.find(([id])=>seen[id]?.kills)?.[0]||group[0]?.[0];
 const split=node('div','vb-collection-split'),grid=node('div','vb-collection-grid');
 for(const [id,name] of group){
  const known=!!seen[id]?.kills,tile=action('',()=>{state.id=id;renderBestiary(panel,ctx,state)},'vb-collection-card');
  tile.setAttribute('aria-pressed',String(id===selected));
  tile.append(picture(id,{known}),node('strong','',known?name:'Créature inconnue'));
  if(known)tile.append(node('small','',seen[id].kills+' victoire(s)'));
  grid.append(tile);
 }
 const detail=node('section','vb-collection-detail');split.append(grid,detail);panel.append(split);
 if(!selected||!seen[selected]?.kills){detail.append(node('h3','','Créature inconnue'),node('p','','Vaincs cette créature pour consulter sa fiche.'));return}
 const data=encounter(selected),v=seen[selected],piece=B.equipment[selected]||B.twinEquipment[selected],card=B.cards[data.cardId||selected];
 detail.append(picture(selected,{animated:ctx.motion(),card:false}),node('h3','',X.codex[selected]));
 const stats=node('dl','vb-collection-facts');
 fact(stats,'Zones',data.areas.map(zone=>zones[zone]).join(', '));fact(stats,'Type',data.boss?'Gardien':'Monstre');
 if(data.floors.length)fact(stats,'Étages',data.floors.join(', '));
 if(data.hp)fact(stats,'PV de référence',data.hp+' en solo'+(data.floors.length?' · étage '+data.floors[0]:''));
 if(data.attacks)fact(stats,'Attaques',data.attacks);
 const affinity=X.affinityText(selected);
 if(affinity)fact(stats,'Affinités',affinity);
 fact(stats,'Victoires',v.kills);
 detail.append(stats,node('h4','','Butin par élimination'));
 if(!piece)detail.append(node('p','','Aucun équipement exclusif actuellement'));
 else{
  const row=node('p','vb-codex-drop');
  const src=root.VBGroundLoot?.artPath({templateId:piece.id});
  if(src){const img=node('img');img.src=src;img.alt='';row.append(img)}
  row.append(node('span','',piece.name+' · '+pct.format(piece.rate)+(piece.passive?' · Unique':'')));
  detail.append(row);
  if(!piece.passive){
   const expand=node('details');expand.append(node('summary','','Probabilités par grade'));
   const rates=node('dl','vb-collection-facts');
   for(const g of B.rarity)fact(rates,g.name,pct.format(g.weight/10000)+' si trouvé · '+pct.format(piece.rate*g.weight/10000)+' par élimination');
   expand.append(rates);detail.append(expand);
  }
 }
 if(card)detail.append(node('p','',card.name+' · '+pct.format(card.rate)+' · '+B.bonusText(card.bonus)));
 if(selected==='rouge')detail.append(node('p','','Sceau royal de sûreté · '+pct.format(B.royalSealRate)+' par élimination'));
 if(data.boss&&data.floors.some(f=>f===8||f===15||f%10===0)){
  detail.append(node('h4','','Première victoire'),node('p','','Un Sceau royal de sûreté par étage concerné.'));
 }
 const next=X.codexMilestones[v.claimed];
 detail.append(node('h4','','Maîtrise'));
 if(next){
  const reward=X.codexRewards[v.claimed];
  const bar=node('progress');bar.max=next;bar.value=Math.min(v.kills,next);
  detail.append(bar,node('p','',Math.min(v.kills,next)+' / '+next+' victoires · '+reward+' poussières de forge'),
   action('Réclamer',()=>{if(ctx.claim(selected))renderBestiary(panel,ctx,state)},'vb-card-action',v.kills<next));
 }else detail.append(node('p','','Maîtrise complète'));
}
root.VBCollection={picture,encounter,dropLocation,filters,renderAlbum,renderBestiary};
})(globalThis);
