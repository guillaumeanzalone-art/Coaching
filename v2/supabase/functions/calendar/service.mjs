import { ACTIVE_BOOKINGS, DEFAULT_AVAILABILITY, DEFAULT_ZONE, EVENT_KINDS, PREFERENCES, addDays, availableSlots, birthdayOccurrences, dailyAnnouncements, dateKey, daysBetween, expandEvent, instantAt, overlaps, validDate, validZone } from '../_shared/calendar-model.mjs'
import { googleEvent, hashToken, randomToken, seal, unseal } from '../_shared/calendar-google.mjs'

export class CalendarError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}
const fail = (message, status) => { throw new CalendarError(message, status) }
const check = (condition, message = 'Données invalides') => { if (!condition) fail(message) }
const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
const time = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const timestamp = v => typeof v === 'string' && /T.*(Z|[+-]\d\d:\d\d)$/i.test(v) && Number.isFinite(Date.parse(v))
const iso = v => new Date(v).toISOString()
const sameTime = (a, b) => Date.parse(a) === Date.parse(b)
const name = u => u?.display_name || u?.athlete_slug || 'Athlète'
const publicBooking = b => ({ id: b.id, coach_id: b.coach_id, athlete_id: b.athlete_id, type_id: b.type_id, type_title: b.type_title, duration_minutes: Math.round((Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60000), starts_at: b.starts_at, ends_at: b.ends_at, timezone: b.timezone, status: b.status, note: b.note, revision: b.revision, last_error: b.last_error })
const bookingLabel = (b, u) => b.type_title + ' · ' + name(u)

export function createCalendarService({ db, google, secret, now = () => Date.now() }) {
  async function data(query) {
    const result = await query
    if (result.error) {
      if (['23P01', '23505', '40001'].includes(result.error.code)) fail('Le créneau ou les données ont changé. Actualisez puis réessayez.', 409)
      if (result.error.code === '42501') fail('Action non autorisée', 403)
      if (result.error.code === 'P0001') fail(result.error.message)
      throw new CalendarError('Le calendrier est momentanément indisponible', 503)
    }
    return result.data
  }
  const table = name => db.from(name)
  const one = (tableName, field, value, columns = '*') => data(table(tableName).select(columns).eq(field, value).maybeSingle())
  const coachOnly = actor => { if (actor.role !== 'coach') fail('Action réservée au coach', 403) }
  const roster = () => data(table('app_users').select('user_id,display_name,athlete_slug,role').eq('role', 'athlete'))
  const preferences = async id => ({ ...PREFERENCES, ...(await one('calendar_preferences', 'user_id', id) || {}) })
  const availability = async id => ({ ...DEFAULT_AVAILABILITY, ...(await one('calendar_availability', 'coach_id', id) || {}) })
  const profile = id => one('calendar_profiles', 'user_id', id)
  const link = id => one('calendar_google_links', 'coach_id', id)
  async function birthdaysBetween(actor, people, from, to, zone, community = true) {
    const coach = actor.role === 'coach'
    const eligible = coach || community ? people : [actor]
    if (!eligible.length) return []
    const profiles = await data(table('calendar_profiles').select('user_id,birth_date,share_birthday').in('user_id', eligible.map(u => u.user_id)).not('birth_date', 'is', null))
    return profiles.filter(p => coach || p.user_id === actor.user_id || (community && p.share_birthday === true)).flatMap(p => {
      const person = eligible.find(u => u.user_id === p.user_id)
      return birthdayOccurrences({ ...p, name: name(person), slug: person?.athlete_slug }, from, to, zone)
    })
  }
  async function bookingItems(rows, actor, people) {
    const schedules = new Map()
    const result = []
    for (const b of rows) {
      if (!schedules.has(b.coach_id)) schedules.set(b.coach_id, await availability(b.coach_id))
      const settings = schedules.get(b.coach_id)
      const isCoach = actor.role === 'coach'
      const inTime = Date.parse(b.starts_at) >= now() + settings.cancellation_notice_minutes * 60000
      result.push({ ...publicBooking(b), title: isCoach ? bookingLabel(b, people.find(u => u.user_id === b.athlete_id)) : b.type_title, kind: 'meeting', booking: true, participant_ids: [b.athlete_id], occurrence: b.starts_at, can_cancel: b.status === 'confirmed' && (isCoach || (inTime && settings.allow_cancel)), can_move: b.status === 'confirmed' && (isCoach || (inTime && settings.allow_reschedule)) })
    }
    return result
  }
  async function access(coachId, expectedCalendar) {
    if (!google || !secret) fail('La connexion Google doit être configurée par le coach.', 503)
    const connection = await link(coachId)
    if (connection?.status !== 'connected' || (expectedCalendar && connection.calendar_id !== expectedCalendar)) fail('Le coach doit reconnecter son agenda Google.', 503)
    try {
      const token = await google.refresh(await unseal(connection.encrypted_refresh, secret))
      if (token.refresh_token) await data(table('calendar_google_links').update({ encrypted_refresh: await seal(token.refresh_token, secret) }).eq('coach_id', coachId).eq('encrypted_refresh', connection.encrypted_refresh))
      return { token: token.access_token, calendar: connection.calendar_id, settings: await availability(coachId) }
    } catch (error) {
      if (error.code === 'invalid_grant' || error.status === 401) await data(table('calendar_google_links').update({ status: 'expired', updated_at: iso(now()) }).eq('coach_id', coachId).eq('encrypted_refresh', connection.encrypted_refresh))
      fail('Agenda Google indisponible. Réessayez ou reconnectez le compte.', 503)
    }
  }
  async function inbox(userId, key, title, body) {
    if (!(await preferences(userId)).enabled) return
    await data(table('calendar_notifications').upsert({ user_id: userId, dedupe_key: key, title, body }, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }))
  }
  async function manualBusy(coachId, from, to, zone) {
    const events = await data(table('calendar_events').select('*').eq('coach_id', coachId)
      .lt('starts_at', instantAt(addDays(to, 2), '00:00', zone)))
    return events.flatMap(e => expandEvent(e, from, to, zone).map(i => ({ start: i.starts_at, end: i.ends_at })))
  }
  async function overview(actor, from, to, zone, communityBirthdays = true) {
    check(validDate(from) && validDate(to) && to > from && daysBetween(from, to) <= 93 && validZone(zone), 'Période invalide')
    const isCoach = actor.role === 'coach'
    const people = isCoach || communityBirthdays ? await roster() : [actor]
    const identities = new Map([...people, actor].map(u => [u.user_id, u]))
    let eventQuery = table('calendar_events').select('*').lt('starts_at', instantAt(addDays(to, 2), '00:00', zone))
    eventQuery = isCoach ? eventQuery.eq('coach_id', actor.user_id) : eventQuery.in('visibility', ['selected', 'all'])
    const events = await data(eventQuery)
    const ids = events.map(e => e.id)
    let participants = []
    if (ids.length) {
      let q = table('calendar_participants').select('event_id,user_id').in('event_id', ids)
      if (!isCoach) q = q.eq('user_id', actor.user_id)
      participants = await data(q)
    }
    const items = []
    for (const event of events) {
      const participant_ids = participants.filter(p => p.event_id === event.id).map(p => p.user_id)
      if (!isCoach && event.visibility === 'selected' && !participant_ids.includes(actor.user_id)) continue
      const subject = identities.get(event.subject_id) || (event.subject_id === event.coach_id ? await one('app_users', 'user_id', event.coach_id, 'user_id,display_name,athlete_slug') : null)
      items.push(...expandEvent({ ...event, participant_ids, subject_name: subject ? name(subject) : null, subject_slug: subject?.athlete_slug || null, source_start: event.starts_at, source_end: event.ends_at }, from, to, zone))
    }
    items.push(...await birthdaysBetween(actor, people, from, to, zone, communityBirthdays))
    const bookings = await data(table('calendar_bookings').select('*').eq(isCoach ? 'coach_id' : 'athlete_id', actor.user_id)
      .in('status', ACTIVE_BOOKINGS).lt('starts_at', instantAt(to, '00:00', zone)).gt('ends_at', instantAt(from, '00:00', zone)))
    items.push(...await bookingItems(bookings, actor, people))
    return { items: items.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)), people: isCoach ? people.map(u => ({ id: u.user_id, name: name(u) })) : [] }
  }
  async function today(actor) {
    const day = dateKey(now(), DEFAULT_ZONE)
    const snapshot = await overview(actor, day, addDays(day, 1), DEFAULT_ZONE)
    return { day, ...snapshot, items: dailyAnnouncements(snapshot.items, day) }
  }
  async function googleAgenda(actor, from, to, zone) {
    coachOnly(actor)
    check(validDate(from) && validDate(to) && to > from && daysBetween(from, to) <= 93 && validZone(zone), 'Période invalide')
    if (!google || !secret) return { status: 'unconfigured', items: [] }
    const connection = await link(actor.user_id)
    if (connection?.status !== 'connected') return { status: connection?.status || 'disconnected', items: [] }
    try {
      const g = await access(actor.user_id, connection.calendar_id)
      const [events, bookings] = await Promise.all([
        google.listEvents(g.token, g.calendar, instantAt(from, '00:00', zone), instantAt(to, '00:00', zone), zone),
        data(table('calendar_bookings').select('id,google_event_id').eq('coach_id', actor.user_id).in('status', ACTIVE_BOOKINGS))
      ])
      const known = new Set(bookings.map(b => b.google_event_id))
      const bookingIds = new Set(bookings.map(b => b.id))
      const items = []
      for (const e of events) {
        if (!e.id || e.status === 'cancelled' || known.has(e.id) || bookingIds.has(e.extendedProperties?.private?.gaBookingId)) continue
        const allDay = validDate(e.start?.date) && validDate(e.end?.date)
        const start = allDay ? instantAt(e.start.date, '00:00', zone) : e.start?.dateTime
        const end = allDay ? instantAt(e.end.date, '00:00', zone) : e.end?.dateTime
        if (!timestamp(start) || !timestamp(end) || Date.parse(end) <= Date.parse(start)) continue
        if (!overlaps(start, end, instantAt(from, '00:00', zone), instantAt(to, '00:00', zone))) continue
        items.push({
          id: 'google:' + e.id, title: (typeof e.summary === 'string' && e.summary.trim().slice(0, 300)) || 'Événement Google',
          starts_at: iso(start), ends_at: iso(end), all_day: allDay, timezone: zone,
          kind: 'google', source: 'google', location: typeof e.location === 'string' ? e.location.slice(0, 500) : '',
          transparent: e.transparency === 'transparent'
        })
      }
      return { status: 'connected', items, refreshed_at: iso(now()) }
    } catch (e) {
      const latest = await link(actor.user_id)
      return { status: latest?.status === 'expired' ? 'expired' : 'unavailable', items: [] }
    }
  }
  async function upcoming(actor, zone, birthdays) {
    check(validZone(zone))
    const from = dateKey(now(), zone)
    if (birthdays) {
      const items = await birthdaysBetween(actor, await roster(), from, addDays(from, 366), zone)
      return items.filter((item, index) => items.findIndex(other => other.id === item.id) === index).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
    }
    const rows = await data(table('calendar_bookings').select('*').eq(actor.role === 'coach' ? 'coach_id' : 'athlete_id', actor.user_id)
      .in('status', ACTIVE_BOOKINGS).gte('ends_at', iso(now())).order('starts_at').limit(200))
    const people = actor.role === 'coach' ? await roster() : []
    return bookingItems(rows, actor, people)
  }
  async function saveEvent(actor, body) {
    coachOnly(actor)
    const e = body.event
    check(e && typeof e.title === 'string' && e.title.trim().length > 0 && e.title.length <= 150 && typeof e.description === 'string' && e.description.length <= 4000)
    check(timestamp(e.starts_at) && timestamp(e.ends_at) && Date.parse(e.ends_at) > Date.parse(e.starts_at) && Date.parse(e.ends_at) - Date.parse(e.starts_at) <= 366 * 86400000 && validZone(e.timezone))
    check(Object.hasOwn(EVENT_KINDS, e.kind) && ['private', 'selected', 'all'].includes(e.visibility) && ['none', 'daily', 'weekly', 'monthly', 'yearly'].includes(e.recurrence))
    check(typeof e.all_day === 'boolean' && typeof e.notify === 'boolean' && (e.reminder_minutes == null || integer(e.reminder_minutes, 0, 10080)) && (e.repeat_until == null || (validDate(e.repeat_until) && e.repeat_until >= dateKey(e.starts_at, e.timezone))))
    const users = body.participants || []
    check(Array.isArray(users) && users.every(uuid) && (e.visibility !== 'selected' || users.length > 0 || (uuid(e.subject_id) && e.subject_id !== actor.user_id)), 'Sélectionnez les athlètes concernés.')
    check(((e.id == null || uuid(e.id)) && body.revision == null) || (uuid(e.id) && integer(body.revision, 1, 2147483647)))
    const subject = e.subject_id || null
    check(subject === null || uuid(subject), 'Athlète invalide.')
    if (e.kind === 'pr') {
      check(subject && !e.all_day && typeof e.pr_movement === 'string' && e.pr_movement.trim().length > 0 && e.pr_movement.length <= 100 && typeof e.pr_target_kg === 'number' && Number.isFinite(e.pr_target_kg) && e.pr_target_kg > 0 && e.pr_target_kg <= 2000, 'Indiquez un athlète, un mouvement, une charge cible et une heure.')
    }
    check(e.location == null || (typeof e.location === 'string' && e.location.length <= 500), 'Lieu invalide.')
    if (e.tracking_url) {
      let url
      try { url = new URL(e.tracking_url) } catch { fail('Lien de suivi invalide.') }
      check(typeof e.tracking_url === 'string' && e.tracking_url.length <= 2048 && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password, 'Lien de suivi invalide.')
    }
    const event = { ...e }
    // Older clients omit the new fields; the SQL RPC retains them on a
    // same-kind edit. New clients send explicit nulls when clearing a field.
    if (Object.hasOwn(e, 'subject_id')) event.subject_id = ['pr', 'competition', 'birthday'].includes(e.kind) ? subject : null
    if (e.kind === 'pr') { event.pr_movement = e.pr_movement.trim(); event.pr_target_kg = e.pr_target_kg }
    if (Object.hasOwn(e, 'location')) event.location = e.kind === 'competition' ? e.location?.trim() || null : null
    if (Object.hasOwn(e, 'tracking_url')) event.tracking_url = e.kind === 'competition' ? e.tracking_url || null : null
    const participants = [...new Set([...users, ...(e.visibility === 'selected' && subject && subject !== actor.user_id ? [subject] : [])])]
    const saved = await data(db.rpc('calendar_save_event', { p_actor: actor.user_id, p_event: event, p_users: participants, p_revision: body.revision ?? null }))
    return saved
  }
  async function deleteEvent(actor, body) {
    coachOnly(actor)
    check(uuid(body.id) && integer(body.revision, 1, 2147483647))
    const event = await one('calendar_events', 'id', body.id)
    if (event?.coach_id !== actor.user_id) fail('Événement inaccessible', 403)
    const deleted = await data(table('calendar_events').delete().eq('id', event.id).eq('coach_id', actor.user_id).eq('revision', body.revision).select('id'))
    if (!deleted.length) fail('Événement modifié. Actualisez.', 409)
    return { ok: true }
  }
  async function settings(actor) {
    coachOnly(actor)
    const connection = await link(actor.user_id)
    return { availability: await availability(actor.user_id), types: await data(table('calendar_appointment_types').select('*').eq('coach_id', actor.user_id).order('title')), google: connection?.status || 'disconnected', googleConfigured: Boolean(google && secret), preferences: await preferences(actor.user_id) }
  }
  async function saveAvailability(actor, a) {
    coachOnly(actor)
    check(a && validZone(a.timezone) && Array.isArray(a.weekly) && a.weekly.length <= 28 && a.weekly.every(w => integer(w.day, 1, 7) && time(w.start) && time(w.end) && w.start < w.end))
    check(Array.isArray(a.exceptions) && a.exceptions.length <= 365 && a.exceptions.every(e => timestamp(e.start) && timestamp(e.end) && Date.parse(e.start) < Date.parse(e.end)))
    check(integer(a.minimum_notice_minutes, 0, 43200) && integer(a.max_per_day, 1, 50) && integer(a.buffer_minutes, 0, 120) && integer(a.cancellation_notice_minutes, 0, 43200) && typeof a.allow_cancel === 'boolean' && typeof a.allow_reschedule === 'boolean')
    const safe = Object.fromEntries(Object.keys(DEFAULT_AVAILABILITY).map(key => [key, a[key]]))
    return data(table('calendar_availability').upsert({ ...safe, coach_id: actor.user_id }).select().single())
  }
  async function saveType(actor, t) {
    coachOnly(actor)
    check(t && typeof t.title === 'string' && t.title.trim().length > 0 && t.title.length <= 120 && integer(t.duration_minutes, 5, 480) && typeof t.enabled === 'boolean')
    const fields = { title: t.title.trim(), duration_minutes: t.duration_minutes, enabled: t.enabled }
    if (t.id) {
      check(uuid(t.id))
      return data(table('calendar_appointment_types').update(fields).eq('id', t.id).eq('coach_id', actor.user_id).select().single())
    }
    return data(table('calendar_appointment_types').insert({ ...fields, coach_id: actor.user_id }).select().single())
  }
  async function bookingTypes(actor) {
    const links = await data(table('calendar_google_links').select('coach_id').eq('status', 'connected'))
    const ids = actor.role === 'coach' ? links.filter(l => l.coach_id === actor.user_id).map(l => l.coach_id) : links.map(l => l.coach_id)
    if (!ids.length) return []
    const [types, coaches, schedules] = await Promise.all([
      data(table('calendar_appointment_types').select('*').in('coach_id', ids).eq('enabled', true)),
      data(table('app_users').select('user_id,display_name,role').in('user_id', ids).eq('role', 'coach')),
      data(table('calendar_availability').select('coach_id,timezone,weekly').in('coach_id', ids))
    ])
    return types.filter(t => coaches.some(u => u.user_id === t.coach_id) && schedules.some(s => s.coach_id === t.coach_id && s.weekly.length)).map(t => ({ ...t, coach: name(coaches.find(u => u.user_id === t.coach_id)), timezone: schedules.find(s => s.coach_id === t.coach_id).timezone }))
  }
  async function ownedBooking(actor, id) {
    check(uuid(id))
    const b = await one('calendar_bookings', 'id', id)
    if (!b || ![b.athlete_id, b.coach_id].includes(actor.user_id)) fail('Rendez-vous inaccessible', 403)
    return b
  }
  async function slots(actor, body) {
    check(validDate(body.date))
    let type
    let moving
    if (body.id) {
      moving = await ownedBooking(actor, body.id)
      check(moving.status === 'confirmed', 'Rendez-vous en cours de synchronisation')
      type = { coach_id: moving.coach_id, duration_minutes: moving.duration_minutes }
    } else {
      check(uuid(body.typeId) && actor.role === 'athlete')
      type = await one('calendar_appointment_types', 'id', body.typeId)
      check(type?.enabled, 'Type indisponible')
    }
    const g = await access(type.coach_id, moving?.google_calendar_id)
    if (moving && actor.role === 'athlete' && (!g.settings.allow_reschedule || Date.parse(moving.starts_at) < now() + g.settings.cancellation_notice_minutes * 60000)) fail('Les conditions de déplacement ne le permettent pas.')
    const day = dateKey(now(), g.settings.timezone)
    check(body.date >= day && body.date <= addDays(day, 90), 'Date hors période de réservation')
    const start = instantAt(addDays(body.date, -1), '00:00', g.settings.timezone)
    const end = instantAt(addDays(body.date, 2), '00:00', g.settings.timezone)
    const [busy, bookings, manual] = await Promise.all([
      google.freeBusy(g.token, g.calendar, start, end),
      data(table('calendar_bookings').select('id,starts_at,ends_at,proposed_start,proposed_end,status').eq('coach_id', type.coach_id).in('status', ACTIVE_BOOKINGS)),
      manualBusy(type.coach_id, addDays(body.date, -1), addDays(body.date, 2), g.settings.timezone)
    ])
    return { slots: availableSlots({ date: body.date, settings: g.settings, duration: type.duration_minutes, busy: [...busy, ...manual], bookings, now: now(), excludeId: moving?.id }), timezone: g.settings.timezone, duration: type.duration_minutes }
  }
  async function transition(b, fields) {
    const rows = await data(table('calendar_bookings').update({ ...fields, revision: b.revision + 1, updated_at: iso(now()) }).eq('id', b.id).eq('status', b.status).eq('revision', b.revision).select())
    const saved = rows[0] || await one('calendar_bookings', 'id', b.id)
    return saved
  }
  async function reconcileEvent(b, event, context) {
    if (!event || event.status === 'cancelled') {
      return transition(b, { status: b.status === 'pending' ? 'failed' : 'cancelled', proposed_start: null, proposed_end: null, last_error: b.status === 'pending' ? 'Création non confirmée par Google' : null })
    }
    const start = event.start?.dateTime || (event.start?.date && instantAt(event.start.date, '00:00', context.settings.timezone))
    const end = event.end?.dateTime || (event.end?.date && instantAt(event.end.date, '00:00', context.settings.timezone))
    if (event.extendedProperties?.private?.gaBookingId !== b.id || !timestamp(start) || !timestamp(end) || Date.parse(end) <= Date.parse(start)) fail('Événement Google non reconnu', 409)
    const changed = !sameTime(b.starts_at, start) || !sameTime(b.ends_at, end)
    if (b.status === 'confirmed' && !changed && b.google_etag === event.etag) return b
    const duration = (Date.parse(end) - Date.parse(start)) / 60000
    const nextZone = validZone(event.start?.timeZone) ? event.start.timeZone : b.timezone
    return transition(b, { status: 'confirmed', starts_at: iso(start), ends_at: iso(end), timezone: nextZone, ...(integer(duration, 5, 480) ? { duration_minutes: duration } : {}), google_etag: event.etag, proposed_start: null, proposed_end: null, last_error: null })
  }
  async function mutation(actor, body, operation) {
    check(uuid(body.id))
    let existing
    let coachId
    let typeId
    if (operation === 'book') {
      check(actor.role === 'athlete' && uuid(body.typeId) && uuid(body.coachId) && timestamp(body.start) && typeof (body.note ?? '') === 'string' && (body.note ?? '').length <= 2000)
      coachId = body.coachId
      typeId = body.typeId
    } else {
      existing = await ownedBooking(actor, body.id)
      coachId = existing.coach_id
      typeId = existing.type_id
      if (operation === 'move') check(timestamp(body.start))
      if (operation === 'cancel' && existing.status === 'cancelled') return publicBooking(existing)
    }
    const g = await access(coachId, existing?.google_calendar_id)
    const { booking: b, acquired } = await data(db.rpc('calendar_claim_booking', { p_actor: actor.user_id, p_id: body.id, p_coach: coachId, p_type: typeId, p_start: operation === 'cancel' ? null : body.start, p_operation: operation, p_note: body.note || '' }))
    if (!acquired) {
      if (b.status === 'failed') fail(b.last_error || 'Réservation échouée', 409)
      return publicBooking(b)
    }
    let attempted = false
    try {
      if (operation === 'cancel') {
        attempted = true
        await google.remove(g.token, g.calendar, b.google_event_id, b.google_etag)
        return publicBooking(await transition(b, { status: 'cancelled', last_error: null }))
      }
      const start = operation === 'move' ? b.proposed_start : b.starts_at
      const end = operation === 'move' ? b.proposed_end : b.ends_at
      const padding = g.settings.buffer_minutes * 60000
      const localDay = dateKey(start, g.settings.timezone)
      const [busy, manual] = await Promise.all([
        google.freeBusy(g.token, g.calendar, iso(Date.parse(start) - padding), iso(Date.parse(end) + padding)),
        manualBusy(coachId, addDays(localDay, -1), addDays(localDay, 2), g.settings.timezone)
      ])
      if ([...busy, ...manual].some(r => overlaps(start, end, r.start, r.end, padding))) fail('Ce créneau est désormais occupé dans le calendrier.', 409)
      let event
      if (operation === 'book') {
        const athlete = await one('app_users', 'user_id', b.athlete_id, 'display_name,athlete_slug')
        attempted = true
        event = await google.insert(g.token, g.calendar, googleEvent(b, name(athlete)))
      } else {
        const athlete = await one('app_users', 'user_id', b.athlete_id, 'display_name,athlete_slug')
        const fields = googleEvent({ ...b, starts_at: start, ends_at: end }, name(athlete))
        attempted = true
        event = await google.move(g.token, g.calendar, b.google_event_id, { start: fields.start, end: fields.end, description: fields.description }, b.google_etag)
      }
      return publicBooking(await reconcileEvent(b, event, g))
    } catch (error) {
      // A network failure after a write is ambiguous. Retain the SQL hold until
      // reconciliation queries the deterministic Google event ID.
      if (attempted) {
        let resolved = null
        try {
          const remote = await google.getEvent(g.token, g.calendar, b.google_event_id)
          if (remote || operation === 'cancel') {
            resolved = await reconcileEvent(b, remote, g)
          }
        } catch { /* Leave ambiguous writes held for maintenance. */ }
        if (resolved) {
          if (operation === 'cancel' && resolved.status !== 'cancelled') fail('Annulation non confirmée, actualisez.', 409)
          if (operation === 'move' && !sameTime(resolved.starts_at, b.proposed_start)) fail('Déplacement non confirmé, actualisez.', 409)
          return publicBooking(resolved)
        }
        if (!error.status || error.status >= 500 || [409, 412, 429].includes(error.status)) return publicBooking(b)
      }
      await transition(b, { status: operation === 'book' ? 'failed' : 'confirmed', proposed_start: null, proposed_end: null, last_error: error instanceof CalendarError ? error.message : 'Google Agenda a refusé la synchronisation' })
      if (error instanceof CalendarError) throw error
      fail('Google Agenda a refusé la synchronisation. Réessayez.', 503)
    }
  }
  async function syncBookings(actor = null) {
    let query = table('calendar_bookings').select('*').in('status', ACTIVE_BOOKINGS)
      .or('ends_at.gte.' + iso(now() - 7 * 86400000) + ',status.neq.confirmed').order('last_checked_at', { ascending: true, nullsFirst: true }).limit(100)
    if (actor) query = query.eq(actor.role === 'coach' ? 'coach_id' : 'athlete_id', actor.user_id)
    const rows = await data(query)
    const contexts = new Map()
    for (const b of rows) {
      if (b.status !== 'confirmed' && Date.parse(b.updated_at) > now() - 120000) continue
      try {
        if (!contexts.has(b.coach_id)) contexts.set(b.coach_id, await access(b.coach_id, b.google_calendar_id))
        const g = contexts.get(b.coach_id)
        if (b.google_calendar_id !== g.calendar) continue
        const event = await google.getEvent(g.token, g.calendar, b.google_event_id)
        const saved = await reconcileEvent(b, event, g)
        await data(table('calendar_bookings').update({ last_checked_at: iso(now()) }).eq('id', saved.id).eq('revision', saved.revision))
      } catch { /* Expired consent or transient failure: retain bookings. */ }
    }
  }
  async function startOAuth(actor) {
    coachOnly(actor)
    if (!google || !secret) fail('OAuth Google non configuré sur le serveur.', 503)
    const state = randomToken()
    const verifier = randomToken()
    await data(table('calendar_oauth_states').insert({ state_hash: await hashToken(state), coach_id: actor.user_id, encrypted_verifier: await seal(verifier, secret), expires_at: iso(now() + 600000) }))
    return { url: await google.authorizationUrl(state, verifier) }
  }
  async function oauthCallback(state, code) {
    check(google && secret && typeof state === 'string' && typeof code === 'string' && state.length <= 128 && code.length <= 2048, 'Autorisation Google invalide')
    const rows = await data(table('calendar_oauth_states').delete().eq('state_hash', await hashToken(state)).gt('expires_at', iso(now())).select())
    const record = rows[0]
    check(record, 'Autorisation expirée ou déjà utilisée')
    const actor = await one('app_users', 'user_id', record.coach_id)
    coachOnly(actor || {})
    const tokens = await google.exchange(code, await unseal(record.encrypted_verifier, secret))
    check(tokens.refresh_token, 'Google n’a pas accordé l’accès hors connexion')
    const calendar = await google.primary(tokens.access_token)
    check(calendar.id && validZone(calendar.timeZone), 'Agenda Google invalide')
    const active = await data(table('calendar_bookings').select('id').eq('coach_id', actor.user_id).neq('google_calendar_id', calendar.id).in('status', ACTIVE_BOOKINGS).gte('ends_at', iso(now())).limit(1))
    if (active.length) fail('Reconnectez l’agenda d’origine pour conserver les rendez-vous existants.', 409)
    await data(table('calendar_google_links').upsert({ coach_id: actor.user_id, calendar_id: calendar.id, encrypted_refresh: await seal(tokens.refresh_token, secret), status: 'connected', updated_at: iso(now()) }))
    await data(table('calendar_availability').upsert({ coach_id: actor.user_id, timezone: calendar.timeZone }, { onConflict: 'coach_id', ignoreDuplicates: true }))
  }
  async function reminderList(actor) {
    const p = await preferences(actor.user_id)
    if (!p.enabled) return []
    const zone = actor.role === 'coach' ? (await availability(actor.user_id)).timezone : DEFAULT_ZONE
    const today = dateKey(now(), zone)
    const { items } = await overview(actor, addDays(today, -2), addDays(today, 62), zone, false)
    const reminders = []
    for (const item of items) {
      if (item.birthday) {
        if (actor.role !== 'coach') continue
        const day = dateKey(item.starts_at, zone)
        const offsets = p.birthday_days ? [0, p.birthday_days] : [0]
        for (const offset of offsets) reminders.push({ key: item.id + ':' + day + ':' + offset, title: item.title, body: offset ? 'Dans ' + offset + ' jour(s)' : 'Aujourd’hui', at: instantAt(addDays(day, -offset), '09:00', zone) })
      } else if (item.booking ? item.status === 'confirmed' : item.notify && item.reminder_minutes != null) {
        const before = item.booking ? p.reminder_minutes : item.reminder_minutes
        reminders.push({ key: 'reminder:' + item.id + ':' + item.starts_at + ':' + before, title: item.title, body: 'Rappel calendrier', at: iso(Date.parse(item.starts_at) - before * 60000) })
      }
    }
    for (const reminder of reminders.filter(r => Date.parse(r.at) <= now() && Date.parse(r.at) > now() - 2 * 86400000)) await inbox(actor.user_id, reminder.key, reminder.title, reminder.body)
    return reminders.filter(r => Date.parse(r.at) > now()).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(0, 60)
  }
  async function maintenance() {
    await syncBookings()
    await data(table('calendar_oauth_states').delete().lt('expires_at', iso(now())))
    const users = await data(table('app_users').select('user_id,role,display_name,athlete_slug').in('role', ['coach', 'athlete']))
    for (const user of users) await reminderList(user)
    return { ok: true }
  }
  async function action(actor, body) {
    switch (body.action) {
      case 'profile': return { profile: await profile(actor.user_id), preferences: await preferences(actor.user_id) }
      case 'birth': {
        check(actor.role === 'athlete' && (body.date == null || (validDate(body.date) && body.date >= '1900-01-01' && body.date <= dateKey(now()))))
        return data(db.rpc('calendar_set_birth', { p_actor: actor.user_id, p_date: body.date ?? null, p_onboarding: Boolean(body.onboarding) }))
      }
      case 'birthday-sharing':
        check(actor.role === 'athlete' && typeof body.shared === 'boolean', 'Préférence invalide.')
        return data(table('calendar_profiles').upsert({ user_id: actor.user_id, share_birthday: body.shared, updated_at: iso(now()) }).select().single())
      case 'today': return today(actor)
      case 'overview': return overview(actor, body.from, body.to, body.timezone || DEFAULT_ZONE)
      case 'google-agenda': return googleAgenda(actor, body.from, body.to, body.timezone || DEFAULT_ZONE)
      case 'birthdays': return upcoming(actor, body.timezone || DEFAULT_ZONE, true)
      case 'upcoming': return upcoming(actor, body.timezone || DEFAULT_ZONE, false)
      case 'event-save': return saveEvent(actor, body)
      case 'event-delete': return deleteEvent(actor, body)
      case 'settings': return settings(actor)
      case 'availability-save': return saveAvailability(actor, body.availability)
      case 'type-save': return saveType(actor, body.type)
      case 'booking-types': return bookingTypes(actor)
      case 'slots': return slots(actor, body)
      case 'book': case 'move': case 'cancel': return mutation(actor, body, body.action)
      case 'sync': await syncBookings(actor); return { ok: true }
      case 'google-start': return startOAuth(actor)
      case 'google-disconnect': {
        coachOnly(actor)
        const connected = await link(actor.user_id)
        await data(table('calendar_google_links').update({ status: 'disconnected', encrypted_refresh: '', updated_at: iso(now()) }).eq('coach_id', actor.user_id))
        if (google && secret && connected?.encrypted_refresh) {
          try { await google.revoke(await unseal(connected.encrypted_refresh, secret)) } catch { /* Local access has already been removed. */ }
        }
        return { ok: true }
      }
      case 'preferences': {
        const p = body.preferences
        check(p && typeof p.enabled === 'boolean' && integer(p.reminder_minutes, 0, 10080) && integer(p.birthday_days, 0, 30))
        return data(table('calendar_preferences').upsert({ user_id: actor.user_id, enabled: p.enabled, reminder_minutes: p.reminder_minutes, birthday_days: p.birthday_days }).select().single())
      }
      case 'notifications': return { enabled: (await preferences(actor.user_id)).enabled, reminders: await reminderList(actor), notifications: await data(table('calendar_notifications').select('id,title,body,created_at,seen_at,dedupe_key').eq('user_id', actor.user_id).order('created_at', { ascending: false }).limit(100)) }
      case 'notifications-read':
        await data(table('calendar_notifications').update({ seen_at: iso(now()) }).eq('user_id', actor.user_id).is('seen_at', null))
        return { ok: true }
      default: fail('Action inconnue', 404)
    }
  }
  return { action, oauthCallback, maintenance }
}
