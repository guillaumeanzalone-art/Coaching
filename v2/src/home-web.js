import { supabase } from './supabase.js'
import { createSbdLeaderboardState, loadSbdLeaderboard } from './sbd-leaderboard.js'

const BASE_MOVEMENTS = { sq: 'Squat', bn: 'Bench', dl: 'Deadlift' }
const SBD_LIFTS = new Map([['sq', 'squat'], ['bn', 'bench'], ['dl', 'deadlift']])
const PAGE_SIZE = 12
const kg = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const relative = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' })

function esc(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function normalized(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function activeWebSessions(sessions, now, activeMinutes) {
  return sessions.filter(row => {
    const last = Date.parse(row.last_at)
    return last <= now && now - last < activeMinutes * 60_000
  })
}

export function webElapsed(timestamp, now) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(timestamp)) / 60_000))
  if (!Number.isFinite(minutes)) return 'Durée indisponible'
  if (minutes < 1) return 'Depuis moins d’une minute'
  if (minutes < 60) return `Depuis ${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return `Depuis ${hours} h${remainder ? ` ${String(remainder).padStart(2, '0')}` : ''}`
}

function relativeDate(timestamp, now) {
  const minutes = Math.floor(Math.max(0, now - Date.parse(timestamp)) / 60_000)
  if (minutes < 1) return 'À l’instant'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour')
  return relative.format(-Math.floor(minutes / 1440), 'day')
}

export function mountHomeWeb(root, athletes, { activeMinutes = 15 } = {}) {
  if (!root) return () => {}
  const threshold = Math.max(1, Math.min(60, Math.trunc(Number(activeMinutes) || 15)))
  const controller = new AbortController()
  const { signal } = controller
  const bySlug = new Map(athletes.flatMap(athlete =>
    [athlete.cloudSlug, athlete.slug, athlete.id]
      .filter(Boolean).map(slug => [String(slug).toLowerCase(), athlete])
  ))
  let tab = 'training'
  let reps = 1
  let movement = ''
  let limit = PAGE_SIZE
  let activeKey = ''
  let movementOptions = ''
  let clockOffset = 0
  let request = 0
  let data
  const ranking = createSbdLeaderboardState()
  let rankingUpdatedAt = -Infinity

  root.innerHTML = `
    <h2 id="home-web-title">La Toile</h2>
    <div class="home-web__tabs" role="tablist" aria-labelledby="home-web-title">
      <button id="home-web-training-tab" role="tab" type="button" aria-controls="home-web-training" aria-selected="true" data-web-tab="training">En pleine séance <b data-web-training-count>—</b></button>
      <button id="home-web-records-tab" role="tab" type="button" aria-controls="home-web-records" aria-selected="false" tabindex="-1" data-web-tab="records">Tableau de chasse <b data-web-record-count>—</b></button>
    </div>
    <p class="home-web__status" role="status">Chargement de la toile…</p>
    <section id="home-web-training" role="tabpanel" aria-labelledby="home-web-training-tab"></section>
    <section id="home-web-records" role="tabpanel" aria-labelledby="home-web-records-tab" hidden>
      <fieldset class="home-web__formats">
        <legend>Répétitions</legend>
        ${Array.from({ length: 9 }, (_, i) => `<button type="button" data-web-reps="${i + 1}" aria-pressed="${i === 0}">×${i + 1}</button>`).join('')}
      </fieldset>
      <label class="home-web__filter">Mouvement <select data-web-movement><option value="">Tous</option></select></label>
      <div data-web-records></div>
    </section>
  `
  const status = root.querySelector('.home-web__status')
  const training = root.querySelector('#home-web-training')
  const records = root.querySelector('[data-web-records]')
  const trainingCount = root.querySelector('[data-web-training-count]')
  const recordCount = root.querySelector('[data-web-record-count]')
  const moveSelect = root.querySelector('[data-web-movement]')

  function profile(row) {
    const athlete = bySlug.get(row.athlete_slug)
    const name = athlete?.name || row.display_name || row.athlete_slug
    const avatar = athlete?.profileImage
      ? `<img class="home-web__avatar" src="${esc(athlete.profileImage)}" alt="" loading="lazy">`
      : `<span class="home-web__avatar" aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</span>`
    return { name: esc(name), avatar }
  }

  function rankChange(row) {
    if (!ranking.loaded || ranking.error) return ''
    const movementCode = normalized(row.movement_key || row.exercise_code)
    const lift = SBD_LIFTS.get(movementCode.slice(0, 2)) ||
      (movementCode.startsWith('squat') ? 'squat' :
        movementCode.startsWith('bench') ? 'bench' :
          movementCode.startsWith('deadlift') ? 'deadlift' : '')
    if (!lift) return ''
    // The snapshot is already filtered by the selected rep format in some
    // deployments; use that selected format when the RPC omits its reps field.
    const repsValue = Number(row.reps) || reps
    const aliases = new Set([row.athlete_slug, row.athlete_id, row.slug]
      .filter(Boolean).map(normalized))
    const rosterAthlete = bySlug.get(normalized(row.athlete_slug))
    if (rosterAthlete) [rosterAthlete.cloudSlug, rosterAthlete.slug, rosterAthlete.id]
      .filter(Boolean).forEach(value => aliases.add(normalized(value)))
    const allPeers = ranking.rows.filter(item =>
      item.lift === lift && Number(item.reps) === repsValue && item.has_pr && Number(item.load_kg) > 0
    )
    const athlete = allPeers.find(item => aliases.has(normalized(item.athlete_slug)))
    const next = Number(row.new_load_kg)
    if (!(next > 0)) return ''
    const old = Number(row.previous_load_kg)
    const hasGl = Boolean(athlete && athlete.gl_points !== null && Number.isFinite(Number(athlete.gl_points)))
    const peers = hasGl
      ? allPeers.filter(item => item.gl_points !== null && Number.isFinite(Number(item.gl_points)))
      : allPeers
    const ownScore = hasGl
      ? Number(athlete.gl_points) * next / Number(athlete.load_kg)
      : next
    const oldScore = hasGl && old > 0
      ? Number(athlete.gl_points) * old / Number(athlete.load_kg)
      : old
    const scoreOf = item => hasGl ? Number(item.gl_points) : Number(item.load_kg)
    const rank = 1 + peers.filter(item =>
      !aliases.has(normalized(item.athlete_slug)) && scoreOf(item) > ownScore
    ).length
    const passed = old > 0
      ? peers.filter(item => !aliases.has(normalized(item.athlete_slug)) &&
          scoreOf(item) >= oldScore && scoreOf(item) < ownScore)
        .sort((a, b) => scoreOf(a) - scoreOf(b)).map(item => item.athlete_name)
      : []
    const label = hasGl ? 'Rang GL après ce PR' : 'Rang par charge après ce PR'
    const suffix = passed.length ? ` · dépasse ${passed.map(esc).join(', ')}` : ''
    const unavailable = !peers.length ? ' · classement comparable indisponible' : ''
    return `<span class="home-web__rank">${label} : <strong>#${rank}</strong>${suffix}${unavailable}</span>`
  }

  async function refreshRanking() {
    if (tab !== 'records' || ranking.busy || Date.now() - rankingUpdatedAt < 60_000 || !athletes.length) return
    rankingUpdatedAt = Date.now()
    await loadSbdLeaderboard({ state: ranking, athletes, force: true })
    if (!signal.aborted && tab === 'records' && data) updateRecords()
  }

  function sessionCard(row, now) {
    const { name, avatar } = profile(row)
    return `<article class="home-web__athlete">
      <div class="home-web__hanging">${avatar}</div>
      <div class="home-web__parchment">
        <strong>${name}</strong>
        <span>Semaine ${Number(row.week_index) + 1} · Jour ${Number(row.day_index) + 1}</span>
        <span data-web-since="${esc(row.first_at)}">${webElapsed(row.first_at, now)}</span>
      </div>
    </article>`
  }

  function updateSessions() {
    if (!data) return
    const now = Date.now() + clockOffset
    const active = activeWebSessions(data.sessions, now, threshold)
    const key = JSON.stringify(active.map(row =>
      [row.athlete_slug, row.display_name, row.week_index, row.day_index, row.first_at]
    ))
    if (activeKey !== key) {
      activeKey = key
      const expanded = training.querySelector('details')?.open
      const cards = active.slice(0, 3).map(row => sessionCard(row, now)).join('')
      const extra = active.slice(3).map(row => sessionCard(row, now)).join('')
      trainingCount.textContent = active.length
      training.innerHTML = cards
        ? `<div class="home-web__athletes">${cards}</div>${extra ? `<details ${expanded ? 'open' : ''}><summary aria-label="${active.length - 3} athlètes supplémentaires">+${active.length - 3}</summary><div class="home-web__athletes">${extra}</div></details>` : ''}`
        : '<p class="home-web__empty home-web__empty--web">La toile est calme… pour l’instant.</p>'
    }
    training.querySelectorAll('[data-web-since]').forEach(node => {
      const label = webElapsed(node.dataset.webSince, now)
      if (node.textContent !== label) node.textContent = label
    })
  }

  function updateRecords() {
    const options = new Map(Object.entries(BASE_MOVEMENTS))
    for (const row of data.movements) {
      if (!options.has(row.code)) options.set(row.code, row.label || row.code)
    }
    const optionsHtml = '<option value="">Tous</option>' +
      [...options].map(([code, label]) => `<option value="${esc(code)}">${esc(label)}</option>`).join('')
    if (optionsHtml !== movementOptions) {
      movementOptions = optionsHtml
      moveSelect.innerHTML = optionsHtml
      moveSelect.value = movement
    }
    recordCount.textContent = data.record_count
    const now = Date.now() + clockOffset
    const rows = data.records.map(row => {
      const { name, avatar } = profile(row)
      const previous = Number(row.previous_load_kg)
      const next = Number(row.new_load_kg)
      const move = options.get(row.movement_key) || row.exercise_name || row.movement_key
      return `<li>${avatar}<div class="home-web__record-person"><strong>${name}</strong>
        <span>${esc(move)}</span><time datetime="${esc(row.achieved_at)}">${relativeDate(row.achieved_at, now)}</time></div>
        <div class="home-web__loads"><strong>${kg.format(next)} kg</strong>
        ${previous > 0
          ? `<s>${kg.format(previous)} kg</s>${next > previous ? `<b>+${kg.format(next - previous)} kg</b>` : ''}`
          : '<span>Premier PR enregistré</span>'}</div>${rankChange(row)}</li>`
    }).join('')
    records.innerHTML = rows
      ? `<ul class="home-web__records">${rows}</ul>${recordsNote()}${data.record_count > limit && limit < 100 ? '<button class="home-web__more" type="button" data-web-more>Voir plus de PR</button>' : ''}`
      : '<p class="home-web__empty">Aucun PR pour ces filtres.</p>'
  }

  function recordsNote() {
    return ranking.loaded && !ranking.error && data.records.some(row => SBD_LIFTS.has(row.movement_key))
      ? '<p class="home-web__rank-note">Rangs recalculés avec le classement GL actuel.</p>' : ''
  }

  async function refresh({ filtering = false } = {}) {
    const revision = ++request
    if (filtering) {
      recordCount.textContent = '—'
      records.innerHTML = '<p class="home-web__empty" role="status">Chargement des PR…</p>'
    }
    try {
      const { data: snapshot, error } = await supabase.rpc('home_web_snapshot_v1', {
        p_active_minutes: threshold,
        p_reps: reps,
        p_movement: movement || null,
        p_limit: limit,
      }).abortSignal(signal)
      if (signal.aborted || revision !== request) return
      if (error || !snapshot) throw error || new Error('Données indisponibles')
      data = snapshot
      const serverTime = Date.parse(data.server_at)
      if (Number.isFinite(serverTime)) clockOffset = serverTime - Date.now()
      updateSessions()
      updateRecords()
      void refreshRanking()
      status.hidden = true
    } catch (error) {
      if (signal.aborted || revision !== request) return
      status.hidden = false
      status.textContent = 'La Toile ne peut pas s’actualiser pour le moment.'
      if (filtering) records.replaceChildren()
      console.warn('La Toile : lecture impossible', error)
    }
  }

  function selectTab(next, focus = false) {
    tab = next
    training.hidden = tab !== 'training'
    root.querySelector('#home-web-records').hidden = tab !== 'records'
    root.querySelectorAll('[data-web-tab]').forEach(button => {
      const selected = button.dataset.webTab === tab
      button.setAttribute('aria-selected', String(selected))
      button.tabIndex = selected ? 0 : -1
      if (selected && focus) button.focus()
    })
    void refreshRanking()
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.webTab) selectTab(button.dataset.webTab)
    if (button.dataset.webReps && Number(button.dataset.webReps) !== reps) {
      reps = Number(button.dataset.webReps)
      limit = PAGE_SIZE
      root.querySelectorAll('[data-web-reps]').forEach(token =>
        token.setAttribute('aria-pressed', String(token === button))
      )
      void refresh({ filtering: true })
    }
    if (button.hasAttribute('data-web-more')) {
      limit = Math.min(100, limit + PAGE_SIZE)
      void refresh()
    }
  }, { signal })
  root.addEventListener('keydown', event => {
    if (!event.target.dataset.webTab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 'training' : event.key === 'End' ? 'records' : tab === 'training' ? 'records' : 'training'
    selectTab(next, true)
  }, { signal })
  moveSelect.addEventListener('change', () => {
    movement = moveSelect.value
    limit = PAGE_SIZE
    void refresh({ filtering: true })
  }, { signal })

  const timer = setInterval(updateSessions, 1000)
  const poll = setInterval(() => { if (!document.hidden) void refresh() }, 15_000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { updateSessions(); void refresh() }
  }, { signal })
  void refresh()

  return () => { controller.abort(); clearInterval(timer); clearInterval(poll) }
}
