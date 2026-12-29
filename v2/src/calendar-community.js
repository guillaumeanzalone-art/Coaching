import { DEFAULT_ZONE, EVENT_KINDS, addDays, dailyAnnouncements, dateKey, eventOccurrenceKey, instantAt, zonedParts } from '../supabase/functions/_shared/calendar-model.mjs'
import { athleteSprite } from './athlete-sprites.js'
import { calendarApi } from './calendar-api.js'

const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const communityIcons = { birthday: 'community-birthday', competition: 'community-competition', pr: 'community-pr', group: 'community-group', meeting: 'community-meeting' }

export function calendarKindIcon(item) {
  return item.source === 'google' ? 'google' : communityIcons[item.kind] || 'calendar'
}

export function safeTrackingLink(value) {
  try {
    const url = new URL(value)
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch { /* Invalid links are not rendered. */ }
  return ''
}

export function announcementText(item) {
  const person = item.subject_name
  if (item.kind === 'birthday' && person) return `Joyeux anniversaire ${person} !`
  if (item.kind === 'competition' && person) return `${person} est en compétition aujourd’hui !`
  if (item.kind === 'pr') return `${person ? `${person} tente un nouveau PR` : 'Tentative de PR'} aujourd’hui${item.pr_movement ? ` · ${item.pr_movement}` : ''}${Number(item.pr_target_kg) > 0 ? ` · Objectif : ${number.format(item.pr_target_kg)} kg` : ''}.`
  return item.title
}

export function renderTodayAnnouncements(items, day) {
  const visible = dailyAnnouncements(items, day)
  if (!visible.length) return ''
  return `<section class="home-today-panel" aria-labelledby="home-today-title"><header><h2 id="home-today-title">Aujourd'hui chez GA Coaching</h2><span>${esc(visible.length)} événement${visible.length > 1 ? 's' : ''}</span></header><div class="home-today-list">${visible.map(item => {
    const sprite = item.subject_slug && athleteSprite(item.subject_slug)?.avatar
    const detail = item.kind === 'competition' && item.subject_name ? [item.title, item.location].filter(Boolean).join(' · ') : ''
    const timing = item.all_day ? 'Toute la journée' : zonedParts(item.starts_at, DEFAULT_ZONE).time
    return `<button type="button" class="home-today-event kind-${esc(item.kind)}" data-today-event="${esc(eventOccurrenceKey(item))}"><span class="home-today-art"><img src="${import.meta.env.BASE_URL}calendar-pixel/${calendarKindIcon(item)}.png" alt="" width="48" height="48">${sprite ? `<img class="home-today-athlete" src="${esc(sprite)}" alt="" width="36" height="36">` : ''}</span><span class="home-today-text"><small>${esc(EVENT_KINDS[item.kind] || 'Événement')} · ${esc(timing)}</small><strong>${esc(announcementText(item))}</strong>${detail ? `<span>${esc(detail)}</span>` : ''}</span><span class="home-today-arrow" aria-hidden="true">›</span></button>`
  }).join('')}</div></section>`
}

export function mountHomeToday(root, { api = calendarApi, onDetail, onResume, now = () => Date.now() } = {}) {
  if (!root) return () => {}
  let disposed = false
  let ticket = 0
  let pending = false
  let day = dateKey(now(), DEFAULT_ZONE)
  let rendered = ''
  let midnightTimer
  const clear = () => { rendered = ''; root.hidden = true; root.replaceChildren() }
  const live = () => !disposed && root.isConnected
  const scheduleMidnight = () => {
    clearTimeout(midnightTimer)
    const next = Date.parse(instantAt(addDays(day, 1), '00:00', DEFAULT_ZONE))
    midnightTimer = setTimeout(() => { void refresh(true) }, Math.max(100, next - now() + 50))
  }
  async function refresh(force = false) {
    if (!live()) return
    const today = dateKey(now(), DEFAULT_ZONE)
    if (today !== day) { day = today; clear(); force = true; scheduleMidnight() }
    if (pending && !force) return
    const id = ++ticket
    pending = true
    try {
      const result = await api('today')
      if (!live() || id !== ticket) return
      if (result.day !== day || dateKey(now(), DEFAULT_ZONE) !== day) return clear()
      const html = renderTodayAnnouncements(result.items || [], day)
      if (rendered !== html) { root.innerHTML = html; rendered = html }
      root.hidden = !html
    } catch { if (live() && id === ticket) clear() }
    finally { if (id === ticket) pending = false }
  }
  const resume = () => {
    if (document.visibilityState === 'hidden' || !live()) return
    void refresh()
    onResume?.()
  }
  const click = event => {
    const button = event.target.closest('[data-today-event]')
    if (button && live()) onDetail?.(button.dataset.todayEvent)
  }
  root.addEventListener('click', click)
  window.addEventListener('focus', resume)
  window.addEventListener('pageshow', resume)
  window.addEventListener('online', resume)
  document.addEventListener('visibilitychange', resume)
  const interval = setInterval(() => { if (document.visibilityState !== 'hidden') void refresh() }, 60000)
  scheduleMidnight()
  void refresh()
  return () => {
    disposed = true; ticket++; clearTimeout(midnightTimer); clearInterval(interval)
    root.removeEventListener('click', click)
    window.removeEventListener('focus', resume)
    window.removeEventListener('pageshow', resume)
    window.removeEventListener('online', resume)
    document.removeEventListener('visibilitychange', resume)
    clear()
  }
}
