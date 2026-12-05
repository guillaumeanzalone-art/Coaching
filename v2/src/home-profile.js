import { loadAthletePrHistory } from './pr-stats.js'
import { LIFT_META } from './pr-stats-model.js'
import { createSbdLeaderboardState, loadSbdLeaderboard } from './sbd-leaderboard.js'

function esc(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

export function renderHomeProfile(member, athlete) {
  const nickname = member?.display_name?.trim() || athlete?.name || member?.email?.split('@')[0] || 'Coach'
  const avatar = athlete?.profileImage
    ? `<img class="home-profile-avatar" src="${esc(athlete.profileImage)}" alt="">`
    : `<span class="home-profile-avatar home-profile-avatar--initial" aria-hidden="true">${esc(nickname.slice(0, 1).toUpperCase())}</span>`
  return `<button class="home-profile" data-action="logout" type="button" title="Se déconnecter" aria-label="${esc(nickname)} · Se déconnecter">${avatar}<span>${esc(nickname)}</span></button>`
}

const formatLoad = load => load == null ? '—' : `${Number(load).toLocaleString('fr-FR')} kg`
const formatRank = rank => rank == null ? '—' : `n° ${rank}`

export async function loadHomeSinglePr(target, athlete, athletes) {
  const slug = athlete?.cloudSlug || athlete?.slug || athlete?.id
  if (!target || !slug) return
  try {
    const history = await loadAthletePrHistory(slug, { reps: 1 })
    const latest = history.at(-1)
    if (!target.isConnected || !latest) return
    const lift = LIFT_META[latest.exercise_code]
    if (!lift) return
    const previous = Number(latest.previous_load_kg) ||
      history.slice(0, -1).findLast(row => row.exercise_code === latest.exercise_code && row.new_load_kg < latest.new_load_kg)?.new_load_kg || null
    await loadSbdLeaderboard({ state: createSbdLeaderboardState(), athletes })
    if (!target.isConnected) return
    const before = null
    const after = null
    target.innerHTML = `<header><span>Dernier PR en single</span><strong>${lift.label} ×1</strong></header>
      <div class="home-single-pr__results"><div><small>Avant</small><strong>${formatLoad(previous)}</strong><span>Rang GL ${formatRank(before)}</span></div>
      <div><small>Après</small><strong>${formatLoad(latest.new_load_kg)}</strong><span>Rang GL ${formatRank(after)}</span></div></div>
      ${after == null ? '<small>Rang GL indisponible</small>' : '<small>Rangs calculés avec le classement actuel du groupe.</small>'}`
    target.hidden = false
  } catch (error) {
    console.warn('Dernier PR single indisponible', error)
  }
}
