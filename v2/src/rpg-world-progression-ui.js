import {EVENTS,regionalEventView,eventTime} from './rpg-world-events.js'
import {PETS,companions,petLevel,tameRequirements,petStats} from './rpg-world-companions.js'
import {GEMS,refineLevel,gearName,gemFor,effectiveGearStats,refineQuote,gemQuote,canImprove} from './rpg-world-refinement.js'
import {ELEMENTS} from './rpg-world-advanced-combat.js'
import {careerMastery,masteryForCareer,CAREER_SKILL_ID} from './rpg-world-career-mastery.js'
import {sortBag,equipmentProjection,rotatePreview,INVENTORY_SORTS} from './rpg-world-inventory-view.js'
import {worldMenuIcon} from './rpg-world-menu.js'
import {CAREERS,CAREER_BY_ID,careerFor,careerOptions,careerAvailable,careerAsset,isNovice} from './rpg-world-careers.js'
import {worldLevel} from './rpg-world-actors.js'
import {BAG_FILTERS,filterInventory,inventoryIconSvg} from './rpg-world-inventory-art.js'
import {drawWorldActor} from './rpg-world-actors.js'
import {equipmentAppearance,appearanceKey} from './rpg-world-equipment.js'
import {worldMapHtml} from './rpg-world-map-ui.js'
import {ICON_IDS,ICON_COLS,ICON_ROWS,recipeIconId,itemIconId} from './rpg-world-forge-icons.js'
import {TALENT_ICONS,TALENT_COLS,TALENT_ROWS} from './rpg-world-talent-art.js'
import {questView} from './rpg-world-quests.js'
import {ITEMS,MONSTERS,DROP_TABLES,RARITIES,RARITY_COLORS,SLOTS,SLOT_NAMES,dropRate} from './rpg-world-items.js'
import {CROPS,RECIPES,farmFor,farmerLevel,quantity,canCraft} from './rpg-world-crafting.js'
import {revealPlan,forgeRevealHtml,finalReelsHtml,animateForgeReveal,prepareForgeSound} from './rpg-world-forge-reveal.js'
import {CLASSES,nodesFor,availablePoints,selectedSkill,statsFor,damageFor,canEquip,revealed} from './rpg-world-progression.js'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const statNames={damage:'Dégâts',defense:'Défense',hp:'PV max',sp:'PM max',range:'Portée',attackDelay:'Intervalle (ms)',healOnHit:'Soin par impact',regen:'Régénération PM'}
const statsText=o=>Object.entries(o||{}).map(([k,v])=>esc(statNames[k]||k)+' '+(v>0?'+':'')+v).join(' · ')||'—'
const rarity=i=>'<span class="vb-rarity" style="color:'+RARITY_COLORS[i.rarity]+'">'+RARITIES[i.rarity]+'</span>'
const talentUrl=(import.meta.env?.BASE_URL||'/')+'valebrume/talents/icons.png'
export function talentIcon(id){
 if(id===CAREER_SKILL_ID)return '<span class="vb-pixel-icon vb-mastery-icon" aria-hidden="true">✦</span>'
 const i=TALENT_ICONS.indexOf(id)
 return '<span class="vb-pixel-icon" data-talent-icon="'+esc(id)+'" aria-hidden="true" style="background-image:url(\''+esc(talentUrl)+'\');background-size:'+(TALENT_COLS*100)+'% '+(TALENT_ROWS*100)+'%;background-position:'+(i%TALENT_COLS*100/(TALENT_COLS-1))+'% '+(Math.floor(i/TALENT_COLS)*100/(TALENT_ROWS-1))+'%"></span>'
}
export function talentState(p,id){
 const c=CLASSES[p.classId],n=id==='starter'&&c?{id:'starter',name:c.ability.name,cost:0,requires:null,stats:{},ability:c.ability}:nodesFor(p.classId).find(n=>n.id===id)
 if(!n)return null
 const acquired=id==='starter'||p.nodes.includes(id),prerequisite=!n.requires||p.nodes.includes(n.requires)
 return {n,acquired,prerequisite,accessible:!acquired&&p.classConfirmed&&!isNovice(p)&&prerequisite&&availablePoints(p)>=n.cost}
}
export function talentComparison(p,id){
 const t=talentState(p,id);if(!t)return []
 const without={...p,nodes:p.nodes.filter(n=>n!==id)},withNode={...without,nodes:[...without.nodes,id]}
 const a=statsFor(without),b=statsFor(withNode)
 return Object.keys(t.n.stats).map(k=>({key:k,before:a[k]||0,after:b[k]||0}))
}
const itemIds=new Map(Object.entries(ITEMS).map(([id,i])=>[i,id]))
const atlasUrl=(import.meta.env?.BASE_URL||'/')+'valebrume/forge/icons.png'
function pixelIcon(id,fallback='?'){
 const index=ICON_IDS.indexOf(id)
 if(index<0)return '<span class="vb-icon-fallback" aria-hidden="true">'+esc(fallback)+'</span>'
 return '<span class="vb-pixel-icon" data-icon-id="'+esc(id)+'" aria-hidden="true" style="background-image:url(\''+esc(atlasUrl)+'\');background-size:'+(ICON_COLS*100)+'% '+(ICON_ROWS*100)+'%;background-position:'+(index%ICON_COLS*100/(ICON_COLS-1))+'% '+(Math.floor(index/ICON_COLS)*100/(ICON_ROWS-1))+'%"></span>'
}
export const inventoryItemIcon=i=>{const id=itemIds.get(i),local=itemIconId(id);return '<span class="vb-item-icon">'+(local?pixelIcon(local):inventoryIconSvg(id))+'</span>'}
const icon=inventoryItemIcon
export function recipeOutcomes(recipe){
 return recipe.rates.map((rate,index)=>({rate,index,item:ITEMS['forge_'+recipe.id+'_'+index]||null}))
}
// Inventory view only: item bonuses come directly from the existing catalogue.
export function inventoryComparison(item,current){
 const keys=new Set([...Object.keys(item?.stats||{}),...Object.keys(current?.stats||{})])
 return [...keys].map(key=>({key,value:item.stats?.[key]??0,delta:current?Math.round(((item.stats?.[key]??0)-(current.stats?.[key]??0))*10000)/10000:null}))
}
export function materialUsage(id){
 const crop=Object.values(CROPS).find(c=>c.seed===id)
 if(crop)return 'À planter à la ferme : '+crop.name+' (Paysan niveau '+crop.level+').'
 const recipes=Object.values(RECIPES).filter(r=>Object.hasOwn(r.ingredients,id))
 return recipes.length?'Composant de forge : '+recipes.map(r=>r.name).join(', ')+'.':ITEMS[id]?.price?'Matériau revendable auprès d’Elya. Aucune recette connue pour le moment.':'Aucun usage connu pour le moment.'
}
const inventoryKey=e=>e.uid?'uid:'+e.uid:'item:'+e.id
const statValue=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:4})
function careerPicture(c,variant='a'){return '<img class="vb-career-sprite" src="'+esc(careerAsset(c.id,variant))+'" alt="" width="48" height="64">'}
const initialKey=c=>({metier_0:'warrior',metier_1:'mage',metier_4:'archer'}[c.id]||c.id)
const initialChoice=id=>CAREERS.find(c=>initialKey(c)===id&&(c.rank===1||c.id==='novice'))
function classCards(selected){
 return CAREERS.filter(c=>c.rank===1||c.id==='novice').map(c=>{const id=initialKey(c),base=CLASSES[c.role];return '<button type="button" class="vb-class-card '+(selected===id?'chosen':'')+'" data-vb-class="'+id+'"><div class="vb-career-pictures">'+careerPicture(c)+careerPicture(c,'b')+'</div><strong>'+esc(c.name)+'</strong><span>'+esc(c.id==='novice'?'Départ · métiers au niveau 10':base.style)+'</span><small>'+esc(base.name)+' · '+base.hp+' PV · '+base.sp+' PM</small><small>'+esc(careerOptions({careerId:c.id}).map(a=>a.name).join(' / '))+'</small></button>'}).join('')
}
export function classChoiceHtml(selected=''){
 return '<div class="vb-class-dialog" role="dialog" aria-modal="true" aria-label="Choisir une classe"><div class="vb-class-inner"><h2>Choisis ta voie</h2><p>Choisis Novice pour découvrir les métiers au niveau 10, ou commence directement avec un métier. Les évolutions conservent ton sac et tes talents.</p><div class="vb-class-grid">'+classCards(selected)+'</div><button type="button" data-vb-confirm '+(selected?'':'disabled')+'>Confirmer '+(initialChoice(selected)?.name||'la classe')+'</button><p data-vb-confirm-note>Choisis une classe, puis confirme ton choix.</p></div></div>'
}
export function createProgressUI(host,{p,player,portrait,actions,clock=Date.now}){
 let tab='',selected='',merchant=false,activeReveal=null,revealController=null,lastCraft=-10000,craftBusy=false,bagSelection=null,forgeSelection=null,forgeResult=false,forgeScroll=0,talentSelection=null,inventoryView='bag',bagFilter='all',bagSlot=null,bagScroll=0,bagSearch='',bagSort='default',previewDir=0,skillsView='talents',forgeView='craft',refineUid=null
 const nav=host.querySelector('[data-vb-nav]'),panel=host.querySelector('[data-vb-panel]'),choice=host.querySelector('[data-vb-choice]')
 function displayChoice(){choice.hidden=p.classConfirmed;choice.innerHTML=p.classConfirmed?'':classChoiceHtml(selected)}
 function stopReveal(){revealController?.cancel();revealController=null;activeReveal=null;craftBusy=false;lastCraft=performance.now()}
 function close(detailFirst=true){if(!tab)return false;if(tab==='inventory')rememberBag();if(detailFirst&&tab==='inventory'&&bagSelection){closeItem();return true}if(detailFirst&&tab==='skills'&&talentSelection){closeTalent();return true}if(detailFirst&&tab==='forge'&&!activeReveal&&(forgeSelection||forgeResult)){closeRecipe();return true}if(activeReveal)stopReveal();bagSelection=null;forgeSelection=null;forgeResult=false;forgeScroll=0;talentSelection=null;tab='';render();host.querySelector('[data-world-canvas]')?.focus({preventScroll:true});return true}
 function open(name){if(tab===name){close(false);return}if(tab==='inventory')rememberBag();if(name==='inventory')inventoryView='bag';if(activeReveal)stopReveal();bagSelection=null;forgeSelection=null;forgeResult=false;forgeScroll=0;talentSelection=null;tab=name;render(true)}
 function objectCard(e,slot=null){
   const i=ITEMS[e?.id];if(!i)return '<article class="vb-item"><strong>'+esc(e?.name||e?.id||'Objet ancien')+'</strong><small>Objet conservé · données anciennes</small></article>'
   const equipped=!!e.uid&&Object.values(p.equipped).includes(e.uid),can=canEquip(p,i)
   const current=p.bag.find(x=>x.uid===p.equipped[i.slot]),old=ITEMS[current?.id]
   const comparison=i.slot&&!equipped?Object.fromEntries([...new Set([...Object.keys(i.stats),...Object.keys(old?.stats||{})])].map(k=>[k,(i.stats[k]||0)-(old?.stats?.[k]||0)]).filter(([,v])=>v!==0)):{}
   return '<article class="vb-item">'+icon(i)+'<div><strong>'+esc(i.name)+(e.uid?'':' ×'+esc(e.quantity||1))+'</strong> '+rarity(i)+'<small>'+statsText(i.stats)+'</small><small>'+(i.classes.length?i.classes.map(c=>CLASSES[c].name).join(', '):'Toutes classes')+'</small>'+(i.effect?'<small>'+esc(i.effect)+'</small>':'')+(i.slot&&!equipped?'<small>Comparaison : '+statsText(comparison)+'</small>':'')+'<div class="vb-item-actions">'+(equipped?'<button data-vb-unequip="'+esc(i.slot)+'">Déséquiper</button>':i.slot?'<button data-vb-equip="'+esc(e.uid)+'" '+(can?'':'disabled')+'>Équiper</button>':'')+(merchant&&!equipped&&i.price?'<button data-vb-sell="'+esc(e.uid||e.id)+'">Vendre · '+i.price+' or</button>':'')+'</div></div></article>'
 }
 function inventoryEntries(){
   const items=p.bag.filter(e=>!e.uid||!Object.values(p.equipped).includes(e.uid)).filter(e=>e.id!=='potion')
   const reserve=p.bag.filter(e=>e.id==='potion'&&!e.uid).reduce((n,e)=>n+(e.quantity||0),0)
   if(player.potions+reserve>0)items.unshift({id:'potion',quantity:player.potions+reserve,reserve})
   return items
 }
 function findItem(key){
   if(key==='item:potion')return inventoryEntries().find(e=>e.id==='potion')
   return p.bag.find(e=>inventoryKey(e)===key)
 }
 function rememberBag(){const grid=panel.querySelector('.vb-bag-scroll');if(grid)bagScroll=grid.scrollTop}
 function tile(e){
   const i=ITEMS[e.id],name=gearName(e),key=inventoryKey(e)
   return '<button type="button" class="vb-bag-cell" data-vb-item="'+esc(key)+'" aria-label="'+esc(name+(!e.uid?' ×'+(e.quantity||1):''))+'" aria-pressed="'+(bagSelection===key)+'" data-rarity="'+(i?.rarity??0)+'" title="'+esc(name+(i?' · '+RARITIES[i.rarity]:''))+'" style="--item-color:'+(i?RARITY_COLORS[i.rarity]:'#b8bfc3')+'">'+(i?icon(i):'<span class="vb-item-icon">?</span>')+(!e.uid?'<span class="vb-bag-quantity">×'+esc(e.quantity||1)+'</span>':'')+(e.uid&&refineLevel(e)?'<span class="vb-refine-badge">+'+refineLevel(e)+'</span>':'')+'</button>'
 }
 function equipmentSlot(slot){
   const e=p.bag.find(e=>e.uid&&e.uid===p.equipped[slot])
   return '<section class="vb-equipment-slot" data-slot="'+esc(slot)+'"><small>'+esc(SLOT_NAMES[slot])+'</small>'+(e?tile(e):'<button type="button" class="vb-slot-empty" data-vb-empty-slot="'+esc(slot)+'" aria-label="'+esc(SLOT_NAMES[slot]+' vide : voir les pièces compatibles')+'">'+inventoryIconSvg(slot,{empty:true})+'</button>')+'</section>'
 }
 function equipmentView(){
   const s=statsFor(p),stats={damage:damageFor(p,player.xp),defense:s.defense,hp:s.hp,sp:s.sp,range:s.range}
   const left=SLOTS.filter((_,i)=>i%2===0),right=SLOTS.filter((_,i)=>i%2===1)
   return '<div class="vb-equipment-view"><div class="vb-worn-grid"><div class="vb-equipment-column">'+left.map(equipmentSlot).join('')+'</div><div class="vb-equipment-avatar"><div class="vb-avatar-plinth" aria-hidden="true"></div><canvas width="128" height="160" data-vb-equipped-portrait aria-label="Personnage avec ses pièces équipées"></canvas><div class="vb-avatar-rotation"><button type="button" data-vb-rotate="-1" aria-label="Tourner à gauche">‹</button><small>'+esc(careerFor(p).name)+'</small><button type="button" data-vb-rotate="1" aria-label="Tourner à droite">›</button></div></div><div class="vb-equipment-column">'+right.map(equipmentSlot).join('')+'</div></div><div class="vb-equipment-stats">'+Object.entries(stats).map(([k,v])=>'<div><small>'+esc(statNames[k])+'</small><b data-vb-stat="'+k+'">'+statValue(v)+'</b></div>').join('')+'</div></div>'
 }
 function paintEquipment(){
   const c=panel.querySelector('[data-vb-equipped-portrait]');if(!c)return
   const appearance=equipmentAppearance(p,p.classId,{details:true}),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false
   drawWorldActor(g,64,154,{role:p.classId||'warrior',dir:previewDir,step:0,action:'idle',scale:3.125,appearance,careerId:careerFor(p).id})
   c.dataset.appearance=appearanceKey(appearance);c.dataset.direction=String(previewDir)
 }
 function bagGrid(){
    const base=filterInventory(inventoryEntries(),p,bagFilter,bagSlot),entries=sortBag(base,ITEMS,{search:bagSearch,sort:bagSort})
    return '<div class="vb-bag">'+entries.map(tile).join('')+Array.from({length:Math.max(0,12-entries.length)},()=>'<span class="vb-bag-placeholder" aria-hidden="true"></span>').join('')+'</div>'+(!entries.length?'<p class="vb-bag-empty-message">Aucun objet dans cette catégorie.</p>':'')
  }
  function refreshBag(){
    const grid=panel.querySelector('.vb-bag-scroll');if(!grid)return
    grid.innerHTML=bagGrid();grid.scrollTop=0;bagScroll=0
    const count=panel.querySelector('[data-vb-bag-count]');if(count)count.textContent=String(grid.querySelectorAll('[data-vb-item]').length)+' objet(s)'
  }
  function bagView(){
    const count=sortBag(filterInventory(inventoryEntries(),p,bagFilter,bagSlot),ITEMS,{search:bagSearch,sort:bagSort}).length
    return '<div class="vb-bag-toolbar"><label class="vb-bag-search"><span aria-hidden="true">⌕</span><input type="search" data-vb-bag-search aria-label="Rechercher dans le sac" placeholder="Rechercher…" value="'+esc(bagSearch)+'" autocomplete="off"></label><select data-vb-bag-sort aria-label="Trier le sac">'+INVENTORY_SORTS.map(([id,name])=>'<option value="'+id+'" '+(bagSort===id?'selected':'')+'>'+name+'</option>').join('')+'</select><small data-vb-bag-count>'+count+' objet(s)</small></div><div class="vb-bag-layout"><nav class="vb-bag-filters" aria-label="Filtres du sac">'+BAG_FILTERS.map(([id,name])=>'<button type="button" data-vb-filter="'+id+'" aria-pressed="'+(bagFilter===id&&!bagSlot)+'">'+name+'</button>').join('')+(bagSlot?'<button type="button" class="vb-slot-filter" data-vb-clear-slot aria-label="Enlever le filtre d’emplacement">'+esc(SLOT_NAMES[bagSlot])+' ×</button>':'')+'</nav><div class="vb-bag-scroll" tabindex="0" aria-label="Objets du sac">'+bagGrid()+'</div></div>'
  }
  function inventory(){
   return '<div class="vb-inventory-tabs" role="tablist" aria-label="Inventaire"><button type="button" role="tab" data-vb-inventory-view="equipment" aria-selected="'+(inventoryView==='equipment')+'" >'+worldMenuIcon('skills')+'<span>Équipement</span></button><button type="button" role="tab" data-vb-inventory-view="bag" aria-selected="'+(inventoryView==='bag')+'">'+worldMenuIcon('inventory')+'<span>Sac</span></button></div><div class="vb-inventory-main">'+(inventoryView==='equipment'?equipmentView():bagView())+'</div>'
 }
 function itemDetail(e){
   const i=ITEMS[e.id],equipped=!!e.uid&&Object.values(p.equipped).includes(e.uid)
   const title='<header class="vb-detail-title">'+(i?icon(i):'')+'<div><strong>'+esc(gearName(e))+'</strong>'+(i?rarity(i):'')+(!e.uid?' <small>×'+esc(e.quantity||1)+'</small>':'')+'</div><button type="button" data-vb-item-close aria-label="Fermer la fiche">×</button></header>'
   if(!i)return title+'<div class="vb-detail-body">Objet conservé · données anciennes.</div>'
   const worn=i.slot&&!equipped?p.bag.find(x=>x.uid===p.equipped[i.slot]):null,current=worn?{...ITEMS[worn.id],stats:effectiveGearStats(worn),name:gearName(worn)}:null
   const stats=i.slot?inventoryComparison({...i,stats:effectiveGearStats(e)},current).map(({key,value,delta})=>'<span>'+esc(statNames[key]||key)+' '+statValue(value)+(delta===null?'':' <b class="'+(delta===0?'vb-delta-neutral':(key==='attackDelay'?delta<0:delta>0)?'vb-delta-good':'vb-delta-bad')+'">('+ (delta>0?'+':'')+statValue(delta)+')</b>')+'</span>').join(''):''
   const totalStats=state=>{const s=statsFor(state);return {damage:damageFor(state,player.xp),defense:s.defense,hp:s.hp,sp:s.sp,range:s.range,attackDelay:s.attackDelay,healOnHit:s.healOnHit,regen:s.regen,moveSpeed:s.moveSpeed}}
    const projected=!equipped&&i.slot?equipmentProjection(p,e,ITEMS,canEquip,totalStats):null
    const projection=projected!==null?'<section class="vb-gear-projection"><h4>Effet sur ton héros</h4>'+(projected.length?projected.map(({key,before,after,delta})=>'<div class="vb-projection-row"><span>'+esc(statNames[key]||key)+'</span><b>'+statValue(before)+'</b><span aria-hidden="true">→</span><b class="'+((key==='attackDelay'?delta<0:delta>0)?'vb-delta-good':'vb-delta-bad')+'">'+statValue(after)+'</b></div>').join(''):'<small>Aucun changement de statistiques.</small>')+'</section>':''
    const restriction=i.slot&&!canEquip(p,i)?'<p class="vb-item-restriction">Réservé à : '+i.classes.map(c=>esc(CLASSES[c]?.name||c)).join(', ')+'. Ta classe ne peut pas l’équiper.</p>':''
   const action=equipped?'<button data-vb-unequip="'+esc(i.slot)+'">Retirer</button>':i.slot?'<button data-vb-equip="'+esc(e.uid)+'" '+(canEquip(p,i)?'':'disabled')+'>Équiper</button>':e.id==='potion'?'<button data-vb-use-potion '+(player.potions>0&&player.hp<player.maxHp?'':'disabled')+'>Utiliser</button>':''
   const sale=merchant&&!equipped&&i.price&&(e.id!=='potion'||e.reserve>0)?'<button data-vb-sell="'+esc(e.uid||e.id)+'">Vendre · '+i.price+' or</button>':''
   return title+'<div class="vb-detail-body">'+(i.slot?'<small>'+SLOT_NAMES[i.slot]+(equipped?' · Équipé':current?' · Comparaison avec '+esc(current.name):' · Emplacement vide')+'</small><div class="vb-detail-stats">'+(stats||'Aucun bonus chiffré')+'</div>'+projection:'')+(i.slot&&gemFor(e)?'<p>◆ '+esc(gemFor(e).name)+'</p>':'')+(i.effect?'<p>'+esc(i.effect)+'</p>':!i.slot?'<p>'+esc(materialUsage(e.id))+'</p>':'')+restriction+(e.id==='potion'&&player.hp>=player.maxHp?'<small>PV déjà au maximum.</small>':'')+(e.id==='potion'&&e.reserve?'<small>Réserve dans le sac : '+e.reserve+' (seule la réserve est revendable).</small>':'')+'</div>'+((action||sale)?'<div class="vb-detail-actions">'+action+sale+'</div>':'')
 }
 function refreshItem(){
   const detail=panel.querySelector('[data-vb-item-detail]');if(!detail)return
   const e=bagSelection&&findItem(bagSelection);if(!e)bagSelection=null
   panel.classList.toggle('vb-inventory-selected',!!e)
   detail.hidden=!e
   if(e)detail.innerHTML=itemDetail(e);else detail.innerHTML=''
   panel.querySelectorAll('[data-vb-item]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vbItem===bagSelection)))
 }
 function closeItem(){const key=bagSelection;bagSelection=null;refreshItem();[...panel.querySelectorAll('[data-vb-item]')].find(b=>b.dataset.vbItem===key)?.focus({preventScroll:true})}
 function bestiary(){
   const ids=Object.keys(MONSTERS).filter(id=>p.victories[id]>0)
   if(!ids.length)return '<p>Vaincs une créature pour découvrir sa fiche. Les objets restent secrets tant que tu ne les as pas ramassés.</p>'
   return ids.map(id=>'<article class="vb-monster"><header><img alt="" src="'+portrait(MONSTERS[id].kind,id)+'"><div><strong>'+MONSTERS[id].name+'</strong><small>'+p.victories[id]+' victoire(s)</small></div></header><div>'+DROP_TABLES[id].map(d=>revealed(p,id,d.id)?'<div class="vb-drop">'+icon(ITEMS[d.id])+'<span>'+esc(ITEMS[d.id].name)+' ×'+d.quantity+' · '+rarity(ITEMS[d.id])+'</span><b>'+dropRate(d)+'</b></div>':'<div class="vb-drop unknown"><span>????</span><b>???? %</b></div>').join('')+'</div></article>').join('')
 }
 function eventJournal(){return '<section class="vb-event-journal"><h3>Événements régionaux</h3>'+Object.keys(EVENTS).map(id=>{const v=regionalEventView(id,p.ecology?.maps?.[id],clock()),active=v.status==='active';return '<article class="vb-node" data-vb-region-event="'+id+'"><strong>'+esc(v.name)+(id===player.region?' · Ici':'')+'</strong><small>'+ (active?'Invasion en cours · '+v.killed+'/'+v.total+' vaincus':v.status==='unvisited'?'À découvrir sur place':'Prochaine invasion')+'</small><small data-vb-event-time>'+esc(eventTime(v.seconds))+'</small>'+(active?'<progress max="'+v.total+'" value="'+v.killed+'"></progress>':'')+'<small>Récompense : '+EVENTS[id].xp+' XP · '+EVENTS[id].coins+' or · Insigne</small><small>Victoires : '+v.completed+'</small></article>'}).join('')+'</section>'}
 function quests(){
   const q=questView(player),pinned=p.questPinned!==false
   return eventJournal()+'<div class="vb-quest-journal"><h3>Quêtes actives</h3>'+(q.active?'<article class="vb-node"><strong>'+q.title+'</strong><small>Maëlle · Prairie de l’Aube</small><p data-vb-quest-objective>'+q.objective+'</p><progress max="3" value="'+q.count+'"></progress><small>'+q.count+'/3 créatures · Récompenses : '+q.rewards+'</small><button data-vb-pin-quest aria-pressed="'+pinned+'">'+(pinned?'Désépingler':'Épingler')+'</button></article>':'<p>Aucune quête active.</p>')+'<h3>Disponibles</h3>'+(!q.active&&!q.completed?'<article class="vb-node"><strong>! '+q.title+'</strong><p>Parle à Maëlle pour accepter la quête.</p><small>'+q.rewards+'</small><button data-vb-pin-quest aria-pressed="'+pinned+'">'+(pinned?'Désépingler':'Épingler')+'</button></article>':'<p>Aucune nouvelle quête.</p>')+'<h3>Terminées</h3>'+(q.completed?'<article class="vb-node"><strong>✓ '+q.title+'</strong><small>3/3 · Récompenses obtenues : '+q.rewards+'</small></article>':'<p>Aucune quête terminée.</p>')+'</div>'
 }
 function talentTile(id){
   const t=talentState(p,id),n=t.n,state=t.acquired?'acquired':t.accessible?'available':'locked'
   return '<button type="button" class="vb-talent-node" data-vb-talent="'+esc(id)+'" data-kind="'+(n.ability?'active':'passive')+'" data-state="'+state+'" aria-label="'+esc(n.name)+' · '+({acquired:'Acquis',available:'Accessible',locked:'Verrouillé'}[state])+'" aria-pressed="'+(talentSelection===id)+'">'+talentIcon(id==='starter'?p.classId:id)+'<span class="vb-talent-status" aria-hidden="true">'+(t.acquired?'✓':t.accessible?'+':'🔒')+'</span></button>'
 }
 function masteryCard(){
   const m=careerMastery(p);if(!m)return ''
   const a=m.ability,assigned=p.shortcuts?.skills?.includes(CAREER_SKILL_ID)
   return '<section class="vb-mastery-card"><header><span class="vb-mastery-icon" aria-hidden="true">✦</span><div><strong>Maîtrise · '+esc(careerFor(p).name)+'</strong><small>Acquise avec le métier · aucun point requis</small></div></header><p>'+esc(m.passive)+'</p><b>'+esc(a.name)+'</b><p>'+esc(a.detail)+(ELEMENTS[a.element]?' · Élément : '+ELEMENTS[a.element].name:'')+(m.advanced?' · Version suprême : +12 % de dégâts de compétence.':'')+'</p><small>'+statValue(a.multiplier*100)+' %'+(a.hits>1?' × '+a.hits+' impacts':'')+' · '+a.cost+' PM · '+statValue(a.cooldown/1000)+' s · portée '+statValue(a.range+statsFor(p).bonusRange)+'</small><button type="button" data-vb-mastery-assign '+(assigned?'disabled':'')+'>'+(assigned?'✓ Dans les raccourcis':'Assigner au raccourci 1')+'</button></section>'
 }
 function talentTree(){
   if(!p.classConfirmed)return '<p>Choisis ta classe.</p>'
   const c=CLASSES[p.classId],nodes=nodesFor(p.classId),rows=Math.max(...c.branches.map(b=>b.nodes.length))
   const coords={starter:[160,37]},xs=[78,242]
   c.branches.forEach((b,j)=>b.nodes.forEach((n,i)=>coords[n.id]=[xs[j],126+i*92]))
   const height=126+(rows-1)*92+40
   const links=nodes.map(n=>{const [x,y]=coords[n.id],[a,b]=coords[n.requires||'starter'];return '<path data-from="'+(n.requires||'starter')+'" data-to="'+n.id+'" class="'+(p.nodes.includes(n.id)?'earned':n.requires&&!p.nodes.includes(n.requires)?'locked':'ready')+'" d="M'+a+' '+(b+27)+' V'+((b+y)/2)+' H'+x+' V'+(y-27)+'"/>'}).join('')
   return '<header class="vb-talent-summary"><strong>'+esc(careerFor(p).name)+'</strong><span><b data-vb-points>'+availablePoints(p)+'</b> point(s) disponible(s)</span></header>'+masteryCard()+'<div class="vb-talent-map" style="--talent-height:'+height+'px"><svg viewBox="0 0 320 '+height+'" aria-hidden="true" preserveAspectRatio="none">'+links+'</svg>'+Object.entries(coords).map(([id,[x,y]])=>'<div class="vb-talent-position" style="left:'+x/320*100+'%;top:'+y+'px">'+talentTile(id)+'</div>').join('')+c.branches.map((b,j)=>'<span class="vb-talent-branch" style="left:'+xs[j]/320*100+'%">'+esc(b.name)+'</span>').join('')+'</div><div class="vb-talent-legend"><span>○ Actif</span><span>□ Passif</span><span>✓ Acquis</span><span>+ Accessible</span><span>🔒 Verrouillé</span></div>'
 }
 function careers(){
   const current=careerFor(p),level=worldLevel(player.xp),next=careerOptions(p)
   const cell=c=>{const m=masteryForCareer(c);return '<div class="vb-career-node '+(c.id===current.id?'current':'')+'" data-career-id="'+esc(c.id)+'">'+careerPicture(c)+'<b>'+esc(c.name)+'</b><small>Niv. '+c.level+'</small>'+(c.id===current.id?'<small>Actuel</small>':next.some(x=>x.id===c.id)?'<button data-vb-evolve="'+esc(c.id)+'" '+(careerAvailable(p,c.id,level)?'':'disabled')+'>'+(careerAvailable(p,c.id,level)?'Évoluer':'Verrouillé')+'</button>':'')+(m?'<small class="vb-career-mastery-preview" title="'+esc(m.passive+' · '+m.ability.detail)+'">'+esc(m.ability.name)+'</small>':'')+'</div>'}
   const rows=CAREERS.filter(c=>c.rank===1).map(c=>'<div class="vb-career-row">'+cell(c)+'<div class="vb-career-branches">'+CAREERS.filter(n=>n.parent===c.id).map(n=>'<div>'+cell(n)+'<span>→</span>'+cell(CAREERS.find(x=>x.parent===n.id))+'</div>').join('')+'</div></div>').join('')
   return '<div class="vb-career-overview"><strong>'+esc(current.name)+' · Niveau '+level+'</strong><small>Les métiers conservent leur style de combat et débloquent une maîtrise propre. Seule la maîtrise actuelle s’applique.</small>'+masteryCard()+'<div class="vb-career-start">'+cell(CAREER_BY_ID.novice)+'<span>→</span>'+cell(CAREER_BY_ID.super_novice)+'</div><div class="vb-career-scroll">'+rows+'</div></div>'
 }
 function skills(){
  return '<div class="vb-inventory-tabs"><button data-vb-skills-view="talents" aria-selected="'+(skillsView==='talents')+'">Talents</button><button data-vb-skills-view="careers" aria-selected="'+(skillsView==='careers')+'">Métiers</button></div>'+(skillsView==='careers'?careers():isNovice(p)?'<p>Les talents de métier se débloquent après ton choix de métier. Tes points restent disponibles.</p><button data-vb-skills-view="careers">Voir les métiers</button>':talentTree())
 }
 function talentDetail(id){
   const t=talentState(p,id);if(!t)return ''
   const {n,acquired,prerequisite,accessible}=t,a=n.ability,req=nodesFor(p.classId).find(x=>x.id===n.requires)
   const statLabel=k=>k==='moveSpeed'?'Vitesse de déplacement':k==='attackDelay'?'Intervalle d’attaque (ms)':statNames[k]||k
   const value=(k,v)=>statValue(k==='moveSpeed'?(1+v)*100:v)+(k==='moveSpeed'?' %':'')
   const effects=a?'<p>'+esc(a.detail)+'</p><div class="vb-talent-facts"><span>Dégâts : '+statValue(a.multiplier*100)+' %'+(a.hits>1?' × '+a.hits+' impacts':'')+'</span><span>'+a.cost+' PM</span><span>Recharge : '+statValue(a.cooldown/1000)+' s</span><span>Portée : '+statValue(a.range+statsFor(p).bonusRange)+'</span></div>':talentComparison(p,id).map(({key,before,after})=>'<p data-vb-talent-stat="'+esc(key)+'">'+esc(statLabel(key))+' : '+value(key,before)+' → '+value(key,after)+'</p>').join('')
   return '<header class="vb-detail-title"><div class="vb-recipe-large">'+talentIcon(id==='starter'?p.classId:id)+'</div><div><strong>'+esc(n.name)+'</strong><small>'+(a?'Sort actif':'Bonus passif')+' · '+(acquired?'Acquis':accessible?'Accessible':'Verrouillé')+'</small></div><button type="button" data-vb-talent-close aria-label="Fermer la compétence">×</button></header><div class="vb-detail-body"><h4>Effet</h4>'+effects+'<p>Coût : '+n.cost+' point(s) · '+availablePoints(p)+' disponible(s)</p><p class="'+(prerequisite?'vb-delta-good':'vb-delta-bad')+'">'+(prerequisite?'✓':'Manquant :')+' '+esc(req?.name||'Capacité de départ')+'</p>'+(!acquired&&availablePoints(p)<n.cost?'<p class="vb-delta-bad">Points insuffisants.</p>':'')+'<small>Rang unique · '+(acquired?'déjà acquis':n.cost+' point pour débloquer')+'</small></div><div class="vb-detail-actions">'+(!acquired?'<button type="button" data-vb-unlock="'+esc(id)+'" '+(accessible?'':'disabled')+'>Débloquer</button>':a?'<button type="button" data-vb-assign="'+esc(id)+'" '+(p.shortcuts?.skills?.[0]===id?'disabled':'')+'>'+(p.shortcuts?.skills?.[0]===id?'Assigné (1)':'Assigner (1)')+'</button>':'<span>✓ Bonus appliqué</span>')+'</div>'
 }
 function refreshTalent(){
   const detail=panel.querySelector('[data-vb-talent-detail]');if(!detail)return
   panel.classList.toggle('vb-talent-selected',!!talentSelection)
   detail.hidden=!talentSelection;detail.innerHTML=talentSelection?talentDetail(talentSelection):''
   panel.querySelectorAll('[data-vb-talent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vbTalent===talentSelection)))
 }
 function closeTalent(){const id=talentSelection;talentSelection=null;refreshTalent();panel.querySelector('[data-vb-talent="'+id+'"]')?.focus({preventScroll:true})}
 function companionPanel(){
   const s=companions(p)
   const labels={hp:'PV',damage:'dégâts',defense:'défense'}
   return '<section class="vb-companions"><p>Apprivoise des créatures après les avoir étudiées au combat. Offre les ressources demandées. Un seul compagnon actif à la fois.</p>'+Object.entries(PETS).map(([id,d])=>{const e=s.owned[id],q=tameRequirements(p,id),active=s.active===id,level=petLevel(e),pct=level===5?100:(e?.xp||0)%10*10
   return '<article class="vb-pet-card"><header><img src="'+esc(portrait(d.species))+'" alt="" width="58" height="58"><div><strong>'+esc(d.name)+'</strong><small>'+(e?'Niveau '+level+' / 5'+(active?' · Actif':''):'À apprivoiser')+'</small></div></header>'+(e?'<small>Bonus familier : +'+Math.floor(d.bonus*level)+' '+labels[d.stat]+'</small><div class="vb-pet-xp"><i style="width:'+pct+'%"></i></div><small>'+(level===5?'Niveau maximal':(e.xp%10)+'/10 victoires pour le prochain niveau')+'</small><button data-vb-pet-action="summon" data-pet="'+(active?'':id)+'">'+(active?'Renvoyer le familier':'Invoquer')+'</button>'+(d.mount?'<button data-vb-pet-action="'+(s.mounted&&active?'dismount':'mount')+'" '+(active&&level===5?'':'disabled')+'>'+(s.mounted&&active?'Descendre':'Monter · +15 % vitesse')+'</button><small>Monture au niveau 5 · remplace le bonus de familier.</small>':''):'<small>Victoires : '+q.wins+'/'+d.victories+' · '+esc(ITEMS[d.material].name)+' : '+q.have+'/'+d.quantity+'</small><button data-vb-pet-action="tame" data-pet="'+id+'" '+(q.ready?'':'disabled')+'>Apprivoiser</button>')+'</article>'}).join('')+'</section>'
 }
 function farm(){
   if(player.region!=='farm')return '<p>Entre dans la ferme par le warp près de ta maison.</p>'
   const f=farmFor(p),level=farmerLevel(f.xp),now=clock()
   return '<h3>Paysan · niveau '+level+' · '+f.xp+' XP</h3><p>Lin : 1 min après arrosage · Racine runique : 5 min, niveau 2.</p><div class="vb-equip-grid">'+f.plots.map((a,i)=>'<section class="vb-farm-plot"><strong>Parcelle '+(i+1)+'</strong>'+(a?'<p>'+CROPS[a.crop].name+' · '+(!a.watered?'À arroser':now>=a.readyAt?'Mûre':'Maturité dans '+Math.ceil((a.readyAt-now)/1000)+' s')+'</p>'+(a.watered?'<button data-vb-harvest="'+i+'" '+(now<a.readyAt?'disabled':'')+'>Récolter</button>':'<button data-vb-water="'+i+'">Arroser</button>'):'<p>Terre libre</p>'+Object.entries(CROPS).map(([id,c])=>'<button data-vb-plant="'+id+'" data-plot="'+i+'" '+(level<c.level||!quantity(p,c.seed)?'disabled':'')+'>Planter '+c.name+' ('+quantity(p,c.seed)+')'+(level<c.level?' · niv. '+c.level:'')+'</button>').join(''))+'</section>').join('')+'</div>'
 }
 function forgeReady(r){return actions.nearForge()&&canCraft(p,player.coins,r.id)}
 function forge(){
   const tabs='<div class="vb-inventory-tabs"><button data-vb-forge-view="craft" aria-selected="'+(forgeView==='craft')+'">Fabrication</button><button data-vb-forge-view="refine" aria-selected="'+(forgeView==='refine')+'">Renforcement</button></div>'
   if(forgeView==='refine')return tabs+refinement()
   return tabs+'<div class="vb-forge-grid" aria-label="Recettes de forge">'+Object.values(RECIPES).map(r=>'<button type="button" class="vb-forge-tile" data-vb-recipe="'+esc(r.id)+'" data-ready="'+forgeReady(r)+'" aria-label="'+esc(r.name)+'" aria-pressed="'+(forgeSelection===r.id)+'">'+pixelIcon(recipeIconId(r.id),r.icon)+'</button>').join('')+'</div>'
 }
 function refinement(){
   const list=p.bag.filter(e=>e.uid&&ITEMS[e.id]?.slot),entry=list.find(e=>e.uid===refineUid)||list[0],near=actions.nearForge()
   refineUid=entry?.uid||null
   if(!entry)return '<p>Aucun équipement à renforcer.</p>'
   const rank=refineLevel(entry),gem=gemFor(entry),q=refineQuote(entry)
   const cost=q=>'<small>Or : '+player.coins+' / '+q.gold+' · '+Object.entries(q.materials).map(([id,n])=>esc(ITEMS[id].name)+' '+quantity(p,id)+'/'+n).join(' · ')+'</small>'
   const ready=q=>near&&canImprove(p,player.coins,q)
   return '<section class="vb-refinement"><p>Renforce chaque pièce jusqu’à +15. Réussite garantie, aucune destruction.</p>'+(!near?'<p class="vb-delta-bad">Approche-toi de Borin pour améliorer ton équipement.</p>':'')+'<label>Équipement<select data-vb-refine-select>'+list.map(e=>'<option value="'+esc(e.uid)+'" '+(e.uid===entry.uid?'selected':'')+'>'+esc(gearName(e)+(Object.values(p.equipped).includes(e.uid)?' · Équipé':''))+'</option>').join('')+'</select></label><div class="vb-refine-preview">'+icon(ITEMS[entry.id])+'<div><strong>'+esc(gearName(entry))+'</strong><small>'+statsText(effectiveGearStats(entry))+'</small></div></div><div class="vb-refine-meter" aria-label="Renforcement '+rank+' sur 15">'+Array.from({length:15},(_,i)=>'<i class="'+(i<rank?'filled':'')+'"></i>').join('')+'</div>'+(q?'<div class="vb-refine-action"><b>+'+rank+' → +'+q.next+'</b><small>'+statsText(effectiveGearStats({...entry,refine:q.next}))+'</small>'+cost(q)+'<button data-vb-refine="'+esc(entry.uid)+'" data-expected="'+rank+'" '+(ready(q)?'':'disabled')+'>Renforcer · 100 %</button></div>':'<p>✓ Renforcement maximal</p>')+'<h4>Gemme de personnalisation</h4>'+(rank<5?'<p>Emplacement débloqué à +5.</p>':'<p>'+ (gem?'Gemme actuelle : '+esc(gem.name)+' · Le remplacement détruit l’ancienne gemme.':'Emplacement libre · Choisis une gemme à fabriquer et sertir.')+'</p>'+Object.entries(GEMS).map(([id,g])=>{const quote=gemQuote(entry,id);return '<div class="vb-refine-action"><b style="color:'+g.color+'">◆ '+esc(g.name)+'</b><small>'+statsText(g.stats)+'</small>'+(quote?cost(quote)+'<button data-vb-gem="'+id+'" data-uid="'+esc(entry.uid)+'" data-previous="'+esc(gem?entry.gem:'')+'" '+(ready(quote)?'':'disabled')+'>'+(gem?'Remplacer la gemme':'Fabriquer et sertir')+'</button>':'<small>✓ Sertie</small>')+'</div>'}).join(''))+'</section>'
 }
 function recipeDetail(r){
   const ingredients=Object.entries(r.ingredients).map(([id,n])=>{const have=quantity(p,id),ok=have>=n;return '<div class="vb-forge-ingredient">'+icon(ITEMS[id])+'<div><strong>'+esc(ITEMS[id].name)+'</strong><small class="'+(ok?'vb-delta-good':'vb-delta-bad')+'">'+have+'/'+n+' · '+(ok?'✓':'Manque '+(n-have))+'</small></div></div>'}).join('')
   const goldOK=player.coins>=r.cost
   return '<header class="vb-detail-title"><div class="vb-recipe-large">'+pixelIcon(recipeIconId(r.id),r.icon)+'</div><div><strong>'+esc(r.name)+'</strong><small>'+esc(CLASSES[r.role].name)+'</small></div><button type="button" data-vb-recipe-close aria-label="Fermer la recette">×</button></header><div class="vb-detail-body vb-recipe-body"><h4>Ingrédients</h4>'+ingredients+'<p class="'+(goldOK?'vb-delta-good':'vb-delta-bad')+'">Or : '+player.coins+'/'+r.cost+' · '+(goldOK?'✓':'Manque '+(r.cost-player.coins))+'</p><h4>Chances et statistiques possibles</h4><small>La rareté et les statistiques définitives sont tirées à la fabrication.</small><div class="vb-recipe-rates">'+recipeOutcomes(r).map(({rate,index,item})=>'<div data-vb-rate="'+index+'"><span style="color:'+RARITY_COLORS[index]+'">'+RARITIES[index]+'</span><b>'+statValue(rate)+' %</b><small>'+ (rate>0&&item?statsText(item.stats)+(item.effect?' · '+esc(item.effect):''):'Non disponible')+'</small></div>').join('')+'</div>'+(!actions.nearForge()?'<p class="vb-item-restriction">Approche-toi de Borin pour fabriquer.</p>':'')+'</div><div class="vb-detail-actions"><button type="button" data-vb-craft="'+esc(r.id)+'" '+(forgeReady(r)?'':'disabled')+'>Fabriquer</button></div>'
 }
 function lastForgeResult(){
   const receipt=p.lastForge,plan=revealPlan(receipt),entry=plan&&p.bag.find(e=>e.uid===receipt.uid&&e.id===receipt.id)
   return plan?'<article class="vb-forge-result" data-vb-result data-rarity="'+plan.rarity+'" data-item-id="'+esc(receipt.id)+'" style="--forge-rarity:'+plan.color+'">'+finalReelsHtml(receipt)+'<div><strong>Dernière fabrication : '+esc(plan.item.name)+'</strong><small>'+statsText(plan.item.stats)+'</small>'+(plan.item.effect?'<p>'+esc(plan.item.effect)+'</p>':'')+(entry?objectCard(entry):'<p>Cette arme ne se trouve plus dans ton sac.</p>')+'</div></article>':'<p>Aucune fabrication enregistrée.</p>'
 }
 function refreshRecipe(){
   const detail=panel.querySelector('[data-vb-recipe-detail]');if(!detail)return
   const r=RECIPES[forgeSelection]
   panel.classList.toggle('vb-forge-selected',!!r)
   detail.hidden=!r
   detail.innerHTML=r?recipeDetail(r):''
   panel.querySelectorAll('[data-vb-recipe]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vbRecipe===forgeSelection)))
 }
 function closeRecipe(){
   const id=forgeSelection
   if(forgeResult){forgeResult=false;forgeSelection=null;render(true);panel.querySelector('.vb-panel-content').scrollTop=forgeScroll;return}
   forgeSelection=null;refreshRecipe()
   panel.querySelector('[data-vb-recipe="'+id+'"]')?.focus({preventScroll:true})
 }
 function render(resetScroll=false){
   if(tab==='inventory'&&!resetScroll)rememberBag()
   if(activeReveal&&tab==='forge'&&panel.querySelector('[data-vb-reveal]'))return
   host.querySelectorAll('[data-vb-tab]').forEach(b=>{const selected=b.dataset.vbTab===tab;b.setAttribute('aria-selected',String(selected));b.setAttribute('aria-expanded',String(selected))})
   panel.hidden=!tab;panel.classList.toggle('vb-world-panel',tab==='world');panel.classList.toggle('vb-talent-panel',tab==='skills');panel.classList.toggle('vb-career-panel',tab==='skills'&&skillsView==='careers');panel.classList.toggle('vb-talent-selected',tab==='skills'&&!!talentSelection);panel.classList.toggle('vb-inventory-panel',tab==='inventory');panel.classList.toggle('vb-inventory-selected',tab==='inventory'&&!!bagSelection);panel.classList.toggle('vb-forge-panel',tab==='forge');panel.classList.toggle('vb-forge-selected',tab==='forge'&&!activeReveal&&!forgeResult&&!!forgeSelection);panel.classList.toggle('vb-forge-result-mode',tab==='forge'&&(!!activeReveal||forgeResult));if(!tab)return
   const worldScroll=resetScroll?0:panel.querySelector('.vb-world-map-scroll')?.scrollLeft||0
   const scroll=resetScroll||activeReveal?0:panel.querySelector('.vb-panel-content')?.scrollTop||0
   panel.innerHTML='<div class="vb-panel-title"><strong id="vb-panel-heading">'+({inventory:'Inventaire',bestiary:'Bestiaire',skills:'Compétences',quests:'Quêtes',farm:'Ferme',forge:'Forge',world:'Carte du monde',companions:'Familiers et montures'}[tab])+'</strong>'+(tab==='inventory'?'<span class="vb-inventory-gold" data-vb-gold>'+statValue(player.coins)+' or</span>':'')+(tab==='forge'&&!activeReveal?(forgeResult?'<button type="button" data-vb-forge-back aria-label="Retour aux recettes">↶</button>':p.lastForge?'<button type="button" data-vb-forge-history aria-label="Dernière fabrication">◷</button>':''):'')+'<button type="button" data-vb-close aria-label="Fermer">×</button></div><div class="vb-panel-content">'+(tab==='inventory'?inventory():tab==='bestiary'?bestiary():tab==='quests'?quests():tab==='world'?worldMapHtml(player.region,p.ecology):tab==='farm'?farm():tab==='companions'?companionPanel():tab==='forge'?(activeReveal?forgeRevealHtml(activeReveal):forgeResult?lastForgeResult():forge()):skills())+'</div>'+(tab==='inventory'?'<section class="vb-item-detail" data-vb-item-detail hidden aria-label="Fiche objet"></section>':'')+(tab==='forge'&&!activeReveal&&!forgeResult?'<section class="vb-recipe-detail" data-vb-recipe-detail hidden aria-label="Fiche de recette"></section>':'')+(tab==='skills'?'<section class="vb-recipe-detail vb-talent-detail" data-vb-talent-detail hidden aria-label="Fiche de compétence"></section>':'')
   panel.setAttribute('role','region');panel.setAttribute('aria-labelledby','vb-panel-heading')
   panel.querySelector('.vb-panel-content').scrollTop=scroll
   if(tab==='world')panel.querySelector('.vb-world-map-scroll').scrollLeft=worldScroll
   if(tab==='inventory'){paintEquipment();const g=panel.querySelector('.vb-bag-scroll');if(g)g.scrollTop=bagScroll;refreshItem()}if(tab==='forge')refreshRecipe();if(tab==='skills')refreshTalent()
 }

 function click(e){
   const b=e.target.closest('button');if(!b||!host.contains(b))return
   const d=b.dataset
   if(d.vbClass){selected=d.vbClass;displayChoice()}
   else if(b.hasAttribute('data-vb-confirm')&&selected){if(actions.choose(selected)){displayChoice();render()}}
   else if(d.vbTab){open(d.vbTab)}
    else if(b.hasAttribute('data-vb-world-shortcut')){open('world')}
   else if(b.hasAttribute('data-vb-close')){close(false)}
   else if(d.vbRotate&&tab==='inventory'){previewDir=rotatePreview(previewDir,Number(d.vbRotate));paintEquipment()}
   else if(d.vbInventoryView&&tab==='inventory'){rememberBag();inventoryView=d.vbInventoryView;bagSelection=null;render(true)}
   else if(d.vbFilter&&tab==='inventory'){bagFilter=d.vbFilter;bagSlot=null;bagSelection=null;bagScroll=0;render(true)}
   else if(b.hasAttribute('data-vb-clear-slot')&&tab==='inventory'){bagSlot=null;bagFilter='equipment';bagSelection=null;bagScroll=0;render(true)}
   else if(d.vbEmptySlot&&tab==='inventory'&&SLOTS.includes(d.vbEmptySlot)){bagSearch='';bagSlot=d.vbEmptySlot;bagFilter='equipment';inventoryView='bag';bagSelection=null;bagScroll=0;render(true)}
   else if(d.vbItem&&tab==='inventory'){bagSelection=d.vbItem;refreshItem();panel.querySelector('[data-vb-item-close]')?.focus({preventScroll:true})}
   else if(b.hasAttribute('data-vb-item-close')){closeItem()}
   else if(d.vbForgeView&&tab==='forge'&&!activeReveal){forgeView=d.vbForgeView;forgeSelection=null;forgeResult=false;render(true)}
   else if(d.vbRefine&&tab==='forge'&&forgeView==='refine'&&!b.disabled&&e.detail<=1){actions.improve(d.vbRefine,Number(d.expected));render()}
   else if(d.vbGem&&tab==='forge'&&forgeView==='refine'&&!b.disabled&&e.detail<=1){actions.improve(d.uid,null,d.vbGem,d.previous||null);render()}
   else if(d.vbRecipe&&tab==='forge'&&!activeReveal&&!forgeResult){forgeSelection=d.vbRecipe;refreshRecipe();panel.querySelector('[data-vb-recipe-close]')?.focus({preventScroll:true})}
   else if(b.hasAttribute('data-vb-recipe-close')||b.hasAttribute('data-vb-forge-back')){closeRecipe()}
   else if(b.hasAttribute('data-vb-forge-history')&&tab==='forge'){forgeScroll=panel.querySelector('.vb-panel-content').scrollTop;forgeSelection=null;forgeResult=true;render(true)}
   else if(b.hasAttribute('data-vb-use-potion')){actions.usePotion();render()}
   else if(b.hasAttribute('data-vb-skip')){revealController?.finish(false)}
   else if(b.hasAttribute('data-vb-pin-quest')){actions.pinQuest();render()}
   else if(d.vbEquip){actions.equip(d.vbEquip);render()}
   else if(d.vbUnequip){actions.unequip(d.vbUnequip);render()}
   else if(d.vbSkillsView&&tab==='skills'){skillsView=d.vbSkillsView;talentSelection=null;render(true)}
   else if(d.vbEvolve&&tab==='skills'&&!b.disabled){if(actions.evolve(d.vbEvolve))render()}
   else if(d.vbTalent&&tab==='skills'){talentSelection=d.vbTalent;refreshTalent();panel.querySelector('[data-vb-talent-close]')?.focus({preventScroll:true})}
   else if(b.hasAttribute('data-vb-talent-close')){closeTalent()}
   else if(d.vbUnlock&&!b.disabled&&tab==='skills'&&talentSelection===d.vbUnlock){actions.unlock(d.vbUnlock);render()}
   else if(b.hasAttribute('data-vb-mastery-assign')&&!b.disabled&&tab==='skills'){actions.assign(CAREER_SKILL_ID);render()}
   else if(d.vbAssign&&!b.disabled&&tab==='skills'&&talentSelection===d.vbAssign){actions.assign(d.vbAssign);render()}
   else if(d.vbSell&&merchant){actions.sell(d.vbSell);render()}
   else if(d.vbPetAction&&tab==='companions'&&!b.disabled&&e.detail<=1){actions.companion(d.vbPetAction,d.pet||null);render()}
   else if(d.vbPlant){actions.farm('plant',Number(d.plot),d.vbPlant);render()}
   else if(d.vbWater!==undefined){actions.farm('water',Number(d.vbWater));render()}
   else if(d.vbHarvest!==undefined){actions.farm('harvest',Number(d.vbHarvest));render()}
   else if(d.vbCraft&&tab==='forge'&&forgeSelection===d.vbCraft&&!b.disabled&&!craftBusy&&!activeReveal&&e.detail<=1&&performance.now()-lastCraft>650){
     craftBusy=true;lastCraft=performance.now();forgeScroll=panel.querySelector('.vb-panel-content').scrollTop;const result=actions.craft(d.vbCraft)
     if(!result){craftBusy=false;render();return}
     const receipt=result.receipt||p.lastForge
     forgeSelection=null;forgeResult=true
     if(!revealPlan(receipt)||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){craftBusy=false;render();return}
     activeReveal=receipt;render();const sound=prepareForgeSound()
     revealController=animateForgeReveal(panel.querySelector('[data-vb-reveal]'),receipt,{sound,onFinish:()=>{activeReveal=null;revealController=null;craftBusy=false;lastCraft=performance.now();render();const result=panel.querySelector('[data-vb-result]');if(result){result.classList.add('is-new');result.setAttribute('tabindex','-1');result.focus({preventScroll:true})}}})
   }
 }
 function bagInput(e){if(tab!=='inventory'||!e.target.matches('[data-vb-bag-search]'))return;bagSearch=e.target.value;refreshBag()}
 function bagChange(e){if(tab==='forge'&&e.target.matches('[data-vb-refine-select]')){refineUid=e.target.value;render();return}if(tab!=='inventory'||!e.target.matches('[data-vb-bag-sort]'))return;bagSort=e.target.value;refreshBag()}
 host.addEventListener('input',bagInput);host.addEventListener('change',bagChange);host.addEventListener('click',click);displayChoice();render()
 return {refresh:()=>render(),close,isOpen:()=>!!tab,show:name=>{if(tab==='inventory')rememberBag();if(name==='inventory'&&tab!==name)inventoryView='bag';if(activeReveal&&name!==tab)stopReveal();const changed=tab!==name;if(changed){bagSelection=null;forgeSelection=null;forgeResult=false;forgeScroll=0;talentSelection=null}tab=name;render(changed)},tick:()=>{if(tab==='quests'){for(const el of panel.querySelectorAll('[data-vb-region-event]')){const v=regionalEventView(el.dataset.vbRegionEvent,p.ecology?.maps?.[el.dataset.vbRegionEvent],clock());el.querySelector('[data-vb-event-time]').textContent=eventTime(v.seconds)}}if(tab==='inventory'&&bagSelection==='item:potion'){const b=panel.querySelector('[data-vb-use-potion]');if(b)b.disabled=player.potions<=0||player.hp>=player.maxHp}if(tab==='farm'&&!panel.contains(document.activeElement))render();if(tab==='forge'){for(const b of panel.querySelectorAll('[data-vb-refine]'))b.disabled=!actions.nearForge()||!canImprove(p,player.coins,refineQuote(p.bag.find(e=>e.uid===b.dataset.vbRefine)));for(const b of panel.querySelectorAll('[data-vb-gem]'))b.disabled=!actions.nearForge()||!canImprove(p,player.coins,gemQuote(p.bag.find(e=>e.uid===b.dataset.uid),b.dataset.vbGem));for(const b of panel.querySelectorAll('[data-vb-recipe]'))b.dataset.ready=String(forgeReady(RECIPES[b.dataset.vbRecipe]));for(const b of panel.querySelectorAll('[data-vb-craft]'))b.disabled=!forgeReady(RECIPES[b.dataset.vbCraft])}},merchant:yes=>{if(merchant!==yes){merchant=yes;if(tab==='inventory')render()}},dispose:()=>{if(activeReveal)stopReveal();host.removeEventListener('input',bagInput);host.removeEventListener('change',bagChange);host.removeEventListener('click',click)}}
}
