// A snapshot is an ordered view of the existing session, never another workout log.
export const RPE_VALUES = Object.freeze([6,6.5,7,7.5,8,8.5,9,9.5,10])

export function repTarget(raw) {
  const text=String(raw ?? '').trim()
  if (/\b(?:sec(?:onde)?s?|min(?:ute)?s?|s)\b/i.test(text) || /^\d+\s*(s|min)$/i.test(text)) return null
  const match=text.match(/^(\d+)(?:\s*[-–—à]\s*(\d+))?/)
  // An open-ended or nonnumeric prescription requires an explicit entry.
  return match && Number(match[1])>0 ? Number(match[1]) : 0
}

export function asKg(value) {
  if (value==null || !String(value).trim()) return null
  const n=Number(String(value).trim().replace(',','.'))
  return Number.isFinite(n) && n>=0 ? n : null
}

// Keep the receipt and set mutation in the same localStorage document. Revision
// tokens survive relaunch and change even if the athlete undoes a validation.
function revisionID() {
  // WKWebView versions using a custom URL scheme can lack randomUUID().
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID()
  const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}

export function workoutFrame(state,identity,lines,restUntil,uuid=revisionID) {
  const sessions=state.watchSessions ||= {}
  const journal=sessions[identity] ||= {id:uuid(),marks:{},applied:{}}
  const marks={}
  const rows=[]
  for(const {line,current} of lines) {
    const key=line.key
    // A refreshed PR may change a load hint. Only an edit of the set or its
    // prescription invalidates a validation made from the previous snapshot.
    const signature=JSON.stringify([line.key,line.name,line.plan,line.rest,line.needsRPE,
      current.status,current.load,current.rpe,current.actualReps])
    const old=journal.marks[key]
    const token=old?.signature===signature ? old.token : uuid()
    marks[key]={signature,token}
    if (!['done','failed'].includes(current.status)) rows.push({...line,token})
  }
  journal.marks=marks
  return {journal,frame:{session:journal.id,rows,restUntil,rpes:RPE_VALUES}}
}

// A result is authoritative only once the training controller has committed it.
export function checkCommand(frame,journal,command,now=Date.now()) {
  if (typeof command?.key!=='string' || command.session!==frame.session ||
      typeof command.id!=='string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(command.id)) return 'conflict'
  if (journal.applied[command.id]===command.key) return 'duplicate'
  const row=frame.rows.find(r=>r.key===command.key)
  if (!row || row.token!==command.token) return 'conflict'
  const {kg,reps,rpe,at}=command
  if (!Number.isSafeInteger(at) || at<=0 || at>now+30000) return 'conflict'
  if (kg!=null && (!Number.isFinite(kg)||kg<0||kg>10000)) return 'conflict'
  if (row.reps==null ? reps!=null : !Number.isInteger(reps)||reps<1||reps>999) return 'conflict'
  if (row.needsRPE ? !RPE_VALUES.includes(rpe) : rpe!=null) return 'conflict'
  return 'accept'
}

export function actionChanges(action) {
  return {
    ...(action.kg==null ? {} : {load:String(action.kg)}),
    actualReps:action.reps??null,
    rpe:action.rpe==null?'':String(action.rpe),
    performedAt:new Date(action.at).toISOString(),
  }
}
