import { clearWatch } from './watch-bridge.js'
import { mountProgramEditor } from './program-editor.js'
// The RPG is loaded on demand, outside the coaching startup bundle.
import { mountCut } from './cut.js'
import { mountCutV2 } from './cut-v2.js'
import { mountCourses } from './courses.js'
import './courses.css'
import { mountCoachHQ } from './coach-hq.js'
import { mountAdventDay19 } from './advent-day19.js'
import './advent-day19.css'
import { getAthleteProgress, xpProgressFromTotal } from './xp.js'
import './style.css'
import './fonte.css'
import { RPG_ENABLED, startFonte } from './fonte-sync.js'
import './home-web.css'
import { loadHomeSinglePr, renderHomeProfile } from './home-profile.js'
import { mountHomeWeb } from './home-web.js'
import { mountCalendar, maybeBirthOnboarding } from './calendar.js'
import { mountHomeToday } from './calendar-community.js'
import { calendarApi, clearCalendarReminders, syncCalendarReminders } from './calendar-api.js'
import './athlete-sprites.css'
import './athlete-sprites-motion.css'
import { athleteSpriteHtml } from './athlete-sprites.js'
import './theme-spider.css'
import './theme-athlete-cinematic.css'
import { renderCinematicAthleteProfile } from './athlete-cinematic-banner.js'
import './theme-noe-skybound.css'
import './theme-killian-yonko.css'
import './theme-timothee-covenant.css'
import './theme-benjamin.css'
import './theme-athletes-christmas.css'
import './training-ux.css'
import './coach-hq.css'
import { getRecentActivities, getCurrentActivityUserId, toggleActivityLike } from './activity.js'

import {
  startPresenceHeartbeat,
  stopPresenceHeartbeat,
} from './home-live.js'

import {
  createSbdLeaderboardState,
  isSbdLeaderboardLift,
  isSbdLeaderboardReps,
  loadSbdLeaderboard,
  renderSbdLeaderboard,
} from './sbd-leaderboard.js'

import {
  createStepsLeaderboardState,
  isStepsLeaderboardPeriod,
  isStepsLeaderboardYear,
  loadStepsLeaderboard,
  renderStepsLeaderboard,
} from './steps-leaderboard.js'

import {
  createDifficultyLeaderboardState,
  isDifficultyLeaderboardScope,
  loadDifficultyLeaderboard,
  renderDifficultyLeaderboard,
} from './difficulty-leaderboard.js'

/* GA V1.2 HOME LIVE + SPIDER ICONS V7 */

import {
  athletes,
} from './athletes.js'

import {
  getTimotheeVisitVerse,
  renderTimotheeThemeHero,
  renderTimotheeVersePanel,
} from './timothee-verses.js'


import {
  getCachedProgramForAthlete,
  getProgramForAthlete,
} from './program.js'

import {
  mountTraining,
} from './training.js'

import {
  getAthleteTheme,
} from './athlete-themes.js'

import {
  signIn,
  requestPasswordReset,
  getCurrentAuth,
  signOut,
} from './auth.js'

// Activation volontairement différée : le calendrier reste masqué jusqu'au lancement.
const ADVENT_CALENDAR_VISIBLE = false

const app =
  document.querySelector('#app')

let currentUser = null
let currentMember = null
let sbdLeaderboardState =
  createSbdLeaderboardState()
let stepsLeaderboardState =
  createStepsLeaderboardState()
let difficultyLeaderboardState =
  createDifficultyLeaderboardState()

let leaderboardMode = ''

function setAppBackdrop(
  athleteSlug = ''
) {
  const athleteTheme =
    athleteSlug
      ? getAthleteTheme(
          athleteSlug
        )
      : null

  document.body.dataset.appBackdrop =
    athleteTheme?.variant
      ? 'custom-athlete'
      : 'brigade'
}

let screenGeneration = 0
let unmountHomeWeb = null
let unmountHomeToday = null
let birthPromptUserId = null
let unmountCutV2 = null
let unmountCalendar = null
let unmountDiet = null
function clearAppHandlers() {
  unmountDiet?.()
  unmountDiet = null
  unmountHomeToday?.()
  unmountHomeToday = null
  unmountCalendar?.()
  unmountCalendar = null
  unmountCutV2?.()
  unmountCutV2 = null
  screenGeneration++
  unmountHomeWeb?.()
  unmountHomeWeb = null
  setAppBackdrop()

  app.onclick = null
  app.onchange = null
  app.oninput = null
  app.onsubmit = null
}

function normalizeSlug(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '')
}

function resolveAthleteIdFromMember() {
  if (!currentMember) {
    return null
  }

  const aliases = {
    anzalone: 'guillaume',
    guillaume: 'guillaume',
    guillaumeanzalone: 'guillaume',
    yannick: 'yann',
    yann: 'yann',
    theflop: 'flop',
    flop: 'flop',
    clarametaknight: 'metaknight',
  }

  const candidates = [
    currentMember.athlete_slug,
    currentMember.display_name,
    String(
      currentMember.email ||
      ''
    ).split('@')[0],
  ]
    .map(normalizeSlug)
    .filter(Boolean)

  for (const candidate of candidates) {
    const requested =
      aliases[candidate] ||
      candidate

    const exact =
      athletes.find(
        (athlete) => {
          const values = [
            athlete.id,
            athlete.slug,
            athlete.cloudSlug,
            athlete.name,
          ]
            .map(normalizeSlug)

          return (
            values.includes(
              requested
            ) ||
            values.includes(
              candidate
            )
          )
        }
      )

    if (exact) {
      return exact.id
    }
  }

  return null
}

function isOwnAthlete(
  athlete
) {
  const ownId =
    resolveAthleteIdFromMember()

  return Boolean(
    ownId &&
    athlete?.id === ownId
  )
}

function visibleAthletes() {
  if (
    currentMember?.role === 'coach' ||
    currentMember?.role === 'athlete'
  ) {
    const ownId =
      resolveAthleteIdFromMember()

    return athletes
      .slice()
      .sort((a, b) => {
        const aOwn =
          ownId &&
          a?.id === ownId
            ? 1
            : 0

        const bOwn =
          ownId &&
          b?.id === ownId
            ? 1
            : 0

        if (aOwn !== bOwn) {
          return bOwn - aOwn
        }

        return String(
          a?.name ||
          ''
        ).localeCompare(
          String(
            b?.name ||
            ''
          ),
          'fr',
          {
            sensitivity:
              'base',
          }
        )
      })
  }

  return []
}

function renderLoading() {
  clearAppHandlers()

  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <span class="eyebrow">
          GA COACHING · V2
        </span>

        <h1>
          Chargement…
        </h1>

        <p class="auth-copy">
          Vérification de ta session.
        </p>
      </section>
    </main>
  `
}

function renderSessionVerificationError(error) {
  clearAppHandlers()
  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <span class="eyebrow">GA COACHING · V2</span>
        <h1>Connexion interrompue</h1>
        <p class="auth-copy">La session n’a pas pu être vérifiée. Vérifie ta connexion puis réessaie. Ta session locale est conservée.</p>
        <p class="auth-message auth-message--error">${String(error?.message || 'Le serveur n’a pas répondu à temps.').replace(/[<>&"']/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[char]))}</p>
        <button class="auth-submit" data-action="retry-session" type="button">Réessayer</button>
        <button class="back-button" data-action="login-session" type="button">Retour à la connexion</button>
      </section>
    </main>
  `
  app.onclick = event => {
    const action = event.target.closest('[data-action]')?.dataset.action
    if (action === 'retry-session') void boot()
    if (action === 'login-session') renderLogin()
  }
}

