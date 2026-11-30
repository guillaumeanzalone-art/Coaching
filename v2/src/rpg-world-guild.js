// Server-authoritative asynchronous guild raid; no local hero stats are submitted.
export const GUILDS=[['aube','Gardiens de l’Aube','☀'],['ronces','Ordre des Ronces','✦'],['givre','Veilleurs du Givre','❄']]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function guildHtml(){return '<section class="vb-guild-panel" data-vb-guild-panel hidden role="dialog" aria-label="Guildes de Valebrume"><header><b>Guildes de Valebrume</b><button type="button" data-vb-guild-close aria-label="Fermer">×</button></header><div data-vb-guild-body></div><p data-vb-guild-message role="status"></p></section>'}
export function guildBody(s,busy=false){
 if(!s)return '<p>Connexion à la guilde…</p>'
 if(!s.joined)return '<p>Choisis ta guilde. Ton pseudonyme sera visible uniquement dans son classement. Le choix est définitif dans cette version.</p><label>Pseudonyme <input data-vb-guild-alias maxlength="24" minlength="2" autocomplete="off" placeholder="Nom de héros"></label><div class="vb-guild-choices">'+GUILDS.map(([id,name,icon])=>'<button type="button" data-vb-guild-join="'+id+'" '+(busy?'disabled':'')+'>'+icon+' '+name+'</button>').join('')+'</div>'
 const g=GUILDS.find(x=>x[0]===s.guild),hp=Math.max(0,Number(s.hp)||0),max=Math.max(1,Number(s.max_hp)||2400),cooldown=Math.max(0,Number(s.cooldown_seconds)||0)
 return '<div class="vb-guild-identity">'+esc(g?.[2])+' '+esc(g?.[1])+' · '+esc(s.alias)+'</div><div class="vb-guild-boss"><span aria-hidden="true">♜</span><h3>Le Titan des Brumes</h3><b>'+hp+' / '+max+' PV</b><div class="vb-guild-hp" role="progressbar" aria-label="PV du Titan" aria-valuenow="'+hp+'" aria-valuemax="'+max+'"><i style="width:'+Math.min(100,hp/max*100)+'%"></i></div><small>Semaine du '+esc(s.week)+' · renouvellement lundi UTC</small></div><p>'+ (hp===0?'Victoire collective !':esc(s.hits_left)+' / 5 frappes disponibles aujourd’hui')+'</p><button type="button" data-vb-guild-strike '+(busy||hp===0||!s.hits_left||cooldown?'disabled':'')+'>'+(cooldown?'Recharge · '+cooldown+' s':'Frapper · 120 dégâts max.')+'</button><button type="button" data-vb-guild-refresh '+(busy?'disabled':'')+'>Actualiser</button><div class="vb-guild-medals">🏅 Médailles de victoire : '+esc(s.medals)+'</div><h4>Contributions de ta guilde</h4><ol>'+((s.ranking||[]).map(r=>'<li class="'+(r.mine?'is-mine':'')+'"><span>'+esc(r.alias)+(r.mine?' (toi)':'')+'</span><b>'+esc(r.damage)+'</b></li>').join('')||'<li>Aucune frappe cette semaine.</li>')+'</ol>'
}
export function bindGuild(host,{rpc,slug,onOpen=()=>{},focusGame=()=>{}}){
 const q=s=>host.querySelector(s),panel=q('[data-vb-guild-panel]'),body=q('[data-vb-guild-body]'),message=q('[data-vb-guild-message]')
 let state=null,busy=false,disposed=false,epoch=0,timer=null
 function render(){body.innerHTML=guildBody(state,busy)}
 function stopTimer(){if(timer!==null){clearInterval(timer);timer=null}}
 async function request(action,guild=null,alias=null){
  if(busy||disposed)return
  const token=++epoch;busy=true
  // Keep the join input mounted during polling and submit.
  if(state?.joined||!state)render();else for(const b of body.querySelectorAll('button'))b.disabled=true
  try{
   const {data,error}=await rpc('vb_guild_action_v1',{p_slug:slug,p_action:action,p_guild:guild,p_alias:alias,p_request:action==='strike'?crypto.randomUUID():null})
   if(disposed||token!==epoch)return
   if(error)throw error
   if(!data||typeof data.joined!=='boolean')throw Error('Réponse invalide')
   state=data;message.textContent=data.message||''
  }catch{if(!disposed&&token===epoch)message.textContent='Connexion indisponible ou profil non autorisé. Réessaie.'}
  finally{if(!disposed&&token===epoch){busy=false;if(state)render();else body.innerHTML='<button type="button" data-vb-guild-refresh>Réessayer</button>'}}
 }
 function close(restore=false){if(panel.hidden)return false;panel.hidden=true;stopTimer();if(restore)focusGame();return true}
 function show(){if(!panel.hidden)return;onOpen();panel.hidden=false;state=null;render();message.textContent='';request('status');panel.querySelector('[data-vb-guild-close]').focus({preventScroll:true});timer=setInterval(()=>{if(!document.hidden&&state?.joined)request('status')},10000)}
 function click(e){
  const b=e.target.closest('button');if(!b)return
  if(b.hasAttribute('data-vb-guild-open')){e.stopPropagation();show();return}
  if(!panel.contains(b))return
  e.stopPropagation()
  if(b.hasAttribute('data-vb-guild-close'))close(true)
  else if(b.hasAttribute('data-vb-guild-refresh'))request('status')
  else if(b.hasAttribute('data-vb-guild-strike'))request('strike')
  else if(b.dataset.vbGuildJoin){const alias=body.querySelector('[data-vb-guild-alias]').value.trim();if(alias.length<2||alias.length>24){message.textContent='Choisis un pseudonyme de 2 à 24 caractères.';return}request('join',b.dataset.vbGuildJoin,alias)}
 }
 const stop=e=>e.stopPropagation()
 host.addEventListener('click',click);for(const n of ['pointerdown','pointerup','pointercancel'])panel.addEventListener(n,stop)
 return {close,isOpen:()=>!panel.hidden,dispose(){disposed=true;epoch++;stopTimer();host.removeEventListener('click',click);for(const n of ['pointerdown','pointerup','pointercancel'])panel.removeEventListener(n,stop)}}
}
