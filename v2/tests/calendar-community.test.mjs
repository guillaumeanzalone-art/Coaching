import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { createCalendarService } from '../supabase/functions/calendar/service.mjs'
import { dailyAnnouncements, dateKey, instantAt, eventOccurrenceKey } from '../supabase/functions/_shared/calendar-model.mjs'
import { sqlAdapter } from './calendar-sql-adapter.mjs'

const coach = { user_id: '10000000-0000-4000-8000-000000000001', role: 'coach', display_name: 'Coach QA', athlete_slug: 'guillaume' }
const a = { user_id: '10000000-0000-4000-8000-000000000002', role: 'athlete', display_name: 'Athlète A', athlete_slug: 'marvin' }
const b = { user_id: '10000000-0000-4000-8000-000000000003', role: 'athlete', display_name: 'Athlète B', athlete_slug: 'camille' }
const day = '2027-02-28'
const baseEvent = { title: 'Événement QA', description: '', kind: 'training', starts_at: instantAt(day, '10:00'), ends_at: instantAt(day, '11:00'), timezone: 'Europe/Paris', all_day: false, recurrence: 'none', repeat_until: null, visibility: 'all', notify: true, reminder_minutes: 15 }

test('daily feed filters past and pending events, deduplicates occurrences and uses Paris midnight', () => {
  const first = { ...baseEvent, id: 'one', occurrence: baseEvent.starts_at }
  const overnight = { ...baseEvent, id: 'night', starts_at: '2027-02-27T23:15:00Z', ends_at: '2027-02-28T01:00:00Z' }
  const tomorrow = { ...baseEvent, id: 'tomorrow', starts_at: '2027-02-28T23:00:00Z', ends_at: '2027-03-01T00:00:00Z' }
  assert.equal(dateKey('2027-02-27T23:10:00Z'), day)
  assert.deepEqual(dailyAnnouncements([first, first, overnight, tomorrow, { ...first, id: 'pending', booking: true, status: 'pending' }, { ...first, id: 'personal', source: 'google' }], day).map(i => i.id), ['one', 'night'])
  assert.equal(eventOccurrenceKey(first), 'one:' + baseEvent.starts_at)
  assert.deepEqual(dailyAnnouncements([first, tomorrow], '2027-03-01').map(i => i.id), ['tomorrow'])
})