function renderLogin(
  message = '',
  isError = false
) {
  clearWatch()
  startFonte(null)
  currentUser = null
  currentMember = null
  birthPromptUserId = null

  clearAppHandlers()

  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <div class="auth-brand">
          <span class="version">
            GA COACHING · V2
          </span>

          <h1>
            Connexion
          </h1>

          <p class="auth-copy">
            Connecte-toi avec le même compte
            que sur l'application actuelle.
          </p>
        </div>

        <form
          class="auth-form"
          id="loginForm"
        >
          <label class="auth-field">
            <span>E-mail</span>

            <input
              id="loginEmail"
              type="email"
              autocomplete="email"
              required
              placeholder="nom@email.com"
            >
          </label>

          <label class="auth-field">
            <span>Mot de passe</span>

            <input
              id="loginPassword"
              type="password"
              autocomplete="current-password"
              required
              placeholder="••••••••"
            >
          </label>

          <button
            class="auth-submit"
            type="submit"
          >
            Se connecter
          </button>
          <button type="button" class="auth-recovery-link" data-action="forgot-password">Mot de passe oublié ?</button>

          <p
            class="auth-message ${
              isError
                ? 'auth-message--error'
                : ''
            }"
            id="authMessage"
          >
            ${message}
          </p>
        </form>
      </section>
    </main>
  `

  app.onclick = event => {
    if (event.target.closest('[data-action="forgot-password"]')) {
      renderForgotPassword(document.querySelector('#loginEmail')?.value || '')
    }
  }

  app.onsubmit = async (
    event
  ) => {
    if (
      event.target.id !==
      'loginForm'
    ) {
      return
    }

    event.preventDefault()

    const email =
      document
        .querySelector(
          '#loginEmail'
        )
        ?.value || ''

    const password =
      document
        .querySelector(
          '#loginPassword'
        )
        ?.value || ''

    const button =
      event.target.querySelector(
        '.auth-submit'
      )

    const messageElement =
      document.querySelector(
        '#authMessage'
      )

    button.disabled = true
    button.textContent =
      'Connexion…'

    if (messageElement) {
      messageElement.textContent = ''
      messageElement.classList.remove(
        'auth-message--error'
      )
    }

    let result
    let signInTimeout
    try {
      result = await Promise.race([
        signIn(email, password),
        new Promise((_, reject) => {
          signInTimeout = setTimeout(() => reject(new Error('Le serveur de connexion ne répond pas. Réessaie dans un instant.')), 20_000)
        }),
      ])
    } catch (error) {
      clearTimeout(signInTimeout)
      button.disabled = false
      button.textContent = 'Se connecter'
      if (messageElement) {
        messageElement.textContent = error?.message || 'Connexion impossible. Vérifie ta connexion puis réessaie.'
        messageElement.classList.add('auth-message--error')
      }
      console.error('Échec de la tentative de connexion', error)
      return
    }
    clearTimeout(signInTimeout)

    if (result.error) {
      button.disabled = false
      button.textContent =
        'Se connecter'

      if (messageElement) {
        messageElement.textContent =
          result.error.message ||
          'Connexion impossible.'

        messageElement.classList.add(
          'auth-message--error'
        )
      }

      return
    }

    currentUser =
      result.user

    currentMember =
      result.member

    routeAuthenticatedUser()
  }
}

function renderForgotPassword(email = '') {
  clearAppHandlers()
  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <div class="auth-brand">
          <span class="version">GA COACHING · V2</span>
          <h1>Mot de passe oublié</h1>
          <p class="auth-copy">Récupère ton compte existant. Un lien sécurisé te permettra de choisir un nouveau mot de passe dans ton navigateur.</p>
        </div>
        <form class="auth-form" id="recoveryForm">
          <label class="auth-field">
            Adresse e-mail
            <input id="recoveryEmail" type="email" autocomplete="email" placeholder="nom@email.com" required>
          </label>
          <button class="auth-submit" type="submit">Envoyer le lien</button>
          <p class="auth-message" id="recoveryMessage" role="status" aria-live="polite"></p>
          <button class="auth-recovery-link" type="button" data-action="return-login">Retour à la connexion</button>
        </form>
      </section>
    </main>`
  const field = app.querySelector('#recoveryEmail')
  field.value = email
  app.onclick = event => {
    if (!event.target.closest('[data-action="return-login"]')) return
    const address = field.value
    renderLogin()
    const loginEmail = app.querySelector('#loginEmail')
    if (loginEmail) loginEmail.value = address
  }
  app.onsubmit = async event => {
    if (event.target.id !== 'recoveryForm') return
    event.preventDefault()
    const form = event.target
    const button = form.querySelector('[type="submit"]')
    const message = form.querySelector('#recoveryMessage')
    if (button.disabled) return
    button.disabled = true
    message.textContent = 'Envoi de la demande…'
    message.classList.remove('auth-message--error')
    const result = await requestPasswordReset(field.value)
    // The user may have returned to the login form while the request was running.
    if (!form.isConnected) return
    message.textContent = result.message
    message.classList.toggle('auth-message--error', !result.ok)
    button.disabled = result.ok
    if (result.ok) button.textContent = 'Demande envoyée'
  }
}

