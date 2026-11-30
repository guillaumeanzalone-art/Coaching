import {ITEMS} from './rpg-world-items.js'
import {talentIcon,inventoryItemIcon} from './rpg-world-progression-ui.js'
import {normalizeShortcuts,shortcutSkills,shortcutAbility,potionCount,setShortcut,shortcutRemaining,POTION_IDS} from './rpg-world-shortcuts.js'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const shortcutHtml=()=>'<section class="ga-world-shortcuts" data-world-shortcuts aria-label="Raccourcis de combat"><div class="vb-shortcut-top"><button type="button" data-shortcut-edit aria-pressed="false">Modifier</button>'+[0,1].map(i=>slot('potions',i,5+i)).join('')+'</div><div class="vb-shortcut-bottom">'+[0,1,2,3].map(i=>slot('skills',i,1+i)).join('')+'</div><div data-shortcut-message class="vb-shortcut-message" role="status"></div><div data-shortcut-picker class="vb-shortcut-picker" hidden></div></section>'
function slot(kind,i,key){return '<button type="button" class="vb-shortcut-slot" data-shortcut-kind="'+kind+'" data-shortcut-index="'+i+'" '+(kind==='skills'&&i===0?'data-world-skill':'')+(kind==='potions'&&i===0?' data-world-potion':'')+'><span data-shortcut-icon></span><span data-shortcut-count></span><span data-shortcut-cooldown hidden></span><kbd>'+key+'</kbd></button>'}
export function createShortcutUI(host,{p,player,blocked,onUse,onSave,focus,skillAt}){
 const root=host.querySelector('[data-world-shortcuts]'),picker=root.querySelector('[data-shortcut-picker]'),edit=root.querySelector('[data-shortcut-edit]'),msg=root.querySelector('[data-shortcut-message]')
 const stage=root.closest('.ga-world-stage')
 let editing=false,selected=null,messageUntil=0
 const slots=[...root.querySelectorAll('[data-shortcut-kind]')]
 function say(s){msg.textContent=s;messageUntil=performance.now()+2200}
 function setEditing(value){editing=value;edit.setAttribute('aria-pressed',String(value));edit.textContent=value?'Terminer':'Modifier';root.classList.toggle('is-editing',value)}
 function fitPicker(){if(!selected||!stage)return;const space=Math.floor(root.getBoundingClientRect().top-stage.getBoundingClientRect().top-12);picker.style.maxHeight=Math.max(80,Math.min(230,space))+'px'}
 function close(restoreFocus=true){if(!selected&&!editing)return false;selected=null;picker.hidden=true;setEditing(false);if(restoreFocus)focus();return true}
 function update(now){
  if(p.classConfirmed&&!p.shortcuts)normalizeShortcuts(p)
  if(blocked()){if(selected||editing)close(false)}
  if(now>messageUntil)msg.textContent=''
  if(selected)fitPicker()
  for(const b of slots){
   const {shortcutKind:kind,shortcutIndex:i}=b.dataset,id=p.shortcuts?.[kind]?.[i],ability=kind==='skills'?shortcutAbility(p,id):null,exists=kind==='skills'?!!ability:!!ITEMS[id],name=ability?.name||ITEMS[id]?.name||'Case vide',count=kind==='potions'&&exists?potionCount(p,player):null,remain=shortcutRemaining(ability,now,skillAt())
   const signature=[id,p.classId,p.careerId,ability?.name,exists].join(':')
   if(b.dataset.signature!==signature){b.dataset.signature=signature;b.querySelector('[data-shortcut-icon]').innerHTML=exists?(ability?talentIcon(id==='starter'?p.classId:id):inventoryItemIcon(ITEMS[id])):'<b class="vb-shortcut-plus">+</b>'}
   b.dataset.id=exists?id:'';b.dataset.empty=String(!exists);b.dataset.unavailable=String(exists&&(count===0||!!ability&&player.sp<ability.cost));b.setAttribute('aria-label',name+(count!==null?' ×'+count:'')+(remain?' · '+Math.ceil(remain/1000)+' s':''))
   b.title=name+(ability?' · '+ability.cost+' PM':'')
   b.querySelector('[data-shortcut-count]').textContent=count===null?'':String(count)
   const cd=b.querySelector('[data-shortcut-cooldown]');cd.hidden=!remain;cd.textContent=remain?Math.ceil(remain/1000)+' s':''
  }
 }
 function open(kind,i){
  if(blocked())return
  selected={kind,i};const current=p.shortcuts?.[kind]?.[i],choices=kind==='skills'?shortcutSkills(p).map(({id,ability})=>({id,name:ability.name,detail:ability.cost+' PM · '+ability.cooldown/1000+' s',icon:talentIcon(id==='starter'?p.classId:id)})):POTION_IDS.map(id=>({id,name:ITEMS[id].name,detail:'Sac : '+potionCount(p,player),icon:inventoryItemIcon(ITEMS[id])})).filter(()=>potionCount(p,player)>0||current==='potion')
  picker.innerHTML='<header><strong>'+ (kind==='skills'?'Compétence':'Potion')+' · '+(Number(i)+(kind==='skills'?1:5))+'</strong><button type="button" data-shortcut-close aria-label="Fermer le sélecteur">×</button></header><div class="vb-shortcut-options">'+(choices.length?choices.map(c=>'<button type="button" data-shortcut-choice="'+esc(c.id)+'">'+c.icon+'<span><b>'+esc(c.name)+'</b><small>'+esc(c.detail)+'</small></span></button>').join(''):'<p>Aucun objet disponible dans le Sac.</p>')+'</div>'+(current?'<button type="button" data-shortcut-remove>Retirer le raccourci</button>':'')
  picker.hidden=false;fitPicker()
 }
 function use(kind,i){if(blocked()||selected)return;const id=p.shortcuts?.[kind]?.[i];if(editing||!id){open(kind,i);return}const reason=onUse(kind,id);if(reason)say(reason);update(performance.now());focus()}
 function click(ev){
  ev.stopPropagation()
  const b=ev.target.closest('button');if(!b||!root.contains(b))return
  if(blocked())return
  if(b.hasAttribute('data-shortcut-edit')){if(editing){close();return}setEditing(true);return}
  if(b.hasAttribute('data-shortcut-close')){selected=null;picker.hidden=true;focus();return}
  if(selected&&(b.hasAttribute('data-shortcut-choice')||b.hasAttribute('data-shortcut-remove'))){
   if(setShortcut(p,selected.kind,Number(selected.i),b.hasAttribute('data-shortcut-remove')?null:b.dataset.shortcutChoice)){onSave();selected=null;picker.hidden=true;update(performance.now());focus()}return
  }
  if(b.hasAttribute('data-shortcut-kind')){if(selected){const kind=b.dataset.shortcutKind,i=Number(b.dataset.shortcutIndex);open(kind,i);return}use(b.dataset.shortcutKind,Number(b.dataset.shortcutIndex))}
 }
 const stop=ev=>ev.stopPropagation()
 root.addEventListener('click',click)
 root.addEventListener('pointerdown',stop);root.addEventListener('pointerup',stop);root.addEventListener('pointercancel',stop)
 return {update,use,close,isOpen:()=>!!selected||editing,dispose:()=>{root.removeEventListener('click',click);root.removeEventListener('pointerdown',stop);root.removeEventListener('pointerup',stop);root.removeEventListener('pointercancel',stop)}}
}
