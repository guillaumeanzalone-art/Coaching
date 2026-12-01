export const SHARED_REGIONS=new Set(['town','forest','ruins','marsh','stonewatch','capital','fields','bridge','clearing','ronce','watchers','sands','oasis','sable','dunes','levee','port','tide','highroad','pass','frost'])
export const PRESENCE_INTERVAL=2500
export const PRESENCE_TTL=12000
export function normalizePeer(p){
 if(!p||typeof p.id!=='string'||!/^[a-f0-9]{32}$/.test(p.id)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isInteger(p.face)||p.face<0||p.face>7||!['warrior','archer','mage'].includes(p.role))return null
 return {id:p.id,name:'Voyageur '+p.id.slice(0,6).toUpperCase(),x:p.x,y:p.y,face:p.face,role:p.role,moving:p.moving===true}
}
export function mergePeers(old,rows,now,walkable){
 const next=new Map()
 for(const raw of Array.isArray(rows)?rows.slice(0,24):[]){
  const p=normalizePeer(raw);if(!p||!walkable(Math.round(p.x),Math.round(p.y)))continue
  const prev=old.get(p.id),from=prev?peerPosition(prev,now,walkable):p
  const candidate={...p,fromX:from.x,fromY:from.y,at:now,received:now};const start=peerPosition(candidate,now,walkable);next.set(p.id,{...candidate,fromX:start.x,fromY:start.y,pathChecked:true})
 }
 return next
}
export function peerPosition(p,now,walkable){
 const t=Math.max(0,Math.min(1,(now-p.at)/PRESENCE_INTERVAL)),dx=p.x-p.fromX,dy=p.y-p.fromY
 // Do not interpolate teleports or interpolate through obstacles.
 if(Math.hypot(dx,dy)>9)return {x:p.x,y:p.y}
 if(!p.pathChecked)for(let i=1;i<=Math.ceil(Math.hypot(dx,dy)*4);i++){
  const k=i/Math.ceil(Math.hypot(dx,dy)*4)
  if(!walkable(Math.round(p.fromX+dx*k),Math.round(p.fromY+dy*k)))return {x:p.x,y:p.y}
 }
 return {x:p.fromX+dx*t,y:p.fromY+dy*t}
}
export function createPresence({slug,rpc,onStatus=()=>{},now=Date.now,uuid=()=>crypto.randomUUID(),visible=()=>!document.hidden,timeout=6000}){
 let enabled=false,closed=false,session=null,joined=false,busy=false,generation=0,sample=null,peers=new Map(),lastRegion=null
 const state=()=>enabled
 const clear=()=>{peers=new Map();joined=false}
 const request=(id,action,s)=>rpc('vb_presence_v1',{p_slug:slug,p_session:id,p_action:action,p_region:s?.region??null,p_x:s?.x??null,p_y:s?.y??null,p_face:s?.face??null,p_role:s?.role??null,p_moving:!!s?.moving})
 const leave=id=>{if(id)void Promise.resolve(request(id,'leave')).catch(()=>{})}
 function stop(){generation++;const id=session;session=null;clear();leave(id)}
 function toggle(value){if(closed)return;enabled=!!value;stop();onStatus(enabled?'Connexion au monde partagé…':'Mode solo');if(enabled)void pulse()}
 function update(s){
  if(lastRegion!==s.region){lastRegion=s.region;peers=new Map();generation++;if(!SHARED_REGIONS.has(s.region))stop()}
  sample=s
 }
 async function pulse(){
  if(closed||!enabled||busy)return
  if(!visible()||!sample?.confirmed||!SHARED_REGIONS.has(sample.region)){
   if(session)stop();onStatus('Zone privée · présence suspendue');return
  }
  if(!session){try{session=uuid()}catch{onStatus('Mode partagé indisponible');return}}
  const id=session,g=generation,s=sample,action=joined?'pulse':'join';busy=true
  try{
   let timer;const r=await Promise.race([request(id,action,s),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),timeout)})]).finally(()=>clearTimeout(timer))
   if(closed||!enabled||id!==session){leave(id);return}
   if(g!==generation||s.region!==sample?.region){if(r?.data?.status==='ok')joined=true;return}
   if(r?.error)throw Error('presence')
   const status=r?.data?.status
   if(status==='ok'){joined=true;peers=mergePeers(peers,r.data.peers,now(),sample.walkable);onStatus('Monde partagé · '+peers.size+' joueur(s) proche(s)')}
   else if(status==='busy'){clear();onStatus('Un autre appareil est déjà connecté')}
   else if(status==='expired'){clear();onStatus('Reconnexion au monde partagé…')}
   else if(status!=='throttled')throw Error('presence')
  }catch{clear();onStatus('Connexion multijoueur interrompue · jeu solo disponible')}finally{busy=false}
 }
 function render(){if(!enabled||!sample||!visible())return [];const t=now();return [...peers.values()].filter(p=>t-p.received<PRESENCE_TTL).map(p=>({...p,...peerPosition(p,t,sample.walkable)}))}
 function suspend(){stop();if(enabled)onStatus('Présence suspendue')}
 function dispose(){closed=true;enabled=false;stop()}
 return {state,toggle,update,pulse,render,suspend,dispose}
}
