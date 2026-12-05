const HOUR = 3_600_000
const DAY = HOUR * 24

export const CUT_TEMPLATES = [
  {
    name: 'Cut léger',
    version: 1,
    plan: {
      days: [-3, -2, -1, 0].map(offset => ({ offset, water_ml: {}, sodium_mg: {}, fiber_g: {}, note: '' })),
      milestones: [
        { id: 'check-gear', label: 'Vérifier le matériel et les documents', offset_hours: -24 },
        { id: 'weigh-in', label: 'Pesée officielle', offset_hours: 0 },
      ],
      shopping: [],
      pharmacy: [],
      recovery: [],
    },
  },
  {
    name: 'Préparation Allan',
    version: 1,
    plan: {
      days: [-4, -3, -2, -1, 0].map(offset => ({ offset, water_ml: {}, sodium_mg: {}, fiber_g: {}, note: '' })),
      milestones: [
        { id: 'check-schedule', label: 'Vérifier les horaires et le lieu de compétition', offset_hours: -24 },
        { id: 'weigh-in', label: 'Pesée officielle', offset_hours: 0 },
      ],
      shopping: ['Powerade ×2', 'Jus', 'Chocolat', 'Citrons', 'Œufs', 'Sucreries', 'Viande des Grisons', 'Aliments pour après la pesée'],
      pharmacy: [],
      recovery: [],
    },
  },
]

export function cutDateKey(time, zone) {
  const date = new Date(time)
  if (!Number.isFinite(date.getTime())) return ''
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const value = type => parts.find(part => part.type === type).value
  return `${value('year')}-${value('month')}-${value('day')}`
}

export function cutDayOffset(assignment, now = Date.now()) {
  const date = cutDateKey(now, assignment.time_zone)
  const weighDate = cutDateKey(assignment.weigh_in_at, assignment.time_zone)
  return (Date.parse(date) - Date.parse(weighDate)) / DAY
}

export function cutMilestones(assignment) {
  const weighIn = Date.parse(assignment.weigh_in_at)
  return (assignment.plan?.milestones || [])
    .map(step => ({ ...step, at: weighIn + Number(step.offset_hours) * HOUR }))
    .filter(step => Number.isFinite(step.at))
    .sort((a, b) => a.at - b.at)
}

export function cutNutrients(food, quantity) {
  const ratio = Number(quantity) / Number(food.basis)
  if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError('Quantité ou unité de référence invalide')
  const nutrient = key => food[key] == null ? null : Number(food[key]) * ratio
  return { sodium_mg: nutrient('sodium_mg'), fiber_g: nutrient('fiber_g') }
}

export function cutGauge(value, range, incomplete = false) {
  if (incomplete) return 'partial'
  if (range?.min == null && range?.max == null) return 'unset'
  if (range.min != null && value < Number(range.min)) return 'below'
  if (range.max != null && value > Number(range.max)) return 'above'
  return 'within'
}

export function cutDaySummary(assignment, entries, now = Date.now()) {
  const zone = assignment.time_zone
  const today = cutDateKey(now, zone)
  const weighIn = Date.parse(assignment.weigh_in_at)
  const reversed = new Set(entries.filter(entry => entry.kind === 'void').map(entry => entry.payload.entry_id))
  const valid = entries.filter(entry => !reversed.has(entry.id))
  const summary = {
    water_ml: 0, recovery_ml: 0, sodium_mg: 0, fiber_g: 0,
    unknownSodium: false, unknownFiber: false, weights: [], checks: {}, timers: {}, food: [],
  }
  for (const entry of valid.slice().sort((a, b) => a.occurred_at.localeCompare(b.occurred_at) || a.id.localeCompare(b.id))) {
    const data = entry.payload
    const time = Date.parse(entry.occurred_at)
    if (entry.kind === 'weight') summary.weights.push(entry)
    if (entry.kind === 'check') summary.checks[data.key] = Boolean(data.checked)
    if (entry.kind === 'timer') summary.timers[data.key] = time + Number(data.duration_seconds) * 1000
    if (entry.kind === 'water' && time >= weighIn) summary.recovery_ml += Number(data.ml)
    if (cutDateKey(time, zone) !== today) continue
    if (entry.kind === 'water') summary.water_ml += Number(data.ml)
    if (entry.kind === 'food') {
      summary.food.push(entry)
      summary.sodium_mg += Number(data.sodium_mg)
      summary.fiber_g += Number(data.fiber_g)
      summary.unknownSodium ||= data.sodium_mg == null
      summary.unknownFiber ||= data.fiber_g == null
    }
  }
  summary.salt_g = summary.sodium_mg * 2.5 / 1000
  return summary
}

export function cutWeightStatus(assignment, weights) {
  const latest = weights.at(-1)?.payload.kg ?? assignment.start_kg ?? null
  const target = assignment.target_kg
  const start = assignment.start_kg
  return {
    latest,
    remaining: latest == null || target == null ? null : Math.max(0, latest - target),
    plannedPercent: start > 0 && target > 0 ? Math.max(0, (start - target) * 100 / start) : null,
    lost: start > 0 && latest != null ? Math.max(0, start - latest) : null,
  }
}
