// Local browser fixture, never imported by the production application.
import '../src/style.css'
import '../src/athlete-sprites-motion.css'
import { mountCalendar, maybeBirthOnboarding } from '../src/calendar.js'
import { mountHomeToday } from '../src/calendar-community.js'
import { dateKey, instantAt, dailyAnnouncements, addDays, DEFAULT_ZONE, DEFAULT_AVAILABILITY, PREFERENCES } from '../supabase/functions/_shared/calendar-model.mjs'

const today = dateKey()
const params = new URLSearchParams(location.search)
const actor = { role: params.get('role') || 'athlete', display_name: 'Coach Démo' }
const coach = actor.role === 'coach'
const user = { id: coach ? 'coach-demo' : 'test-athlete' }
const root = document.querySelector('#app')
const people = [{ id: 'test-athlete', name: 'Athlète Démo' }]
let items = [{ id: 'event-demo', title: 'Séance technique', description: 'Travail de la posture', starts_at: instantAt(today, '10:00'), ends_at: instantAt(today, '11:00'), occurrence: today, kind: 'training', visibility: 'all', all_day: false, recurrence: 'none', participant_ids: [], timezone: DEFAULT_ZONE, notify: true, revision: 1 }]
if (params.has('community')) {
  const base = { ...items[0], subject_name: 'Athlète Démo', subject_slug: 'marvin', subject_id: 'test-athlete' }
  items = [
    { ...base, id: 'birthday', birthday: true, title: 'Anniversaire · Athlète Démo', kind: 'birthday', all_day: true, starts_at: instantAt(today, '00:00'), ends_at: instantAt(addDays(today, 1), '00:00') },
    { ...base, id: 'competition', kind: 'competition', title: 'Championnat Démo', location: 'Paris', tracking_url: 'https://example.test/live' },
    { ...base, id: 'pr', kind: 'pr', title: 'Objectif de charge', pr_movement: 'Squat', pr_target_kg: 250 },
    { ...items[0], id: 'group', title: 'Entraînement collectif Démo', kind: 'group' },
    { ...items[0], id: 'rdv', title: 'Point de suivi Démo', kind: 'meeting' },
    { ...items[0], id: 'hidden', title: 'Événement privé Démo', visibility: 'private' }
  ]
}
let account = JSON.parse(localStorage.getItem('calendar-fixture-profile') || 'null')
let config = { availability: { ...DEFAULT_AVAILABILITY, weekly: [{ day: 1, start: '09:00', end: '17:00' }] }, google: 'connected', googleConfigured: true, preferences: PREFERENCES, types: [{ id: 'type-demo', title: 'Bilan de coaching', duration_minutes: 30, enabled: true }] }
const api = async (action, data = {}) => {
  switch (action) {
    case 'overview': return { items, people: coach ? people : [] }
    case 'today': return { day: dateKey(), items: dailyAnnouncements(items.filter(i => coach || i.visibility !== 'private'), dateKey()), people: coach ? people : [] }
    case 'google-agenda': {
      if (!coach) throw new Error('Agenda privé')
      return { status: 'connected', items: [{ id: 'google:demo', title: 'Créneau personnel Démo', source: 'google', kind: 'google', starts_at: instantAt(today, '12:00'), ends_at: instantAt(today, '13:30'), all_day: false, location: 'Lieu de test' }, { id: 'google:demo2', title: 'Rendez-vous Google Démo', source: 'google', kind: 'google', starts_at: instantAt(today, '15:00'), ends_at: instantAt(today, '16:00'), all_day: false }] }
    }
    case 'profile': return { profile: account, preferences: PREFERENCES }
    case 'birth': account = { ...account, birth_date: data.onboarding && account?.birth_date ? account.birth_date : data.date, dismissed_at: data.date ? null : new Date().toISOString() }; localStorage.setItem('calendar-fixture-profile', JSON.stringify(account)); return account
    case 'birthday-sharing': account = { ...account, share_birthday: data.shared }; localStorage.setItem('calendar-fixture-profile', JSON.stringify(account)); return account
    case 'notifications': return { reminders: [], notifications: [] }
    case 'notifications-read': case 'sync': return { ok: true }
    case 'booking-types': return [{ id: 'type-demo', coach_id: 'coach-demo', coach: 'Coach Démo', title: 'Bilan de coaching', duration_minutes: 30, timezone: DEFAULT_ZONE }]
    case 'slots': return { slots: [instantAt(data.date, '14:00'), instantAt(data.date, '15:00')], timezone: DEFAULT_ZONE, duration: 30 }
    case 'birthdays': return []
    case 'upcoming': return items.filter(i => i.booking)
    case 'book': {
      const b = { id: data.id, title: 'Bilan de coaching', type_title: 'Bilan de coaching', starts_at: data.start, ends_at: new Date(Date.parse(data.start) + 1800000).toISOString(), status: 'confirmed', duration_minutes: 30, timezone: DEFAULT_ZONE, booking: true, kind: 'meeting', participant_ids: [user.id] }
      items.push(b)
      return b
    }
    case 'event-save': { const i = { ...data.event, id: data.event.id || 'new-event', revision: (data.revision || 0) + 1, occurrence: data.event.starts_at, participant_ids: data.participants, subject_name: people.find(p => p.id === data.event.subject_id)?.name }; items = items.filter(e => e.id !== i.id).concat(i); return i }
    case 'event-delete': items = items.filter(e => e.id !== data.id); return { ok: true }
    case 'settings': return config
    case 'availability-save': config = { ...config, availability: data.availability }; return data.availability
    case 'type-save': config.types.push(data.type); return data.type
    case 'preferences': return data.preferences
    default: throw new Error('Action fixture inattendue : ' + action)
  }
}
let dispose = () => {}
const mount = () => { dispose(); dispose = mountCalendar(root, { user, member: actor, onBack: () => { dispose(); root.innerHTML = '<button id="open">Calendrier</button>'; root.querySelector('#open').onclick = mount }, api }) }
function home() {
  dispose()
  document.body.dataset.appBackdrop = 'brigade'
  root.innerHTML = `<main class="app-shell home-christmas home-game-menu"><header class="home-profile-bar"><div class="home-profile"><strong>Athlète Démo</strong></div></header><div class="home-profile-summary"><div data-home-today aria-live="polite" hidden></div></div><section class="cards"><button id="open" class="card home-card--illustrated" type="button"><img class="home-calendar-icon" src="/calendar-pixel/calendar.png" alt=""><div><strong>CALENDRIER ET RDV</strong><span>Emploi du temps · Rendez-vous</span></div></button></section></main>`
  dispose = mountHomeToday(root.querySelector('[data-home-today]'), { api, onDetail: eventKey => {
    dispose()
    dispose = mountCalendar(root, { user, member: actor, initial: 'today-detail', eventKey, onBack: home, api })
  } })
  root.querySelector('#open').onclick = () => { dispose(); dispose = mountCalendar(root, { user, member: actor, onBack: home, api }) }
}
if (params.has('onboarding')) {
  root.innerHTML = '<p>Accueil de test</p>'
  await maybeBirthOnboarding(root, user.id, () => root.isConnected, api)
} else if (params.has('community')) {
  window.calendarFixtureRemoveAll = () => { items = [] }
  home()
} else mount()
