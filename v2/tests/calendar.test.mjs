import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { DEFAULT_AVAILABILITY, instantAt, dateKey, expandEvent, birthdayOccurrences, availableSlots, rangeFor } from '../supabase/functions/_shared/calendar-model.mjs'
import { googleClient, googleEvent, seal, unseal, randomToken } from '../supabase/functions/_shared/calendar-google.mjs'
import { createCalendarService } from '../supabase/functions/calendar/service.mjs'
import { sqlAdapter } from './calendar-sql-adapter.mjs'

test('calendar view dates, leap birthday and recurring wall times across DST', () => {
  assert.deepEqual(rangeFor('2027-01-15', 'month'), ['2026-12-28', '2027-02-08'])
  assert.equal(instantAt('2027-03-28', '02:30', 'Europe/Paris'), null)
  assert.equal(instantAt('2027-10-31', '02:30', 'Europe/Paris'), '2027-10-31T00:30:00.000Z')
  const p = { user_id: 'p', birth_date: '2000-02-29', name: 'Test' }
  const b = birthdayOccurrences(p, '2027-02-01', '2028-03-01')
  assert.deepEqual(b.map(x => dateKey(x.starts_at)), ['2027-02-28', '2028-02-29'])
  assert.ok(b.every(x => !('birth_date' in x)))
  const recurring = { starts_at: '2027-03-21T08:00:00Z', ends_at: '2027-03-21T09:00:00Z', timezone: 'Europe/Paris', recurrence: 'weekly' }
  assert.deepEqual(expandEvent(recurring, '2027-03-21', '2027-04-05').map(x => x.starts_at), ['2027-03-21T08:00:00.000Z', '2027-03-28T07:00:00.000Z', '2027-04-04T07:00:00.000Z'])
  const allDay = { ...recurring, recurrence: 'none', all_day: true, starts_at: instantAt('2027-03-21', '00:00'), ends_at: instantAt('2027-03-22', '00:00') }
  const [visible] = expandEvent(allDay, '2027-03-21', '2027-03-22', 'America/New_York')
  assert.equal(dateKey(visible.starts_at, 'America/New_York'), '2027-03-21')
  assert.equal(dateKey(visible.ends_at, 'America/New_York'), '2027-03-22')
})

test('slots respect Google busy, buffers, exceptions, pending reservations, day cap and notice', () => {
  const settings = { ...DEFAULT_AVAILABILITY, weekly: [{ day: 1, start: '09:00', end: '12:00' }], exceptions: [{ start: '2027-01-04T10:00:00Z', end: '2027-01-04T10:30:00Z' }], minimum_notice_minutes: 0, buffer_minutes: 10 }
  const now = Date.parse('2027-01-03T10:00:00Z')
  const busy = [{ start: '2027-01-04T08:30:00Z', end: '2027-01-04T09:00:00Z' }]
  const bookings = [{ id: 'b', status: 'pending', starts_at: '2027-01-04T09:15:00Z', ends_at: '2027-01-04T09:45:00Z' }]
  const request = { date: '2027-01-04', settings, duration: 30, busy, bookings, now }
  // 11:45 local is too late for a 30-minute appointment; every other
  // window overlaps a reservation, Google event, exception or its buffer.
  assert.deepEqual(availableSlots(request), [])
  assert.deepEqual(availableSlots({ ...request, settings: { ...settings, exceptions: [], buffer_minutes: 0 } }), ['2027-01-04T08:00:00.000Z', '2027-01-04T09:45:00.000Z', '2027-01-04T10:00:00.000Z', '2027-01-04T10:15:00.000Z', '2027-01-04T10:30:00.000Z'])
  assert.deepEqual(availableSlots({ ...request, settings: { ...settings, max_per_day: 1 } }), [])
})

