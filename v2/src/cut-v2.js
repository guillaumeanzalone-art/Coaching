import { supabase } from './supabase.js'
import { CUT_TEMPLATES, cutDateKey, cutDayOffset, cutDaySummary, cutGauge, cutMilestones, cutNutrients, cutWeightStatus } from './cut-v2-model.js'
import './cut-v2.css'

const BASE = `${import.meta.env.BASE_URL}cut-v2/`
const TABLE = {
  templates: 'cut_templates_v2', assignments: 'cut_assignments_v2', foods: 'cut_foods_v2',
  entries: 'cut_entries_v2', alerts: 'cut_alerts_v2',
}
const NUTRIENTS = [
  ['water_ml', 'Eau', 'mL', 'glass'],
  ['sodium_mg', 'Sodium', 'mg', 'salt'],
  ['fiber_g', 'Fibres', 'g', 'leaf'],
]
const STATUS = {
  below: ['Sous l’objectif', 'attention'], within: ['Dans la cible', 'ok'],
  above: ['Au-dessus', 'alert'], partial: ['Total partiel', 'attention'], unset: ['Cible à renseigner', ''],
}
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const fmt = value => value == null ? '—' : nf.format(Number(value))
const icon = (name, size = 32) => `<img class="cut2-icon" width="${size}" height="${size}" src="${BASE}${name}.png" alt="">`
const field = (label, name, value = '', type = 'text', attrs = '') =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`
const numField = (label, name, value = '', step = '0.01') =>
  field(label, name, value, 'number', `min="0" step="${step}" inputmode="decimal"`)
const slugOf = athlete => String(athlete?.cloudSlug || athlete?.slug || athlete?.id || '').toLowerCase()
const localInput = value => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const numeric = value => value === '' || value == null ? null : Number(value)
const lines = value => String(value ?? '').split('\n').map(s => s.trim()).filter(Boolean)

function countdown(ms) {
  if (ms <= 0) return 'Échéance passée'
  const total = Math.ceil(ms / 60_000)
  const hours = Math.floor(total / 60)
  return hours > 24 ? `${Math.floor(hours / 24)} j ${hours % 24} h` : `${hours} h ${String(total % 60).padStart(2, '0')}`
}

function dateLabel(value, zone) {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function chart(entries) {
  if (entries.length < 2) return '<p>La courbe apparaît après deux pesées.</p>'
  const points = entries.map(row => Number(row.payload.kg))
  const min = Math.min(...points) - .2, max = Math.max(...points) + .2
  const coords = points.map((kg, i) => [12 + i * 276 / (points.length - 1), 88 - (kg - min) * 76 / (max - min)])
  return `<svg class="cut2-chart" viewBox="0 0 300 100" role="img" aria-label="Courbe des pesées, de ${fmt(points[0])} à ${fmt(points.at(-1))} kg">
    <polyline points="${coords.map(p => p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>
    ${coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`).join('')}
  </svg>`
}

