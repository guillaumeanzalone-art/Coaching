import {anzaloneArtKey} from './rpg-world-anzalone.js'
import {audioHtml} from './rpg-world-audio.js'
import {makeActorFrame,worldLevel,worldLevelThreshold} from './rpg-world-actors.js'
import {equipmentAppearance,appearanceKey} from './rpg-world-equipment.js'
import {careerFor} from './rpg-world-careers.js'
import {worldMenuIcon} from './rpg-world-menu.js'

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const hudPercent=(value,max)=>max>0?Math.max(0,Math.min(100,100*value/max)):0
export function hudValues(player){
 const level=worldLevel(player.xp),low=worldLevelThreshold(level),high=worldLevelThreshold(level+1)
 return {level,hp:hudPercent(player.hp,player.maxHp),sp:hudPercent(player.sp,player.maxSp),xp:hudPercent(player.xp-low,high-low),xpValue:player.xp-low,xpMax:high-low}
}
const gem=(color,shine)=>'<svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges"><path fill="#1d2825" d="M4 0h4v2h2v2h2v4h-2v2H8v2H4v-2H2V8H0V4h2V2h2z"/><path fill="'+color+'" d="M4 2h4v2h2v4H8v2H4V8H2V4h2z"/><path fill="'+shine+'" d="M4 2h4v2H4zm-2 2h2v3H2z"/></svg>'
const goldIcon='<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="#493820" d="M4 1h8v2h2v10h-2v2H4v-2H2V3h2z"/><path fill="#bd8e3c" d="M4 3h8v10H4z"/><path fill="#f0ce77" d="M5 2h6v2h2v6h-2v2H5v-2H3V4h2z"/><path fill="#98702f" d="M7 4h2v6H7z"/></svg>'
function gauge(id,label,color,shine){
 return '<div class="vb-hud-gauge" data-vb-gauge="'+id+'">'+gem(color,shine)+'<span class="vb-hud-gauge-label">'+label+'</span><b data-world-'+id+'></b><div class="vb-hud-track" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><em data-'+id+'-bar></em></div></div>'
}
export function worldStatusHtml(){
 return '<div class="vb-hud-left"><section class="ga-world-stats ga-world-character vb-hud-character" aria-label="État du héros"><header class="vb-hud-identity"><div class="vb-hud-portrait"><canvas data-vb-hud-portrait width="44" height="44" aria-hidden="true"></canvas><b data-vb-hud-level></b></div><div class="vb-hud-name"><b data-world-name></b><span data-world-level></span><div class="vb-hud-gold">'+goldIcon+'<b data-world-coins></b><span class="vb-hud-kills" title="Monstres vaincus">⚔ <b data-world-kills></b></span></div></div></header><div class="ga-world-vitals">'+gauge('hp','PV','#b65353','#f28c7b')+gauge('sp','PM','#547cb5','#8bcce0')+gauge('xp','EXP','#ad9850','#ebcf79')+'</div></section><div class="ga-world-area vb-hud-area"><span data-world-region></span><small data-world-region-subtitle></small><small class="vb-world-time" data-vb-world-time></small></div><div class="ga-world-quest vb-hud-quest" data-world-quest hidden></div></div>'
}
export function worldRightHudHtml(attackKey){
 return '<div class="vb-hud-right"><div class="ga-world-minimap"><button type="button" class="vb-local-toggle" data-vb-local-toggle aria-label="Agrandir la carte locale" aria-expanded="false" title="Carte locale"><canvas data-world-minimap width="140" height="116" aria-hidden="true"></canvas></button><button type="button" class="vb-world-open" data-vb-world-shortcut aria-label="Ouvrir la carte du monde" title="Carte du monde" aria-expanded="false">'+worldMenuIcon('world')+'</button></div><div class="ga-world-journal vb-hud-journal"><button type="button" data-vb-journal-toggle aria-controls="vb-hud-journal-body" aria-expanded="false" aria-label="Ouvrir le journal" title="Journal">'+worldMenuIcon('quests')+'<span data-vb-journal-count hidden></span></button><section id="vb-hud-journal-body" data-vb-journal-body hidden aria-label="Journal de Valebrume"><header>Journal de voyage</header><div data-world-journal aria-live="polite"></div><small data-world-hint>Terrain : déplacement · '+esc(attackKey.toUpperCase())+' : attaque · 1–4 : sorts · 5–6 : potions · H : village.</small></section></div>'+audioHtml()+'</div>'
}
export function createWorldHud(host,{focusGame=()=>{}}={}){
 const query=s=>host.querySelector(s),portrait=query('[data-vb-hud-portrait]'),ctx=portrait.getContext('2d'),root=query('.vb-hud-journal'),toggle=query('[data-vb-journal-toggle]'),body=query('[data-vb-journal-body]'),counter=query('[data-vb-journal-count]')
 const journal=query('[data-world-journal]'),hint=query('[data-world-hint]')
 let lastPortrait='',unread=0
 const setCount=()=>{counter.hidden=!unread;counter.textContent=unread>9?'9+':String(unread)}
 function close(restore=false){if(body.hidden)return false;body.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Ouvrir le journal');if(restore)focusGame();return true}
 function click(e){e.stopPropagation();if(!body.hidden){close(true);return}body.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Fermer le journal');unread=0;setCount()}
 function outside(e){if(!body.hidden&&!root.contains(e.target))close(root.contains(document.activeElement))}
 const stop=e=>e.stopPropagation()
 toggle.addEventListener('click',click)
 for(const event of ['pointerdown','pointerup','pointercancel'])root.addEventListener(event,stop)
 host.addEventListener('pointerdown',outside,true)
 function message(text){
  const entry=document.createElement('div');entry.textContent=text;journal.append(entry)
  while(journal.children.length>6)journal.firstElementChild.remove()
  if(body.hidden){unread++;setCount()}
 }
 function update(player,p,role){
  const values=hudValues(player),career=careerFor(p),appearance=equipmentAppearance(p,role,{details:true})
  const key=[role,career.id,appearanceKey(appearance),anzaloneArtKey()].join(':')
  if(ctx&&lastPortrait!==key){
   const frame=makeActorFrame(role,0,0,'idle',appearance,career.id)
   ctx.clearRect(0,0,44,44);ctx.imageSmoothingEnabled=false;ctx.drawImage(frame,10,0,44,44,0,0,44,44)
   lastPortrait=key
  }
  query('[data-vb-hud-level]').textContent=String(values.level)
  query('[data-world-level]').textContent=career.name
  for(const [id,value,max] of [['hp',player.hp,player.maxHp],['sp',player.sp,player.maxSp],['xp',values.xpValue,values.xpMax]]){
   const text=query('[data-world-'+id+']'),bar=query('[data-'+id+'-bar]'),pct=values[id]
   text.textContent=id==='xp'?Math.floor(pct)+' %':value+' / '+max
   text.title=id==='xp'?player.xp+' XP · '+value+' / '+max+' vers le niveau suivant':text.textContent
   bar.style.width=pct+'%';bar.parentElement.setAttribute('aria-valuenow',String(Math.round(pct)));bar.parentElement.setAttribute('aria-valuetext',text.title)
  }
  query('[data-world-coins]').textContent=String(player.coins);query('[data-world-kills]').textContent=String(player.kills)
 }
 return {update,message,close,isOpen:()=>!body.hidden,dispose:()=>{toggle.removeEventListener('click',click);for(const event of ['pointerdown','pointerup','pointercancel'])root.removeEventListener(event,stop);host.removeEventListener('pointerdown',outside,true)}}
}
