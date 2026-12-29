import { DEFAULT_ZONE, DEFAULT_AVAILABILITY, EVENT_KINDS, PREFERENCES, addDays, dateKey, eventOccurrenceKey, instantAt, rangeFor, shiftMonth, zonedParts, overlaps } from '../supabase/functions/_shared/calendar-model.mjs'
import { calendarApi, connectGoogle, syncCalendarReminders } from './calendar-api.js'
import { calendarKindIcon, safeTrackingLink } from './calendar-community.js'
import './calendar.css'

const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const selected = (a, b) => a === b ? ' selected' : ''
const checked = value => value ? ' checked' : ''
const dateText = (date, options) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...options }).format(new Date(date + 'T12:00:00Z'))
const fullDate = date => dateText(date, { dateStyle: 'full' })
const hour = (value, zone) => zonedParts(value, zone).time
const dateTime = (value, zone) => fullDate(dateKey(value, zone)) + ' · ' + hour(value, zone)
const localInput = (value, zone) => { const p = zonedParts(value, zone); return p.date + 'T' + p.time }
const dateInput = value => value?.slice(0, 10) || ''
const options = (values, value) => Object.entries(values).map(([v, label]) => `<option value="${esc(v)}"${selected(v, value)}>${esc(label)}</option>`).join('')
const weekdays = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
const visibilityLabels = { private: 'Privé coach', selected: 'Athlètes sélectionnés', all: 'Tous les athlètes' }
const recurrenceLabels = { none: 'Aucune', daily: 'Chaque jour', weekly: 'Chaque semaine', monthly: 'Chaque mois', yearly: 'Chaque année' }
const statusLabels = { pending: 'Vérification Google en cours', moving: 'Déplacement en cours', cancel_pending: 'Annulation en cours', confirmed: 'Confirmé', cancelled: 'Annulé', failed: 'Échec' }
const kindLabels = { ...EVENT_KINDS, google: 'Google Agenda' }
const icon = (name, cls = '') => `<img class="cal-icon ${cls}" src="${import.meta.env.BASE_URL}calendar-pixel/${name}.png" alt="" aria-hidden="true" width="32" height="32">`
const kindIcon = calendarKindIcon
const formValue = (form, key) => new FormData(form).get(key)
const localInstant = (value, zone) => {
  const [day, time] = String(value).split('T')
  const result = instantAt(day, time, zone)
  if (!result) throw new Error('Cet horaire n’existe pas dans le fuseau sélectionné.')
  return result
}
function prefsForm(p, isCoach) {
  return `<form data-form="preferences" class="cal-form"><label class="cal-check"><input type="checkbox" name="enabled"${checked(p.enabled)}> Notifications du calendrier</label>
    <label>Rappel des rendez-vous (minutes)<input name="reminder" type="number" min="0" max="10080" value="${esc(p.reminder_minutes)}" required></label>
    ${isCoach ? `<label>Rappel anticipé des anniversaires (jours)<input name="birthday" type="number" min="0" max="30" value="${esc(p.birthday_days)}" required></label>` : ''}
    <button class="cal-primary">Enregistrer les préférences</button></form>`
}

