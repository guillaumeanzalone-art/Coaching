export const DEFAULT_ZONE = 'Europe/Paris'
export const ACTIVE_BOOKINGS = ['pending', 'confirmed', 'moving', 'cancel_pending']
export const EVENT_KINDS = { competition: 'Compétition', training: 'Séance spéciale', meeting: 'Rendez-vous', group: 'Collectif', birthday: 'Anniversaire', other: 'Autre' }
export const PREFERENCES = { enabled: true, reminder_minutes: 60, birthday_days: 7 }
export const DEFAULT_AVAILABILITY = { timezone: DEFAULT_ZONE, weekly: [], exceptions: [], minimum_notice_minutes: 1440, max_per_day: 6, buffer_minutes: 10, cancellation_notice_minutes: 1440, allow_reschedule: true, allow_cancel: true }
const formatters = new Map()
const DAY = 86400000
const pad = n => String(n).padStart(2, '0')

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
}
export function validZone(zone) {
  try { new Intl.DateTimeFormat('fr', { timeZone: zone }).format(); return typeof zone === 'string' && zone.length <= 100 }
  catch { return false }
}
export function zonedParts(value, zone = DEFAULT_ZONE) {
  let formatter = formatters.get(zone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    if (formatters.size < 100) formatters.set(zone, formatter)
  }
  const p = Object.fromEntries(formatter.formatToParts(new Date(value)).map(x => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, second: p.second }
}
export const dateKey = (value = Date.now(), zone = DEFAULT_ZONE) => zonedParts(value, zone).date
export const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)
export const weekday = date => (new Date(date + 'T00:00:00Z').getUTCDay() || 7)
export function shiftMonth(date, n) {
  const d = new Date(date + 'T00:00:00Z')
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + n)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.toISOString().slice(0, 10)
}
// Enumerate offsets on both sides of a DST boundary. Nonexistent wall times
// return null; ambiguous times choose the earlier occurrence consistently.
export function instantAt(date, time, zone = DEFAULT_ZONE) {
  if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
  const target = Date.parse(date + 'T' + time + ':00Z')
  const offsets = new Set()
  for (const delta of [-DAY, 0, DAY]) {
    const sample = target + delta
    const p = zonedParts(sample, zone)
    offsets.add(Date.parse(p.date + 'T' + p.time + ':' + p.second + 'Z') - sample)
  }
  const candidates = [...offsets].map(offset => target - offset).filter(ms => {
    const p = zonedParts(ms, zone)
    return p.date === date && p.time === time
  }).sort((a, b) => a - b)
  return candidates.length ? new Date(candidates[0]).toISOString() : null
}
export function rangeFor(date, view) {
  if (view === 'day') return [date, addDays(date, 1)]
  if (view === 'week') {
    const start = addDays(date, 1 - weekday(date))
    return [start, addDays(start, 7)]
  }
  const first = date.slice(0, 7) + '-01'
  const start = addDays(first, 1 - weekday(first))
  return [start, addDays(start, 42)]
}
export const overlaps = (start, end, otherStart, otherEnd, buffer = 0) =>
  +new Date(start) < +new Date(otherEnd) + buffer && +new Date(end) > +new Date(otherStart) - buffer

export function expandEvent(event, from, to, displayZone = DEFAULT_ZONE) {
  const zone = event.timezone || DEFAULT_ZONE
  const start = zonedParts(event.starts_at, zone)
  const end = zonedParts(event.ends_at, zone)
  const span = daysBetween(start.date, end.date)
  const finish = instantAt(to, '00:00', displayZone)
  const begin = instantAt(from, '00:00', displayZone)
  const displayInterval = (a, b) => event.all_day ? [
    instantAt(dateKey(a, zone), '00:00', displayZone),
    instantAt(dateKey(b, zone), '00:00', displayZone)
  ] : [a, b]
  if (event.recurrence === 'none') {
    const [a, b] = displayInterval(event.starts_at, event.ends_at)
    return a && b && overlaps(a, b, begin, finish) ? [{ ...event, starts_at: a, ends_at: b, occurrence: event.starts_at }] : []
  }
  const results = []
  for (let date = [start.date, addDays(from, -span - 2)].sort().at(-1); date < addDays(to, 2); date = addDays(date, 1)) {
    if (event.repeat_until && date > event.repeat_until) break
    const matches = event.recurrence === 'daily' || (event.recurrence === 'weekly' && daysBetween(start.date, date) % 7 === 0)
      || (event.recurrence === 'monthly' && date.slice(8) === start.date.slice(8))
      || (event.recurrence === 'yearly' && date.slice(5) === start.date.slice(5))
    if (!matches) continue
    const a = instantAt(date, start.time, zone)
    const b = instantAt(addDays(date, span), end.time, zone)
    if (a && b && +new Date(a) < +new Date(b)) {
      const [visibleStart, visibleEnd] = displayInterval(a, b)
      if (visibleStart && visibleEnd && overlaps(visibleStart, visibleEnd, begin, finish)) results.push({ ...event, occurrence: a, starts_at: visibleStart, ends_at: visibleEnd })
    }
  }
  return results
}
export function birthdayOccurrences(profile, from, to, zone = DEFAULT_ZONE) {
  if (!validDate(profile.birth_date)) return []
  const made = []
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    let date = y + profile.birth_date.slice(4)
    if (!validDate(date)) date = y + '-02-28'
    if (date < from || date >= to) continue
    made.push({ id: 'birthday-' + profile.user_id, occurrence: date, title: 'Anniversaire · ' + profile.name, kind: 'birthday', all_day: true, starts_at: instantAt(date, '00:00', zone), ends_at: instantAt(addDays(date, 1), '00:00', zone), timezone: zone, participant_ids: [profile.user_id], birthday: true })
  }
  return made
}
export function availableSlots({ date, settings, duration, busy = [], bookings = [], now = Date.now(), excludeId }) {
  const zone = settings.timezone
  const buffer = settings.buffer_minutes * 60000
  const claimed = bookings.filter(b => b.id !== excludeId && ACTIVE_BOOKINGS.includes(b.status))
  if (claimed.filter(b => dateKey(b.starts_at, zone) === date || (b.proposed_start && dateKey(b.proposed_start, zone) === date)).length >= settings.max_per_day) return []
  const blockers = [...busy, ...settings.exceptions, ...claimed.flatMap(b => [{ start: b.starts_at, end: b.ends_at }, ...(b.proposed_start ? [{ start: b.proposed_start, end: b.proposed_end }] : [])])]
  const slots = new Set()
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
  for (const window of settings.weekly.filter(w => w.day === weekday(date))) {
    for (let n = Math.ceil(minutes(window.start) / 5) * 5; n + duration <= minutes(window.end); n += 15) {
      const wall = pad(Math.floor(n / 60)) + ':' + pad(n % 60)
      const start = instantAt(date, wall, zone)
      if (!start) continue
      const ms = +new Date(start)
      const end = new Date(ms + duration * 60000).toISOString()
      if (ms < now + settings.minimum_notice_minutes * 60000 || ms > now + 90 * DAY) continue
      const endParts = zonedParts(end, zone)
      if (endParts.date !== date || minutes(endParts.time) !== n + duration) continue
      if (!blockers.some(b => overlaps(start, end, b.start, b.end, buffer))) slots.add(start)
    }
  }
  return [...slots].sort()
}