function renderPending() {
  clearAppHandlers()

  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <span class="eyebrow">
          COMPTE CONNECTÉ
        </span>

        <h1>
          Accès à valider
        </h1>

        <p class="auth-copy">
          Ton compte Supabase est bien connecté,
          mais son accès GA Coaching n'est pas encore
          autorisé dans app_users.
        </p>

        <button
          class="auth-submit"
          data-action="logout"
        >
          Se déconnecter
        </button>
      </section>
    </main>
  `

  app.onclick =
    handleLogoutClick
}

function renderNoAthlete() {
  clearAppHandlers()

  app.innerHTML = `
    <main class="app-shell auth-shell">
      <section class="auth-card">
        <span class="eyebrow">
          PROFIL ATHLÈTE
        </span>

        <h1>
          Profil introuvable
        </h1>

        <p class="auth-copy">
          Ton compte est bien autorisé,
          mais athlete_slug ne correspond
          à aucun profil importé dans la V2.
        </p>

        <button
          class="auth-submit"
          data-action="logout"
        >
          Se déconnecter
        </button>
      </section>
    </main>
  `

  app.onclick =
    handleLogoutClick
}

async function handleLogoutClick(
  event
) {
  const action =
    event.target.closest(
      '[data-action]'
    )

  if (
    action?.dataset.action !==
    'logout'
  ) {
    return
  }

  stopPresenceHeartbeat()
  await signOut()
  renderLogin(
    'Tu es déconnecté.'
  )
}

function routeAuthenticatedUser() {
  if (
    !currentUser ||
    !currentMember ||
    !currentMember.role ||
    currentMember.role ===
      'pending'
  ) {
    renderPending()
    return
  }

  startFonte(currentMember)
  startPresenceHeartbeat({
    userId:
      currentUser?.id,
    member:
      currentMember,
  })

  if (
    currentMember.role ===
    'athlete'
  ) {
    const athleteId =
      resolveAthleteIdFromMember()

    if (!athleteId) renderNoAthlete()
    else renderHome()
    const generation = screenGeneration
    const userId = currentUser.id
    if (birthPromptUserId !== userId) {
      birthPromptUserId = userId
      void maybeBirthOnboarding(app, userId, () => screenGeneration === generation && currentUser?.id === userId)
    }
    return
  }

  renderHome()
}

async function refreshCalendarReminders(userId) {
  try {
    const result = await calendarApi('notifications')
    if (currentUser?.id === userId) await syncCalendarReminders(userId, result)
  } catch { /* Calendar availability must not block coaching. */ }
}

function openCalendar(initial = 'calendar', eventKey = null) {
  clearAppHandlers()
  unmountCalendar = mountCalendar(app, { member: currentMember, user: currentUser, initial, eventKey, onBack: renderHome })
}


function homeProgressSlug() {
  let slug =
    currentMember?.athlete_slug ||
    currentMember?.athleteSlug ||
    ''

  if (
    !slug &&
    currentMember?.role === 'athlete'
  ) {
    const athletes =
      visibleAthletes()

    if (athletes.length === 1) {
      slug =
        athletes[0]?.slug ||
        athletes[0]?.id ||
        ''
    }
  }

  return String(slug || '')
    .trim()
    .toLowerCase()
}

function formatXpValue(
  value,
  digits = 1
) {
  return Number(value || 0)
    .toLocaleString(
      'fr-FR',
      {
        maximumFractionDigits:
          digits,
      }
    )
}

function homeXpCardHtml(
  progress
) {
  const xp =
    Number(
      progress?.xp_total || 0
    )

  const calculated =
    xpProgressFromTotal(xp)

  const level =
    Math.max(
      1,
      Math.floor(
        Number(
          progress?.level || 1
        )
      ),
      calculated.level
    )

  const into =
    calculated.into

  const cost =
    Math.max(
      1,
      calculated.cost
    )

  const percent =
    Math.max(
      0,
      Math.min(
        100,
        into / cost * 100
      )
    )

  const gl =
    Number(
      progress?.gl_points || 0
    )

  const multiplier =
    Number(
      progress?.gl_multiplier || 1
    )

  const gold =
    Number(
      progress?.gold_balance || 0
    )

  const packs =
    Number(
      progress?.unopened_packs || 0
    )

  return `
    <div class="home-xp-head">
      <div>
        <span class="home-xp-label">
          PROGRESSION RPG
        </span>

        <strong>
          Niveau ${level}
        </strong>
      </div>

      <span class="home-xp-pack">
        🎁 ${formatXpValue(packs, 0)}
      </span>
    </div>

    <div class="home-xp-total">
      ${formatXpValue(xp, 1)}
      <small>
        XP au total
      </small>
    </div>

    <div class="home-xp-progress">
      <span
        style="width:${percent}%"
      ></span>
    </div>

    <div class="home-xp-next">
      <span>
        ${formatXpValue(into, 1)}
        /
        ${formatXpValue(cost, 0)}
        XP
      </span>

      <span>
        Niveau ${level + 1}
      </span>
    </div>

    <div class="home-xp-stats">
      <div>
        <b>
          ${gl > 0
            ? formatXpValue(gl, 1)
            : '—'}
        </b>
        <span>GL Points</span>
      </div>

      <div>
        <b>
          ×${formatXpValue(
            multiplier,
            2
          )}
        </b>
        <span>Coefficient GL</span>
      </div>

      <div>
        <b>
          🪙 ${formatXpValue(
            gold,
            0
          )}
        </b>
        <span>Gold</span>
      </div>

      <div>
        <b>
          🎁 ${formatXpValue(
            packs,
            0
          )}
        </b>
        <span>Packs</span>
      </div>
    </div>
  `
}

async function loadHomeProgress() {
  const container =
    document.querySelector(
      '[data-home-xp]'
    )

  if (!container) {
    return
  }

  const slug =
    homeProgressSlug()

  if (!slug) {
    container.innerHTML = `
      <div class="home-xp-empty">
        <strong>
          Progression RPG
        </strong>

        <span>
          Les statistiques XP apparaissent
          ici sur un profil athlète.
        </span>
      </div>
    `

    return
  }

  try {
    const progress =
      await getAthleteProgress(
        slug
      )

    if (!progress) {
      container.innerHTML =
        homeXpCardHtml({
          xp_total: 0,
          level: 1,
          unopened_packs: 0,
          gl_points: 0,
          gl_multiplier: 1,
          gold_balance: 0,
        })

      return
    }

    container.innerHTML =
      homeXpCardHtml(
        progress
      )
  } catch (error) {
    console.error(
      'Progression accueil impossible :',
      error
    )

    container.innerHTML = `
      <div class="home-xp-empty">
        Progression RPG indisponible.
      </div>
    `
  }
}

function homeCardArt(name) {
  return `<span class="home-card-art home-card-art--${name}" aria-hidden="true" style="background-image:url('${import.meta.env.BASE_URL}home-icons/${name}-v2.png')"></span>`
}

function renderHome() {
  clearAppHandlers()
  const homeAthletes = visibleAthletes()
  const profileAthlete = homeAthletes.find(athlete => isOwnAthlete(athlete))
  const ownSessionAthlete = currentMember?.role === 'athlete'
    ? profileAthlete
    : null

  app.innerHTML = `
    <main class="app-shell home-christmas home-game-menu">
      <header class="home-profile-bar">${renderHomeProfile(currentMember, profileAthlete)}<button class="home-calendar-profile" data-action="calendar-profile" type="button">Profil</button></header>
      <div class="home-profile-summary">
        <article class="home-single-pr" data-home-single-pr aria-live="polite" hidden></article>
        <div data-home-today aria-live="polite" hidden></div>
        <section class="home-web" data-home-web aria-labelledby="home-web-title"></section>
      </div>

      <section class="cards">
        ${ownSessionAthlete ? `
          <button class="card home-quick-session" data-action="my-session" type="button">
            <span class="card-icon" aria-hidden="true">⚡</span>
            <div>
              <strong>Reprendre ma séance</strong>
              <span>${ownSessionAthlete.name} · Accès direct à ma programmation</span>
            </div>
            <span class="arrow" aria-hidden="true">›</span>
          </button>
        ` : ''}
        <button
          class="card home-card--illustrated"
          data-action="athletes"
        >
          ${homeCardArt('athletes')}

          <div>
            <strong>
              Athlètes
            </strong>

            <span>Vos programmations</span>
          </div>

          <span class="arrow">
            ›
          </span>
        </button>

        <button class="card home-card--illustrated" data-action="calendar" type="button">
          <img class="home-calendar-icon" src="${import.meta.env.BASE_URL}calendar-pixel/calendar.png" alt="">
          <div><strong>CALENDRIER ET RDV</strong><span>Emploi du temps · Rendez-vous</span></div>
          <span class="arrow" aria-hidden="true">›</span>
        </button>

        ${ADVENT_CALENDAR_VISIBLE ? `
        <button
          class="card"
          data-action="advent-day19"
          type="button"
        >
          <span class="card-icon" aria-hidden="true">🎁</span>
          <div>
            <strong>Calendrier de l'Avent</strong>
            <span>Jour 19 · Ta prochaine carte TCG · ${currentMember?.role === 'coach' ? 'Réponses de l’équipe' : 'Ton message au coach'}</span>
          </div>
          <span class="arrow" aria-hidden="true">›</span>
        </button>
        ` : ''}

        ${currentMember?.role === 'coach' ? `
        <button class="card home-card--illustrated" data-action="coach-hq" type="button">
          ${homeCardArt('coach-hq')}
          <div>
            <strong>Coach HQ</strong>
            <span>La tour d’observation</span>
          </div>
          <span class="arrow" aria-hidden="true">›</span>
        </button>
        ` : ''}

        <button
          class="card home-card--illustrated"
          data-action="courses"
          type="button"
        >
          ${homeCardArt('courses')}
          <div>
            <strong>Cours</strong>
            <span>Les cours de Guillaume</span>
          </div>
          <span class="arrow" aria-hidden="true">›</span>
        </button>

        <button
          class="card home-card--illustrated"
          data-action="diet"
          type="button"
        >
          <span class="home-card-art home-card-art--diet" aria-hidden="true" style="background-image:url('${import.meta.env.BASE_URL}diet-pixel/diet.png')"></span>

          <div>
            <strong>
              Diète
            </strong>

            <span>
              Daily Diète · CUT
            </span>
          </div>

          <span class="arrow">
            ›
          </span>
        </button>

                ${
          currentMember?.role === 'coach'
            ? `
        <button
          class="card home-card--illustrated"
          data-action="program-editor"
          type="button"
        >
          ${homeCardArt('importer')}

          <div>
            <strong>
              Importateur Coach
            </strong>

            <span>
              Outil pour passer de Sheets à l’app
            </span>
          </div>

          <span class="arrow">
            ›
          </span>
        </button>
              `
            : ''
        }
        <button
          class="card home-card--illustrated"
          data-action="game"
        >
          ${homeCardArt('game')}

          <div>
            <strong>
              Jeu
            </strong>

            <span>
              Le jeu du groupe de coaching
            </span>
          </div>

          <span class="arrow">
            ›
          </span>
        </button>

        <button
          class="card home-card--illustrated"
          data-action="leaderboard"
          type="button"
        >
          ${homeCardArt('leaderboard')}

          <div>
            <strong>
              Leaderboards
            </strong>

            <span>
              Classement du groupe
            </span>
          </div>

          <span class="arrow">
            ›
          </span>
        </button>
      </section>

    </main>
  `

  void loadHomeSinglePr(app.querySelector('[data-home-single-pr]'), profileAthlete, homeAthletes)
  const calendarUserId = currentUser?.id
  let lastReminderRefresh = 0
  const refreshReminders = () => {
    if (!calendarUserId || currentUser?.id !== calendarUserId || Date.now() - lastReminderRefresh < 30000) return
    lastReminderRefresh = Date.now()
    void refreshCalendarReminders(calendarUserId)
  }
  unmountHomeToday = mountHomeToday(app.querySelector('[data-home-today]'), {
    onDetail: key => openCalendar('today-detail', key), onResume: refreshReminders
  })
  refreshReminders()
  unmountHomeWeb = mountHomeWeb(app.querySelector('[data-home-web]'), homeAthletes, {
    activeMinutes: import.meta.env.VITE_HOME_WEB_ACTIVE_MINUTES,
  })

  app.onclick = async (
    event
  ) => {
    const action =
      event.target.closest(
        '[data-action]'
      )

    if (!action) {
      return
    }

    if (
      action.dataset.action ===
      'logout'
    ) {
      stopPresenceHeartbeat()
      await clearCalendarReminders()
      await signOut()

      renderLogin(
        'Tu es déconnecté.'
      )

      return
    }

    if (action.dataset.action === 'calendar' || action.dataset.action === 'calendar-profile') {
      openCalendar(action.dataset.action === 'calendar-profile' ? 'profile' : 'calendar')
      return
    }

    if (action.dataset.action === 'my-session' && ownSessionAthlete) {
      await openAthlete(ownSessionAthlete.id)
      return
    }

    if (
      action.dataset.action ===
      'athletes'
    ) {
      renderAthletes()
    }

    if (
      action.dataset.action ===
      'home-live-tab'
    ) {
      const tab =
        action.dataset.tab

      app.querySelectorAll(
        '[data-action="home-live-tab"]'
      ).forEach(button => {
        const active =
          button.dataset.tab === tab

        button.classList.toggle(
          'active',
          active
        )
        button.setAttribute(
          'aria-selected',
          String(active)
        )
      })

      app.querySelectorAll(
        '[data-home-live-panel]'
      ).forEach(panel => {
        const active =
          panel.dataset.homeLivePanel === tab

        panel.hidden = !active
        panel.classList.toggle(
          'active',
          active
        )
      })

      return
    }


    if (action.dataset.action === 'coach-hq' && currentMember?.role === 'coach') {
      clearAppHandlers()
      mountCoachHQ(app, {
        member: currentMember,
        onBack: renderHome,
        onDiet: slug => void renderDietScreen(slug),
        onOpenAthlete: slug => {
          const selected = visibleAthletes().find(athlete =>
            [athlete.id, athlete.slug, athlete.cloudSlug]
              .some(value => String(value || '').toLowerCase() === slug)
          )
          if (selected) void openAthlete(selected.id)
          else renderAthletes()
        },
      })
      return
    }

    if (action.dataset.action === 'courses') {
      clearAppHandlers()
      mountCourses(app, renderHome)
      return
    }

    if (ADVENT_CALENDAR_VISIBLE && action.dataset.action === 'advent-day19') {
      clearAppHandlers()
      mountAdventDay19(app, {
        member: currentMember,
        user: currentUser,
        onBack: renderHome,
      })
      return
    }

    if (action.dataset.action === 'diet') {
      await renderDietScreen()
      return
    }

    if (action.dataset.action === 'cut') {
      await renderCutScreen()
      return
    }

    if (
      action.dataset.action ===
      'program-editor'
    ) {
      renderProgramEditorScreen()
      return
    }

    if (
      action.dataset.action === 'game' ||
      action.dataset.action === 'rpg'
    ) {
      await renderRpgScreen(renderHome)
      return
    }

    if (
      action.dataset.action ===
      'leaderboard'
    ) {
      await renderSbdLeaderboardScreen()
      return
    }

    if (
      action.dataset.action === 'activity'
    ) {
      await renderActivities()
      return
    }
  }
}


async function renderSbdLeaderboardScreen() {
  clearAppHandlers()
  const self = currentMember?.athlete_slug
  // Only an unconfigured loopback dev server gets the isolated preview.
  // Explicit true / false always use the normal feature flag path.
  const previewFonte = import.meta.env.DEV && import.meta.env.VITE_RPG_ENABLED === undefined
    && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    && currentMember?.user_id && ['coach', 'athlete'].includes(currentMember.role)

  const renderLeaderboardBody =
    () => {
      if (
        leaderboardMode ===
        'steps'
      ) {
        return renderStepsLeaderboard({
          self,
          state:
            stepsLeaderboardState,
        })
      }

      if (
        leaderboardMode ===
        'difficulty'
      ) {
        return renderDifficultyLeaderboard({
          self,
          state:
            difficultyLeaderboardState,
        })
      }

      if (
        leaderboardMode ===
        'gl'
      ) {
        return renderSbdLeaderboard({
          self,
          state:
            sbdLeaderboardState,
        })
      }

      return ''
    }

  app.innerHTML = `
    <main class="app-shell leaderboard-shell">
      <header class="topbar">
        <button
          class="back-button"
          data-action="home"
          type="button"
        >
          ← Accueil
        </button>

        <div>
          <span class="version">LA BRIGADE DE L’ARAIGNÉE</span>
          <h1>Classements</h1>
        </div>
      </header>
      ${RPG_ENABLED || previewFonte ? '<div data-fonte-nav></div><div data-fonte-panel hidden></div>' : ''}

      <div
        class="sbd-leaderboard__lifts leaderboard-choices"
        role="tablist"
        aria-label="Type de classement"
      >
        <button
          type="button"
          role="tab"
          class="${leaderboardMode === 'gl' ? 'active' : ''}"
          aria-selected="${leaderboardMode === 'gl' ? 'true' : 'false'}"
          data-action="leaderboard-mode"
          data-mode="gl"
        >
          <b>Force · GL</b>
          <span>Squat, bench et soulevé de terre</span>
        </button>

        <button
          type="button"
          role="tab"
          class="${leaderboardMode === 'steps' ? 'active' : ''}"
          aria-selected="${leaderboardMode === 'steps' ? 'true' : 'false'}"
          data-action="leaderboard-mode"
          data-mode="steps"
        >
          <b>Pas</b>
          <span>Du jour à l’année</span>
        </button>

        <button
          type="button"
          role="tab"
          class="${leaderboardMode === 'difficulty' ? 'active' : ''}"
          aria-selected="${leaderboardMode === 'difficulty' ? 'true' : 'false'}"
          data-action="leaderboard-mode"
          data-mode="difficulty"
        >
          <b>Difficulté</b>
          <span>Bloc ou semaine en cours</span>
        </button>
      </div>

      <div data-leaderboard-body>
        ${renderLeaderboardBody()}
      </div>
    </main>
  `

  const shell = app.querySelector('.leaderboard-shell')
  if (RPG_ENABLED || previewFonte) {
    void import('./fonte-board.js').then(async ({ mountFonte }) => {
      const demo = import.meta.env.DEV && previewFonte ? (await import('./fonte-demo.json')).default : null
      if (shell.isConnected) await mountFonte(shell, demo)
    }).catch(() => {
      if (shell.isConnected) shell.querySelector('[data-fonte-nav]').textContent = 'Mode RPG indisponible pour le moment.'
    })
  }

  const rerender = () => {
    shell.classList.toggle('leaderboard-start', !leaderboardMode)
    app
      .querySelectorAll(
        '[data-action="leaderboard-mode"]'
      )
      .forEach(button => {
        const active =
          button.dataset.mode ===
          leaderboardMode

        button.classList.toggle(
          'active',
          active
        )

        button.setAttribute(
          'aria-selected',
          String(active)
        )
      })

    const container =
      app.querySelector(
        '[data-leaderboard-body]'
      )

    if (container) {
      container.innerHTML =
        renderLeaderboardBody()
    }
  }

  const loadActiveLeaderboard =
    async ({
      force = false,
    } = {}) => {
      if (
        leaderboardMode ===
        'steps'
      ) {
        await loadStepsLeaderboard({
          state:
            stepsLeaderboardState,
          athletes:
            visibleAthletes(),
          force,
        })
        return
      }

      if (
        leaderboardMode ===
        'difficulty'
      ) {
        await loadDifficultyLeaderboard({
          state:
            difficultyLeaderboardState,
          athletes:
            visibleAthletes(),
          force,
        })
        return
      }

      await loadSbdLeaderboard({
        state:
          sbdLeaderboardState,
        athletes:
          visibleAthletes(),
        force,
      })
    }

  app.onclick = async event => {
    const action =
      event.target.closest(
        '[data-action]'
      )

    if (!action) return

    if (
      action.dataset.action ===
      'home'
    ) {
      renderHome()
      return
    }

    if (
      action.dataset.action ===
      'leaderboard-mode'
    ) {
      const requested =
        action.dataset.mode

      const nextMode =
        [
          'gl',
          'steps',
          'difficulty',
        ].includes(
          requested
        )
          ? requested
          : 'gl'

      if (
        nextMode ===
        leaderboardMode
      ) {
        return
      }

      leaderboardMode =
        nextMode

      localStorage.setItem(
        'ga-leaderboard-mode-v1',
        leaderboardMode
      )

      rerender()
      await loadActiveLeaderboard()
      rerender()
      return
    }

    if (
      action.dataset.action ===
      'leaderboard-lift'
    ) {
      if (
        isSbdLeaderboardLift(
          action.dataset.lift
        )
      ) {
        sbdLeaderboardState.lift =
          action.dataset.lift
        rerender()
      }
      return
    }

    if (
      action.dataset.action ===
      'leaderboard-reps'
    ) {
      if (
        isSbdLeaderboardReps(
          action.dataset.reps
        )
      ) {
        sbdLeaderboardState.reps =
          Number(
            action.dataset.reps
          )
        rerender()
      }
      return
    }

    if (
      action.dataset.action ===
      'leaderboard-refresh'
    ) {
      rerender()

      await loadSbdLeaderboard({
        state:
          sbdLeaderboardState,
        athletes:
          visibleAthletes(),
        force: true,
      })

      rerender()
      return
    }

    if (
      action.dataset.action ===
      'steps-period'
    ) {
      const period =
        action.dataset.period

      if (
        isStepsLeaderboardPeriod(
          period
        ) &&
        stepsLeaderboardState.period !==
          period
      ) {
        stepsLeaderboardState.period =
          period

        localStorage.setItem(
          'ga-steps-period-v2',
          period
        )

        stepsLeaderboardState.loaded =
          false
        stepsLeaderboardState.rows =
          []

        rerender()

        await loadStepsLeaderboard({
          state:
            stepsLeaderboardState,
          athletes:
            visibleAthletes(),
          force: true,
        })

        rerender()
      }

      return
    }

    if (
      action.dataset.action ===
      'steps-year'
    ) {
      const year =
        Number(
          action.dataset.year
        )

      if (
        isStepsLeaderboardYear(
          year
        ) &&
        Number(
          stepsLeaderboardState.year
        ) !==
          year
      ) {
        stepsLeaderboardState.year =
          year

        localStorage.setItem(
          'ga-steps-year-v2',
          String(year)
        )

        stepsLeaderboardState.loaded =
          false
        stepsLeaderboardState.rows =
          []

        rerender()

        await loadStepsLeaderboard({
          state:
            stepsLeaderboardState,
          athletes:
            visibleAthletes(),
          force: true,
        })

        rerender()
      }

      return
    }

    if (
      action.dataset.action ===
      'steps-leaderboard-refresh'
    ) {
      rerender()

      await loadStepsLeaderboard({
        state:
          stepsLeaderboardState,
        athletes:
          visibleAthletes(),
        force: true,
      })

      rerender()
      return
    }

    if (
      action.dataset.action ===
      'difficulty-scope'
    ) {
      const scope =
        action.dataset.scope

      if (
        isDifficultyLeaderboardScope(
          scope
        ) &&
        difficultyLeaderboardState.scope !==
          scope
      ) {
        difficultyLeaderboardState.scope =
          scope

        localStorage.setItem(
          'ga-difficulty-leaderboard-scope-v1',
          scope
        )

        rerender()
      }

      return
    }

    if (
      action.dataset.action ===
      'difficulty-leaderboard-refresh'
    ) {
      rerender()

      await loadDifficultyLeaderboard({
        state:
          difficultyLeaderboardState,
        athletes:
          visibleAthletes(),
        force: true,
      })

      rerender()
    }
  }

  /*
   * Aucun leaderboard n'est chargé automatiquement.
   * Chaque requête Supabase démarre uniquement après
   * un clic explicite sur GL, Steps ou Difficulté.
   */
  rerender()
}


async function renderDietScreen(slug = '') {
  clearAppHandlers()
  const generation = screenGeneration
  app.innerHTML = '<main class="app-shell"><p role="status">Ouverture de la diète…</p></main>'
  try {
    const { mountDiet } = await import('./diet/diet.js')
    if (generation !== screenGeneration) return
    unmountDiet = mountDiet(app, {
      member: currentMember, user: currentUser, initialSlug: slug,
      onBack: renderHome, onCut: () => renderCutScreen()
    })
  } catch {
    if (generation !== screenGeneration) return
    app.innerHTML = '<main class="app-shell"><p>Chargement indisponible. Vérifie ta connexion.</p><button class="back-button">Accueil</button></main>'
    app.querySelector('button').onclick = renderHome
  }
}

async function renderCutScreen(legacy = false) {
  clearAppHandlers()

  const list =
    visibleAthletes()

  const ownId =
    resolveAthleteIdFromMember()

  const ownAthlete =
    list.find(
      athlete =>
        athlete.id === ownId
    )

  const ownSlug =
    String(
      ownAthlete?.cloudSlug ||
      ownAthlete?.slug ||
      ownAthlete?.id ||
      currentMember?.athlete_slug ||
      ''
    )

  const isCoach =
    currentMember?.role ===
      'coach'

  if (!legacy) {
    unmountCutV2 = mountCutV2(app, {
      athletes: list,
      initialSlug: ownSlug || (isCoach ? list[0]?.cloudSlug || list[0]?.id || '' : ''),
      isCoach,
      onBack: renderHome,
      onLegacy: () => renderCutScreen(true),
    })
    return
  }

  await mountCut(
    app,
    {
      athletes:list,

      initialSlug:
        isCoach
          ? (
              list[0]?.cloudSlug ||
              list[0]?.id ||
              ''
            )
          : ownSlug,

      allowAthleteSelection:
        isCoach,

      onBack:
        renderHome,
    }
  )
}


// L'ancien hub TCG est archivé. Le jeu ouvre directement le RPG.

async function renderRpgScreen(
  onBack = renderHome
) {
  clearAppHandlers()

  const list =
    visibleAthletes()

  const ownId =
    resolveAthleteIdFromMember()

  const ownAthlete =
    list.find(
      (athlete) =>
        athlete.id === ownId
    )

  const ownSlug =
    String(
      ownAthlete?.cloudSlug ||
      ownAthlete?.slug ||
      ownAthlete?.id ||
      currentMember?.athlete_slug ||
      ''
    )

  const isCoach =
    currentMember?.role === 'coach'

  const generation = screenGeneration
  app.innerHTML = '<main class="app-shell"><p role="status">Chargement de Valebrume…</p><button type="button" data-action="rpg-back">Retour</button></main>'
  app.querySelector('[data-action="rpg-back"]')?.addEventListener('click', onBack)
  let mountRpg
  try { ({ mountRpg } = await import('./rpg.js')) } catch {
    if (generation === screenGeneration) {
      app.querySelector('[role="status"]').textContent = 'Impossible de charger le jeu. Réessaie depuis l’accueil.'
    }
    return
  }
  if (generation !== screenGeneration) return
  await mountRpg(
    app,
    {
      athletes: list,

      initialSlug:
        isCoach
          ? ''
          : ownSlug,

      allowAthleteSelection:
        isCoach,

      canEditAthlete:
        (slug) => {
          if (isCoach) {
            return true
          }

          return (
            normalizeSlug(slug) ===
            normalizeSlug(ownSlug)
          )
        },

      onBack,
    }
  )
}

function escapeActivityHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function formatActivityDate(value) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat(
    'fr-FR',
    {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }
  ).format(date)
}


/* PROGRAM IMPORTER V1 */

function renderProgramEditorScreen() {
  if (
    currentMember?.role !==
    'coach'
  ) {
    renderHome()
    return
  }

  clearAppHandlers()

  mountProgramEditor(
    app,
    {
      athletes:
        visibleAthletes(),

      onBack:
        () => {
          renderHome()
        },
    }
  )
}

async function renderActivities() {
  clearAppHandlers()

  app.innerHTML = `
    <main class="app-shell">
      <header class="topbar activity-topbar">
        <button
          class="back-button"
          data-action="home"
          type="button"
        >
          &lsaquo; Accueil
        </button>

        <h1>Activit&eacute;s</h1>
      </header>

      <section class="hero activity-hero">
        <span class="eyebrow">
          FIL D'ACTIVIT&Eacute;
        </span>

        <h2>
          Les derni&egrave;res performances
        </h2>
      </section>

      <section class="cloud-feed">
        <div class="cloud-feed-empty">
          Chargement...
        </div>
      </section>
    </main>
  `

  app.onclick = async (event) => {
    const action = event.target.closest('[data-action]')

    if (!action) return

    if (action.dataset.action === 'home') {
      renderHome()
      return
    }

    if (action.dataset.action === 'activity-like') {
      const activityId = action.dataset.activityId
      const liked = action.dataset.liked === '1'

      action.disabled = true

      try {
        await toggleActivityLike(activityId, liked)
        await renderActivities()
      } catch (error) {
        console.error('Erreur like:', error)
        action.disabled = false
      }
    }
  }

  try {
    const activities =
      await getRecentActivities(50)

    const userId =
      await getCurrentActivityUserId()

    const feed =
      document.querySelector('.cloud-feed')

    if (!feed) return

    if (!activities.length) {
      feed.innerHTML = `
        <div class="cloud-feed-empty">
          Aucune activit&eacute; pour le moment.
        </div>
      `
      return
    }

    feed.innerHTML = activities.map((activity) => {
      const reps =
        activity.actual_reps ??
        activity.reps

      const details = [
        activity.load_kg != null
          ? `${activity.load_kg} kg`
          : '',
        reps != null
          ? `${reps} reps`
          : '',
        activity.rpe != null
          ? `RPE ${activity.rpe}`
          : '',
        activity.new_pr
          ? 'Nouveau PR'
          : ''
      ].filter(Boolean).join(' &middot; ')

      const isPr =
        activity.activity_type === 'pr' ||
        activity.activity_type === 'accessory_pr' ||
        Boolean(activity.new_pr)

      const likes =
        Array.isArray(activity.activity_likes)
          ? activity.activity_likes
          : []

      const liked =
        Boolean(
          userId &&
          likes.some(
            (like) => like.user_id === userId
          )
        )

      return `
        <article class="cloud-activity${isPr ? ' cloud-activity-pr' : ''}">
          <div class="cloud-activity-emoji">
            ${escapeActivityHtml(
              activity.athlete_emoji || '\u{1F3CB}\uFE0F'
            )}
          </div>

          <div class="cloud-activity-body">
            <div class="cloud-activity-text">
              <strong>
                ${isPr ? '<span class="activity-pr-badge">PR</span>' : ''}
                ${escapeActivityHtml(
                  activity.athlete_name ||
                  activity.athlete_slug ||
                  'Athlete'
                )}
              </strong>

              <span>
                ${escapeActivityHtml(
                  activity.exercise_name ||
                  activity.details_text ||
                  'Entrainement'
                )}
              </span>
            </div>

            <div class="cloud-activity-meta">
              <span>${details}</span>
              <span>
                ${formatActivityDate(activity.created_at)}
              </span>
            </div>

            <button
              class="cloud-like${liked ? ' liked' : ''}"
              data-action="activity-like"
              data-activity-id="${activity.id}"
              data-liked="${liked ? '1' : '0'}"
              type="button"
            >
              ${liked ? '&#9829;' : '&#9825;'}
              ${likes.length}
            </button>
          </div>
        </article>
      `
    }).join('')
  } catch (error) {
    console.error(error)

    const feed =
      document.querySelector('.cloud-feed')

    if (feed) {
      feed.innerHTML = `
        <div class="cloud-feed-empty">
          Impossible de charger les activit&eacute;s.
        </div>
      `
    }
  }
}


function athleteChoiceAvatarHtml(
  athlete
) {
  const src = athlete?.profileImage

  if (!src) {
    return `
      <span class="athlete-choice-fallback">
        ${athlete?.emoji || '???'}
      </span>
    `
  }

  return `
    <img
      src="${src}"
      alt=""
      loading="lazy"
    >
  `
}


/* ATHLETE PROGRAM CARD META V3 */

function normalizeArray(value) {
  return Array.isArray(value) ? value : []
}

function countExerciseSets(exercise) {
  if (Array.isArray(exercise?.sets)) {
    return exercise.sets.length
  }

  if (Array.isArray(exercise?.series)) {
    return exercise.series.length
  }

  const numericSets = Number(
    exercise?.setCount ??
    exercise?.setsCount ??
    exercise?.numberOfSets
  )

  return Number.isFinite(numericSets)
    ? numericSets
    : 0
}

function summarizeAthleteProgram(program) {
  const directBlocks = normalizeArray(program?.blocks)

  const blocks = directBlocks.length
    ? directBlocks
    : [{
        weeks: normalizeArray(program?.weeks),
      }]

  const lastBlock = blocks[blocks.length - 1] || {}
  const weeks = normalizeArray(lastBlock?.weeks)

  let totalSets = 0
  let totalDays = 0

  for (const week of weeks) {
    const days = normalizeArray(
      week?.days ??
      week?.sessions
    )

    totalDays += days.length

    for (const day of days) {
      const exercises = normalizeArray(
        day?.exercises ??
        day?.items
      )

      for (const exercise of exercises) {
        totalSets += countExerciseSets(exercise)
      }
    }
  }

  const blockNumber = blocks.length
  const weekCount = weeks.length

  const declaredCurrentWeek = Number(
    program?.currentWeek ??
    program?.current_week ??
    lastBlock?.currentWeek ??
    lastBlock?.current_week
  )

  const currentWeek =
    Number.isFinite(declaredCurrentWeek) &&
    declaredCurrentWeek > 0
      ? Math.min(declaredCurrentWeek, Math.max(weekCount, 1))
      : null

  return {
    primary: currentWeek
      ? 'Bloc ' +
        blockNumber +
        ' · Semaine ' +
        currentWeek +
        '/' +
        Math.max(weekCount, currentWeek)
      : 'Dernier bloc ' +
        blockNumber +
        ' · ' +
        weekCount +
        ' semaine' +
        (weekCount === 1 ? '' : 's'),

    secondary:
      'Total bloc : ' +
      totalSets +
      ' series · ' +
      totalDays +
      ' seance' +
      (totalDays === 1 ? '' : 's'),
  }
}

function buildAthleteCardMeta(list) {
  const entries = list.map(athlete => {
    const program =
      getCachedProgramForAthlete(
        athlete.id
      )

    if (program) {
      return [
        athlete.id,
        summarizeAthleteProgram(program),
      ]
    }

    const blockCount =
      Math.max(
        1,
        Number(
          athlete.blockCount
        ) || 1
      )

    return [
      athlete.id,
      {
        primary:
          blockCount +
          ' bloc' +
          (blockCount === 1 ? '' : 's'),
        secondary:
          'Ouvrir pour charger',
      },
    ]
  })

  return new Map(entries)
}

async function renderAthletes() {
  clearAppHandlers()

  const list =
    visibleAthletes()

  

  const athleteCardMeta =
    buildAthleteCardMeta(
      list
    )

  app.innerHTML = `
    <main class="app-shell athletes-christmas">
      <div class="ga-menu-snowfall" aria-hidden="true"></div>
      <header class="topbar">
        <div>
          <span class="version">
            GA COACHING · V2
          </span>

          <h1>
            Athlètes
          </h1>
        </div>

        <button
          class="back-button"
          data-action="home"
        >
          ← Accueil
        </button>
      </header>

      <section
        class="hero athletes-hero"
      >
        <div class="xmas-scene" aria-hidden="true">
          <svg viewBox="0 0 210 210" fill="none" focusable="false">
            <defs>
              <linearGradient id="ga-xmas-tree" x1="104" y1="20" x2="150" y2="185" gradientUnits="userSpaceOnUse">
                <stop stop-color="#467963"/>
                <stop offset="1" stop-color="#123b2b"/>
              </linearGradient>
            </defs>
            <circle cx="158" cy="43" r="28" fill="#d4e4d4" opacity=".08"/>
            <path d="M4 166 39 103 72 166Z M14 182 39 122 66 182Z" fill="#275244" opacity=".55"/>
            <path d="M154 163 184 95 210 163Z M145 182 184 116 221 182Z" fill="#275244" opacity=".64"/>
            <path d="M-9 187Q39 174 79 187T219 184V217H-9Z" fill="#b7d2c8" opacity=".25"/>
            <path d="M103 164H118V193H103Z" fill="#70523a"/>
            <path d="M110 27 77 81H91L58 130H79L41 179H181L143 130H163L130 81H144Z" fill="url(#ga-xmas-tree)" stroke="#80ad88" stroke-opacity=".46" stroke-linejoin="round"/>
            <path d="M110 28 77 81H91L110 73 130 81H144Z M58 130H79L109 116 143 130H163L151 112 110 107 70 112Z M41 179H181L170 165 109 172 55 164Z" fill="#e0f0e4" opacity=".72"/>
            <path d="M88 83Q116 114 148 114M68 132Q115 161 159 146" stroke="#f4d18a" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="1 5"/>
            <g fill="#e3a95e"><circle cx="109" cy="87" r="4"/><circle cx="132" cy="135" r="4.3"/><circle cx="73" cy="157" r="3.8"/></g>
            <g fill="#c84a4f"><circle cx="125" cy="104" r="4.8"/><circle cx="93" cy="131" r="5"/><circle cx="148" cy="159" r="4.7"/></g>
            <path class="xmas-star" d="m110 7 3.8 11.1 11.7.2-9.3 7 3.4 11.2-9.6-6.8-9.6 6.8 3.4-11.2-9.3-7 11.7-.2Z" fill="#ffdc83"/>
            <rect x="66" y="177" width="29" height="24" rx="3" fill="#b13d46"/>
            <path d="M80.5 177v24M66 184h29" stroke="#f0c97a" stroke-width="3"/>
            <path d="M80 177q-12-15-16-7t16 7m1 0q12-15 16-7t-16 7" stroke="#f0c97a" stroke-width="2" stroke-linecap="round"/>
            <rect x="124" y="184" width="35" height="20" rx="3" fill="#d3a95f"/>
            <path d="M141 184v20M124 191h35" stroke="#8d3540" stroke-width="3"/>
            <path d="M141 184q-12-13-15-7t15 7m1 0q12-13 15-7t-15 7" stroke="#b4484c" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </div>
        <span class="eyebrow">
          ÉDITION DE NOËL
        </span>

        <h2>
          Noël avec la brigade.
        </h2>

        <p>
          ${list.length}
          profil(s) accessible(s)
          avec ce compte.
        </p>
      </section>

      <section
        class="cards athlete-list"
      >
        ${list.map(
          (athlete) => `
            <button
              class="card athlete-card ${isOwnAthlete(athlete) ? 'athlete-card--self' : ''}"
              data-action="athlete"
              data-athlete-id="${athlete.id}"
            >
              <span class="card-icon athlete-choice-avatar">
                ${athleteChoiceAvatarHtml(
                  athlete
                )}
              </span>

              <div class="athlete-card-copy">
                <strong>
                  ${athlete.name}
                  ${
                    isOwnAthlete(
                      athlete
                    )
                      ? '<span class="athlete-self-badge">★ MON PROFIL</span>'
                      : ''
                  }
                </strong>

                <span class="athlete-card-program">
                  ${
                    athleteCardMeta.get(
                      athlete.id
                    )?.primary ||
                    (athlete.id === 'benjamin' ? 'Programmation à venir' : 'Programme')
                  }
                </span>

                <small class="athlete-card-total">
                  ${
                    athleteCardMeta.get(
                      athlete.id
                    )?.secondary ||
                    'Aucun total'
                  }
                </small>
              </div>

              <span class="arrow">
                ›
              </span>
            </button>
          `
        ).join('')}
      </section>
    </main>
  `

  app.onclick = (
    event
  ) => {
    const action =
      event.target.closest(
        '[data-action]'
      )

    if (!action) {
      return
    }

    if (
      action.dataset.action ===
      'home'
    ) {
      renderHome()
      return
    }

    if (
      action.dataset.action ===
      'athlete'
    ) {
      openAthlete(
        action.dataset.athleteId
      )
    }
  }
}

function renderLoadingAthlete(
  athlete
) {
  clearAppHandlers()

  setAppBackdrop(
    athlete.cloudSlug ||
    athlete.slug ||
    athlete.id
  )

  app.innerHTML = `
    <main class="app-shell">
      <section class="auth-card">
        <span class="eyebrow">
          CHARGEMENT
        </span>

        <h1>
          ${athlete.name}
        </h1>

        <p class="auth-copy">
          Chargement du programme…
        </p>
      </section>
    </main>
  `
}

function renderNoProgramAthlete(
  athlete
) {
  clearAppHandlers()

  setAppBackdrop(
    athlete.cloudSlug ||
    athlete.slug ||
    athlete.id
  )

  const theme = getAthleteTheme(athlete.cloudSlug || athlete.id)
  if (theme.cinematicProfile) {
    app.innerHTML = renderCinematicAthleteProfile(theme, athlete)
  } else if (athlete.id === 'benjamin') {
    app.innerHTML = `
      <main class="app-shell benjamin-profile" data-athlete-theme="benjamin">
        <header class="topbar">
          <button class="back-button" data-action="athletes" type="button">← Athlètes</button>
          <div><span class="version">LA BRIGADE DE L’ARAIGNÉE</span><h1>Benjamin</h1></div>
        </header>
        <section class="auth-card benjamin-profile__card">
          <img class="benjamin-profile__portrait" src="${athlete.profileImage}"
            alt="Portrait illustré de Benjamin" width="256" height="256"
            loading="eager" decoding="async">
          <span class="eyebrow">ATHLÈTE · PROFIL ACTIF</span>
          <h2>Benjamin</h2>
          <p class="auth-copy">Programmation à venir. Le profil est créé, aucune séance n’a encore été publiée.</p>
        </section>
      </main>
    `
  } else if (athlete.id === 'timothee') {
    const visitVerse = getTimotheeVisitVerse()
    app.innerHTML = `
      <main class="training-page" data-athlete-theme="timothee">
        <header class="training-topbar">
          <button class="back-button" data-action="athletes" type="button">← Athlètes</button>
          <h1 class="athlete-record-identity">${athleteSpriteHtml(athlete.id)} Timothée</h1>
        </header>
        ${renderTimotheeThemeHero()}
        ${renderTimotheeVersePanel(visitVerse)}
        <section class="timothee-covenant__coming-soon">
          <h2>Programmation à venir</h2>
          <p>Le profil est actif. Aucune programmation n’a encore été publiée.</p>
        </section>
      </main>
    `
  } else {
  app.innerHTML = `
    <main class="app-shell">
      <header class="topbar">
        <button
          class="back-button"
          data-action="athletes"
          type="button"
        >
          ← Athlètes
        </button>

        <div>
          <span class="version">LA BRIGADE DE L’ARAIGNÉE</span>
          <h1>${athlete.name}</h1>
        </div>
      </header>

      <section class="auth-card">
        <span class="eyebrow">
          PROFIL CRÉÉ
        </span>

        <h2>
          Programmation à venir
        </h2>

        <p class="auth-copy">
          Le profil de ${athlete.name} est bien actif.
          Aucune programmation n’a encore été publiée.
        </p>
      </section>
    </main>
  `
  }

  app.onclick = (event) => {
    const action =
      event.target.closest(
        '[data-action]'
      )

    if (
      action?.dataset.action ===
      'athletes'
    ) {
      renderAthletes()
    }
  }
}

async function openAthlete(
  athleteId
) {
  const allowedAthletes =
    visibleAthletes()

  const athlete =
    allowedAthletes.find(
      (item) =>
        item.id === athleteId
    )

  if (!athlete) {
    window.alert(
      'Accès à cet athlète non autorisé.'
    )

    return
  }

  renderLoadingAthlete(
    athlete
  )

  try {
    const program =
      await getProgramForAthlete(
        athlete.id
      )

    if (!program) {
      renderNoProgramAthlete(
        athlete
      )
      return
    }

    clearAppHandlers()

    const athleteSlug =
      athlete.cloudSlug ||
      athlete.slug ||
      athlete.id

    setAppBackdrop(
      athleteSlug
    )

    mountTraining(
      app,
      () => {
        renderAthletes()
      },
      program,
      {
        watchOwner: athlete.id===resolveAthleteIdFromMember() ? currentUser?.id : null,
        cloudAthleteSlug:
          athlete.id,

        bodyWeight:
          athlete.bodyWeight,

        canEdit:
          currentMember?.role === 'coach' ||
          (
            currentMember?.role === 'athlete' &&
            athlete.id ===
              resolveAthleteIdFromMember()
          ),

        isOwnAthlete:
          currentMember?.role === 'athlete' &&
          athlete.id ===
            resolveAthleteIdFromMember(),
      }
    )
  } catch (error) {
    console.error(error)

    window.alert(
      `Impossible de charger le programme de ${athlete.name}.\n\n${error?.message || 'Réessaie une fois la connexion rétablie.'}`
    )

    routeAuthenticatedUser()
  }
}

let bootAttempt = 0
async function boot() {
  const attempt = ++bootAttempt
  renderLoading()
  let timeoutId
  try {
    const result = await Promise.race([
      getCurrentAuth(),
      new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('La vérification dépasse 15 secondes.')), 15_000)
      }),
    ])
    clearTimeout(timeoutId)
    if (attempt !== bootAttempt) return

    if (result.error && !result.user) {
      renderLogin()
      return
    }

    if (!result.user) {
      renderLogin()
      return
    }

    currentUser = result.user
    currentMember = result.member
    routeAuthenticatedUser()
  } catch (error) {
    clearTimeout(timeoutId)
    if (attempt !== bootAttempt) return
    console.error('Vérification de session impossible', error)
    renderSessionVerificationError(error)
  }
}

boot()