export async function maybeBirthOnboarding(root, userId, isCurrent, api = calendarApi) {
  let result
  try { result = await api('profile') } catch { return }
  if (!isCurrent() || result.profile?.birth_date || root.querySelector('.cal-dialog')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'cal-dialog'
  dialog.innerHTML = `<form class="cal-form"><p class="cal-kicker">GA Coaching</p><h2>Bienvenue !</h2><p>Renseigne ta date de naissance pour ajouter ton anniversaire au calendrier de coaching.</p>
    <label>Date de naissance<input name="birth" type="date" min="1900-01-01" max="${dateKey()}" required></label>
    <p class="cal-muted">Ta date reste privée. Ton coach voit ton anniversaire annuel. Tu peux choisir de le partager avec la communauté depuis ton profil.</p>
    <p class="cal-error" role="alert" hidden></p>
    <button class="cal-primary">Enregistrer</button><button type="button" class="cal-secondary" data-skip>Renseigner plus tard</button></form>`
  root.append(dialog)
  const close = () => { if (dialog.open) dialog.close(); dialog.remove() }
  dialog.addEventListener('cancel', e => { e.preventDefault(); void save(null) })
  async function save(date) {
    if (!isCurrent() || dialog.dataset.busy) return
    if (date === null) {
      close()
      // Skipping never depends on connectivity. A later sign-in may prompt again.
      void api('birth', { date: null, onboarding: true }).catch(() => {})
      return
    }
    dialog.dataset.busy = '1'
    dialog.querySelectorAll('button').forEach(b => b.disabled = true)
    try { await api('birth', { date, onboarding: true }); close() }
    catch (error) {
      const notice = dialog.querySelector('.cal-error')
      notice.hidden = false
      notice.textContent = error.message
      dialog.querySelectorAll('button').forEach(b => b.disabled = false)
      delete dialog.dataset.busy
    }
  }
  dialog.querySelector('form').addEventListener('submit', e => { e.preventDefault(); void save(formValue(e.target, 'birth')) })
  dialog.querySelector('[data-skip]').addEventListener('click', () => void save(null))
  dialog.showModal()
}

export function mountCalendar(root, { member, user, onBack, initial = 'calendar', eventKey = null, api = calendarApi } = {}) {
  const coach = member.role === 'coach'
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_ZONE
  let page = initial
  let date = dateKey(Date.now(), zone)
  let view = coach ? 'week' : 'month'
  let filter = ''
  let athleteFilter = ''
  let snapshot = { items: [], people: [] }
  let googleAgenda = { status: 'loading', items: [] }
  let sourceFilter = 'all'
  let current = null
  let eventDraftId = null
  let settings = null
  let account = null
  let types = []
  let booking = null
  let slots = []
  let chosen = null
  let bookingDate = date
  let slotZone = zone
  let bookingNote = ''
  let bookingRef = null
  let inbox = []
  let listItems = []
  let listKind = 'upcoming'
  let message = ''
  let error = ''
  let busy = false
  let disposed = false
  let requestId = 0
  let oauthWaiting = false
  let syncTimer
  const shell = document.createElement('main')
  shell.className = 'cal-shell'
  root.replaceChildren(shell)
  const isLive = () => !disposed && shell.isConnected

  function header(title) {
    return `<header class="cal-header"><button class="cal-back" data-cal="back" aria-label="Retour">‹</button>${icon('calendar', 'cal-header-art')}<div><span class="cal-kicker">GA Coaching</span><h1>${esc(title)}</h1></div><button class="cal-compact" data-cal="notifications" aria-label="Notifications">${icon('bell')}<span>Rappels</span>${inbox.some(n => !n.seen_at) ? '<i class="cal-unread"></i>' : ''}</button></header>`
  }
  function feedback() {
    return `${error ? `<p class="cal-error" role="alert">${esc(error)}</p>` : ''}${message ? `<p class="cal-success" role="status">${esc(message)}</p>` : ''}${busy ? '<p class="cal-muted" role="status">Chargement…</p>' : ''}`
  }
  function show(title, content) {
    if (!isLive()) return
    shell.innerHTML = header(title) + `<div class="cal-content">${feedback()}${content}</div>`
    shell.querySelectorAll('button').forEach(b => { if (busy && !['back'].includes(b.dataset.cal)) b.disabled = true })
  }
  function setFeedback() {
    const box = shell.querySelector('.cal-feedback')
    if (box) box.innerHTML = feedback()
    else {
      const old = shell.querySelector('.cal-content')
      if (old) { const div = document.createElement('div'); div.className = 'cal-feedback'; div.innerHTML = feedback(); old.prepend(div) }
    }
  }
  const allItems = () => [...snapshot.items, ...(coach ? googleAgenda.items : [])]
  const filtered = () => allItems().filter(i => (sourceFilter === 'all' || (sourceFilter === 'google') === (i.source === 'google')) && (!filter || i.kind === filter) && (!athleteFilter || i.subject_id === athleteFilter || i.participant_ids?.includes(athleteFilter) || (i.visibility === 'all' && !i.subject_id)))
  const forDay = day => filtered().filter(i => overlaps(i.starts_at, i.ends_at, instantAt(day, '00:00', zone), instantAt(addDays(day, 1), '00:00', zone)))
  function eventCard(i, compact = false) {
    const key = allItems().indexOf(i)
    const clock = i.all_day ? 'Journée entière' : hour(i.starts_at, zone) + ' – ' + hour(i.ends_at, zone)
    return `<button type="button" class="cal-event kind-${esc(i.kind)}${compact ? ' cal-event-compact' : ''}" data-cal="detail" data-index="${key}">${icon(kindIcon(i))}<span class="cal-event-content"><span class="cal-event-time">${esc(clock)}</span><strong>${esc(i.title)}</strong><small>${esc(i.booking ? statusLabels[i.status] : kindLabels[i.kind])}</small></span></button>`
  }
  function agendaDay(day) {
    const items = forDay(day).sort((a,b) => Number(b.all_day || false) - Number(a.all_day || false) || Date.parse(a.starts_at) - Date.parse(b.starts_at))
    return `<section class="cal-day-list"><h3>${esc(fullDate(day))} <small>${items.length} événement(s)</small></h3>${items.map(i => eventCard(i)).join('') || '<p class="cal-muted">Aucun événement.</p>'}</section>`
  }
  function googlePanel() {
    if (!coach) return ''
    const labels = { connected: 'Connecté', disconnected: 'À connecter', expired: 'Autorisation expirée', unavailable: 'Indisponible', unconfigured: 'Configuration Google requise', loading: 'Chargement…' }
    return `<section class="cal-google-bar">${icon('google', 'cal-google-art')}<div><strong>Mon Google Agenda</strong><small>${esc(labels[googleAgenda.status] || 'Indisponible')}${googleAgenda.status === 'connected' ? ' · ' + googleAgenda.items.length + ' événement(s) sur la période' : ''}</small></div><button class="cal-secondary" data-cal="settings">${googleAgenda.status === 'connected' ? 'Paramètres' : 'Configurer'}</button><a class="cal-google-link" href="https://calendar.google.com/calendar/" target="_blank" rel="noopener noreferrer">Ouvrir Google Agenda ↗</a></section>`
  }
  function weekView(days) {
    const today = dateKey(Date.now(), zone)
    const strip = `<div class="cal-week-strip">${days.map((day,n) => `<button class="cal-date${day === date ? ' is-selected' : ''}${day === today ? ' is-today' : ''}" data-cal="week-day" data-date="${day}" aria-pressed="${day === date}" aria-label="${esc(fullDate(day))}, ${forDay(day).length} événement(s)"><small>${weekdays[n]}</small><b>${Number(day.slice(8))}</b><span>${forDay(day).length || '—'}</span></button>`).join('')}</div>`
    const minutes = value => { const [h,m] = hour(value, zone).split(':').map(Number); return h*60+m }
    const dayItems = days.map(day => {
      const all = forDay(day)
      const timed = all.filter(i => !i.all_day).map(i => ({
        item: i,
        start: dateKey(i.starts_at, zone) < day ? 0 : minutes(i.starts_at),
        end: dateKey(i.ends_at, zone) > day ? 1440 : minutes(i.ends_at)
      })).map(e => ({ ...e, end: Math.max(e.start + 1, e.end) })).sort((a,b) => a.start-b.start || b.end-a.end)
      return { day, allDay: all.filter(i => i.all_day), timed }
    })
    const timed = dayItems.flatMap(d => d.timed)
    const first = Math.max(0, Math.min(8, ...timed.map(e => Math.floor(e.start/60))))
    const last = Math.min(24, Math.max(19, ...timed.map(e => Math.ceil((e.end+15)/60))))
    const height = (last-first)*50
    const board = `<div class="cal-week-timeline"><div class="cal-week-header"><span>Heure</span>${dayItems.map((d,n) => `<button data-cal="week-day" data-date="${d.day}" aria-pressed="${d.day===date}">${weekdays[n]} ${Number(d.day.slice(8))}</button>`).join('')}</div>
      <div class="cal-week-all"><small>Journée</small>${dayItems.map(d => `<div>${d.allDay.map(i=>eventCard(i,true)).join('')}</div>`).join('')}</div>
      <div class="cal-week-hours" style="--timeline-height:${height}px"><div class="cal-hour-axis">${Array.from({length:last-first},(_,n)=>`<span>${String(first+n).padStart(2,'0')}:00</span>`).join('')}</div>
      ${dayItems.map(d => {
        const lanes = []
        const blocks = d.timed.map(e => {
          const top = (e.start-first*60)*50/60
          const h = Math.min(height-top, Math.max(44,(e.end-e.start)*50/60))
          let lane = lanes.findIndex(end=>end<=top)
          if (lane===-1) lane=lanes.length
          lanes[lane]=top+h
          return { ...e, top, h, lane }
        })
        return `<div class="cal-hour-column">${blocks.map(e=>`<div class="cal-time-block" style="top:${e.top}px;height:${e.h}px;left:${e.lane/Math.max(1,lanes.length)*100}%;width:${100/Math.max(1,lanes.length)}%">${eventCard(e.item,true)}</div>`).join('')}</div>`
      }).join('')}</div></div>`
    return `<section class="cal-grid-panel cal-week-panel">${strip}${board}<div class="cal-week-mobile">${ agendaDay(date) }</div></section>`
  }
  function calendarView() {
    const [start] = rangeFor(date, view)
    const today = dateKey(Date.now(), zone)
    const grid = view === 'month' ? `<div class="cal-month-grid">${weekdays.map(d => `<span class="cal-weekday">${d}</span>`).join('')}${Array.from({ length: 42 }, (_, n) => {
      const day = addDays(start, n)
      const items = forDay(day)
      return `<button type="button" data-cal="day" data-date="${day}" class="cal-date${day === date ? ' is-selected' : ''}${day === today ? ' is-today' : ''}${day.slice(0, 7) !== date.slice(0, 7) ? ' is-outside' : ''}" aria-label="${esc(fullDate(day))}, ${items.length} événement(s)" aria-pressed="${day === date}"><span>${Number(day.slice(8))}</span><span class="cal-dots">${[...new Set(items.map(i => i.kind))].slice(0, 4).map(k => `<i class="kind-${esc(k)}"></i>`).join('')}${items.length ? `<small>${items.length}</small>` : ''}</span></button>`
    }).join('')}</div>` : ''
    const days = view === 'week' ? Array.from({ length: 7 }, (_, n) => addDays(start, n)) : [date]
    show('CALENDRIER ET RDV', `${googlePanel()}<div class="cal-main-actions${coach ? ' cal-coach-actions' : ''}">${coach ? `<button class="cal-primary" data-cal="new-event" aria-label="Créer un événement">${icon('add')}<span class="cal-action-full">Créer un événement</span><span class="cal-action-short" aria-hidden="true">Créer</span></button><button class="cal-secondary" data-cal="settings" aria-label="Disponibilités & Google">${icon('settings')}<span class="cal-action-full">Disponibilités & Google</span><span class="cal-action-short" aria-hidden="true">Dispos</span></button>` : `<button class="cal-primary" data-cal="book-start">${icon('clock')}Prendre rendez-vous avec mon coach</button>`}<button class="cal-secondary" data-cal="profile" aria-label="Mon profil">${icon('profile')}<span class="cal-action-full">Mon profil</span><span class="cal-action-short" aria-hidden="true">Profil</span></button></div>
      <nav class="cal-tabs" aria-label="Vue calendrier">${Object.entries({ month: 'Mois', week: 'Semaine', day: 'Jour' }).map(([v, title]) => `<button data-cal="view" data-value="${v}" aria-pressed="${view === v}">${title}</button>`).join('')}</nav>
      <div class="cal-period"><button data-cal="prev" aria-label="Période précédente">‹</button><strong>${esc(view === 'month' ? dateText(date, { month: 'long', year: 'numeric' }) : view === 'week' ? dateText(start, { day: 'numeric', month: 'short' }) + ' – ' + dateText(addDays(start, 6), { day: 'numeric', month: 'short', year: 'numeric' }) : fullDate(date))}</strong><button data-cal="next" aria-label="Période suivante">›</button></div>
      <div class="cal-filters"><button class="cal-secondary" data-cal="today">Aujourd’hui</button><label class="cal-sr">Type d’événement<select data-filter="type"><option value="">Tous les types</option>${options(coach ? kindLabels : EVENT_KINDS, filter)}</select></label>${coach ? `<label class="cal-sr">Source<select data-filter="source">${options({all:'Tous les agendas',google:'Google Agenda',ga:'GA Coaching'},sourceFilter)}</select></label><label class="cal-sr">Athlète<select data-filter="athlete"><option value="">Tous les athlètes</option>${snapshot.people.map(u => `<option value="${esc(u.id)}"${selected(u.id, athleteFilter)}>${esc(u.name)}</option>`).join('')}</select></label>` : ''}</div>
      ${view === 'month' ? `<div class="cal-layout"><section class="cal-grid-panel">${grid}</section><div class="cal-agenda">${days.map(agendaDay).join('')}</div></div>` : view === 'week' ? weekView(days) : `<div class="cal-agenda">${days.map(agendaDay).join('')}</div>`}
      <div class="cal-actions"><button class="cal-secondary" data-cal="upcoming">${icon('clock')}Rendez-vous à venir</button><button class="cal-secondary" data-cal="birthdays">${icon('birthday')}Anniversaires</button></div>
      <button class="cal-secondary" data-cal="refresh">Actualiser le calendrier</button>`)
  }
  async function loadCalendar(sync = false) {
    page = 'calendar'
    busy = true
    error = ''
    if (coach) googleAgenda = { status: 'loading', items: [] }
    const ticket = ++requestId
    calendarView()
    try {
      if (sync) await api('sync')
      const [from, to] = rangeFor(date, view)
      const [result, googleResult] = await Promise.all([
        api('overview', { from, to, timezone: zone }),
        coach ? api('google-agenda', { from, to, timezone: zone }).catch(() => ({ status: 'unavailable', items: [] })) : null
      ])
      if (isLive() && ticket === requestId) { snapshot = result; if (coach) googleAgenda = googleResult }
    } catch (e) { if (ticket === requestId) error = e.message }
    if (isLive() && ticket === requestId) { busy = false; calendarView() }
  }
  function detailView() {
    const i = current
    if (!i) return calendarView()
    const tracking = safeTrackingLink(i.tracking_url)
    show('Événement', `<article class="cal-panel cal-detail kind-${esc(i.kind)}"><span class="cal-tag">${icon(kindIcon(i))}${esc(kindLabels[i.kind])}</span><h2>${esc(i.title)}</h2><p class="cal-detail-date">${esc(dateTime(i.starts_at, zone))}${i.all_day ? ' · Journée entière' : ' – ' + esc(dateTime(i.ends_at, zone))}</p>
      ${i.subject_name ? `<p class="cal-muted">Athlète · ${esc(i.subject_name)}</p>` : ''}
      ${i.kind === 'pr' ? `<dl><dt>Mouvement</dt><dd>${esc(i.pr_movement)}</dd><dt>Charge cible</dt><dd>${esc(i.pr_target_kg)} kg</dd><dt>Statut</dt><dd>Tentative programmée</dd></dl>` : ''}
      ${i.kind === 'competition' ? `${i.location ? `<p>${esc(i.location)}</p>` : ''}${tracking ? `<a class="cal-google-link" href="${esc(tracking)}" target="_blank" rel="noopener noreferrer">Suivre la compétition ↗</a>` : ''}` : ''}
      ${i.source === 'google' ? `<p class="cal-muted">Agenda Google du coach · ${i.transparent ? 'Disponible' : 'Occupé'}</p>${i.location ? `<p>${esc(i.location)}</p>` : ''}<a class="cal-google-link" href="https://calendar.google.com/calendar/" target="_blank" rel="noopener noreferrer">Ouvrir Google Agenda ↗</a>` : ''}
      ${i.booking ? `<p class="cal-status">${esc(statusLabels[i.status])}</p>${i.last_error ? `<p class="cal-muted">${esc(i.last_error)}</p>` : ''}<p>${esc(i.duration_minutes)} min · ${esc(i.timezone)}</p>` : ''}
      ${i.description || i.note ? `<p class="cal-description">${esc(i.description || i.note)}</p>` : ''}
      ${coach && !i.birthday && !i.booking && i.source !== 'google' ? `<dl><dt>Visibilité</dt><dd>${esc(visibilityLabels[i.visibility])}</dd><dt>Récurrence</dt><dd>${esc(recurrenceLabels[i.recurrence])}</dd><dt>Athlètes</dt><dd>${esc(i.visibility === 'all' ? 'Tous' : snapshot.people.filter(u => i.participant_ids?.includes(u.id)).map(u => u.name).join(', ') || 'Aucun')}</dd></dl>` : ''}
      ${coach && !i.birthday && !i.booking && i.source !== 'google' ? '<div class="cal-actions"><button class="cal-primary" data-cal="edit-event">Modifier</button><button class="cal-danger" data-cal="delete-event">Supprimer</button></div>' : ''}
      ${i.booking && i.status === 'confirmed' ? `<div class="cal-actions">${i.can_move ? '<button class="cal-primary" data-cal="move">Déplacer</button>' : ''}${i.can_cancel ? '<button class="cal-danger" data-cal="cancel">Annuler le rendez-vous</button>' : ''}</div>${!i.can_move && !i.can_cancel ? '<p class="cal-muted">Contacte ton coach pour modifier ce rendez-vous.</p>' : ''}` : ''}</article>`)
  }
  function eventEditor() {
    const i = current || { title: '', description: '', kind: 'training', visibility: 'private', recurrence: 'none', notify: true, timezone: zone, starts_at: instantAt(date, '09:00', zone), ends_at: instantAt(date, '10:00', zone), participant_ids: [] }
    const z = i.timezone
    const start = localInput(i.source_start || i.starts_at, z)
    const end = localInput(i.source_end || i.ends_at, z)
    const subjects = [...snapshot.people, ...(user?.id ? [{ id: user.id, name: member.display_name || 'Moi (coach)' }] : [])]
    show(current ? 'Modifier l’événement' : 'Nouvel événement', `<form class="cal-form cal-panel" data-form="event"><label><span data-event-title>Titre</span><input name="title" maxlength="150" value="${esc(i.title)}" required></label><label>Commentaire / description (facultatif)<textarea name="description" maxlength="4000" rows="3">${esc(i.description)}</textarea></label>
      <div class="cal-form-grid"><label>Type<select name="kind">${options(EVENT_KINDS, i.kind)}</select></label><label>Fuseau horaire<input name="zone" value="${esc(z)}" required></label></div>
      <label data-subject>Athlète concerné<select name="subject_id"><option value="">Sélectionner</option>${subjects.map(u => `<option value="${esc(u.id)}"${selected(u.id, i.subject_id)}>${esc(u.name)}</option>`).join('')}</select></label>
      <div data-pr class="cal-form-grid"><label>Mouvement<input name="pr_movement" maxlength="100" placeholder="Squat, développé couché…" value="${esc(i.pr_movement)}"></label><label>Charge cible (kg)<input type="number" name="pr_target_kg" min="0.01" max="2000" step="0.01" inputmode="decimal" value="${esc(i.pr_target_kg)}"></label></div>
      <div data-competition class="cal-form"><label>Lieu<input name="location" maxlength="500" value="${esc(i.location)}"></label><label>Lien de suivi (facultatif)<input type="url" name="tracking_url" maxlength="2048" value="${esc(i.tracking_url)}"></label></div>
      <label class="cal-check"><input name="all_day" type="checkbox"${checked(i.all_day)}> Toute la journée</label>
      <div class="cal-form-grid"><label>Début<input name="start" type="date" required value="${start.slice(0, 10)}"></label><label data-time>Heure de début<input name="start_time" type="time" value="${start.slice(11)}"></label><label>Fin (date incluse si journée entière)<input name="end" type="date" required value="${i.all_day ? addDays(end.slice(0, 10), -1) : end.slice(0, 10)}"></label><label data-time>Heure de fin<input name="end_time" type="time" value="${end.slice(11)}"></label></div>
      <div class="cal-form-grid"><label>Récurrence<select name="recurrence">${options(recurrenceLabels, i.recurrence)}</select></label><label>Jusqu’au (facultatif)<input type="date" name="repeat_until" value="${esc(dateInput(i.repeat_until))}"></label></div>
      <label>Visibilité<select name="visibility">${options(visibilityLabels, i.visibility)}</select></label>
      <fieldset data-participants><legend>Athlètes concernés</legend>${snapshot.people.map(u => `<label class="cal-check"><input type="checkbox" name="participant" value="${esc(u.id)}"${checked(i.participant_ids?.includes(u.id))}> ${esc(u.name)}</label>`).join('') || '<p>Aucun athlète inscrit.</p>'}</fieldset>
      <label class="cal-check"><input type="checkbox" name="notify"${checked(i.notify)}> Notifier les participants</label><label>Rappel avant l’événement (minutes, facultatif)<input type="number" name="reminder" min="0" max="10080" value="${esc(i.reminder_minutes ?? '')}"></label>
      ${current && current.recurrence !== 'none' ? '<p class="cal-muted">La modification concerne toute la série.</p>' : ''}<button class="cal-primary">Enregistrer</button></form>`)
    toggleEventFields()
  }
  function toggleEventFields() {
    const form = shell.querySelector('[data-form="event"]')
    if (!form) return
    const kind = form.elements.kind.value
    const pr = kind === 'pr'
    form.elements.title.required = !pr
    form.querySelector('[data-event-title]').textContent = kind === 'competition' ? 'Nom de la compétition' : pr ? 'Titre (facultatif)' : 'Titre'
    const subject = form.querySelector('[data-subject]')
    subject.hidden = !['pr', 'competition', 'birthday'].includes(kind)
    form.elements.subject_id.disabled = subject.hidden
    form.elements.subject_id.required = pr
    for (const [selector, active] of [['[data-pr]', pr], ['[data-competition]', kind === 'competition']]) {
      const group = form.querySelector(selector)
      group.hidden = !active
      group.querySelectorAll('input').forEach(input => { input.disabled = !active; input.required = pr && active })
    }
    if (pr) form.elements.all_day.checked = false
    form.elements.all_day.disabled = pr
    form.querySelectorAll('[data-time]').forEach(x => x.hidden = form.elements.all_day.checked)
    form.querySelector('[data-participants]').hidden = form.elements.visibility.value !== 'selected'
  }
  function profileView() {
    show('Mon profil', account ? `${coach ? '' : `<section class="cal-panel"><h2>Date de naissance</h2><form class="cal-form" data-form="birth"><label>Ta date de naissance<input type="date" name="birth" value="${esc(account.profile?.birth_date || '')}" min="1900-01-01" max="${dateKey()}" required></label><button class="cal-primary">Enregistrer</button></form><p class="cal-muted">Visible uniquement par toi. Le coach reçoit ton anniversaire dans son calendrier.</p><form class="cal-form" data-form="birthday-sharing"><label class="cal-check"><input type="checkbox" name="shared"${checked(account.profile?.share_birthday === true)}> Partager mon anniversaire avec la communauté</label><p class="cal-muted">Seul ton anniversaire annuel est annoncé. Ton année de naissance et ton âge restent privés.</p><button class="cal-secondary">Enregistrer le partage</button></form></section>`}<section class="cal-panel"><h2>Notifications</h2>${prefsForm(account.preferences || PREFERENCES, coach)}<button class="cal-secondary" data-cal="enable-native">Activer les rappels sur cet appareil</button></section>` : '')
  }
  async function loadProfile() {
    page = 'profile'
    account = await api('profile')
    profileView()
  }
  const scheduleRow = w => `<div class="cal-schedule-row"><label>Jour<select name="day">${weekdays.map((d, n) => `<option value="${n + 1}"${selected(n + 1, w.day)}>${d}</option>`).join('')}</select></label><label>Début<input type="time" name="start" value="${esc(w.start)}" required></label><label>Fin<input type="time" name="end" value="${esc(w.end)}" required></label><button type="button" class="cal-danger" data-cal="remove-row" aria-label="Supprimer cette plage">×</button></div>`
  const exceptionRow = (e, z) => `<div class="cal-exception-row"><label>Indisponible du<input type="datetime-local" name="start" value="${esc(e.start ? localInput(e.start, z) : date + 'T00:00')}" required></label><label>Au<input type="datetime-local" name="end" value="${esc(e.end ? localInput(e.end, z) : addDays(date, 1) + 'T00:00')}" required></label><button type="button" class="cal-danger" data-cal="remove-row" aria-label="Supprimer cette indisponibilité">×</button></div>`
  const typeForm = t => `<form class="cal-form cal-type-form" data-form="type" data-id="${esc(t.id || '')}"><label>Type de rendez-vous<input name="title" value="${esc(t.title || '')}" maxlength="120" required></label><label>Durée (minutes)<input type="number" name="duration" value="${t.duration_minutes || 30}" min="5" max="480" required></label><label class="cal-check"><input name="enabled" type="checkbox"${checked(t.enabled !== false)}> Réservable</label><button class="cal-secondary">${t.id ? 'Enregistrer' : 'Ajouter'}</button></form>`
  function settingsView() {
    const a = settings?.availability || DEFAULT_AVAILABILITY
    show('Paramètres du calendrier', settings ? `<section class="cal-panel"><h2>Google Calendar</h2><p class="cal-status">${esc({ connected: 'Connecté', disconnected: 'Non connecté', expired: 'Autorisation expirée' }[settings.google])}</p>${settings.googleConfigured ? '' : '<p class="cal-muted">Configuration Google Cloud requise sur le serveur.</p>'}<div class="cal-actions"><button data-cal="google-connect" class="cal-primary"${settings.googleConfigured ? '' : ' disabled'}>${settings.google === 'connected' ? 'Reconnecter' : 'Connecter Google'}</button><button class="cal-secondary" data-cal="settings">Actualiser</button>${settings.google === 'connected' ? '<button class="cal-danger" data-cal="google-disconnect">Déconnecter</button>' : ''}</div></section>
      <section class="cal-panel"><h2>Disponibilités</h2><form class="cal-form" data-form="availability"><label>Fuseau horaire du coach<input name="zone" value="${esc(a.timezone)}" required></label>
      <div data-schedule>${a.weekly.map(scheduleRow).join('')}</div><button class="cal-secondary" type="button" data-cal="add-schedule">+ Ajouter une plage hebdomadaire</button><h3>Congés et absences</h3><div data-exceptions>${a.exceptions.map(e => exceptionRow(e, a.timezone)).join('')}</div><button class="cal-secondary" type="button" data-cal="add-exception">+ Ajouter une indisponibilité</button>
      <div class="cal-form-grid"><label>Préavis (minutes)<input type="number" name="notice" value="${a.minimum_notice_minutes}" min="0" max="43200" required></label><label>Rendez-vous maximum / jour<input type="number" name="max" value="${a.max_per_day}" min="1" max="50" required></label><label>Tampon entre rendez-vous (min)<input type="number" name="buffer" value="${a.buffer_minutes}" min="0" max="120" required></label><label>Préavis annulation / déplacement (min)<input type="number" name="cancellation" value="${a.cancellation_notice_minutes}" min="0" max="43200" required></label></div><label class="cal-check"><input name="allow_cancel" type="checkbox"${checked(a.allow_cancel)}> Autoriser les annulations athlète</label><label class="cal-check"><input name="allow_reschedule" type="checkbox"${checked(a.allow_reschedule)}> Autoriser les déplacements athlète</label><button class="cal-primary">Enregistrer les disponibilités</button></form></section>
      <section class="cal-panel"><h2>Types de rendez-vous</h2>${settings.types.map(typeForm).join('')}${typeForm({})}</section><section class="cal-panel"><h2>Notifications</h2>${prefsForm(settings.preferences, coach)}</section>` : '')
  }
  async function loadSettings() {
    page = 'settings'
    settings = await api('settings')
    settingsView()
  }
  function typeView() {
    show('Prendre rendez-vous', `<section class="cal-panel"><h2>Choisir un rendez-vous</h2>${types.length ? types.map((t, n) => `<button class="cal-choice" data-cal="type" data-index="${n}">${icon('clock')}<span><strong>${esc(t.title)}</strong><small>${esc(t.coach)}</small></span><b>${t.duration_minutes} min ›</b></button>`).join('') : '<p>Aucun rendez-vous réservable actuellement. Le coach doit connecter son agenda et ouvrir des disponibilités.</p>'}</section>`)
  }
  function slotsView() {
    show('Date et heure', `<section class="cal-panel"><h2>${esc(booking.title)}</h2><p class="cal-muted">${booking.duration} min · ${esc(slotZone)}</p><label>Date<input type="date" data-booking-date value="${esc(bookingDate)}" min="${dateKey(Date.now(), slotZone)}" max="${addDays(dateKey(Date.now(), slotZone), 90)}"></label><div class="cal-slot-grid">${slots.map((s, index) => `<button data-cal="slot" data-index="${index}" aria-label="${esc(dateTime(s, slotZone))}" aria-pressed="${chosen === s}">${esc(hour(s, slotZone))}</button>`).join('') || '<p class="cal-muted">Aucun créneau disponible à cette date.</p>'}</div><button class="cal-secondary" data-cal="slots-refresh">Actualiser les créneaux</button>${chosen ? '<button class="cal-primary" data-cal="review">Continuer</button>' : ''}</section>`)
  }
  async function loadSlots() {
    page = 'slots'
    chosen = null
    slots = []
    busy = true
    const ticket = ++requestId
    slotsView()
    try {
      const res = await api('slots', { date: bookingDate, ...(booking.moveId ? { id: booking.moveId } : { typeId: booking.typeId }) })
      if (ticket !== requestId || !isLive()) return
      slots = res.slots
      slotZone = res.timezone
      booking.duration = res.duration
    } catch (e) { if (ticket === requestId) error = e.message }
    if (ticket === requestId && isLive()) { busy = false; slotsView() }
  }
  function reviewView() {
    show('Confirmer le rendez-vous', `<section class="cal-panel"><h2>${esc(booking.title)}</h2><dl><dt>Date et heure</dt><dd>${esc(dateTime(chosen, slotZone))}</dd><dt>Durée</dt><dd>${booking.duration} minutes</dd><dt>Fuseau</dt><dd>${esc(slotZone)}</dd></dl><form data-form="book" class="cal-form">${booking.moveId ? '' : `<label>Informations complémentaires (facultatif)<textarea name="note" maxlength="2000">${esc(bookingNote)}</textarea></label>`}<button class="cal-primary">${booking.moveId ? 'Confirmer le déplacement' : 'Confirmer la réservation'}</button></form></section>`)
  }
  function confirmationView(b) {
    const confirmed = b.status === 'confirmed'
    show(confirmed ? 'Rendez-vous confirmé' : 'Vérification en cours', `<section class="cal-panel"><span class="cal-tag">${esc(statusLabels[b.status] || b.status)}</span><h2>${esc(b.type_title)}</h2><p>${esc(dateTime(b.starts_at, b.timezone))} · ${b.duration_minutes} min</p><p>${confirmed ? 'Ton rendez-vous a été enregistré dans le calendrier GA Coaching et dans l’agenda Google du coach.' : 'Google n’a pas encore confirmé l’opération. Le créneau reste réservé pendant la vérification.'}</p><button class="cal-primary" data-cal="refresh">Retour au calendrier</button></section>`)
  }
  async function loadNotifications(permission = false) {
    const result = await api('notifications')
    inbox = result.notifications
    if (isLive()) await syncCalendarReminders(user.id, result, permission).catch(() => {})
    return result
  }
  function inboxView() {
    show('Notifications', `<section class="cal-panel"><button class="cal-secondary" data-cal="read-all">Tout marquer comme lu</button>${inbox.map(n => `<article class="cal-inbox-item${n.seen_at ? '' : ' unread'}"><strong>${esc(n.title)}</strong><p>${esc(n.body)}</p><small>${esc(dateTime(n.created_at, zone))}</small></article>`).join('') || '<p>Aucune notification.</p>'}</section>`)
  }
  function listView() {
    show(listKind === 'birthdays' ? 'Anniversaires' : 'Rendez-vous à venir', `<div class="cal-agenda">${listItems.map((i, index) => `<button class="cal-event kind-${esc(i.kind)}" data-cal="list-detail" data-index="${index}">${icon(kindIcon(i))}<span class="cal-event-content"><span class="cal-event-time">${esc(i.birthday ? fullDate(dateKey(i.starts_at, zone)) : dateTime(i.starts_at, zone))}</span><strong>${esc(i.title)}</strong><small>${esc(i.booking ? statusLabels[i.status] : 'Anniversaire annuel')}</small></span></button>`).join('') || '<p class="cal-muted">Aucun élément à venir.</p>'}</div>`)
  }
  function render() {
    if (page === 'calendar') calendarView()
    else if (page === 'detail') detailView()
    else if (page === 'edit') eventEditor()
    else if (page === 'profile') profileView()
    else if (page === 'settings') settingsView()
    else if (page === 'types') typeView()
    else if (page === 'slots') slotsView()
    else if (page === 'review') reviewView()
    else if (page === 'inbox') inboxView()
    else if (page === 'list') listView()
  }
  async function handleClick(button) {
    const action = button.dataset.cal
    error = ''; message = ''
    if (action === 'back') {
      requestId++; busy = false
      if (page === 'calendar' || (initial === 'profile' && page === 'profile') || (initial === 'today-detail' && page === 'detail')) return onBack()
      if (page === 'review') { page = 'slots'; return slotsView() }
      if (page === 'slots' && !booking.moveId) { page = 'types'; return typeView() }
      return loadCalendar()
    }
    if (busy) return
    if (['prev', 'next', 'today', 'day', 'view', 'refresh'].includes(action)) {
      if (action === 'prev' || action === 'next') { const n = action === 'next' ? 1 : -1; date = view === 'month' ? shiftMonth(date, n) : addDays(date, n * (view === 'week' ? 7 : 1)) }
      if (action === 'today') date = dateKey(Date.now(), zone)
      if (action === 'day') date = button.dataset.date
      if (action === 'view') view = button.dataset.value
      return loadCalendar(action === 'refresh')
    }
    if (action === 'week-day') { date = button.dataset.date; return calendarView() }
    if (action === 'detail') { current = allItems()[Number(button.dataset.index)]; page = 'detail'; return detailView() }
    if (action === 'list-detail') { current = listItems[Number(button.dataset.index)]; page = 'detail'; return detailView() }
    if (action === 'upcoming' || action === 'birthdays') { listKind = action; listItems = await api(action, { timezone: zone }); page = 'list'; return listView() }
    if (action === 'new-event' || action === 'edit-event') { if (action === 'new-event') { current = null; eventDraftId = crypto.randomUUID() }; page = 'edit'; return eventEditor() }
    if (action === 'delete-event') {
      if (!confirm('Supprimer cet événement et ses récurrences ?')) return
      await api('event-delete', { id: current.id, revision: current.revision }); return loadCalendar()
    }
    if (action === 'profile') return loadProfile()
    if (action === 'settings') return loadSettings()
    if (action === 'google-connect') { await connectGoogle(api); oauthWaiting = true; message = 'Termine l’autorisation dans Google puis reviens ici.'; return settingsView() }
    if (action === 'google-disconnect') { if (!confirm('Déconnecter Google Agenda ? Les rendez-vous existants restent enregistrés.')) return; await api('google-disconnect'); return loadSettings() }
    if (action === 'add-schedule') { shell.querySelector('[data-schedule]').insertAdjacentHTML('beforeend', scheduleRow({ day: 1, start: '09:00', end: '17:00' })); return }
    if (action === 'add-exception') { shell.querySelector('[data-exceptions]').insertAdjacentHTML('beforeend', exceptionRow({}, settings.availability.timezone)); return }
    if (action === 'remove-row') { button.parentElement.remove(); return }
    if (action === 'book-start') { types = await api('booking-types'); page = 'types'; return typeView() }
    if (action === 'type') { const t = types[Number(button.dataset.index)]; booking = { title: t.title, duration: t.duration_minutes, typeId: t.id, coachId: t.coach_id }; bookingRef = null; bookingNote = ''; slotZone = t.timezone; bookingDate = date < dateKey(Date.now(), slotZone) ? dateKey(Date.now(), slotZone) : date; return loadSlots() }
    if (action === 'move') { booking = { title: current.type_title, duration: current.duration_minutes, moveId: current.id }; slotZone = current.timezone; bookingDate = dateKey(current.starts_at, slotZone); return loadSlots() }
    if (action === 'cancel') { if (!confirm('Annuler définitivement ce rendez-vous ?')) return; const b = await api('cancel', { id: current.id }); message = b.status === 'cancelled' ? 'Rendez-vous annulé.' : 'Annulation en cours de vérification.'; return loadCalendar() }
    if (action === 'slot') { chosen = slots[Number(button.dataset.index)]; bookingRef = crypto.randomUUID(); return slotsView() }
    if (action === 'slots-refresh') return loadSlots()
    if (action === 'review') { page = 'review'; return reviewView() }
    if (action === 'notifications') { await loadNotifications(); page = 'inbox'; return inboxView() }
    if (action === 'read-all') { await api('notifications-read'); await loadNotifications(); return inboxView() }
    if (action === 'enable-native') { await loadNotifications(true); message = 'Préférences de rappel actualisées.'; return profileView() }
  }
  async function submit(form) {
    const values = new FormData(form)
    const v = key => values.get(key)
    const n = key => Number(v(key))
    switch (form.dataset.form) {
      case 'event': {
        const allDay = values.has('all_day')
        const z = v('zone')
        const start = localInstant(v('start') + 'T' + (allDay ? '00:00' : v('start_time')), z)
        const end = localInstant((allDay ? addDays(v('end'), 1) : v('end')) + 'T' + (allDay ? '00:00' : v('end_time')), z)
        const kind = v('kind')
        await api('event-save', { event: { id: current?.id || eventDraftId, title: v('title').trim() || (kind === 'pr' ? 'Tentative de PR · ' + v('pr_movement').trim() : ''), description: v('description'), kind, timezone: z, starts_at: start, ends_at: end, all_day: allDay, recurrence: v('recurrence'), repeat_until: v('repeat_until') || null, visibility: v('visibility'), notify: values.has('notify'), reminder_minutes: v('reminder') === '' ? null : n('reminder'), subject_id: v('subject_id') || null, pr_movement: v('pr_movement') || null, pr_target_kg: v('pr_target_kg') ? n('pr_target_kg') : null, location: v('location') || null, tracking_url: v('tracking_url') || null }, participants: values.getAll('participant'), revision: current?.revision ?? null })
        message = 'Événement enregistré.'; return loadCalendar()
      }
      case 'birth': account.profile = await api('birth', { date: v('birth'), onboarding: false }); message = 'Date de naissance enregistrée.'; return profileView()
      case 'birthday-sharing': account.profile = await api('birthday-sharing', { shared: values.has('shared') }); message = 'Préférence de confidentialité enregistrée.'; return profileView()
      case 'preferences': {
        const p = await api('preferences', { preferences: { enabled: values.has('enabled'), reminder_minutes: n('reminder'), birthday_days: coach ? n('birthday') : PREFERENCES.birthday_days } })
        if (page === 'profile') account.preferences = p
        else settings.preferences = p
        await loadNotifications(values.has('enabled')).catch(() => {})
        message = 'Préférences enregistrées.'; return render()
      }
      case 'availability': {
        const z = v('zone')
        const weekly = [...form.querySelectorAll('.cal-schedule-row')].map(r => ({ day: Number(r.querySelector('[name="day"]').value), start: r.querySelector('[name="start"]').value, end: r.querySelector('[name="end"]').value }))
        const exceptions = [...form.querySelectorAll('.cal-exception-row')].map(r => ({ start: localInstant(r.querySelector('[name="start"]').value, z), end: localInstant(r.querySelector('[name="end"]').value, z) }))
        settings.availability = await api('availability-save', { availability: { timezone: z, weekly, exceptions, minimum_notice_minutes: n('notice'), max_per_day: n('max'), buffer_minutes: n('buffer'), cancellation_notice_minutes: n('cancellation'), allow_cancel: values.has('allow_cancel'), allow_reschedule: values.has('allow_reschedule') } })
        message = 'Disponibilités enregistrées.'; return settingsView()
      }
      case 'type': await api('type-save', { type: { id: form.dataset.id || null, title: v('title'), duration_minutes: n('duration'), enabled: values.has('enabled') } }); message = 'Type enregistré.'; return loadSettings()
      case 'book': {
        bookingNote = v('note') || ''
        bookingRef ||= crypto.randomUUID()
        const b = await api(booking.moveId ? 'move' : 'book', { id: booking.moveId || bookingRef, typeId: booking.typeId, coachId: booking.coachId, start: chosen, note: bookingNote })
        page = 'confirmation'; confirmationView(b); void loadNotifications().catch(() => {}); return
      }
    }
  }
  let acting = false
  async function run(task) {
    if (acting) return
    acting = true
    const container = shell.querySelector('.cal-content')
    try { await task() }
    catch (e) { if (isLive()) { error = e.message; busy = false; setFeedback() } }
    finally { acting = false; if (container?.isConnected) container.querySelectorAll('[data-working]').forEach(b => { b.disabled = false; delete b.dataset.working }) }
  }
  shell.addEventListener('click', e => {
    const button = e.target.closest('[data-cal]')
    if (!button) return
    e.preventDefault()
    void run(() => handleClick(button))
  })
  shell.addEventListener('submit', e => {
    if (!e.target.dataset.form) return
    e.preventDefault()
    if (acting) return
    error = ''; message = ''
    const buttons = e.target.querySelectorAll('button[type="submit"],button:not([type])')
    buttons.forEach(b => { b.disabled = true; b.dataset.working = '1' })
    void run(() => submit(e.target))
  })
  shell.addEventListener('change', e => {
    if (e.target.dataset.filter === 'type') { filter = e.target.value; calendarView() }
    if (e.target.dataset.filter === 'athlete') { athleteFilter = e.target.value; calendarView() }
    if (e.target.dataset.filter === 'source') { sourceFilter = e.target.value; filter = ''; athleteFilter = ''; calendarView() }
    if (e.target.closest('[data-form="event"]')) toggleEventFields()
    if (e.target.matches('[data-booking-date]')) { bookingDate = e.target.value; error = ''; void run(loadSlots) }
  })
  const onFocus = () => {
    if (!isLive() || document.visibilityState === 'hidden') return
    if (oauthWaiting && page === 'settings') void run(async () => { await loadSettings(); if (settings.google === 'connected') oauthWaiting = false })
    else if (page === 'calendar') void run(() => loadCalendar(true))
  }
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onFocus)
  syncTimer = setInterval(() => { if (isLive() && page === 'calendar' && document.visibilityState !== 'hidden' && !acting) void run(async () => { await loadCalendar(true); await loadNotifications() }) }, 180000)
  void run(async () => {
    if (initial === 'profile') await loadProfile()
    else if (initial === 'today-detail') {
      show('Événement', '<p class="cal-muted">Chargement…</p>')
      snapshot = await api('today')
      current = snapshot.items.find(i => eventOccurrenceKey(i) === eventKey)
      if (current) { date = dateKey(current.starts_at, zone); page = 'detail'; detailView() }
      else { message = 'Cet événement n’est plus disponible aujourd’hui.'; await loadCalendar() }
    } else await loadCalendar()
    await loadNotifications().catch(() => {})
    if (page === 'calendar' && isLive()) calendarView()
  })
  return () => { disposed = true; requestId++; clearInterval(syncTimer); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus) }
}
