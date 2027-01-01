import { Capacitor, registerPlugin } from '@capacitor/core'
import { checkCommand } from './watch-workout.mjs'

const bridge=registerPlugin('WorkoutWatch')
const available=()=>Capacitor.getPlatform()==='ios' && Capacitor.isPluginAvailable('WorkoutWatch')
let disconnect
export function clearWatch() {
  disconnect?.()
  if (available()) void bridge.clear().catch(()=>{})
}

// Capacitor can sleep while the native iPhone receiver keeps accepting packets.
// Drain in arrival order, always re-reading the current journal before each set.
export function connectWatch({root,enabled,active,snapshot,commit,notice}) {
  if (!available()) return
  disconnect?.()
  if (!enabled) return // viewing a coached athlete must not erase the owner's pending session
  let live=true, running=false, again=false, prev='',listener,retry
  function stop() {
    live=false
    clearTimeout(retry)
    void listener?.remove()
    document.removeEventListener('visibilitychange',wake)
    window.removeEventListener('pageshow',wake)
    observer.disconnect()
    if (disconnect===stop) disconnect=null
  }
  function wake() {
    if (!live || !active()) return
    if (running) { again=true;return }
    running=true
    void drain().catch(()=>{
      // Native inbox and persisted watch outbox remain intact on a failed write.
      if (live) retry=setTimeout(wake,5000)
    }).finally(()=>{
      running=false
      if (again) { again=false;wake() }
    })
  }
  async function drain() {
    const current=snapshot()
    if (!current) return
    const key=JSON.stringify(current.frame)
    const result=await bridge.exchange({session:current.frame.session,frame:key===prev?null:key})
    prev=key
    for (const action of result.actions) {
      if (!live || !active()) return
      const now=snapshot()
      if (!now || now.frame.session!==action.session) return
      const verdict=checkCommand(now.frame,now.journal,action)
      if (verdict==='accept') await commit(action,now)
      if (!live || !active()) return
      const after=snapshot()
      if (!after || after.frame.session!==action.session) return
      const json=JSON.stringify(after.frame)
      await bridge.finish({id:action.id,session:action.session,frame:json,conflict:verdict==='conflict'})
      prev=json
      if (verdict==='conflict') notice('Montre · série modifiée sur l’iPhone. Vérifie la saisie au poignet.')
    }
  }
  disconnect=stop
  const observer=new MutationObserver(()=>{ if(!active()) stop() })
  observer.observe(root,{childList:true})
  document.addEventListener('visibilitychange',wake)
  window.addEventListener('pageshow',wake)
  void bridge.addListener('pending',wake).then(handle=>{
    if (!live) void handle.remove()
    else {listener=handle;wake()}
  }).catch(()=>{})
  return ()=>queueMicrotask(wake)
}
