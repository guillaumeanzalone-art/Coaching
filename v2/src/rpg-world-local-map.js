// Local cartography only: no changes to world positions, saves or combat.
const STEP=4,RADIUS=8
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function mapView(width,height,canvasWidth,canvasHeight,zoom=1,center={x:width/2,y:height/2}){
 const scale=Math.min(canvasWidth/width,canvasHeight/height)*zoom
 const sw=Math.min(width,canvasWidth/scale),sh=Math.min(height,canvasHeight/scale)
 const x=clamp(center.x-sw/2,0,width-sw),y=clamp(center.y-sh/2,0,height-sh)
 return {x,y,sw,sh,scale,ox:(canvasWidth-sw*scale)/2,oy:(canvasHeight-sh*scale)/2}
}
export function mapCell(view,px,py,width,height){
 const x=Math.floor(view.x+(px-view.ox)/view.scale),y=Math.floor(view.y+(py-view.oy)/view.scale)
 return px>=view.ox&&py>=view.oy&&px<view.ox+view.sw*view.scale&&py<view.oy+view.sh*view.scale&&x>=0&&y>=0&&x<width&&y<height?{x,y}:null
}
export function explorationKey(slug){return 'ga-valebrume-map-v1:'+encodeURIComponent(String(slug||'visiteur'))}
export function createExploration(storage,slug){
 let data={};try{const saved=JSON.parse(storage.getItem(explorationKey(slug))||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))data=saved}catch{}
 const cache=new Map()
 function region(id,w,h){
  const key=id+':'+w+':'+h;if(cache.has(key))return cache.get(key)
  const cols=Math.ceil(w/STEP),rows=Math.ceil(h/STEP),raw=Object.hasOwn(data,id)?data[id]:null
  const cells=new Set(Array.isArray(raw?.cells)&&raw.w===w&&raw.h===h?raw.cells.filter(n=>Number.isInteger(n)&&n>=0&&n<cols*rows):[])
  const pin=raw?.w===w&&raw?.h===h&&Number.isInteger(raw.pin?.x)&&Number.isInteger(raw.pin?.y)&&raw.pin.x>=0&&raw.pin.x<w&&raw.pin.y>=0&&raw.pin.y<h?raw.pin:null
  const state={id,w,h,cols,rows,cells,pin,revision:0};cache.set(key,state);return state
 }
 function persist(s){data={...data,[s.id]:{w:s.w,h:s.h,cells:[...s.cells],pin:s.pin}};try{storage.setItem(explorationKey(slug),JSON.stringify(data))}catch{}}
 function reveal(s,x,y){
  let changed=false
  for(let j=Math.max(0,Math.floor((y-RADIUS)/STEP));j<=Math.min(s.rows-1,Math.floor((y+RADIUS)/STEP));j++)for(let i=Math.max(0,Math.floor((x-RADIUS)/STEP));i<=Math.min(s.cols-1,Math.floor((x+RADIUS)/STEP));i++){
   const cx=Math.min(s.w-1,i*STEP+STEP/2),cy=Math.min(s.h-1,j*STEP+STEP/2),n=j*s.cols+i
   if(Math.hypot(cx-x,cy-y)<=RADIUS&&!s.cells.has(n)){s.cells.add(n);changed=true}
  }
  if(changed){s.revision++;persist(s)}return changed
 }
 function known(s,x,y){return x>=0&&y>=0&&x<s.w&&y<s.h&&s.cells.has(Math.floor(y/STEP)*s.cols+Math.floor(x/STEP))}
 function pin(s,p){s.pin=p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&known(s,p.x,p.y)?{x:p.x,y:p.y}:null;persist(s)}
 return {region,reveal,known,pin}
}
const COLORS={npc:'#ffda84',quest:'#ffe58a',portal:'#c5a1ff',boss:'#ff846d',mob:'#ef8585',landmark:'#c6d9a2',pin:'#72e2ef',player:'#fff'}
const LABELS={npc:'PNJ',quest:'Quête',portal:'Sortie',boss:'Boss',mob:'Monstre',landmark:'Repère',pin:'Marqueur',player:'Vous'}
export function mapMarkers({player,npcs,portals,creatures,landmarks=[],quest,exploration,state}){
 const seen=p=>exploration.known(state,p.x,p.y)
 return [...landmarks.map(p=>({...p,kind:'landmark',name:p.label})),...npcs.map(p=>({...p,kind:p.id==='guide'&&quest?'quest':'npc'})),...portals.map(p=>({...p,kind:'portal',name:p.label})),...creatures.filter(p=>p.hp>0).map(p=>({...p,kind:p.boss||p.eventBoss?'boss':'mob'}))].filter(seen).concat(state.pin?[{...state.pin,kind:'pin',name:'Marqueur personnel'}]:[],[{x:player.drawX,y:player.drawY,kind:'player',name:'Vous'}])
}
export function localMapHtml(){return '<section class="vb-local-map" data-vb-local-map hidden role="dialog" aria-modal="true" aria-label="Carte locale"><header><b data-vb-local-title>Carte locale</b><button type="button" data-vb-local-close aria-label="Fermer la carte">×</button></header><div class="vb-local-tools"><button type="button" data-vb-local-zoom="-1" aria-label="Dézoomer">−</button><button type="button" data-vb-local-zoom="1" aria-label="Zoomer">+</button><button type="button" data-vb-local-center>Moi</button><button type="button" data-vb-local-overview>Ensemble</button><small data-vb-local-explored></small></div><div class="vb-local-content"><canvas width="480" height="240" data-vb-local-canvas aria-label="Carte locale, toucher une zone explorée pour placer un marqueur"></canvas><div class="vb-local-pan"><button type="button" data-vb-pan="0,-1" aria-label="Nord">↑</button><button type="button" data-vb-pan="-1,0" aria-label="Ouest">←</button><button type="button" data-vb-pan="1,0" aria-label="Est">→</button><button type="button" data-vb-pan="0,1" aria-label="Sud">↓</button></div><div class="vb-local-legend">'+Object.entries(LABELS).filter(([k])=>k!=='mob').map(([k,v])=>'<span style="--marker:'+COLORS[k]+'">'+v+'</span>').join('')+'</div><small data-vb-local-info aria-live="polite">Touche une case explorée pour poser un repère. Aucun déplacement automatique.</small><button type="button" data-vb-local-clear>Effacer le repère</button></div></section>'}
export function createLocalMap(host,{storage,slug,read,background,onOpen=()=>{},canOpen=()=>true,focusGame=()=>{}}){
 const q=s=>host.querySelector(s),panel=q('[data-vb-local-map]'),toggle=q('[data-vb-local-toggle]'),mini=q('[data-world-minimap]'),big=q('[data-vb-local-canvas]'),closeButton=q('[data-vb-local-close]'),info=q('[data-vb-local-info]'),clear=q('[data-vb-local-clear]')
 const exploration=createExploration(storage,slug)
 let open=false,region='',zoom=1,center=null,lastView=null,lastMarkers=[],fog=null,fogKey=''
 function draw(canvas,source,state,view,markers){
  const g=canvas.getContext('2d');if(!g)return
  g.fillStyle='#142a28';g.fillRect(0,0,canvas.width,canvas.height);g.imageSmoothingEnabled=false
  const dw=view.sw*view.scale,dh=view.sh*view.scale
  g.drawImage(source,view.x,view.y,view.sw,view.sh,view.ox,view.oy,dw,dh)
  const key=state.id+':'+state.w+':'+state.h+':'+state.revision
  if(key!==fogKey){fogKey=key;fog=document.createElement('canvas');fog.width=state.cols;fog.height=state.rows;const f=fog.getContext('2d');f.fillStyle='#142a28';f.fillRect(0,0,fog.width,fog.height);for(const n of state.cells)f.clearRect(n%state.cols,Math.floor(n/state.cols),1,1)}
  g.drawImage(fog,0,0,state.cols,state.rows,view.ox-view.x*view.scale,view.oy-view.y*view.scale,state.cols*STEP*view.scale,state.rows*STEP*view.scale)
  for(const m of markers){
   const x=view.ox+(m.x+.5-view.x)*view.scale,y=view.oy+(m.y+.5-view.y)*view.scale
   if(x<view.ox||y<view.oy||x>view.ox+dw||y>view.oy+dh)continue
   const r=m.kind==='player'||m.kind==='boss'||m.kind==='pin'?3.5:2.5
   g.fillStyle=COLORS[m.kind];g.strokeStyle='#142a28';g.lineWidth=1;g.beginPath()
   if(m.kind==='portal'||m.kind==='boss'||m.kind==='pin'){g.moveTo(x,y-r-1);g.lineTo(x+r+1,y);g.lineTo(x,y+r+1);g.lineTo(x-r-1,y);g.closePath()}else g.arc(x,y,r,0,Math.PI*2)
   g.fill();g.stroke()
   if(m.kind==='quest'){g.font='bold 11px system-ui';g.fillText('!',x+4,y-3)}
  }
 }
 function update(){
  const s=read(),{player,width,height}=s,state=exploration.region(player.region,width,height)
  exploration.reveal(state,player.drawX,player.drawY)
  if(region!==player.region){region=player.region;zoom=1;center=null;fogKey='';if(open)close()}
  const source=background(),markers=mapMarkers({...s,exploration,state})
  const localScale=Math.max(1,Math.min(width/30,height/22)),local=mapView(width,height,mini.width,mini.height,Math.max(localScale,Math.min(width/30,8)),{x:player.drawX+.5,y:player.drawY+.5})
  // For the long prairie, choose the actual local tile span rather than the whole strip.
  const miniZoom=Math.max(1,(mini.width/30)/Math.min(mini.width/width,mini.height/height))
  draw(mini,source,state,mapView(width,height,mini.width,mini.height,miniZoom,{x:player.drawX+.5,y:player.drawY+.5}),markers)
  if(open){
   const view=mapView(width,height,big.width,big.height,zoom,center||{x:player.drawX+.5,y:player.drawY+.5})
   lastView=view;lastMarkers=markers;draw(big,source,state,view,markers)
   q('[data-vb-local-title]').textContent=s.title
   q('[data-vb-local-explored]').textContent=Math.floor(100*state.cells.size/(state.cols*state.rows))+' % exploré'
   clear.disabled=!state.pin
  }
  return state
 }
 function close(restore=false){if(!open)return false;open=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false');if(restore)focusGame();return true}
 function show(){if(open){close(true);return}if(!canOpen())return;onOpen();open=true;panel.hidden=false;toggle.setAttribute('aria-expanded','true');zoom=1;center=null;update();closeButton.focus({preventScroll:true})}
 function click(e){
  const b=e.target.closest('button')
  if(b===toggle){e.stopPropagation();show();return}
  if(!panel.contains(e.target))return
  e.stopPropagation()
  if(b===closeButton){close(true);return}
  const s=read(),state=exploration.region(s.player.region,s.width,s.height)
  if(b?.hasAttribute('data-vb-local-zoom')){zoom=clamp(zoom*Math.pow(2,Number(b.dataset.vbLocalZoom)),1,32)}
  else if(b?.hasAttribute('data-vb-local-center')){center={x:s.player.drawX+.5,y:s.player.drawY+.5};zoom=Math.max(1,Math.min(32,(big.width/34)/Math.min(big.width/s.width,big.height/s.height)))}
  else if(b?.hasAttribute('data-vb-local-overview')){zoom=1;center=null}
  else if(b?.hasAttribute('data-vb-pan')&&lastView){const [dx,dy]=b.dataset.vbPan.split(',').map(Number);center={x:clamp(lastView.x+lastView.sw*(.5+dx*.35),0,s.width),y:clamp(lastView.y+lastView.sh*(.5+dy*.35),0,s.height)}}
  else if(b===clear){exploration.pin(state,null);info.textContent='Repère effacé.'}
  else if(e.target===big&&lastView){
   const rect=big.getBoundingClientRect(),px=(e.clientX-rect.left)*big.width/rect.width,py=(e.clientY-rect.top)*big.height/rect.height
   const cell=mapCell(lastView,px,py,s.width,s.height)
   if(cell&&exploration.known(state,cell.x,cell.y)){
    const near=lastMarkers.find(m=>m.kind!=='mob'&&m.kind!=='player'&&m.kind!=='pin'&&Math.hypot(lastView.ox+(m.x+.5-lastView.x)*lastView.scale-px,lastView.oy+(m.y+.5-lastView.y)*lastView.scale-py)<7)
    exploration.pin(state,cell);info.textContent=(near?near.name+' · ':'')+'Repère : '+cell.x+', '+cell.y
   }else info.textContent='Zone non explorée.'
  }
  update()
 }
 const stop=e=>e.stopPropagation()
 toggle.addEventListener('click',click);panel.addEventListener('click',click)
 for(const name of ['pointerdown','pointerup','pointercancel'])panel.addEventListener(name,stop)
 return {update,close,isOpen:()=>open,dispose(){toggle.removeEventListener('click',click);panel.removeEventListener('click',click);for(const name of ['pointerdown','pointerup','pointercancel'])panel.removeEventListener(name,stop)}}
}