export function mountCutV2(root, { athletes, initialSlug, isCoach, onBack, onLegacy, client = supabase }) {
  const controller = new AbortController()
  const { signal } = controller
  const roster = new Map(athletes.map(a => [slugOf(a), a]))
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'
  let slug = initialSlug.toLowerCase(), tab = isCoach ? 'coach' : 'today'
  let templates = [], assignments = [], foods = [], entries = [], alerts = []
  let templateKey = 'seed:0', templateDraft = null, foodKey = ''
  let assignmentMode = false, busy = false, screenReady = false
  let message = '', error = false
  let glassFrame = 0, glassAssignment = null
  let prepAfterWeighIn = null
  let page
  let dialog
  const active = () => assignments.find(a => a.athlete_slug === slug && a.status === 'active')
  const displayName = key => roster.get(key)?.name || key
  const rowsFor = id => entries.filter(row => row.assignment_id === id)
  const alertsFor = id => alerts.filter(row => row.assignment_id === id && !row.acknowledged_at)
  const currentTemplate = () => templateDraft ||
    (templateKey.startsWith('seed:') ? CUT_TEMPLATES[Number(templateKey.slice(5))] : templates.find(t => t.id === templateKey)) ||
    CUT_TEMPLATES[0]

  function show(text, failed = false) {
    message = text
    error = failed
  }

  async function result(query) {
    const response = await query.abortSignal(signal)
    if (response.error) throw response.error
    return response.data
  }

  async function allRows(table, ids) {
    if (!ids.length) return []
    const rows = []
    for (let start = 0;; start += 500) {
      const batch = await result(client.from(table).select('*').in('assignment_id', ids)
        .order(table === TABLE.entries ? 'occurred_at' : 'created_at').order('id').range(start, start + 499))
      rows.push(...batch)
      if (batch.length < 500) return rows
    }
  }

  async function load() {
    let lookup = client.from(TABLE.assignments).select('*').eq('status', 'active').order('weigh_in_at')
    if (!isCoach) lookup = lookup.eq('athlete_slug', slug)
    const [nextAssignments, nextFoods, nextTemplates] = await Promise.all([
      result(lookup), result(client.from(TABLE.foods).select('*').order('name')),
      isCoach ? result(client.from(TABLE.templates).select('*').order('name')) : [],
    ])
    const ids = nextAssignments.map(a => a.id)
    const [nextEntries, nextAlerts] = await Promise.all([allRows(TABLE.entries, ids), allRows(TABLE.alerts, ids)])
    if (signal.aborted) return
    assignments = nextAssignments
    foods = nextFoods
    templates = nextTemplates
    entries = nextEntries
    alerts = nextAlerts
    screenReady = true
  }

  function selectedAthleteSelect() {
    return `<label class="cut2-picker">Athlète<select data-cut2-athlete>${[...roster]
      .map(([key, person]) => `<option value="${esc(key)}" ${key === slug ? 'selected' : ''}>${esc(person.name)}</option>`).join('')}</select></label>`
  }

  function gauge(label, asset, value, range = {}, partial = false, unit = '') {
    const [status, badge] = STATUS[cutGauge(value, range, partial)]
    const goal = range.max ?? range.min
    const target = range.min != null && range.max != null && Number(range.min) !== Number(range.max)
      ? `${fmt(range.min)}–${fmt(range.max)} ${unit}` : goal != null ? `${fmt(goal)} ${unit}` : ''
    return `<div class="cut2-gauge">${icon(asset, 24)}<div><strong>${label}</strong><span>${partial ? '≥ ' : ''}${fmt(value)} ${unit}${target ? ` · cible ${target}` : ''}</span>
      ${goal > 0 ? `<progress max="${goal}" value="${Math.min(value, goal)}" aria-label="${label}"></progress>` : ''}</div>
      <small>${badge ? icon(badge, 16) : ''}${status}</small></div>`
  }

  function weightPanel(a, summary) {
    const weight = cutWeightStatus(a, summary.weights)
    return `<section class="cut2-card"><h2>${icon('scale')} Poids et catégorie</h2>
      <div class="cut2-weight"><strong>${fmt(weight.latest)} kg</strong><span>${esc(a.category || 'Catégorie à renseigner')} · ${fmt(weight.remaining)} kg d’écart</span></div>
      ${chart(summary.weights)}
      <form class="cut2-inline" data-cut2-form="weight">${numField('Pesée du matin (kg)', 'kg')}<button>Enregistrer</button></form>
    </section>`
  }

  function renderToday(a) {
    const summary = cutDaySummary(a, rowsFor(a.id))
    const today = (a.plan.days || []).find(day => Number(day.offset) === cutDayOffset(a)) || {}
    const weighIn = Date.parse(a.weigh_in_at)
    const next = cutMilestones(a).find(row => row.at > Date.now())
    const weight = cutWeightStatus(a, summary.weights)
    const goal = today.water_ml?.max ?? today.water_ml?.min
    const frame = goal > 0 ? Math.min(8, Math.floor(9 * summary.water_ml / goal)) : 0
    const previousFrame = glassAssignment === a.id ? glassFrame : frame
    glassFrame = frame
    glassAssignment = a.id
    const paused = alertsFor(a.id).length > 0
    return `
      <section class="cut2-card cut2-countdown">
        ${icon('hourglass')}<div><span>Pesée · ${esc(dateLabel(a.weigh_in_at, a.time_zone))}</span>
          <strong data-cut2-clock="${weighIn}">${countdown(weighIn - Date.now())}</strong>
          ${a.competition_at ? `<small>Compétition · ${esc(dateLabel(a.competition_at, a.time_zone))}</small>` : ''}
          <small data-cut2-next ${next ? '' : 'hidden'}>${next ? `${esc(next.label)} · ${countdown(next.at - Date.now())}` : ''}</small>
        </div>
      </section>
      ${paused ? `<div class="cut2-warning" role="status">${icon('alert', 24)} Alerte signalée. Protocole en pause jusqu’au retour du coach.</div>` : ''}
      ${weight.plannedPercent > 5 ? `<div class="cut2-warning">${icon('attention', 24)} Écart prévu supérieur à 5 % du poids de départ (${fmt(weight.plannedPercent)} %).</div>` : ''}
      <section class="cut2-card cut2-water">
        <div class="cut2-water-heading"><div><h2>Eau</h2><strong>${fmt(summary.water_ml)} mL</strong></div>
          <span class="cut2-glass ${frame !== previousFrame ? 'is-filling' : ''}" style="--cut-glass-level:${frame};--cut-glass-previous:${previousFrame};--cut-glass-steps:${Math.max(1, Math.abs(frame - previousFrame))}" aria-hidden="true">${icon('glass', 96)}</span>
        </div>
        <div class="cut2-quick">${[250, 500, 1000].map(ml => `<button type="button" data-cut2-action="water" data-ml="${ml}">${ml === 1000 ? '+1 L' : `+${ml} mL`}</button>`).join('')}</div>
        <form class="cut2-inline" data-cut2-form="water">${numField('Autre quantité (mL)', 'ml', '', '1')}<button>Ajouter</button></form>
      </section>
      <section class="cut2-card"><h2>Consignes du jour</h2>
        ${paused ? '<p>Consignes masquées pendant la pause.</p>' : `
          ${today.note ? `<p>${esc(today.note)}</p>` : '<p>Aucune consigne renseignée pour ce jour.</p>'}
          ${NUTRIENTS.map(([key, name, unit, asset]) => gauge(name, asset, summary[key], today[key], key === 'sodium_mg' ? summary.unknownSodium : key === 'fiber_g' && summary.unknownFiber, unit)).join('')}
        `}
      </section>
      ${weightPanel(a, summary)}
    `
  }

  function renderFood(a) {
    const summary = cutDaySummary(a, rowsFor(a.id))
    return `<section class="cut2-card"><h2>${icon('plate')} Aliments</h2>
      <form class="cut2-form" data-cut2-form="food">
        <label>Aliment<select name="food" required><option value="">Choisir</option>${foods.map(food => `<option value="${food.id}">${esc(food.name)} · ${food.unit}${food.sodium_mg == null || food.fiber_g == null ? ' · à vérifier' : ''}</option>`).join('')}</select></label>
        ${numField('Quantité (unité de l’aliment)', 'quantity')}<button>Ajouter</button>
      </form>
      <p>Sodium : <strong>${summary.unknownSodium ? '≥ ' : ''}${fmt(summary.sodium_mg)} mg</strong> · Sel : <strong>${fmt(summary.salt_g)} g</strong> · Fibres : <strong>${summary.unknownFiber ? '≥ ' : ''}${fmt(summary.fiber_g)} g</strong></p>
      ${summary.unknownSodium || summary.unknownFiber ? '<p>Totaux partiels · valeurs à vérifier.</p>' : ''}
      <ul class="cut2-list">${summary.food.map(row => `<li><span>${esc(row.payload.name)} · ${fmt(row.payload.quantity)} ${esc(row.payload.unit)}</span><button type="button" data-cut2-action="void" data-entry="${row.id}" aria-label="Retirer ${esc(row.payload.name)}">Retirer</button></li>`).join('')}</ul>
    </section>`
  }

  function checklist(items, prefix, summary, title, asset) {
    return `<section class="cut2-card"><h2>${icon(asset)} ${title}</h2>
      ${items.length ? items.map((item, index) => {
        const key = `${prefix}:${index}`
        return `<label class="cut2-check"><input type="checkbox" data-cut2-check="${key}" ${summary.checks[key] ? 'checked' : ''}> ${esc(typeof item === 'string' ? item : item.label)}</label>`
      }).join('') : '<p>Aucun élément renseigné.</p>'}</section>`
  }

  function renderPrep(a) {
    const summary = cutDaySummary(a, rowsFor(a.id))
    const paused = alertsFor(a.id).length > 0
    const recovered = cutWeightStatus(a, summary.weights)
    const weighIn = Date.parse(a.weigh_in_at)
    prepAfterWeighIn = Date.now() >= weighIn
    const recovery = a.plan.recovery || []
    return `
      ${checklist(a.plan.shopping || [], 'shopping', summary, 'Courses', 'basket')}
      ${checklist(a.plan.pharmacy || [], 'pharmacy', summary, 'Pharmacie et matériel', 'pills')}
      ${Date.now() >= weighIn && !paused ? `<section class="cut2-card"><h2>${icon('sachet')} Après la pesée</h2>
        <p>Variation depuis le poids de départ : <strong>${fmt(recovered.lost)} kg</strong></p>
        ${gauge('Hydratation enregistrée', 'glass', summary.recovery_ml, { min: a.recovery_target_ml }, false, 'mL')}
        ${recovery.map((step, index) => {
          const key = `recovery:${index}`
          const target = summary.timers[key]
          return `<div class="cut2-recovery"><label class="cut2-check"><input type="checkbox" data-cut2-check="${key}" ${summary.checks[key] ? 'checked' : ''}> ${esc(step.label)}</label>
            ${step.duration_seconds > 0 ? `<button type="button" data-cut2-action="timer" data-index="${index}">${target ? 'Relancer' : 'Démarrer'} · ${Math.ceil(step.duration_seconds / 60)} min</button>${target ? `<span data-cut2-timer="${target}"></span>` : ''}` : ''}</div>`
        }).join('') || '<p>Aucune étape de récupération renseignée.</p>'}</section>` : ''}
    `
  }

  function renderCoach() {
    return `<section class="cut2-card"><h2>Athlètes en préparation</h2>
      ${assignments.length ? `<ul class="cut2-coach-list">${assignments.map(a => {
        const latest = cutDaySummary(a, rowsFor(a.id))
        const weight = cutWeightStatus(a, latest.weights)
        const offset = cutDayOffset(a)
        const day = (a.plan.days || []).find(row => Number(row.offset) === offset) || {}
        const tracked = NUTRIENTS.map(([key]) => cutGauge(latest[key], day[key], key === 'sodium_mg' ? latest.unknownSodium : key === 'fiber_g' && latest.unknownFiber))
          .filter(status => status !== 'unset')
        return `<li><button type="button" data-cut2-action="open" data-slug="${esc(a.athlete_slug)}"><strong>${esc(displayName(a.athlete_slug))}</strong><span>${offset < 0 ? `J${offset}` : offset === 0 ? 'Jour de la pesée' : `J+${offset}`} · ${fmt(weight.remaining)} kg d’écart</span></button>
          <span>${fmt(latest.water_ml)} mL · ${latest.unknownSodium ? '≥ ' : ''}${fmt(latest.sodium_mg)} mg sodium</span>
          <small>${tracked.length ? `${tracked.filter(status => status === 'within').length}/${tracked.length} cibles dans la plage` : 'Cibles à renseigner'}${weight.plannedPercent > 5 ? ' · Écart > 5 %' : ''}</small>
          ${alertsFor(a.id).map(alert => `<div class="cut2-warning">${icon('alert', 24)} Alerte athlète ${esc(alert.note)} <button type="button" data-cut2-action="ack" data-id="${alert.id}">Marquer traitée</button></div>`).join('')}</li>`
      }).join('')}</ul>` : '<p>Aucune préparation active.</p>'}
      <button type="button" data-cut2-action="assign">Assigner un protocole</button>
    </section>`
  }

  function renderTemplates() {
    const template = currentTemplate()
    const plan = template.plan
    return `<section class="cut2-card"><h2>Protocoles modèles</h2>
      <label>Modèle<select data-cut2-template>
        ${[...CUT_TEMPLATES.map((t, i) => [`seed:${i}`, t]), ...templates.map(t => [t.id, t])].map(([key, t]) =>
          `<option value="${key}" ${key === templateKey ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select></label>
      <div class="cut2-quick"><button type="button" data-cut2-action="new">Créer</button><button type="button" data-cut2-action="duplicate">Dupliquer</button><button type="button" data-cut2-action="assign">Assigner</button></div>
      <form class="cut2-form" data-cut2-form="template">
        ${field('Nom', 'name', template.name, 'text', 'required maxlength="120"')}
        <fieldset><legend>Cibles quotidiennes et consignes</legend>
          ${(plan.days || []).map((day, i) => `<details><summary>${day.offset === 0 ? 'Jour de pesée' : `J${day.offset}`}</summary>
            ${NUTRIENTS.map(([key, label, unit]) => `<div class="cut2-range">${numField(`${label} min (${unit})`, `min-${i}-${key}`, day[key]?.min)}${numField(`${label} max (${unit})`, `max-${i}-${key}`, day[key]?.max)}</div>`).join('')}
            <label>Consignes<textarea name="note-${i}">${esc(day.note)}</textarea></label>
          </details>`).join('')}
        </fieldset>
        <label>Échéances (heures par rapport à la pesée, puis | et libellé)<textarea name="milestones">${esc((plan.milestones || []).map(s => `${s.offset_hours} | ${s.label}`).join('\n'))}</textarea></label>
        <label>Courses (une ligne par produit)<textarea name="shopping">${esc((plan.shopping || []).join('\n'))}</textarea></label>
        <label>Pharmacie et matériel (une ligne par élément)<textarea name="pharmacy">${esc((plan.pharmacy || []).join('\n'))}</textarea></label>
        <label>Récupération (minutes, puis | et libellé, ou libellé seul)<textarea name="recovery">${esc((plan.recovery || []).map(s => s.duration_seconds ? `${s.duration_seconds / 60} | ${s.label}` : s.label).join('\n'))}</textarea></label>
        <button>Enregistrer le modèle</button>
      </form></section>`
  }

  function renderAssignment() {
    const a = active()
    const inFormZone = a?.time_zone || zone
    return `<section class="cut2-card"><h2>${a ? 'Modifier le calendrier' : 'Assigner un protocole'}</h2>${selectedAthleteSelect()}
      <form class="cut2-form" data-cut2-form="assignment">
        ${a ? `<p>Modèle assigné : ${esc(a.title)} · v${a.template_version}</p>` : `<label>Modèle<select name="template">${[...CUT_TEMPLATES.map((t, i) => [`seed:${i}`, t]), ...templates.map(t => [t.id, t])].map(([key, t]) => `<option value="${key}" ${key === templateKey ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`}
        ${field('Pesée', 'weigh', localInput(a?.weigh_in_at), 'datetime-local', 'required')}
        ${field('Compétition', 'competition', localInput(a?.competition_at), 'datetime-local')}
        <small>Horaires saisis dans le fuseau de cet appareil (${esc(zone)}). Affichage de l’athlète : ${esc(inFormZone)}.</small>
        ${field('Catégorie', 'category', a?.category)}
        <div class="cut2-range">${numField('Poids de départ (kg)', 'start', a?.start_kg)}${numField('Cible (kg)', 'target', a?.target_kg)}</div>
        ${numField('Objectif post-pesée individualisé (mL)', 'recovery_target', a?.recovery_target_ml, '1')}
        <button>${a ? 'Enregistrer' : 'Assigner'}</button>
      </form>
      ${a ? '<button type="button" data-cut2-action="complete">Terminer la préparation</button>' : ''}
    </section>`
  }

  function renderFoodEditor() {
    const food = foods.find(item => item.id === foodKey)
    return `<section class="cut2-card"><h2>${icon('lemon')} Catalogue d’aliments</h2>
      <label>Produit<select data-cut2-food><option value="">Nouveau produit</option>${foods.map(item =>
        `<option value="${item.id}" ${item.id === foodKey ? 'selected' : ''}>${esc(item.name)}${item.sodium_mg == null || item.fiber_g == null ? ' · à vérifier' : ''}</option>`).join('')}</select></label>
      <form class="cut2-form" data-cut2-form="catalog">
        ${field('Nom', 'name', food?.name, 'text', 'required maxlength="120"')}
        <label>Unité<select name="unit">${['g','ml','portion'].map(unit => `<option ${unit === (food?.unit || 'g') ? 'selected' : ''}>${unit}</option>`).join('')}</select></label>
        ${numField('Quantité de référence', 'basis', food?.basis ?? 100)}
        ${numField('Sodium pour cette référence (mg)', 'sodium', food?.sodium_mg)}
        ${numField('Fibres pour cette référence (g)', 'fiber', food?.fiber_g, '.001')}
        ${field('Source (étiquette, fabricant ou table de référence)', 'source', food?.source)}
        <button>Enregistrer le produit</button>
      </form></section>`
  }

  function render() {
    if (signal.aborted) return
    const a = active()
    const tabs = [...(isCoach ? [['coach','Coach']] : []), ['today','Aujourd’hui'], ['food','Aliments'], ['prep','Préparation'],
      ...(isCoach ? [['templates','Modèles'], ['catalog','Catalogue']] : [])]
    root.innerHTML = `<main class="app-shell cut2 has-glass-sheet">
      <header class="cut2-header"><button type="button" data-cut2-action="back">‹ Accueil</button><h1>CUT</h1><button type="button" data-cut2-action="wellbeing">Je ne me sens pas bien</button></header>
      <nav class="cut2-tabs" aria-label="CUT">${tabs.map(([key, label]) => `<button type="button" data-cut2-action="tab" data-tab="${key}" aria-current="${tab === key && !assignmentMode ? 'page' : 'false'}">${label}</button>`).join('')}</nav>
      <p data-cut2-status role="status" ${message ? '' : 'hidden'} class="${error ? 'cut2-warning' : ''}">${esc(message)}</p>
      <div data-cut2-body>${!screenReady ? '<section class="cut2-card"><p>Chargement du suivi…</p><button type="button" data-cut2-action="reload">Réessayer</button></section>'
        : assignmentMode ? renderAssignment()
        : tab === 'coach' ? renderCoach()
        : tab === 'templates' ? renderTemplates()
        : tab === 'catalog' ? renderFoodEditor()
        : `${isCoach ? selectedAthleteSelect() : ''}${!a ? '<section class="cut2-card"><p>Aucun protocole actif pour cet athlète.</p></section>'
          : tab === 'food' ? renderFood(a) : tab === 'prep' ? renderPrep(a) : renderToday(a)}`}</div>
      <footer><button type="button" data-cut2-action="legacy">Ouvrir CUT V1</button></footer>
      <dialog class="cut2-dialog" data-cut2-dialog></dialog>
    </main>`
    page = root.querySelector('.cut2')
    dialog = root.querySelector('[data-cut2-dialog]')
    updateClocks()
  }

  function updateClocks() {
    const now = Date.now()
    page?.querySelectorAll('[data-cut2-clock]').forEach(node => {
      node.textContent = countdown(Number(node.dataset.cut2Clock) - now)
    })
    const nextNode = page?.querySelector('[data-cut2-next]')
    const a = active()
    if (nextNode && a) {
      const step = cutMilestones(a).find(row => row.at > now)
      nextNode.hidden = !step
      if (step) nextNode.textContent = `${step.label} · ${countdown(step.at - now)}`
    }
    if (!busy && a && tab === 'prep' && !assignmentMode && !dialog?.open &&
      prepAfterWeighIn != null && prepAfterWeighIn !== (now >= Date.parse(a.weigh_in_at))) {
      render()
      return
    }
    page?.querySelectorAll('[data-cut2-timer]').forEach(node => {
      const seconds = Math.max(0, Math.ceil((Number(node.dataset.cut2Timer) - now) / 1000))
      node.textContent = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Minuteur terminé'
    })
  }

  async function perform(task, success = 'Enregistré') {
    if (busy) return
    busy = true
    page?.setAttribute('aria-busy', 'true')
    try {
      await task()
      show(success)
    } catch (failure) {
      if (!signal.aborted) show(failure?.message || 'Enregistrement indisponible.', true)
    } finally {
      busy = false
      render()
    }
  }

  async function addEntry(kind, payload) {
    const row = { id: crypto.randomUUID(), assignment_id: active().id, kind, payload, occurred_at: new Date().toISOString() }
    const saved = await result(client.from(TABLE.entries).insert(row).select().single())
    entries.push(saved)
  }

  const positive = (value, label) => {
    if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} : saisis une valeur positive.`)
    return value
  }

  function parseTemplate(form) {
    const original = currentTemplate()
    const days = original.plan.days.map((day, i) => ({
      offset: day.offset, note: String(form.get(`note-${i}`) || '').trim(),
      ...Object.fromEntries(NUTRIENTS.map(([key, label]) => {
        const min = numeric(form.get(`min-${i}-${key}`)), max = numeric(form.get(`max-${i}-${key}`))
        if (min != null && max != null && min > max) throw new Error(`${label} : le minimum doit être inférieur ou égal au maximum.`)
        return [key, { min, max }]
      })),
    }))
    const milestones = lines(form.get('milestones')).map((line, i) => {
      const [hours, ...text] = line.split('|')
      const label = text.join('|').trim(), offset_hours = Number(hours)
      if (!hours.trim() || !Number.isFinite(offset_hours) || !label) throw new Error('Une échéance doit être saisie au format heures | libellé.')
      return { id: `step-${i}`, offset_hours, label }
    })
    const recovery = lines(form.get('recovery')).map(line => {
      const delimiter = line.indexOf('|')
      if (delimiter < 0) return { label: line, duration_seconds: 0 }
      const minutes = Number(line.slice(0, delimiter)), label = line.slice(delimiter + 1).trim()
      if (!label || !Number.isFinite(minutes) || minutes < 0) throw new Error('Une étape minutée doit être saisie au format minutes | libellé.')
      return { label, duration_seconds: Math.round(minutes * 60) }
    })
    return { name: String(form.get('name')).trim(), plan: { days, milestones, recovery, shopping: lines(form.get('shopping')), pharmacy: lines(form.get('pharmacy')) } }
  }

  root.addEventListener('click', event => {
    const btn = event.target.closest('[data-cut2-action]')
    if (!btn || !page?.contains(btn)) return
    const action = btn.dataset.cut2Action
    if (action === 'back' || action === 'legacy') { controller.abort(); action === 'back' ? onBack() : onLegacy(); return }
    if (action === 'reload') { void perform(load, ''); return }
    if (action === 'wellbeing') {
      dialog.innerHTML = `<h2>Je ne me sens pas bien</h2><p>Arrête le protocole et préviens ton coach en cas de vertiges, crampes fortes, palpitations, confusion ou malaise. En cas de symptômes graves ou qui s’aggravent, contacte les secours.</p>
        ${active() ? '<form class="cut2-form" data-cut2-form="alert"><label>Message au coach (facultatif)<textarea name="note" maxlength="500"></textarea></label><button>Envoyer une alerte</button></form>' : ''}
        <form method="dialog"><button>Fermer</button></form>`
      dialog.showModal()
      return
    }
    if (action === 'tab') { assignmentMode = false; tab = btn.dataset.tab; show(''); render(); return }
    if (action === 'open') { slug = btn.dataset.slug; tab = 'today'; show(''); render(); return }
    if (action === 'assign') { assignmentMode = true; show(''); render(); return }
    if (action === 'new' || action === 'duplicate') {
      const original = action === 'new' ? CUT_TEMPLATES[0] : currentTemplate()
      templateDraft = { name: action === 'new' ? '' : `${original.name} · copie`, plan: structuredClone(original.plan) }
      tab = 'templates'; assignmentMode = false; render(); return
    }
    if (action === 'ack') { void perform(async () => { await result(client.from(TABLE.alerts).update({ acknowledged_at: new Date().toISOString() }).eq('id', btn.dataset.id)); await load() }, 'Alerte marquée comme traitée'); return }
    if (action === 'complete' && active()) { void perform(async () => { await result(client.from(TABLE.assignments).update({ status: 'completed' }).eq('id', active().id)); await load(); assignmentMode = false; tab = 'coach' }, 'Préparation terminée'); return }
    if (!active()) return
    if (action === 'water') void perform(() => addEntry('water', { ml: Number(btn.dataset.ml) }), 'Eau ajoutée')
    if (action === 'void') void perform(() => addEntry('void', { entry_id: btn.dataset.entry }), 'Aliment retiré')
    if (action === 'timer') {
      const step = active().plan.recovery[Number(btn.dataset.index)]
      void perform(() => addEntry('timer', { key: `recovery:${btn.dataset.index}`, duration_seconds: step.duration_seconds }), 'Minuteur démarré')
    }
  }, { signal })

  root.addEventListener('change', event => {
    const node = event.target
    if (node.matches('[data-cut2-athlete]')) { slug = node.value; show(''); render() }
    if (node.matches('[data-cut2-template]')) { templateKey = node.value; templateDraft = null; show(''); render() }
    if (node.matches('[data-cut2-food]')) { foodKey = node.value; show(''); render() }
    if (node.matches('[data-cut2-check]') && active()) void perform(() => addEntry('check', { key: node.dataset.cut2Check, checked: node.checked }))
  }, { signal })

  root.addEventListener('submit', event => {
    const type = event.target.dataset.cut2Form
    if (!type) return
    event.preventDefault()
    const form = new FormData(event.target)
    void perform(async () => {
      if (type === 'water') await addEntry('water', { ml: positive(numeric(form.get('ml')), 'Eau') })
      if (type === 'weight') await addEntry('weight', { kg: positive(numeric(form.get('kg')), 'Poids') })
      if (type === 'food') {
        const food = foods.find(row => row.id === form.get('food'))
        if (!food) throw new Error('Choisis un aliment.')
        const quantity = positive(numeric(form.get('quantity')), 'Quantité')
        await addEntry('food', { food_id: food.id, name: food.name, unit: food.unit, quantity, ...cutNutrients(food, quantity) })
      }
      if (type === 'alert') {
        const alert = await result(client.from(TABLE.alerts).insert({
          id: crypto.randomUUID(), assignment_id: active().id, note: String(form.get('note')).trim(),
        }).select().single())
        alerts.push(alert)
        dialog.close()
      }
      if (type === 'catalog') {
        const food = {
          name: String(form.get('name')).trim(), unit: form.get('unit'),
          basis: positive(numeric(form.get('basis')), 'Quantité de référence'),
          sodium_mg: numeric(form.get('sodium')), fiber_g: numeric(form.get('fiber')), source: String(form.get('source')).trim(),
        }
        if ((food.sodium_mg != null || food.fiber_g != null) && !food.source) throw new Error('Indique la source des valeurs nutritionnelles.')
        const query = foodKey ? client.from(TABLE.foods).update(food).eq('id', foodKey) : client.from(TABLE.foods).insert(food)
        const saved = await result(query.select().single())
        foodKey = saved.id
        await load()
      }
      if (type === 'template') {
        const old = currentTemplate()
        const template = { ...parseTemplate(form), updated_at: new Date().toISOString() }
        const query = old.id
          ? client.from(TABLE.templates).update({ ...template, version: old.version + 1 }).eq('id', old.id).eq('version', old.version)
          : client.from(TABLE.templates).insert(template)
        const saved = await result(query.select().single())
        templateKey = saved.id
        templateDraft = null
        await load()
      }
      if (type === 'assignment') {
        if (!roster.has(slug)) throw new Error('Sélectionne un athlète.')
        const selected = String(form.get('template') ?? templateKey)
        const t = selected.startsWith('seed:') ? CUT_TEMPLATES[Number(selected.slice(5))] : templates.find(item => item.id === selected)
        const a = active()
        if (!a && !t) throw new Error('Sélectionne un protocole.')
        const weigh = new Date(form.get('weigh')), competition = form.get('competition') ? new Date(form.get('competition')) : null
        if (!Number.isFinite(weigh.getTime()) || (competition && (!Number.isFinite(competition.getTime()) || competition < weigh))) throw new Error('La compétition doit avoir lieu après la pesée.')
        const schedule = {
          weigh_in_at: weigh.toISOString(), competition_at: competition?.toISOString() || null, time_zone: a?.time_zone || zone,
          category: String(form.get('category')).trim(), start_kg: numeric(form.get('start')), target_kg: numeric(form.get('target')),
          recovery_target_ml: numeric(form.get('recovery_target')),
        }
        await result(a ? client.from(TABLE.assignments).update(schedule).eq('id', a.id) : client.from(TABLE.assignments).insert({
          ...schedule, athlete_slug: slug, template_id: t.id || null, template_version: t.version,
          title: t.name, plan: t.plan,
        }))
        await load()
        assignmentMode = false
        tab = 'coach'
      }
    }, type === 'alert' ? 'Alerte transmise au coach · protocole en pause' : 'Enregistré')
  }, { signal })

  render()
  void perform(load, '')
  const timer = setInterval(updateClocks, 1000)
  const refresh = setInterval(async () => {
    if (busy || document.hidden || !screenReady || dialog?.open) return
    const focus = document.activeElement
    if (page?.contains(focus) && focus.matches('input, textarea, select')) return
    try {
      const old = JSON.stringify([assignments, entries, alerts])
      await load()
      if (old !== JSON.stringify([assignments, entries, alerts]) && !page?.contains(document.activeElement)) render()
    } catch { /* The next refresh retries without interrupting an entry. */ }
  }, 30_000)
  signal.addEventListener('abort', () => { clearInterval(timer); clearInterval(refresh) }, { once: true })
  return () => controller.abort()
}
