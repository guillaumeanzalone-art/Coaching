import {createPresence,PRESENCE_INTERVAL} from './rpg-world-presence.js'
import {prepareHeroSync,HERO_SYNC_INTERVAL} from './rpg-world-cloud-save.js'
import {mountRpgWorld,worldStorageKey} from './rpg-world.js'
// Mount immediately returns a cleanup, even while the initial cloud read is pending.
export function mountCloudWorld(host,options,rpc){
 const slug=options.athleteSlug
 const bar=document.createElement('div'),world=document.createElement('div')
 bar.className='vb-cloud-status';bar.setAttribute('role','status');bar.textContent='Lecture de la sauvegarde serveur…'
 host.replaceChildren(bar,world)
 let active=true,session=null,disposeGame=null,timer=null,observer=null,presence=null,presenceTimer=null
 const live=()=>active&&host.isConnected
 const onStatus=message=>{if(live())bar.textContent=message}
 const flush=()=>{if(session&&disposeGame)void session.flush()}
 const onVisibility=()=>{if(document.hidden){flush();presence?.suspend()}else void presence?.pulse()}
 function cleanup(){
  if(!active)return
  active=false;observer?.disconnect();clearInterval(timer);clearInterval(presenceTimer);presence?.dispose();window.removeEventListener('pagehide',suspendPresence)
  window.removeEventListener('online',flush);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',onVisibility)
  disposeGame?.()
  if(session){const s=session;if(disposeGame)void s.flush().finally(()=>s.close());else s.close()}
  disposeGame=null
 }
 const suspendPresence=()=>presence?.suspend()
 function play(){
  if(!live()||disposeGame)return
  const controls=document.createElement('div'),toggle=document.createElement('button'),label=document.createElement('span')
  controls.className='vb-presence-controls';toggle.type='button';toggle.textContent='Activer le monde partagé';toggle.setAttribute('aria-pressed','false')
  label.textContent='Mode solo';label.setAttribute('role','status');controls.append(toggle,label);host.insertBefore(controls,world)
  presence=createPresence({slug,rpc,onStatus:message=>{if(live())label.textContent=message}})
  toggle.addEventListener('click',()=>{const enabled=!presence.state();presence.toggle(enabled);toggle.textContent=enabled?'Revenir en solo':'Activer le monde partagé';toggle.setAttribute('aria-pressed',String(enabled))})
  world.replaceChildren();disposeGame=mountRpgWorld(world,{...options,presence})
  presenceTimer=setInterval(()=>void presence.pulse(),PRESENCE_INTERVAL)
  window.addEventListener('pagehide',suspendPresence)
  timer=setInterval(flush,HERO_SYNC_INTERVAL)
  window.addEventListener('online',flush);window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',onVisibility)
  flush()
 }
 function conflict(){
  if(!live())return
  const panel=document.createElement('section');panel.className='vb-cloud-conflict'
  const title=document.createElement('h3');title.textContent='Choisis ta sauvegarde Valebrume';panel.append(title)
  const intro=document.createElement('p');intro.textContent='Les progressions divergent. Aucun écrasement automatique. Le serveur conserve la version précédente lors d’une mise à jour.';panel.append(intro)
  for(const [label,s] of [['Cet appareil',session.local],['Serveur',session.cloud]]){
   const p=document.createElement('p');p.textContent=label+' : '+s.xp+' XP · '+s.coins+' or · '+s.items+' entrées du sac · '+s.region;panel.append(p)
  }
  for(const [label,choice] of [['Garder cet appareil','local'],...(session.cloudExists?[['Restaurer le serveur','cloud']]:[]),['Jouer sans synchroniser','offline']]){
   const b=document.createElement('button');b.type='button';b.textContent=label
   b.addEventListener('click',async()=>{if(!live())return;for(const x of panel.querySelectorAll('button'))x.disabled=true
    const ok=await session.choose(choice);if(!live())return
    if(ok)play();else{for(const x of panel.querySelectorAll('button'))x.disabled=false}
   });panel.append(b)
  }
  world.replaceChildren(panel)
 }
 observer=new MutationObserver(()=>{if(!host.isConnected)cleanup()})
 // Only observe the ancestor chain, not high-frequency HUD mutations inside the game.
 for(let parent=host.parentElement;parent;parent=parent.parentElement)observer.observe(parent,{childList:true})
 void prepareHeroSync({storage:localStorage,key:worldStorageKey(slug),slug,rpc,onStatus,isActive:live}).then(s=>{
  if(!live()){s.close();return}session=s;if(s.decision==='conflict')conflict();else play()
 }).catch(()=>{onStatus('Sauvegarde serveur indisponible · mode local');play()})
 return cleanup
}
