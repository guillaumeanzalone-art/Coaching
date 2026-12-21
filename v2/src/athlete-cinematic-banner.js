import { athleteSprite, athleteSpriteHtml } from './athlete-sprites.js'
import { athleteThemeStyle } from './athlete-themes.js'

const escape = value => String(value ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;')

// Both the training page and profiles awaiting a programme use the same art.
export function renderCinematicAthleteBanner(theme, slug, name) {
  if (!theme?.cinematicProfile) return ''
  const sprite = theme.heroSprite ? athleteSprite(slug)?.avatar : null
  return `<section class="athlete-theme-banner athlete-cinematic-banner" aria-label="${escape(name)}">
    <img class="athlete-cinematic-art" src="${escape(theme.heroImage)}" alt="${escape(theme.heroAlt)}"
      width="792" height="336" loading="eager" decoding="async">
    <div class="athlete-cinematic-caption">
      ${sprite ? `<img class="athlete-cinematic-sprite" src="${escape(sprite)}" alt="" width="96" height="96" decoding="async">` : ''}
      <h2>${escape(name)}</h2>
    </div>
  </section>`
}

export function renderCinematicAthleteProfile(theme, athlete) {
  return `<main class="training-page training-page--cinematic-profile" data-athlete-theme="${escape(athlete.id)}" style="${escape(athleteThemeStyle(theme))}">
    <header class="training-topbar">
      <button class="back-button" data-action="athletes" type="button">← Athlètes</button>
      <h1 class="athlete-record-identity">${athleteSpriteHtml(athlete.id)} ${escape(athlete.name)}</h1>
    </header>
    ${renderCinematicAthleteBanner(theme, athlete.id, athlete.name)}
    <section class="auth-card cinematic-profile-empty">
      <h2>Programmation à venir</h2>
      <p class="auth-copy">Aucune programmation n’a encore été publiée.</p>
    </section>
  </main>`
}
