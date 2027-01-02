// Presentation only. Keep the existing native controls, action names and set IDs.
import { athleteSprite } from './athlete-sprites.js'

const base = import.meta.env?.BASE_URL ?? '/'
const art = {
  recovery:'valebrume/ultimate/ui/run-art/vitality', record:'valebrume/ultimate/ui/run-art/record',
  spider:'spider',
  notes:'diet-pixel/book', accessory:'calendar-pixel/community-pr',
  clock:'valebrume/ultimate/ui/run-art/clock', crest:'valebrume/ultimate/ui/run-art/rank-gem',
  steps:'valebrume/ultimate/ui/bleu-boots', calendar:'calendar-pixel/calendar', difficulty:'valebrume/ultimate/ui/run-art/boss',
  victory:'valebrume/ultimate/ui/run-art/victory', gift:'valebrume/ultimate/ui/run-art/reward',
  gold:'assets/rpg/icons/medal_gold', silver:'assets/rpg/icons/medal_silver', bronze:'assets/rpg/icons/medal_bronze',
}
const liftIcons = { SQ:'squat', BN:'bench', DL:'deadlift', SQUAT:'squat', BENCH:'bench', DEADLIFT:'deadlift' }

export function pixelIcon(key, size=24) {
  // Match Valebrume's HUD cell (0,0) in the 4×4 book sheet.
  if (key==='stats') return `<i class="ps-icon ps-book" style="width:${size}px;height:${size}px" aria-hidden="true"></i>`
  return `<img class="ps-icon" src="${base}${art[key] || 'pixel-spider/'+key}.png" width="${size}" height="${size}" alt="" decoding="async">`
}

export const PixelPanel = (heading, icon) => `<h2 class="ps-heading">${pixelIcon(icon,28)}${heading}</h2>`
export const PixelButton = (text, icon) => `${icon ? pixelIcon(icon,20) : ''}<span>${text}</span>`
// Values come from the training renderer, already escaped for attribute context.
export function PixelInput({id, value, placeholder, index, canEdit}) {
  return `<input class="set-load" type="text" inputmode="decimal" autocomplete="off"
    value="${value}" placeholder="${placeholder}" ${canEdit ? '' : 'readonly'}
    data-action="load" data-set-id="${id}" aria-label="Charge série ${index+1} en kilogrammes">
    <span class="ps-kg" aria-hidden="true">kg</span>`
}
export const PixelBadge = rank => rank && rank<=3 ? pixelIcon(['','gold','silver','bronze'][rank],32) : ''
export const PixelTabs = (label, i) => `<b class="ps-tab-label">${label} ${String(i+1).padStart(2,'0')}</b>`
export function PixelExercise(code,size=48) {
  const movement = String(code || '').trim().toUpperCase()
  return pixelIcon(liftIcons[movement] || 'accessory',size)
}
export const PixelAvatar = slug => {
  const src = athleteSprite(slug)?.avatar || base+'assets/rpg/avatars/avatar_default.png'
  return `<img class="ps-avatar" alt="" width="64" height="64" src="${src}" loading="lazy" decoding="async">`
}
export const PixelLeaderboard = () => `<div class="ps-hero"><small>PIXEL SPIDER</small><h1>Classements<br>de guilde</h1></div>`
export const PixelTimer = status => pixelIcon(status==='in_progress'?'start':status==='completed'?'check':'clock',24)

export function PixelProgressBar({completed,total}) {
  const value = total ? Math.min(100, Math.max(0,100*completed/total)) : 0
  const label = value===100 ? 'Terminé' : value>0 ? 'En cours' : 'Disponible'
  return `<span class="ps-progress" data-stage="${value===100?'done':value?'active':'ready'}"
    role="progressbar" aria-label="${label}" aria-valuenow="${Math.round(value)}"
    aria-valuetext="${completed} sur ${total}"><i style="width:${value}%"></i></span>`
}

export function PixelSetRow(index, done, failed, sbd) {
  const status=done?'Validée':failed?(sbd?'Échec':'Passée'):''
  return `<div class="set-number"><b>Série ${index+1}</b>${status?`<small>${status}</small>`:''}</div>`
}
