// Local browser fixture, never imported by the production application.
import '../src/style.css'
import { mountCalendar, maybeBirthOnboarding } from '../src/calendar.js'
import { dateKey, instantAt, DEFAULT_ZONE, DEFAULT_AVAILABILITY, PREFERENCES } from '../supabase/functions/_shared/calendar-model.mjs'

const today = dateKey()
const user = { id: 'test-athlete' }
const actor = { role: new URLSearchParams(location.search).get('role') || 'athlete' }
const coach = actor.role === 'coach'
const root = document.querySelector('#app')
const people = [{ id: 'test-athlete', name: 'Athlète Démo' }]
let items = [{ id: 'event-demo', title: 'Séance technique', description: 'Travail de la posture', starts_at: instantAt(today, '10:00'), ends_at: instantAt(today, '11:00'), occurrence: today, kind: 'training', visibility: 'all', all_day: false, recurrence: 'none', participant_ids: [], timezone: DEFAULT_ZONE, notify: true, revision: 1 }]
let account = JSON.parse(localStorage.getItem('calendar-fixture-profile') || 'null')
let config = { availability: { ...DEFAULT_AVAILABILITY, weekly: [{ day: 1, start: '09:00', end: '17:00' }] }, google: 'connected', googleConfigured: true, preferences: PREFERENCES, types: [{ id: 'type-demo', title: 'Bilan de coaching', duration_minutes: 30, enabled: true }] }
const api = async (action, data = {}) => {
  switch (action) {
    case 'overview': return { items, people: coach ? people : [] }
    case 'google-agenda': {
      if (!coach) throw new Error('Agenda privé')
      return { status: 'connected', items: [{ id: 'google:demo', title: 'Créneau personnel Démo', source: 'google', kind: 'google', starts_at: instantAt(today, '12:00'), ends_at: instantAt(today, '13:30'), all_day: false, location: 'Lieu de test' }, { id: 'google:demo2', title: 'Rendez-vous Google Démo', source: 'google', kind: 'google', starts_at: instantAt(today, '15:00'), ends_at: instantAt(today, '16:00'), all_day: false }] }
    }
    case 'profile': return { profile: account, preferences: PREFERENCES }
    case 'birth': account = { birth_date: data.date, dismissed_at: data.date ? null : new Date().toISOString() }; localStorage.setItem('calendar-fixture-profile', JSON.stringify(account)); return account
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
    case 'event-save': { const i = { ...data.event, id: data.event.id || 'new-event', revision: (data.revision || 0) + 1, occurrence: data.event.starts_at, participant_ids: data.participants }; items = items.filter(e => e.id !== i.id).concat(i); return i }
    case 'event-delete': items = items.filter(e => e.id !== data.id); return { ok: true }
    case 'settings': return config
    case 'availability-save': config = { ...config, availability: data.availability }; return data.availability
    case 'type-save': config.types.push(data.type); return data.type
    case 'preferences': return data.preferences
    default: throw new Error('Action fixture inattendue : ' + action)
  }
}
const mount = () => mountCalendar(root, { user, member: actor, onBack: () => { root.innerHTML = '<button id="open">Calendrier</button>'; root.querySelector('#open').onclick = mount }, api })
if (new URLSearchParams(location.search).has('onboarding')) {
  root.innerHTML = '<p>Accueil de test</p>'
  await maybeBirthOnboarding(root, user.id, () => root.isConnected, api)
} else mount()