test('community migration, birthday opt-in, PR/competition CRUD, notification preferences and real PostgreSQL RLS', async () => {
  const db = new PGlite()
  let now = Date.parse('2027-02-27T23:30:00Z')
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table public.app_users(user_id uuid primary key, role text, display_name text, athlete_slug text);
      create function public.is_coach() returns boolean language sql stable as $$ select exists(select 1 from public.app_users where user_id=auth.uid() and role='coach') $$;
      grant usage on schema auth to authenticated; grant select on public.app_users to authenticated;`)
    for (const actor of [coach, a, b]) {
      await db.query('insert into auth.users values($1)', [actor.user_id])
      await db.query('insert into public.app_users values($1,$2,$3,$4)', Object.values(actor))
    }
    await db.exec(await readFile(new URL('../supabase/migrations/20261217124052_intelligent_calendar.sql', import.meta.url), 'utf8'))
    await db.query('select public.calendar_set_birth($1,$2,true)', [a.user_id, '2000-02-29'])
    await db.query('select public.calendar_save_event($1,$2::jsonb,$3::uuid[],null)', [coach.user_id, JSON.stringify({ ...baseEvent, title: 'Ancien événement' }), []])
    await db.exec(await readFile(new URL('../supabase/migrations/20261221083544_calendar_community.sql', import.meta.url), 'utf8'))
    const service = createCalendarService({ db: sqlAdapter(db), now: () => now })
    const action = (actor, name, fields = {}) => service.action(actor, { action: name, ...fields })
    const feed = actor => action(actor, 'today')
    assert.equal((await action(a, 'profile')).profile.birth_date, '2000-02-29')
    assert.equal((await action(a, 'profile')).profile.share_birthday, false)
    assert.equal((await action(b, 'profile')).profile, null)
    await action(b, 'birth', { date: null, onboarding: true })
    assert.ok((await action(b, 'profile')).profile.dismissed_at)
    assert.equal((await action(b, 'profile')).profile.birth_date, null)
    await action(b, 'birth', { date: '1997-02-28', onboarding: true })
    await action(b, 'birth', { date: '1999-02-27', onboarding: true })
    assert.equal((await action(b, 'profile')).profile.birth_date, '1997-02-28')
    assert.equal((await feed(coach)).items.filter(i => i.birthday).length, 2)
    assert.equal((await feed(a)).items.filter(i => i.birthday).length, 1)
    assert.equal((await feed(b)).items.filter(i => i.birthday).length, 1)
    await action(a, 'birthday-sharing', { shared: true })
    assert.equal((await action(a, 'profile')).profile.birth_date, '2000-02-29')
    const shared = (await feed(b)).items.find(i => i.subject_id === a.user_id && i.birthday)
    assert.equal(shared.subject_slug, 'marvin')
    assert.equal(shared.occurrence, day)
    assert.ok(!JSON.stringify(shared).includes('2000-02-29'))
    assert.ok(!('birth_date' in shared))
    await assert.rejects(() => action(coach, 'birthday-sharing', { shared: true }))
    await action(a, 'birthday-sharing', { shared: false })
    assert.ok(!(await feed(b)).items.some(i => i.subject_id === a.user_id && i.birthday))
    await action(a, 'birthday-sharing', { shared: true })
    await action(b, 'birth', { date: '1997-03-01', onboarding: false })
    assert.ok(!(await feed(coach)).items.some(i => i.subject_id === b.user_id && i.birthday))

    const save = (event, participants = [], revision = null, actor = coach) => action(actor, 'event-save', { event: { ...baseEvent, ...event }, participants, revision })
    const pr = await save({ id: crypto.randomUUID(), kind: 'pr', title: 'Objectif squat', subject_id: a.user_id, pr_movement: 'Squat', pr_target_kg: 250.5, visibility: 'selected' })
    const competition = await save({ kind: 'competition', title: 'Championnat QA', subject_id: coach.user_id, location: 'Paris', tracking_url: 'https://example.test/live' })
    await save({ title: 'Privé coach', visibility: 'private' })
    await save({ title: 'Collectif QA', kind: 'group' })
    await save({ title: 'Anniversaire manuel QA', kind: 'birthday', subject_id: a.user_id })
    assert.ok((await feed(coach)).items.some(i => i.title === 'Privé coach'))
    const viewA = await feed(a)
    assert.equal(viewA.items.find(i => i.id === pr.id).pr_movement, 'Squat')
    assert.equal(Number(viewA.items.find(i => i.id === pr.id).pr_target_kg), 250.5)
    assert.equal(viewA.items.find(i => i.id === competition.id).subject_name, coach.display_name)
    assert.equal(viewA.items.find(i => i.id === competition.id).tracking_url, 'https://example.test/live')
    assert.equal(viewA.items.filter(i => i.kind === 'birthday' && i.subject_id === a.user_id).length, 1)
    assert.ok(viewA.items.some(i => i.title === 'Ancien événement'))
    assert.ok(viewA.items.some(i => i.title === 'Collectif QA'))
    assert.ok(!viewA.items.some(i => i.title === 'Privé coach'))
    assert.ok(!(await feed(b)).items.some(i => i.id === pr.id))
    assert.deepEqual(viewA.people, [])
    await assert.rejects(() => save({ kind: 'pr', subject_id: a.user_id, pr_movement: 'Squat', pr_target_kg: 0 }))
    await assert.rejects(() => save({ kind: 'competition', tracking_url: 'javascript:alert(1)' }))
    await assert.rejects(() => save({ title: 'Interdit' }, [], null, a), error => error.status === 403)
    await assert.rejects(() => save({ id: pr.id, kind: 'pr', subject_id: a.user_id, pr_movement: 'Squat', pr_target_kg: 250.5, visibility: 'selected' }), error => error.status === 409)
    const updated = await save({ id: pr.id, kind: 'pr', title: pr.title, subject_id: a.user_id, pr_movement: 'Squat', pr_target_kg: 255, visibility: 'all' }, [], pr.revision)
    assert.equal(Number((await feed(b)).items.find(i => i.id === pr.id).pr_target_kg), 255)
    assert.equal((await db.query('select count(*)::int from public.calendar_events where id=$1', [pr.id])).rows[0].count, 1)
    await assert.rejects(() => action(a, 'event-delete', { id: pr.id, revision: updated.revision }), error => error.status === 403)

    await db.exec(`set role authenticated; set request.jwt.claim.sub='${b.user_id}';`)
    assert.deepEqual((await db.query('select user_id from public.calendar_profiles')).rows.map(i => i.user_id), [b.user_id])
    assert.equal((await db.query("select count(*)::int from public.calendar_events where visibility='private'")).rows[0].count, 0)
    await assert.rejects(() => db.query('update public.calendar_profiles set share_birthday=true'), error => error.code === '42501')
    await assert.rejects(() => db.query('update public.calendar_events set title=\'Interdit\''), error => error.code === '42501')
    await db.exec('reset role')
    await action(b, 'preferences', { preferences: { enabled: false, reminder_minutes: 60, birthday_days: 7 } })
    await save({ title: 'Sans notification QA' })
    assert.ok(!(await action(b, 'notifications')).enabled)
    assert.ok(!(await action(b, 'notifications')).notifications.some(n => n.body === 'Sans notification QA'))
    assert.ok((await feed(b)).items.some(i => i.title === 'Sans notification QA'))
    await action(coach, 'event-delete', { id: pr.id, revision: updated.revision })
    assert.ok(!(await feed(a)).items.some(i => i.id === pr.id))
    assert.equal((await db.query('select count(*)::int from (select user_id,dedupe_key from public.calendar_notifications group by 1,2 having count(*)>1) d')).rows[0].count, 0)
    now = Date.parse('2027-02-28T23:01:00Z')
    assert.equal((await feed(a)).day, '2027-03-01')
    assert.ok(!(await feed(a)).items.some(i => i.kind === 'pr' || i.id === competition.id || i.subject_id === a.user_id && i.birthday))
    now = Date.parse('2028-02-29T08:00:00Z')
    assert.equal((await feed(b)).items.find(i => i.subject_id === a.user_id && i.birthday).occurrence, '2028-02-29')
  } finally { await db.close() }
})