test('Google OAuth scope, encryption, free/busy privacy, stable event identity and expiry response', async () => {
  const secret = randomToken()
  assert.equal(await unseal(await seal('refresh-value', secret), secret), 'refresh-value')
  await assert.rejects(() => unseal('bad.value', secret))
  const calls = []
  const google = googleClient({ clientId: 'id', clientSecret: 'secret', redirectUri: 'https://example.test/callback' }, async (url, init) => {
    calls.push({ url, init })
    if (url.includes('/token')) return Response.json({ error: 'invalid_grant' }, { status: 400 })
    if (url.endsWith('freeBusy')) return Response.json({ calendars: { primary: { busy: [{ start: 'a', end: 'b' }], ignoredPrivateName: 'secret' } } })
    if (url.includes('/events?')) return new URL(url).searchParams.has('pageToken')
      ? Response.json({ items: [{ id: 'later' }] })
      : Response.json({ items: [{ id: 'first' }], nextPageToken: 'next' })
    if (init.method === 'POST') return Response.json(JSON.parse(init.body))
    return new Response(null, { status: 404 })
  })
  const authorization = new URL(await google.authorizationUrl('state', 'verifier'))
  assert.equal(authorization.searchParams.get('access_type'), 'offline')
  assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256')
  assert.ok(authorization.searchParams.get('scope').includes('calendar.events.owned'))
  assert.deepEqual(await google.freeBusy('access', 'primary', 'a', 'b'), [{ start: 'a', end: 'b' }])
  assert.deepEqual(await google.listEvents('access', 'primary', '2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z', 'Europe/Paris'), [{id:'first'}, {id:'later'}])
  assert.ok(calls.filter(c=>c.url.includes('/events?')).every(c=>new URL(c.url).searchParams.get('singleEvents')==='true'))
  const b = { id: 'internal-id', type_title: 'Suivi', duration_minutes: 30, timezone: 'Europe/Paris', starts_at: '2027-01-04T08:00:00Z', ends_at: '2027-01-04T08:30:00Z', google_event_id: 'uniqueid' }
  const e = googleEvent(b, 'Athlète fictif')
  assert.equal(e.summary, 'GA Coaching — Suivi — Athlète fictif')
  assert.equal(e.extendedProperties.private.gaBookingId, b.id)
  assert.deepEqual(await google.insert('access', 'primary', e), e)
  assert.equal(await google.getEvent('access', 'primary', 'id'), null)
  await google.remove('access', 'primary', 'id')
  await assert.rejects(() => google.refresh('expired'), error => error.code === 'invalid_grant')
  assert.ok(calls.every(c => !c.url.includes('refresh-value')))
})

