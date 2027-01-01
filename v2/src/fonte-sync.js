import { supabase } from './supabase.js'

// The build flag can hide the feature. Only the server can authorize participation.
export const RPG_ENABLED = import.meta.env?.VITE_RPG_ENABLED !== 'false'
let account, mode, request = 0, toast
let reconcile
export function onFonteConflict(callback) { reconcile = callback }
export function reconcileConflict(payload) { reconcile?.(payload) }
const store = (key, value) => {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key))
    localStorage.setItem(key, JSON.stringify(value))
  } catch { /* Optional cache. Training must keep working. */ }
}

export function startFonte(member) {
  request++
  account = member
  reconcile = null
  toast?.remove()
  mode = null
  if (!RPG_ENABLED || !member?.user_id) return
  mode = store('ga-fonte-mode:' + member.user_id)
  void fonteMode().catch(() => {})
}

export async function fonteMode(enabled = null) {
  if (!RPG_ENABLED || !account) return null
  const serial = ++request
  const { data, error } = await supabase.rpc('fonte_mode', {p_enabled: enabled})
  if (serial !== request) return mode
  if (error) {
    if (error.code === 'PGRST202') mode = null
    throw error
  }
  mode = data
  store('ga-fonte-mode:' + account.user_id, data)
  if (!data.epoch) toast?.remove()
  return data
}

export function fonteEpoch(slug) {
  return RPG_ENABLED && mode?.enabled && account?.athlete_slug === slug ? mode.epoch : null
}

const versionKey = key => 'ga-fonte-revision:' + key
export function rememberRevision(key, revision) {
  if (RPG_ENABLED) store(versionKey(key), revision ?? null)
}

function feedback(slug, message) {
  if (!fonteEpoch(slug) || typeof document === 'undefined') return
  toast?.remove()
  const el = document.createElement('output')
  el.className = 'fonte-toast'
  el.textContent = message
  document.body.append(el)
  toast = el
  setTimeout(() => el.remove(), 1900)
}

export function attachFonte(payload, key, previous) {
  if (!RPG_ENABLED || !payload.fonteSource) return
  const prev = previous?.fonte
  const successful = payload.completed && payload.set_outcome === 'success'
  // Preserve the original participation across edits coalesced by the outbox.
  const epoch = successful && previous?.completed && previous.set_outcome === 'success'
    ? prev?.epoch ?? null : payload.fonteSource.epoch
  payload.fonte = {
    ...payload.fonteSource, epoch, parent: prev?.op,
    op: globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),
    base: prev?.base ?? store(versionKey(key)) ?? null,
  }
  delete payload.fonteSource
  if (epoch && successful && globalThis.navigator?.onLine === false) feedback(payload.athlete_slug,'XP en attente')
}

export async function saveFonte(payload,key) {
  const {fonte, ...row} = payload
  if (!fonte) return null
  const result = await supabase.rpc('fonte_save',{p_set:row,p_context:fonte})
  // If the migration isn't installed, the ordinary workout remains available.
  if (result.error?.code === 'PGRST202') return null
  if (result.error) {
    if (payload.completed) feedback(row.athlete_slug,'XP en attente')
    return result
  }
  const {revision,delta,conflict} = result.data
  rememberRevision(key,revision)
  if (conflict) feedback(row.athlete_slug,'Série déjà modifiée · vérifie la séance')
  else if (delta && (!fonte.epoch || fonte.epoch === fonteEpoch(row.athlete_slug))) feedback(row.athlete_slug,(delta>0?'+':'')+delta+' XP')
  return result
}

export const fonteApi = { mode: fonteMode, board: period => supabase.rpc('fonte_board', {p_period:period}) }
