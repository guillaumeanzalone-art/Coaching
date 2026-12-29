import { supabase } from './supabase.js'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { LocalNotifications } from '@capacitor/local-notifications'

export async function calendarApi(action, fields = {}) {
  const { data, error } = await supabase.functions.invoke('calendar', { body: { action, ...fields } })
  if (error) {
    let message
    try { message = (await error.context?.json())?.error } catch { /* Network error. */ }
    throw new Error(message || 'Connexion au calendrier indisponible. Réessayez.')
  }
  return data
}

export async function connectGoogle(api = calendarApi) {
  const native = Capacitor.isNativePlatform()
  const popup = native ? null : window.open('', '_blank')
  if (!native && !popup) throw new Error('Autorisez l’ouverture de la fenêtre Google.')
  try {
    const { url } = await api('google-start')
    if (native) await Browser.open({ url })
    else { popup.opener = null; popup.location.href = url }
  } catch (error) {
    popup?.close()
    throw error
  }
}

const ID_START = 1500000000
const ID_END = 2000000000
function notificationId(key) {
  let hash = 2166136261
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return ID_START + (hash >>> 0) % (ID_END - ID_START)
}
let reminderQueue = Promise.resolve()
function enqueueReminders(task) {
  const result = reminderQueue.then(task)
  reminderQueue = result.catch(() => {})
  return result
}
export function clearCalendarReminders() {
  return enqueueReminders(clearPendingCalendarReminders)
}
async function clearPendingCalendarReminders() {
  if (!Capacitor.isNativePlatform()) return
  try {
    const { notifications } = await LocalNotifications.getPending()
    const owned = notifications.filter(n => n.id >= ID_START && n.id < ID_END)
    if (owned.length) await LocalNotifications.cancel({ notifications: owned.map(n => ({ id: n.id })) })
  } catch { /* No effect on other application notifications. */ }
}
export function syncCalendarReminders(userId, result, requestPermission = false) {
  return enqueueReminders(() => applyCalendarReminders(userId, result, requestPermission))
}
async function applyCalendarReminders(userId, result, requestPermission) {
  if (!Capacitor.isNativePlatform()) return
  if (result.enabled === false) { await clearPendingCalendarReminders(); return }
  let permission = await LocalNotifications.checkPermissions()
  if (permission.display !== 'granted' && requestPermission) permission = await LocalNotifications.requestPermissions()
  if (permission.display !== 'granted') return
  const reminders = result.reminders || []
  await clearPendingCalendarReminders()
  const entries = reminders.filter(r => Date.parse(r.at) > Date.now() + 1000).slice(0, 60).map(r => ({
    id: notificationId(userId + ':' + r.key),
    title: r.title, body: r.body, schedule: { at: new Date(r.at) }
  }))
  const unique = [...new Map(entries.map(e => [e.id, e])).values()]
  const { notifications: existing } = await LocalNotifications.getPending()
  const available = Math.max(0, 60 - existing.length)
  if (unique.length && available) await LocalNotifications.schedule({ notifications: unique.slice(0, available) })
  // Delivery on the next active app session, independently of acknowledgement
  // in the durable inbox. Native reminders scheduled above also work offline.
  const key = 'ga-calendar-delivered:' + userId
  let delivered = []
  try { delivered = JSON.parse(localStorage.getItem(key) || '[]') } catch { /* Storage can be unavailable. */ }
  // Reminder notifications already have their own native schedule. The inbox
  // keeps overdue reminders visible when a device had not scheduled them.
  const fresh = (result.notifications || []).filter(n => !n.seen_at && !n.dedupe_key.startsWith('reminder:') && !n.dedupe_key.startsWith('birthday-') && !delivered.includes(n.id) && Date.parse(n.created_at) > Date.now() - 86400000).slice(0, 8)
  if (fresh.length) {
    await LocalNotifications.schedule({ notifications: fresh.map(n => ({ id: notificationId(userId + ':inbox:' + n.id), title: n.title, body: n.body })) })
    try { localStorage.setItem(key, JSON.stringify([...delivered, ...fresh.map(n => n.id)].slice(-250))) } catch { /* The inbox still retains the notification. */ }
  }
}