test('actual PostgreSQL migration: preserving birthdays, RLS visibility, role restrictions and concurrent slot claims', async () => {
  const db = new PGlite()
  const coach = '00000000-0000-4000-8000-000000000001'
  const a = '00000000-0000-4000-8000-000000000002'
  const b = '00000000-0000-4000-8000-000000000003'
  const type = '00000000-0000-4000-8000-000000000004'
  const id1 = '00000000-0000-4000-8000-000000000005'
  const id2 = '00000000-0000-4000-8000-000000000006'
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table public.app_users(user_id uuid primary key, role text, display_name text, athlete_slug text);
      create function public.is_coach() returns boolean language sql stable as $$ select exists(select 1 from public.app_users where user_id=auth.uid() and role='coach') $$;
      grant usage on schema auth to authenticated; grant select on public.app_users to authenticated;
      insert into auth.users values ('${coach}'),('${a}'),('${b}');
      insert into public.app_users(user_id,role) values ('${coach}','coach'),('${a}','athlete'),('${b}','athlete');`)
    const sql = await readFile(new URL('../supabase/migrations/20261217124052_intelligent_calendar.sql', import.meta.url), 'utf8')
    await db.exec(sql)
    await db.query('select public.calendar_set_birth($1,$2,true)', [a, '2000-02-29'])
    await db.query('select public.calendar_set_birth($1,$2,true)', [a, '2001-01-01'])
    assert.equal((await db.query('select birth_date::text from public.calendar_profiles')).rows[0].birth_date, '2000-02-29')
    await db.query('select public.calendar_set_birth($1,$2,false)', [a, '2001-01-01'])
    await db.query('select public.calendar_set_birth($1,null,true)', [b])
    assert.equal((await db.query('select birth_date::text from public.calendar_profiles where user_id=$1', [a])).rows[0].birth_date, '2001-01-01')
    const event = { title: 'Private', description: '', starts_at: '2024-01-01T10:00:00Z', ends_at: '2024-01-01T11:00:00Z', timezone: 'Europe/Paris', all_day: false, kind: 'training', visibility: 'private', recurrence: 'none', repeat_until: null, notify: true, reminder_minutes: null }
    const saveEvent = (actor, e, users) => db.query('select public.calendar_save_event($1,$2::jsonb,$3::uuid[],null)', [actor, JSON.stringify(e), users])
    await saveEvent(coach, event, [])
    await saveEvent(coach, { ...event, title: 'Selected', visibility: 'selected' }, [a])
    await saveEvent(coach, { ...event, title: 'All', visibility: 'all' }, [])
    await assert.rejects(() => saveEvent(a, event, []), error => error.code === '42501')
    await db.exec(`set role authenticated; set request.jwt.claim.sub='${a}';`)
    assert.deepEqual((await db.query('select title from public.calendar_events order by title')).rows.map(r => r.title), ['All', 'Selected'])
    assert.equal((await db.query('select * from public.calendar_profiles')).rows.length, 1)
    await assert.rejects(() => db.query('select * from public.calendar_google_links'), err => err.code === '42501')
    await db.exec(`set request.jwt.claim.sub='${b}';`)
    assert.deepEqual((await db.query('select title from public.calendar_events')).rows.map(r => r.title), ['All'])
    await db.exec('reset role')
    await db.exec(await readFile(new URL('../supabase/migrations/20261221083544_calendar_community.sql', import.meta.url), 'utf8'))
    const next = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
    const start = instantAt(next, '10:00', 'Europe/Paris')
    const weekly = Array.from({ length: 7 }, (_, i) => ({ day: i + 1, start: '09:00', end: '17:00' }))
    await db.query('insert into public.calendar_availability(coach_id,weekly,minimum_notice_minutes) values($1,$2::jsonb,0)', [coach, JSON.stringify(weekly)])
    await db.query("insert into public.calendar_google_links(coach_id,calendar_id,encrypted_refresh) values($1,'fake','encrypted')", [coach])
    await db.query("insert into public.calendar_appointment_types(id,coach_id,title,duration_minutes) values($1,$2,'Bilan',30)", [type, coach])
    const claim = (actor, id) => db.query("select public.calendar_claim_booking($1,$2,$3,$4,$5,'book','') as result", [actor, id, coach, type, start])
    const results = await Promise.allSettled([claim(a, id1), claim(b, id2)])
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
    assert.equal(results.find(r => r.status === 'rejected').reason.code, '23P01')
    const booked = results.find(r => r.status === 'fulfilled').value.rows[0].result
    assert.equal(booked.acquired, true)
    const retry = await claim(booked.booking.athlete_id, booked.booking.id)
    assert.equal(retry.rows[0].result.acquired, false)
    assert.equal((await db.query('select count(*)::int from public.calendar_bookings')).rows[0].count, 1)
    await db.query("update public.calendar_bookings set status='confirmed',revision=2 where id=$1", [booked.booking.id])
    await db.query("update public.calendar_bookings set last_checked_at=now() where id=$1", [booked.booking.id])
    assert.equal((await db.query("select count(*)::int from public.calendar_notifications where dedupe_key like 'booking:%'")).rows[0].count, 2)

    // End-to-end service with the real local database and a controllable Google
    // API double. No athlete or real Google calendar is contacted.
    const secret = randomToken()
    await db.query("update public.calendar_google_links set encrypted_refresh=$1 where coach_id=$2", [await seal('refresh', secret), coach])
    const external = new Map()
    const personalBusy = []
    let expire = false
    let inserts = 0
    const google = {
      refresh: async () => { if (expire) throw Object.assign(new Error('expired'), { code: 'invalid_grant' }); return { access_token: 'test' } },
      listEvents: async () => [...external.values(), { id: 'personal', summary: 'Privé Google', start: { dateTime: instantAt(newDay,'11:00') }, end: { dateTime: instantAt(newDay,'12:00') }, location: 'Lieu privé', attendees: [{ email: 'private@example.test' }] }, { id: 'all-day', summary: 'Congé', start: {date:newDay}, end:{date:new Date(Date.parse(newDay)+86400000).toISOString().slice(0,10)} }, { id: 'deleted', status:'cancelled' }],
      freeBusy: async () => [...personalBusy, ...[...external.values()].map(e => ({ start: e.start.dateTime, end: e.end.dateTime }))],
      insert: async (_token, _calendar, event) => { inserts++; const e = { ...event, etag: 'v1' }; external.set(event.id, e); return e },
      getEvent: async (_token, _calendar, id) => external.get(id) || null,
      move: async (_token, _calendar, id, fields) => { const e = { ...external.get(id), ...fields, etag: 'v2' }; external.set(id, e); return e },
      remove: async (_token, _calendar, id) => { external.delete(id) }
    }
    const service = createCalendarService({ db: sqlAdapter(db), google, secret })
    const athlete = { user_id: a, role: 'athlete' }
    const coachActor = { user_id: coach, role: 'coach' }
    const athleteCalendar = await service.action(athlete, { action: 'overview', from: '2024-01-01', to: '2024-01-03', timezone: 'Europe/Paris' })
    assert.ok(athleteCalendar.items.some(i => i.title === 'Selected'))
    assert.ok(!athleteCalendar.items.some(i => i.title === 'Private'))
    const birthdays = await service.action(coachActor, { action: 'birthdays', timezone: 'Europe/Paris' })
    assert.equal(birthdays.length, 1)
    assert.ok(!('birth_date' in birthdays[0]))
    const newDay = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
    const bookingId = crypto.randomUUID()
    const book = { action: 'book', id: bookingId, coachId: coach, typeId: type, start: instantAt(newDay, '10:00'), note: 'Test' }
    const bookedResult = await service.action(athlete, book)
    assert.equal(bookedResult.status, 'confirmed')
    assert.equal(inserts, 1)
    assert.ok(!('google_event_id' in bookedResult))
    const agendaRequest = { action:'google-agenda',from:newDay,to:new Date(Date.parse(newDay)+86400000).toISOString().slice(0,10),timezone:'Europe/Paris' }
    const privateAgenda = await service.action(coachActor, agendaRequest)
    assert.equal(privateAgenda.status, 'connected')
    assert.deepEqual(privateAgenda.items.map(i=>i.id), ['google:personal','google:all-day'])
    assert.equal(privateAgenda.items[1].all_day, true)
    assert.ok(!('attendees' in privateAgenda.items[0]))
    await assert.rejects(() => service.action(athlete, agendaRequest), /réservée/)
    assert.equal((await service.action(athlete, book)).status, 'confirmed')
    assert.equal(inserts, 1)
    personalBusy.push({ start: instantAt(newDay, '11:00'), end: instantAt(newDay, '12:00') })
    const slotResult = await service.action(athlete, { action: 'slots', typeId: type, date: newDay })
    assert.ok(!slotResult.slots.includes(instantAt(newDay, '11:00')))
    await assert.rejects(() => service.action(athlete, { ...book, id: crypto.randomUUID(), start: instantAt(newDay, '11:00') }), /occupé/)
    const moved = await service.action(athlete, { action: 'move', id: bookingId, start: instantAt(newDay, '13:00') })
    assert.equal(moved.starts_at, instantAt(newDay, '13:00'))
    const googleId = bookingId.replaceAll('-', '')
    const remote = external.get(googleId)
    external.set(googleId, { ...remote, start: { dateTime: instantAt(newDay, '14:00') }, end: { dateTime: instantAt(newDay, '14:30') }, etag: 'v3' })
    await service.action(coachActor, { action: 'sync' })
    const synced = (await db.query('select starts_at from public.calendar_bookings where id=$1', [bookingId])).rows[0]
    assert.equal(new Date(synced.starts_at).toISOString(), instantAt(newDay, '14:00'))
    const cancelled = await service.action(athlete, { action: 'cancel', id: bookingId })
    assert.equal(cancelled.status, 'cancelled')
    assert.equal(external.has(googleId), false)
    // A provider timeout after creating an event is recovered using the same
    // provider ID. A failure before creation never confirms or duplicates it.
    const insert = google.insert
    google.insert = async (...args) => { await insert(...args); throw Object.assign(new Error('timeout after write'), { status: 503 }) }
    const ambiguousId = crypto.randomUUID()
    const recovered = await service.action(athlete, { ...book, id: ambiguousId, start: instantAt(newDay, '15:00') })
    assert.equal(recovered.status, 'confirmed')
    external.delete(ambiguousId.replaceAll('-', ''))
    await service.action(coachActor, { action: 'sync' })
    assert.equal((await db.query('select status from public.calendar_bookings where id=$1', [ambiguousId])).rows[0].status, 'cancelled')
    google.insert = async () => { throw Object.assign(new Error('timeout before write'), { status: 503 }) }
    const pendingId = crypto.randomUUID()
    const pendingRequest = { ...book, id: pendingId, start: instantAt(newDay, '16:00') }
    assert.equal((await service.action(athlete, pendingRequest)).status, 'pending')
    assert.equal((await service.action(athlete, pendingRequest)).status, 'pending')
    await db.query("update public.calendar_bookings set updated_at=now()-interval '3 minutes' where id=$1", [pendingId])
    await service.action(coachActor, { action: 'sync' })
    assert.equal((await db.query('select status from public.calendar_bookings where id=$1', [pendingId])).rows[0].status, 'failed')
    expire = true
    await assert.rejects(() => service.action(athlete, { action: 'slots', typeId: type, date: newDay }), /reconnectez/)
    assert.equal((await db.query('select status from public.calendar_google_links where coach_id=$1', [coach])).rows[0].status, 'expired')
  } finally { await db.close() }
})
