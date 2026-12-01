// Local-first cloud sync. Only game data is sent; coaching, auth tokens and preferences are excluded.
export const HERO_SYNC_INTERVAL=20000
export const HERO_FIELDS=['region','x','y','kills','xp','coins','potions','quest','questStart','hp','sp','valebrume']
export function heroPayload(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!value.valebrume||!Array.isArray(value.valebrume.bag)||typeof value.region!=='string')return null
 return Object.fromEntries(HERO_FIELDS.filter(k=>Object.hasOwn(value,k)).map(k=>[k,value[k]]))
}
export function canonical(value){
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']'
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'
 return JSON.stringify(value)
}
async function fingerprint(value){
 const bytes=new TextEncoder().encode(canonical(value))
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export function syncDecision({localExists,localHash,cloudHash,revision,meta}){
 if(revision===0)return meta?.revision>0?'conflict':'local'
 if(!localExists)return 'cloud'
 if(localHash&&localHash===cloudHash)return 'equal'
 if(localHash&&meta?.revision===revision&&meta?.hash===cloudHash)return 'local'
 if(localHash&&meta?.hash===localHash&&meta?.revision<revision)return 'cloud'
 return 'conflict'
}
const parse=s=>{try{return JSON.parse(s)}catch{return null}}
export async function prepareHeroSync({storage,key,slug,rpc,onStatus=()=>{},hash=fingerprint,timeout=6500,isActive=()=>true}){
 const metaKey=key+':cloud-v1'
 let revision=0,baseHash=null,enabled=false,busy=false,closed=false,conflict=false
 const status=s=>onStatus(s)
 const read=()=>storage.getItem(key)
 const meta=()=>parse(storage.getItem(metaKey))
 const record=(r,h)=>{storage.setItem(metaKey,JSON.stringify({revision:r,hash:h}));revision=r;baseHash=h}
 const call=async(action,r=0,payload=null)=>{
  let timer
  try{
   const response=await Promise.race([rpc('vb_hero_save_v1',{p_slug:slug,p_action:action,p_revision:r,p_payload:payload}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),timeout)})])
   if(response?.error||!response?.data||!Number.isSafeInteger(response.data.revision)||response.data.revision<0)throw Error('RPC')
   return response.data
  }finally{clearTimeout(timer)}
 }
 let localRaw,local,remote,localHash,cloudHash,decision='offline'
 try{
  localRaw=read();local=parse(localRaw);const payload=heroPayload(local)
  localHash=payload?await hash(payload):null
  remote=await call('read')
  if(remote.status!=='ok'||(remote.revision>0&&!heroPayload(remote.payload)))throw Error('invalid cloud')
  cloudHash=remote.revision?await hash(heroPayload(remote.payload)):null
  decision=syncDecision({localExists:localRaw!==null,localHash,cloudHash,revision:remote.revision,meta:meta()})
 }catch{status('Hors ligne · sauvegarde locale')}
 function replaceLocal(){
  if(!remote?.payload)throw Error('no cloud')
  // Refuse to replace if another tab changed the local save while the choice was displayed.
  if(read()!==localRaw)throw Error('local changed')
  if(localRaw!==null&&localHash!==cloudHash)storage.setItem(key+':recovery:'+Date.now(),localRaw)
  storage.setItem(key,JSON.stringify(remote.payload))
 }
 async function choose(choice){
  if(closed||!isActive())return false
  if(choice==='offline'){enabled=false;status('Mode local · cloud non modifié');return true}
  try{
   if(read()!==localRaw)throw Error('local changed')
   if(choice==='cloud')replaceLocal()
   if(choice==='local'&&decision==='conflict'&&remote?.payload)storage.setItem(key+':recovery-cloud:'+Date.now(),JSON.stringify(remote.payload))
   if(!remote)throw Error('no server')
   record(remote.revision,cloudHash);enabled=true;conflict=false
   status(choice==='local'&&localHash!==cloudHash?'En attente de synchronisation':'Sauvegarde serveur prête')
   return true
  }catch{enabled=false;status('Sauvegarde locale conservée · rouvre le jeu');return false}
 }
 async function flush(){
  if(!enabled||busy||conflict||closed)return false
  busy=true
  try{
   const payload=heroPayload(parse(read()));if(!payload)return false
   const h=await hash(payload);if(h===baseHash)return true
   // A concurrent tab may have acknowledged a different revision. Never take its base silently.
   const m=meta();if(m?.revision!==revision||m?.hash!==baseHash){conflict=true;status('Conflit de sauvegarde · rouvre le jeu');return false}
   if(new TextEncoder().encode(JSON.stringify(payload)).length>900000){status('Sauvegarde trop volumineuse · locale conservée');return false}
   status('Synchronisation…')
   const result=await call('write',revision,payload)
   if(result.status==='conflict'){conflict=true;status('Conflit de sauvegarde · rouvre le jeu');return false}
   if(result.status!=='ok'||result.revision<1)throw Error('write')
   const latest=meta();if(latest?.revision!==revision||latest?.hash!==baseHash){conflict=true;status('Conflit de sauvegarde · rouvre le jeu');return false}
   record(result.revision,h);status('Sauvegarde serveur synchronisée');return true
  }catch{status('Connexion interrompue · sauvegarde locale conservée');return false}finally{busy=false}
 }
 if(decision==='local'||decision==='equal'||decision==='cloud')await choose(decision==='equal'?'equal':decision)
 if(decision==='conflict')status('Deux sauvegardes différentes · choisis celle à conserver')
 const summary=v=>({xp:Number(v?.xp)||0,coins:Number(v?.coins)||0,region:typeof v?.region==='string'?v.region:'—',items:Array.isArray(v?.valebrume?.bag)?v.valebrume.bag.length:0})
 return {decision,local:summary(local),cloud:summary(remote?.payload),cloudExists:!!remote?.payload,updatedAt:remote?.updated_at||null,choose,flush,close:()=>{closed=true;enabled=false}}
}
