// Original local icons, no remote image assets or fonts. Integer-grid silhouettes.
const icons={
 companions:'<path fill="#3b3028" d="M4 3h4l3 5h2l3-5h4v11l-3 6H7l-3-6z"/><path fill="#bb9a68" d="M6 6h2l3 4h2l3-4h2v8l-3 4H9l-3-4z"/><path fill="#364b3d" d="M8 11h3v2H8zm5 0h3v2h-3zm-2 4h2v2h-2z"/>',
 guild:'<path fill="#3b3028" d="M3 2h18v13l-9 7-9-7z"/><path fill="#b18b52" d="M5 4h14v10l-7 6-7-6z"/><path fill="#f0d699" d="M11 5h2v10h-2zM7 8h10v2H7z"/>',
 menu:'<path fill="#bc9760" d="M4 5h16v3H4zm0 6h16v3H4zm0 6h16v3H4z"/><path fill="#f1d59a" d="M4 5h16v1H4zm0 6h16v1H4zm0 6h16v1H4z"/>',
 close:'<path fill="#e6c78b" d="M5 4l7 6 7-6 2 2-7 6 7 6-2 2-7-6-7 6-2-2 7-6-7-6z"/>',
 inventory:'<path fill="#31251e" d="M8 2h8v4h3l3 4v12H2V10l3-4h3z"/><path fill="#8d5c38" d="M5 9h14v11H5z"/><path fill="#c59256" d="M6 6h12v7H6z"/><path fill="#e4bc77" d="M8 4h8v2H8zm2 8h4v5h-4z"/><path fill="#f3d69b" d="M11 13h2v2h-2z"/><path fill="#553a2b" d="M5 18h14v2H5z"/>',
 skills:'<path fill="#273136" d="M5 20l3-6L3 5l1-3 4 1 8 9 3-2 3 3-4 3 3 4-2 2-5-4-4 4z"/><path fill="#a3c3cd" d="M5 4l2 1 9 11-2 2L5 7z"/><path fill="#e7dbad" d="M14 13l5-3 2 2-5 5z"/><path fill="#d49d62" d="M17 16l3 4-1 1-4-4z"/><path fill="#edcf87" d="M19 2h2v3h2v2h-2v3h-2V7h-3V5h3z"/>',
 quests:'<path fill="#4a3427" d="M4 2h15l3 3v5h-4v10l-3 2H3l-2-3v-4h4V6H3V3z"/><path fill="#d9b77e" d="M6 4h12v15H6z"/><path fill="#f1d9a4" d="M7 4h9v12H7z"/><path fill="#90643c" d="M8 7h7v1H8zm0 3h6v1H8zm0 3h7v1H8z"/><path fill="#b88e52" d="M3 17h12v3H4z"/><path fill="#ad5846" d="M15 14h4v4l-2 3-2-3z"/>',
 bestiary:'<path fill="#302b2d" d="M2 4l9-1 1 2 1-2 9 1v17l-10-1-10 1z"/><path fill="#875844" d="M3 5h8v14H3zm10 0h8v14h-8z"/><path fill="#e7c99a" d="M5 6h5v11H5zm9 0h5v11h-5z"/><path fill="#7a6048" d="M15 9h3v1h-3zm0 3h3v1h-3zm0 3h3v1h-3z"/><path fill="#50734b" d="M6 10h3v4H6z"/><path fill="#809b61" d="M6 10h3v2H6z"/><path fill="#222d29" d="M6 12h1v1H6zm2 0h1v1H8z"/>',
 world:'<path fill="#3a3229" d="M1 4l7-2 8 3 7-2v17l-7 2-8-3-7 2z"/><path fill="#e8cc91" d="M3 6l5-2 8 3 5-2v13l-5 2-8-3-5 2z"/><path fill="#83a477" d="M4 7l4-2 3 4-2 4-5-1zm10 3l4-3 2 2v5l-4 3-3-3z"/><path fill="#6f9ca9" d="M11 7h2v4h-2v3h2v4h-2v-3H9v-4h2z"/><path fill="#ad5549" d="M17 9h2v4h-2zm-1 1h4v2h-4z"/>',
 farm:'<path fill="#553b28" d="M11 4h2v18h-2z"/><path fill="#b99855" d="M11 2h2v5h-2zM5 5h3v3h3v4H8L5 9zm14 0h-3v3h-3v4h3l3-3zM4 12h4v3h3v4H7l-3-3zm16 0h-4v3h-3v4h4l3-3z"/><path fill="#f1ce79" d="M6 6h2v3H6zm10 0h2v3h-2zM5 13h3v2H5zm11 0h3v2h-3z"/><path fill="#70844f" d="M7 20h10v2H7z"/>',
 forge:'<path fill="#2b2e31" d="M2 3h13l5 5-5 5-3-3-8 11-3-3 8-10H2z"/><path fill="#a4b0b7" d="M3 4h11l4 4-3 3-4-4H3z"/><path fill="#d9e2dc" d="M4 4h9v2H4z"/><path fill="#91613c" d="M10 9l3 2-8 9-2-2z"/><path fill="#d8a963" d="M10 10l1 1-7 8-1-1z"/><path fill="#f6cc78" d="M19 2h2v3h2v2h-2v3h-2V7h-2V5h2z"/>',
 home:'<path fill="#3d3029" d="M1 11L12 1l11 10-2 3h-2v8H5v-8H3z"/><path fill="#ae6548" d="M4 11l8-8 8 8-2 2-6-6-6 6z"/><path fill="#dcb98a" d="M7 12h10v8H7z"/><path fill="#755037" d="M10 15h4v5h-4z"/><path fill="#bce0d5" d="M8 13h2v2H8zm7 0h2v2h-2z"/>'
}
export const WORLD_MENU_ITEMS=Object.freeze([
 ['inventory','Sac'],['skills','Compétences'],['quests','Quêtes'],['bestiary','Bestiaire'],['world','Carte du monde'],['forge','Forge'],['farm','Ferme'],['home','Village']
])
export function worldMenuIcon(id){return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" shape-rendering="crispEdges">'+(icons[id]||'')+'</svg>'}
export function worldMenuHtml({guild=false,companions=false}={}){
 return '<div class="ga-world-dock vb-icon-dock" data-vb-menu-root><button type="button" class="vb-menu-toggle" data-vb-menu-toggle aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="vb-world-menu"><span data-vb-menu-symbol>'+worldMenuIcon('menu')+'</span><span class="vb-menu-caret" aria-hidden="true">▴</span></button><nav id="vb-world-menu" class="vb-menu vb-icon-menu" data-vb-nav '+(guild?'data-vb-guild-nav ':'')+'aria-label="Menus de Valebrume" hidden>'+[...WORLD_MENU_ITEMS,...(companions?[['companions','Familiers']]:[]),...(guild?[['guild','Guildes']]:[])].map(([id,label])=>'<button type="button" '+(id==='home'?'data-world-home':id==='guild'?'data-vb-guild-open':'data-vb-tab="'+id+'" aria-selected="false" aria-expanded="false"')+' aria-label="'+label+'" title="'+label+'">'+worldMenuIcon(id)+'<span>'+label+'</span></button>').join('')+'</nav></div>'
}
export function createWorldMenu(host,{focusGame=()=>{},focusPanel=()=>{},canOpen=()=>true,onOpen=()=>{},onHome=()=>{}}={}){
 const root=host.querySelector('[data-vb-menu-root]'),toggle=root.querySelector('[data-vb-menu-toggle]'),nav=root.querySelector('[data-vb-nav]'),symbol=root.querySelector('[data-vb-menu-symbol]')
 let open=false
 function setOpen(value,restore=false){
  if(value===open)return false
  open=value;nav.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');symbol.innerHTML=worldMenuIcon(open?'close':'menu')
  if(!open&&restore)focusGame()
  return true
 }
 function close(restore=false){return setOpen(false,restore)}
 function click(e){
  const button=e.target.closest('button');if(!button)return
  if(button===toggle){if(open)close(true);else if(canOpen()){onOpen();setOpen(true);if(e.detail===0)nav.querySelector('button')?.focus({preventScroll:true})}return}
  if(nav.contains(button)){
   if(button.hasAttribute('data-world-home')){close();onHome();focusGame()}
   else if(button.hasAttribute('data-vb-guild-open'))close()
   else if(button.hasAttribute('data-vb-tab')){close();focusPanel()}
  }else if(open&&button.hasAttribute('data-vb-world-shortcut')){close();focusPanel()}
 }
 // Pointer outside closes the menu, but does not steal intentional movement/attack.
 function outside(e){if(open&&!root.contains(e.target))close(root.contains(document.activeElement))}
 const stop=e=>e.stopPropagation()
 for(const name of ['pointerdown','pointerup','pointercancel'])root.addEventListener(name,stop)
 host.addEventListener('pointerdown',outside,true);host.addEventListener('click',click)
 return {close,isOpen:()=>open,dispose:()=>{for(const name of ['pointerdown','pointerup','pointercancel'])root.removeEventListener(name,stop);host.removeEventListener('pointerdown',outside,true);host.removeEventListener('click',click)}}
}
