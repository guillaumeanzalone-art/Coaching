// Original procedural score and effects, no downloads or external assets.
export const AUDIO_DEFAULTS=Object.freeze({enabled:false,music:35,effects:65,ambience:25})
const clamp=v=>Math.min(100,Math.max(0,Number.isFinite(Number(v))?Number(v):0))
export function audioSettings(raw){return {enabled:raw?.enabled===true,music:clamp(raw?.music??35),effects:clamp(raw?.effects??65),ambience:clamp(raw?.ambience??25)}}
const SCORES={
 village:{tempo:84,notes:[62,66,69,71,69,66,64,62,59,62,66,69,67,64,62,0],bass:[50,47,55,57]},
 forest:{tempo:72,notes:[57,60,64,67,64,60,62,0,55,59,62,65,64,62,59,0],bass:[45,48,43,47]},
 ruins:{tempo:66,notes:[50,57,58,53,0,57,53,50,48,55,56,51,0,55,51,48],bass:[38,41,36,39]},
 coast:{tempo:78,notes:[65,69,72,74,72,69,67,0,62,65,69,72,70,67,65,0],bass:[53,50,58,55]},
 desert:{tempo:80,notes:[57,58,61,64,65,64,61,58,55,56,59,62,63,62,59,56],bass:[45,46,43,44]},
 mountain:{tempo:76,notes:[62,67,69,74,72,69,67,0,60,65,67,72,69,67,65,0],bass:[50,48,55,53]},
 boss:{tempo:126,notes:[45,45,52,48,45,45,55,52,43,43,50,46,43,43,53,50],bass:[33,36,31,34]}
}
export function audioTheme(region,boss=false){if(boss)return 'boss';if(region.startsWith('dungeon-')||['ruins','dunes','stonewatch','tide'].includes(region))return 'ruins';if(['forest','watchers','clearing','marsh','levee'].includes(region))return 'forest';if(['sands','oasis','sable'].includes(region))return 'desert';if(['port','bridge'].includes(region))return 'coast';if(['highroad','pass','frost'].includes(region))return 'mountain';return 'village'}
export const scoreFor=theme=>SCORES[theme]||SCORES.village
export function audioHtml(){return '<div class="vb-audio"><button type="button" data-vb-audio-toggle aria-expanded="false" aria-label="Réglages audio" title="Son"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 9h4l5-4v14l-5-4H3z M16 8q5 4 0 8 M19 5q8 7 0 14"/></svg><span data-vb-audio-state>OFF</span></button><section data-vb-audio-panel hidden aria-label="Réglages audio"><header>Ambiance sonore <button type="button" data-vb-audio-close aria-label="Fermer">×</button></header><button type="button" data-vb-audio-enable aria-pressed="false">Activer le son</button>'+[['music','Musique'],['effects','Bruitages'],['ambience','Ambiance']].map(([k,label])=>'<label>'+label+' <output data-vb-audio-value="'+k+'"></output><input type="range" min="0" max="100" step="5" data-vb-audio-volume="'+k+'"></label>').join('')+'<small data-vb-audio-info>Son désactivé par défaut.</small></section></div>'}
export function createWorldAudio({storage,slug,AudioContext=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 const key='ga-valebrume-audio-v1:'+encodeURIComponent(String(slug||'visiteur'))
 let settings=audioSettings(null);try{settings=audioSettings(JSON.parse(storage?.getItem(key)||'null'))}catch{}
 // Even a previously enabled preference requires an explicit gesture on a fresh mount.
 settings.enabled=false
 let ctx=null,buses=null,theme='village',step=0,next=0,ambientAt=0,disposed=false,hidden=false,epoch=0
 const voices=new Set()
 const persist=()=>{try{storage?.setItem(key,JSON.stringify(settings))}catch{}}
 function gains(){if(!ctx||!buses)return;for(const k of ['music','effects','ambience'])buses[k].gain.setTargetAtTime(settings.enabled&&!hidden?settings[k]/100:0,ctx.currentTime,.025)}
 function silence(){for(const v of voices){try{v.stop()}catch{}}voices.clear()}
 async function enable(){
  if(disposed||!AudioContext)return false
  const token=++epoch
  try{
   if(!ctx){ctx=new AudioContext();buses={};for(const k of ['music','effects','ambience']){const g=ctx.createGain();g.gain.value=0;g.connect(ctx.destination);buses[k]=g}}
   await ctx.resume();if(disposed||token!==epoch)return false
   settings.enabled=true;next=ctx.currentTime+.04;ambientAt=next;step=0;gains();persist();return true
  }catch{return false}
 }
 function disable(){epoch++;settings.enabled=false;silence();gains();persist()}
 function volume(k,v){if(!['music','effects','ambience'].includes(k))return;settings[k]=clamp(v);gains();persist()}
 function visibility(value){hidden=value;silence();gains();if(ctx){next=ctx.currentTime+.05;ambientAt=next}}
 function tone(bus,hz,at,duration,amp,type='triangle',end=hz){
  if(!ctx||!buses||voices.size>=48||!settings.enabled||hidden||!settings[bus]||ctx.state!=='running')return
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),at+duration)
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+Math.min(.035,duration/3));g.gain.exponentialRampToValueAtTime(.0001,at+duration)
  o.connect(g);g.connect(buses[bus]);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(at);o.stop(at+duration+.01)
 }
 const hz=n=>440*Math.pow(2,(n-69)/12)
 function tick(region,boss,night=false){
  if(!ctx||!settings.enabled||hidden||ctx.state!=='running')return
  const t=ctx.currentTime,newTheme=audioTheme(region,boss)
  if(newTheme!==theme){theme=newTheme;step=0;next=t+.04}
  if(next<t-.2)next=t+.04
  const s=scoreFor(theme),beat=60/s.tempo
  let count=0;while(next<t+.18&&count++<4){
   const n=s.notes[step%16];if(n)tone('music',hz(n),next,beat*.85,.09,'triangle')
   if(step%4===0){const b=s.bass[Math.floor(step/4)%4];tone('music',hz(b),next,beat*2.7,.045,'sine');tone('music',hz(b+7),next,beat*2.2,.025,'sine')}
   next+=beat*.5;step++
  }
  if(t>=ambientAt){ambientAt=t+(night?3.7:5.2);if(night)tone('ambience',1820,t,.09,.015,'sine',1480);else if(['forest','village'].includes(theme))tone('ambience',1120,t,.18,.018,'sine',1800);else tone('ambience',100,t,.9,.025,'sine',72)}
 }
 const effects={sword:[220,90,.16,'triangle'],arrow:[960,220,.13,'triangle'],magic:[340,1020,.26,'sine'],hit:[140,55,.12,'square'],critical:[520,180,.2,'triangle'],wall:[420,110,.11,'triangle'],heal:[480,880,.28,'sine'],death:[145,42,.35,'triangle'],pickup:[660,880,.16,'sine'],rare:[523,1047,.34,'triangle'],portal:[280,720,.4,'sine'],step:[90,52,.065,'triangle']}
 function play(kind){if(!ctx||!settings.enabled||hidden||!effects[kind])return;const [a,b,d,type]=effects[kind],t=ctx.currentTime;tone('effects',a,t,d,kind==='step'?.035:.09,type,b);if(kind==='rare'||kind==='critical')tone('effects',a*1.5,t+.09,d*.75,.06,'sine',b*1.3)}
 return {enable,disable,volume,visibility,tick,play,settings:()=>({...settings}),status:()=>({enabled:settings.enabled,theme,voices:voices.size,context:ctx?.state||'inactive'}),dispose(){disposed=true;disable();if(ctx)ctx.close().catch(()=>{});ctx=null}}
}
export function bindWorldAudio(host,audio,{focusGame=()=>{},onOpen=()=>{}}={}){
 const q=s=>host.querySelector(s),root=q('.vb-audio'),toggle=q('[data-vb-audio-toggle]'),panel=q('[data-vb-audio-panel]'),enable=q('[data-vb-audio-enable]'),info=q('[data-vb-audio-info]')
 let disposed=false
 function refresh(){if(disposed)return;const s=audio.settings();q('[data-vb-audio-state]').textContent=s.enabled?'ON':'OFF';enable.textContent=s.enabled?'Couper le son':'Activer le son';enable.setAttribute('aria-pressed',String(s.enabled));for(const k of ['music','effects','ambience']){const input=q('[data-vb-audio-volume="'+k+'"]');input.value=s[k];input.setAttribute('aria-label',({music:'Musique',effects:'Bruitages',ambience:'Ambiance'})[k]);q('[data-vb-audio-value="'+k+'"]').textContent=s[k]+' %'}}
 function close(restore=false){if(panel.hidden)return false;panel.hidden=true;toggle.setAttribute('aria-expanded','false');if(restore)focusGame();return true}
 async function click(e){const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b===toggle){if(!panel.hidden){close(true);return}onOpen();panel.hidden=false;toggle.setAttribute('aria-expanded','true');enable.focus({preventScroll:true})}else if(b.hasAttribute('data-vb-audio-close'))close(true);else if(b===enable){if(audio.settings().enabled)audio.disable();else{enable.disabled=true;const ok=await audio.enable();if(disposed)return;enable.disabled=false;info.textContent=ok?'Musique et effets originaux.':'Son indisponible sur cet appareil.'}refresh()}}
 function input(e){const k=e.target.dataset.vbAudioVolume;if(k){audio.volume(k,e.target.value);refresh()}}
 function outside(e){if(!root.contains(e.target))close()}
 const stop=e=>e.stopPropagation()
 const visibility=()=>audio.visibility(document.hidden)
 root.addEventListener('click',click);root.addEventListener('input',input);for(const n of ['pointerdown','pointerup','pointercancel'])root.addEventListener(n,stop);host.addEventListener('pointerdown',outside,true);document.addEventListener('visibilitychange',visibility);refresh()
 return {close,isOpen:()=>!panel.hidden,dispose(){disposed=true;root.removeEventListener('click',click);root.removeEventListener('input',input);for(const n of ['pointerdown','pointerup','pointercancel'])root.removeEventListener(n,stop);host.removeEventListener('pointerdown',outside,true);document.removeEventListener('visibilitychange',visibility);audio.dispose()}}
}
