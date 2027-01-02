import { pixelIcon, PixelButton, PixelTabs, PixelPanel, PixelInput, PixelExercise, PixelTimer, PixelSetRow, PixelProgressBar } from './pixel-spider.js'
import { connectWatch } from './watch-bridge.js'
import { RPG_ENABLED, fonteEpoch, rememberRevision, onFonteConflict } from './fonte-sync.js'
import { asKg, actionChanges, repTarget, RPE_VALUES, workoutFrame } from './watch-workout.mjs'
import { athleteSprite, athleteSpriteHtml } from './athlete-sprites.js'
import { renderCinematicAthleteBanner } from './athlete-cinematic-banner.js'
import { supabase } from './supabase.js'
import { QUICK_RPE_VALUES, recoveryLoadForAthlete, formatPlannedLoad, nextPendingSet, progressPercent, accessorySetAction } from './training-ux.js'

import {
  getTimotheeVisitVerse,
  renderTimotheeThemeHero,
  renderTimotheeVersePanel,
} from './timothee-verses.js'


import {
  getAthleteBlocksV3,
  getAthleteBlockV3,
} from './program-cloud.js'

import {
  awardSetXp,
  flushXpOutbox,
  getAthleteProgress,
} from './xp.js'
/* GA V2 SYNC HOTFIX OUTBOX 2026-08-11 */
import {
  buildWorkoutSetPayload,
  flushWorkoutOutbox,
  isPayloadPending,
  loadRemoteWorkoutSets,
  pendingWorkoutSetCount,
  queueWorkoutSet,
  remoteIdentityKey,
  remoteRowToLocalState,
} from './workout-sync.js'

import {
  buildTrainingSessionPayload,
  flushTrainingSessionOutbox,
  isTrainingSessionPending,
  loadRemoteTrainingSessions,
  queueTrainingSession,
  remoteTrainingSessionToLocalState,
  trainingSessionIdentity,
} from './training-session-sync.js'

import {
  exportBlockReportPdf,
} from './block-report-pdf.js'

import {
  athleteThemeStyle,
  getAthleteTheme,
} from './athlete-themes.js'

import {
  flushSbdPrOutbox,
  loadAthleteSbdRepPrs,
  recordValidatedSbdSet,
  setManualSbdRepPr,
} from './sbd-pr.js'

import {
  loadAthletePrHistory,
  loadAthleteObservedStats,
  renderPrStatsPanel,
} from './pr-stats.js'

import {
  createRpgHealthState,
  handleRpgHealthAction,
  loadRpgHealth,
  renderRpgHealth,
} from './rpg-health.js'

import {
  createRecoveryState,
  handleRecoveryInput,
  handleRecoveryToggle,
  loadRecovery,
  renderRecoveryPanel,
  renderRecoverySnapshot,
} from './recovery.js'

import {
  analyzeTrainingBlock,
  formatTonnes,
  liftLabel as analyticsLiftLabel,
} from './block-analytics.js'

import {
  averageBodyWeightsKg,
  formatBodyWeightKg,
  normalizeBodyWeightKg,
} from './bodyweight.js'

import {
  applyIpfRecommendation,
  createIpfMatchState,
  hasIpfMatchData,
  loadIpfMatchState,
  renderIpfMatchTool,
  saveIpfMatchState,
  seedIpfMatchFromPrs,
  updateIpfMatchField,
} from './ipf-match.js'

import {
  buildSessionStorySummary,
  isSessionStoryReady,
} from './session-story.js'

import {
  adjustRestTimer,
  defaultRestSeconds,
  formatRestDuration,
  loadActiveRestTimer,
  loadRestPreference,
  requestRestTimerPermissions,
  restTimerExerciseKey,
  restTimerRemaining,
  saveRestPreference,
  startRestTimer,
  stopRestTimer,
  syncRestTimerFromNative,
} from './rest-timer.js'

/* GA V1.2 HOME PR THEMES SKIP V7 */

/* GA V1.1 SESSION CLOUD + PDF V3 */

function getBlocks(program) {
  if (!program) {
    return []
  }

  if (
    Array.isArray(program.blocks) &&
    program.blocks.length
  ) {
    return program.blocks
  }

  if (Array.isArray(program.weeks)) {
    return [
      {
        id: 'default',
        label: 'Programme',
        kicker: '',
        sourceKey:
          program.id,
        weeks:
          program.weeks,
      },
    ]
  }

  return []
}

function blockProgramKey(
  program,
  block
) {
  return (
    String(
      block?.sourceKey ||
      block?.id ||
      program?.id ||
      'programme'
    )
  )
}

function createBlockSelectionKey(
  program
) {
  return (
    `ga-v2-selected-block:${program.id}`
  )
}

function createStorageKey(
  program,
  block
) {
  return (
    `ga-v2-training-progress:${program.id}:${block.id}`
  )
}

function createDefaultState(
  block
) {
  return {
    selectedWeekId:
      block.weeks[0]?.id ??
      null,

    selectedDayId:
      block.weeks[0]
        ?.days[0]?.id ??
      null,

    sets: {},
    sessions: {},
  }
}

function loadState(
  storageKey,
  block
) {
  try {
    const saved =
      localStorage.getItem(
        storageKey
      )

    if (!saved) {
      return createDefaultState(
        block
      )
    }

    const parsed =
      JSON.parse(saved)

    return {
      ...createDefaultState(
        block
      ),
      ...parsed,
      sets:
        parsed.sets || {},
      sessions:
        parsed.sessions || {},
    }
  } catch {
    return createDefaultState(
      block
    )
  }
}

function saveState(
  storageKey,
  state
) {
  localStorage.setItem(
    storageKey,
    JSON.stringify(state)
  )
}

function findWeek(
  block,
  weekId
) {
  return block.weeks.find(
    (week) =>
      week.id === weekId
  )
}

function findDay(
  week,
  dayId
) {
  if (!week) {
    return null
  }

  return week.days.find(
    (day) =>
      day.id === dayId
  )
}

function getSetState(
  state,
  sourceSet
) {
  const saved =
    state.sets[
      sourceSet.id
    ]

  if (!saved) {
    return {
      load:
        sourceSet.load ?? '',
      rpe:
        sourceSet.rpe ?? '',
      status:
        sourceSet.status ??
        'pending',
    }
  }

  return {
    actualReps:saved.actualReps ?? null,
    ...(RPG_ENABLED ? {fonteEpoch:saved.fonteEpoch ?? null} : {}),
    performedAt:saved.performedAt ?? null,
    load:
      saved.load ??
      sourceSet.load ??
      '',
    rpe:
      saved.rpe ?? '',
    status:
      saved.status ??
      'pending',
  }
}

function isMeaningfulState(
  setState
) {
  return (
    setState.status !==
      'pending' ||
    String(
      setState.load ?? ''
    ).trim() !== '' ||
    String(
      setState.rpe ?? ''
    ).trim() !== ''
  )
}

function countDayProgress(
  state,
  day
) {
  if (!day) {
    return {
      completed: 0,
      total: 0,
    }
  }

  const sets =
    day.exercises.flatMap(
      (exercise) =>
        exercise.sets
    )

  const completed =
    sets.filter(
      (sourceSet) => {
        const set =
          getSetState(
            state,
            sourceSet
          )

        return (
          set.status ===
            'done' ||
          set.status ===
            'failed'
        )
      }
    ).length

  return {
    completed,
    total:
      sets.length,
  }
}

function countWeekProgress(
  state,
  week
) {
  if (!week) {
    return {
      completed: 0,
      total: 0,
    }
  }

  let completed = 0
  let total = 0

  week.days.forEach(
    (day) => {
      const progress =
        countDayProgress(
          state,
          day
        )

      completed +=
        progress.completed

      total +=
        progress.total
    }
  )

  return {
    completed,
    total,
  }
}

/*
 * set_index de workout_sets est global à la séance,
 * comme dans l'ancienne application : 0,1,2...
 * en parcourant tous les exercices dans l'ordre.
 */
function listDaySets(
  day
) {
  const rows = []

  day.exercises.forEach(
    (
      exercise,
      exerciseIndex
    ) => {
      exercise.sets.forEach(
        (
          sourceSet,
          setInExerciseIndex
        ) => {
          rows.push({
            exercise,
            exerciseIndex,
            sourceSet,
            setInExerciseIndex,
            setIndex:
              rows.length,
          })
        }
      )
    }
  )

  return rows
}

function findSourceSet(
  block,
  setId
) {
  for (
    let weekIndex = 0;
    weekIndex <
      block.weeks.length;
    weekIndex += 1
  ) {
    const week =
      block.weeks[
        weekIndex
      ]

    for (
      let dayIndex = 0;
      dayIndex <
        week.days.length;
      dayIndex += 1
    ) {
      const day =
        week.days[
          dayIndex
        ]

      const rows =
        listDaySets(day)

      const found =
        rows.find(
          (row) =>
            row.sourceSet.id ===
            setId
        )

      if (found) {
        return {
          week,
          day,
          weekIndex,
          dayIndex,
          ...found,
        }
      }
    }
  }

  return null
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll(
      '&',
      '&amp;'
    )
    .replaceAll(
      '<',
      '&lt;'
    )
    .replaceAll(
      '>',
      '&gt;'
    )
    .replaceAll(
      '"',
      '&quot;'
    )
    .replaceAll(
      "'",
      '&#39;'
    )
}

function formatReps(value) {
  const text =
    String(value ?? '')
      .trim()

  if (!text) {
    return '—'
  }

  if (
    /^\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?$/.test(
      text
    )
  ) {
    return `${text} reps`
  }

  return text
}

function formatLoadRange(
  value
) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return ''
  }

  return String(value)
    .replace(
      /\s*-\s*/g,
      ' – '
    )
    .trim()
}

const SESSION_GAUGES = {
  sleepHours: { label: 'Sommeil', icon: 'sleep', steps: 10, minimum: 1 },
  // Each bottle represents one litre, so the step is the stored volume.
  hydrationLiters: { label: 'Hydratation', icon: 'water', steps: 6, minimum: 1 },
  painUpper: { label: 'Douleur upper', icon: 'pain', steps: 10, minimum: 0 },
  painLower: { label: 'Douleur lower', icon: 'pain', steps: 10, minimum: 0 },
}

function sessionGaugeValue(value) {
  if (value == null || value === '') return null
  const number = Number(String(value).replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

function sessionGaugeLabel(field, value) {
  if (value === null) return 'Non renseigné'
  const display = String(value).replace('.', ',')
  if (field === 'hydrationLiters') {
    const { minimum, steps } = SESSION_GAUGES.hydrationLiters
    return Number.isInteger(value) && value >= minimum && value <= steps
      ? `${value} bouteille${value === 1 ? '' : 's'}`
      : `${display} L`
  }
  return field === 'sleepHours' ? `${display} h` : `${display}/10`
}

export function mountTraining(
  root,
  onBack,
  program,
  options = {}
) {
  const baseCanEdit =
    options.canEdit !== false

  let canEdit =
    baseCanEdit

  // XP INITIAL OUTBOX FLUSH
  if (navigator.onLine !== false) {
    void flushXpOutbox()
  }

  let blocks =
    getBlocks(program)

  if (!blocks.length) {
    root.innerHTML = `
      <main class="training-page">
        <p>
          Programme introuvable.
        </p>
      </main>
    `
    return
  }

  const cloudAthleteSlug =
    String(
      options.cloudAthleteSlug ||
      program.athlete?.slug ||
      program.athlete?.id ||
      ''
    ).trim()

  const athleteTheme =
    getAthleteTheme(
      cloudAthleteSlug
    )

  // One verse per profile entry; normal week/day rerenders reuse it.
  const timotheeVisitVerse = athleteTheme?.variant === 'timothee-bible-covenant'
    ? getTimotheeVisitVerse()
    : null

  // Préférence ergonomique propre à l'athlète : la programmation reste inchangée.
  const TRAINING_FOCUS_KEY = 'ga-v2-training-focus:' + cloudAthleteSlug
  let focusMode = localStorage.getItem(TRAINING_FOCUS_KEY) === '1'
  let preservedSetAnchor = null
  let lastConfirmation = null

  function rememberSetViewport(setId) {
    const row = [...root.querySelectorAll('.training-set[data-set-id]')]
      .find(element => element.dataset.setId === setId)
    preservedSetAnchor = row ? { id: setId, top: row.getBoundingClientRect().top } : null
  }

  function restoreSetViewport() {
    if (!preservedSetAnchor) return
    const anchor = preservedSetAnchor
    preservedSetAnchor = null
    const row = [...root.querySelectorAll('.training-set[data-set-id]')]
      .find(element => element.dataset.setId === anchor.id)
    if (!row) return
    const change = row.getBoundingClientRect().top - anchor.top
    if (Math.abs(change) > 1) window.scrollBy(0, change)
  }

  const SBD_REP_SELECTION_KEY =
    `ga-v2-sbd-rep-selection:${cloudAthleteSlug}`

  let selectedSbdReps =
    Math.max(
      1,
      Math.min(
        9,
        Number(
          localStorage.getItem(
            SBD_REP_SELECTION_KEY
          )
        ) || 1
      )
    )

  let sbdPrs = {
    squat: {},
    bench: {},
    deadlift: {},
  }

  let prStatsRows = []
  let prObservedRows = []
  let prObservedError = ''
  let prStatsRefreshPending = false
  let prStatsLoaded = false
  let prStatsLoading = false
  let prStatsError = ''

  const ATHLETE_INSIGHT_KEY =
    `ga-v2-athlete-insight:${cloudAthleteSlug}`

  const IPF_MATCH_STORAGE_KEY =
    `ga-v2-ipf-match:${cloudAthleteSlug}`

  let ipfMatchState =
    loadIpfMatchState(
      IPF_MATCH_STORAGE_KEY
    )

  const initialIpfBodyWeight =
    normalizeBodyWeightKg(
      options.bodyWeight ||
      program.athlete?.bodyWeight
    )

  if (
    !ipfMatchState.bodyWeight &&
    initialIpfBodyWeight
  ) {
    ipfMatchState =
      updateIpfMatchField(
        ipfMatchState,
        {
          field:
            'bodyWeight',
          value:
            initialIpfBodyWeight,
        }
      )

    saveIpfMatchState(
      IPF_MATCH_STORAGE_KEY,
      ipfMatchState
    )
  }

  const storedAthleteInsight =
    localStorage.getItem(
      ATHLETE_INSIGHT_KEY
    )

  let activeAthleteInsight =
    storedAthleteInsight === 'wellness' ||
    storedAthleteInsight === 'stats'
      ? storedAthleteInsight
      : 'prs'

  const healthState =
    createRpgHealthState()

  const recoveryState =
    createRecoveryState()

  let athleteGlMultiplier = 1

  let athleteSteps = {
    steps: 0,
    mobilityCompleted: false,
    syncedAt: null,
    loading: true,
  }

  let prFlash = null
  let prFlashTimer = null
  let editingSbdPrs = false
  let sbdPrSaving = false
  let sbdPrError = ''

  let restTimerEditorKey = ''
  let activeRestTimer =
    loadActiveRestTimer(
      cloudAthleteSlug
    )
  let restTimerInterval = null

  const BLOCK_SELECTION_KEY =
    createBlockSelectionKey(
      program
    )

  let selectedBlockId =
    localStorage.getItem(
      BLOCK_SELECTION_KEY
    ) ||
    program.defaultBlockId ||
    blocks[0].id

  let block =
    blocks.find(
      (item) =>
        item.id ===
        selectedBlockId
    ) ||
    blocks[0]

  selectedBlockId =
    block.id

  /*
   * GA V3 MIGRATION :
   * conserve la programmation réellement chargée au démarrage.
   * Le snapshot program_json de la table V3 peut être plus ancien
   * pendant la migration et ne doit jamais écraser le bloc courant.
   */
  const v3LiveCurrentProgram =
    program

  const v3LiveCurrentBlockId =
    block.id


  /* ================================================================
     GA V3 — HISTORIQUE DES BLOCS SUPABASE
     ================================================================ */

  let v3ProgramBlocks = []

  let v3BlocksLoading = true

  let v3BlocksError = ''

  let v3SelectedBlockKey =
    block?.id || ''

  let v3SwitchingBlock = false

  let v3OverviewPayload = null

  let v3OverviewLoading = false

  let v3OverviewError = ''

  let showV3Overview = false

  let showBlockDifficulty = false

  let showIpfMatch = false

  let showSessionStory = false


  let STORAGE_KEY =
    createStorageKey(
      program,
      block
    )

  let state =
    loadState(
      STORAGE_KEY,
      block
    )

  let cloudLoadToken = 0
  let sessionTimerInterval = null
  let sessionNoteFlushTimer = null
  let showBlockReport = false

  let syncStatus = {
    kind: 'local',
    label:
      'Sauvegarde locale',
  }

  function setSyncStatus(
    kind,
    label
  ) {
    syncStatus = {
      kind,
      label,
    }

    const element =
      root.querySelector(
        '#trainingSyncStatus'
      )

    if (element) {
      element.className =
        `training-sync training-sync--${kind}`

      element.textContent =
        label
    }
    const dockStatus = root.querySelector('[data-training-ux-sync]')
    if (dockStatus) {
      dockStatus.textContent = label
      dockStatus.dataset.syncKind = kind
    }
  }

  function persist() {
    saveState(STORAGE_KEY,state)
    publishWatch?.()
  }

  function persistIpfMatch() {
    saveIpfMatchState(
      IPF_MATCH_STORAGE_KEY,
      ipfMatchState
    )
  }

  function exerciseDisplayName(
    exercise
  ) {
    if (!exercise) {
      return 'Exercice'
    }

    return exercise.variant
      ? (
          exercise.name +
          ' · ' +
          exercise.variant
        )
      : exercise.name
  }

  function restSecondsForExercise(
    exercise
  ) {
    return loadRestPreference(
      cloudAthleteSlug,
      exercise,
      defaultRestSeconds({
        isSbd:
          isSbdExercise(
            exercise
          ),
        exercise,
      })
    )
  }

  function findExerciseByRestKey(
    key
  ) {
    const context =
      currentSessionContext()

    return (
      context?.day
        ?.exercises
        ?.find(
          exercise =>
            restTimerExerciseKey(
              exercise
            ) === key
        ) ||
      null
    )
  }

  function nextPendingRowAfter(
    found
  ) {
    if (!found?.day) {
      return null
    }

    const rows =
      listDaySets(
        found.day
      )

    for (
      let index =
        found.setIndex + 1;
      index < rows.length;
      index += 1
    ) {
      const row =
        rows[index]

      const current =
        getSetState(
          state,
          row.sourceSet
        )

      if (
        current.status !==
          'done' &&
        current.status !==
          'failed'
      ) {
        return row
      }
    }

    return null
  }

  function timerLoadLabel(
    row
  ) {
    if (!row) {
      return ''
    }

    const current =
      getSetState(
        state,
        row.sourceSet
      )

    const currentLoad =
      String(
        current?.load || ''
      ).trim()

    if (currentLoad) {
      return (
        currentLoad +
        ' kg'
      )
    }

    const range =
      formatLoadRange(
        row.sourceSet
          ?.loadRange
      )

    if (range) {
      return (
        range +
        ' kg'
      )
    }

    if (
      row.sourceSet
        ?.percent !==
        null &&
      row.sourceSet
        ?.percent !==
        undefined &&
      row.sourceSet
        ?.percent !== ''
    ) {
      return (
        row.sourceSet
          .percent +
        ' %'
      )
    }

    return 'Charge libre'
  }

  function timerSetLabel(
    row
  ) {
    if (!row) {
      return ''
    }

    return (
      exerciseDisplayName(
        row.exercise
      ) +
      ' · Série ' +
      (
        row.setInExerciseIndex +
        1
      )
    )
  }

  function restCountdownLabel(
    seconds
  ) {
    const value =
      Math.max(
        0,
        Math.ceil(
          Number(seconds) ||
          0
        )
      )

    const minutes =
      Math.floor(
        value / 60
      )

    const remainder =
      value % 60

    return (
      minutes +
      ':' +
      String(remainder)
        .padStart(
          2,
          '0'
        )
    )
  }

  async function startRestAfterFoundSet(
    found,
    validatedAt = Date.now(),
    fromWatch = false
  ) {
    if (!found?.exercise) {
      return
    }

    if (fromWatch && Number(activeRestTimer?.startedAt)>validatedAt) return
    const next = nextPendingRowAfter(found) || listDaySets(found.day).find(row=>
      !isTerminalStatus(getSetState(state,row.sourceSet).status)
    )

    if (!next) {
      if (activeRestTimer) {
        await stopRestTimer(
          activeRestTimer
        )

        activeRestTimer = null
      }

      return
    }

    const duration =
      restSecondsForExercise(
        found.exercise
      )

    if (duration <= 0) {
      return
    }

    const completed =
      getSetState(
        state,
        found.sourceSet
      )

    const completedLoad =
      String(
        completed?.load || ''
      ).trim()

    const completedSet =
      [
        'Série ' +
          (
            found
              .setInExerciseIndex +
            1
          ) +
          ' validée',
        completedLoad
          ? completedLoad +
            ' kg'
          : '',
        completed.actualReps ? completed.actualReps+' reps' : formatReps(found.sourceSet?.reps),
      ]
        .filter(Boolean)
        .join(' · ')

    // The watch must not open a permission prompt on a locked or unattended phone.
    if (!fromWatch) await requestRestTimerPermissions()

    activeRestTimer =
      await startRestTimer({
        athleteSlug:
          cloudAthleteSlug,
        exerciseName:
          exerciseDisplayName(
            found.exercise
          ),
        exerciseKey:
          restTimerExerciseKey(
            found.exercise
          ),
        durationSeconds:
          duration,
        validatedAt,

        completedSet,
        nextSet:
          timerSetLabel(
            next
          ),
        nextLoad:
          timerLoadLabel(
            next
          ),
        nextReps:
          formatReps(
            next.sourceSet
              ?.reps
          ),
      })

    scheduleRestTimerTicker()
    render()
  }

  function updateRestTimerDom() {
    if (!activeRestTimer) {
      return
    }

    const remaining =
      restTimerRemaining(
        activeRestTimer
      )

    const countdown =
      root.querySelector(
        '[data-rest-timer-countdown]'
      )

    if (countdown) {
      countdown.textContent =
        restCountdownLabel(
          remaining
        )
    }

    const progress =
      root.querySelector(
        '[data-rest-timer-progress]'
      )

    if (progress) {
      const duration =
        Math.max(
          1,
          Number(
            activeRestTimer
              .durationSeconds
          ) || 1
        )

      const ratio =
        Math.max(
          0,
          Math.min(
            1,
            remaining /
              duration
          )
        )

      progress.style.width =
        (
          ratio * 100
        ) +
        '%'
    }

    const dock =
      root.querySelector(
        '[data-rest-timer-dock]'
      )

    if (dock) {
      dock.classList.toggle(
        'is-ready',
        remaining <= 0
      )
    }
  }

  function scheduleRestTimerTicker() {
    if (restTimerInterval) {
      clearInterval(
        restTimerInterval
      )

      restTimerInterval = null
    }

    if (!activeRestTimer) {
      return
    }

    updateRestTimerDom()

    restTimerInterval =
      setInterval(
        updateRestTimerDom,
        500
      )
  }

  function renderRestTimerDock() {
    if (!activeRestTimer) {
      return ''
    }

    const remaining =
      restTimerRemaining(
        activeRestTimer
      )

    const duration =
      Math.max(
        1,
        Number(
          activeRestTimer
            .durationSeconds
        ) || 1
      )

    const progress =
      Math.max(
        0,
        Math.min(
          100,
          remaining /
            duration *
            100
        )
      )

    return `
      <aside
        class="rest-timer-dock ${remaining <= 0 ? 'is-ready' : ''}"
        data-rest-timer-dock
      >
        <div class="rest-timer-dock__top">
          <div>
            <span>
              ${pixelIcon("pause",22)} REPOS · ${escapeHtml(activeRestTimer.exerciseName)}
            </span>

            <strong data-rest-timer-countdown>
              ${restCountdownLabel(remaining)}
            </strong>
          </div>

          <button
            type="button"
            data-action="rest-timer-skip"
            aria-label="Passer le repos"
          >
            PRÊT
          </button>
        </div>

        <div class="rest-timer-dock__progress">
          <i
            data-rest-timer-progress
            style="width:${progress}%"
          ></i>
        </div>

        <div class="rest-timer-dock__context">
          <span>
            ${pixelIcon("check",18)} ${escapeHtml(activeRestTimer.completedSet || 'Série validée')}
          </span>

          <b>
            SUIVANTE · ${escapeHtml(activeRestTimer.nextSet || '—')}
          </b>

          <small>
            ${escapeHtml(
              [
                activeRestTimer.nextLoad,
                activeRestTimer.nextReps,
              ]
                .filter(Boolean)
                .join(' · ')
            )}
          </small>
        </div>

        <div class="rest-timer-dock__actions">
          <button
            type="button"
            data-action="rest-timer-adjust"
            data-rest-delta="-15"
          >
            −15 s
          </button>

          <button
            type="button"
            data-action="rest-timer-skip"
          >
            Passer
          </button>

          <button
            type="button"
            data-action="rest-timer-adjust"
            data-rest-delta="15"
          >
            +15 s
          </button>
        </div>
      </aside>
    `
  }

  function renderRestTimerEditor() {
    if (!restTimerEditorKey) {
      return ''
    }

    const exercise =
      findExerciseByRestKey(
        restTimerEditorKey
      )

    if (!exercise) {
      return ''
    }

    const selected =
      restSecondsForExercise(
        exercise
      )

    const presets = [
      0,
      60,
      90,
      120,
      150,
      180,
      240,
      300,
    ]

    return `
      <div
        class="rest-timer-modal"
        data-action="rest-timer-close"
      >
        <section
          class="rest-timer-modal__card"
          data-action="rest-timer-card"
        >
          <header>
            <div>
              <span>TEMPS DE REPOS</span>
              <h3>
                ${escapeHtml(exerciseDisplayName(exercise))}
              </h3>
            </div>

            <button
              type="button"
              data-action="rest-timer-close"
              aria-label="Fermer"
            >
              ×
            </button>
          </header>

          <div class="rest-timer-presets">
            ${presets.map(
              seconds => `
                <button
                  type="button"
                  class="${selected === seconds ? 'active' : ''}"
                  data-action="rest-timer-preset"
                  data-rest-key="${escapeHtml(restTimerEditorKey)}"
                  data-rest-seconds="${seconds}"
                >
                  ${seconds === 0
                    ? 'OFF'
                    : escapeHtml(
                        formatRestDuration(
                          seconds
                        )
                      )}
                </button>
              `
            ).join('')}
          </div>

          <p>
            Le chrono démarre automatiquement dès qu’une série est validée.
            Il continue écran verrouillé et affiche la prochaine série.
          </p>
        </section>
      </div>
    `
  }

  function programKey() {
    return blockProgramKey(
      program,
      block
    )
  }

  /* ================================================================
     GA V3 — CHARGEMENT HISTORIQUE BLOCS SUPABASE
     ================================================================ */

  async function hydrateProgramBlocksV3(
    rerender = true
  ) {
    if (!cloudAthleteSlug) {
      v3ProgramBlocks = []
      v3BlocksLoading = false
      v3BlocksError =
        'Profil cloud introuvable.'

      if (rerender) {
        render()
      }

      return
    }

    v3BlocksLoading = true
    v3BlocksError = ''

    try {
      v3ProgramBlocks =
        await getAthleteBlocksV3(
          cloudAthleteSlug
        )

      const currentBlock =
        v3ProgramBlocks.find(
          item =>
            item.status ===
            'current'
        )

      if (currentBlock) {
        v3SelectedBlockKey =
          currentBlock.block_key
      }

      console.log(
        'V3 BLOCS SUPABASE',
        v3ProgramBlocks
      )

      /*
       * Précharge le payload complet du bloc courant.
       * Cela rend l'Overview instantané à l'ouverture.
       */
      await loadV3OverviewPayload({
        rerender: false,
        force: false,
      })
    } catch (error) {
      console.error(
        'V3 BLOCK HISTORY ERROR',
        error
      )

      v3ProgramBlocks = []

      v3BlocksError =
        error?.message ||
        'Historique indisponible.'
    }

    v3BlocksLoading = false

    if (rerender) {
      render()
    }
  }


  function restoreV3LiveCurrentProgram(
    blockKey
  ) {
    cloudLoadToken += 1

    program =
      v3LiveCurrentProgram

    blocks =
      getBlocks(
        program
      )

    const nextBlock =
      blocks.find(
        item =>
          item.id ===
          v3LiveCurrentBlockId
      ) ||
      blocks.find(
        item =>
          item.id ===
          program.defaultBlockId
      ) ||
      blocks[0]

    if (!nextBlock) {
      throw new Error(
        'Bloc courant introuvable.'
      )
    }

    block =
      nextBlock

    selectedBlockId =
      nextBlock.id

    v3SelectedBlockKey =
      blockKey ||
      nextBlock.id

    canEdit =
      baseCanEdit

    STORAGE_KEY =
      createStorageKey(
        program,
        block
      )

    state =
      loadState(
        STORAGE_KEY,
        block
      )

    normalizeSelection()
  }


  async function selectV3ProgramBlock(
    blockKey
  ) {
    const cleanBlockKey =
      String(
        blockKey || ''
      ).trim()

    if (
      !cleanBlockKey ||
      v3SwitchingBlock
    ) {
      return
    }

    const meta =
      v3ProgramBlocks.find(
        item =>
          item.block_key ===
          cleanBlockKey
      )

    /*
     * IMPORTANT :
     * le bouton "bloc actuel" ne recharge PAS program_json.
     * Il revient au programme vivant déjà chargé par l'app.
     */
    if (
      meta?.status ===
        'current'
    ) {
      v3SwitchingBlock = true
      v3BlocksError = ''

      try {
        restoreV3LiveCurrentProgram(
          cleanBlockKey
        )

        /*
         * On peut tout de même récupérer overview_json,
         * sans remplacer le programme d'entraînement.
         */
        try {
          const payload =
            await getAthleteBlockV3(
              cloudAthleteSlug,
              cleanBlockKey
            )

          v3OverviewPayload =
            payload || null

          v3OverviewError = ''
        } catch (overviewError) {
          console.warn(
            'V3 CURRENT OVERVIEW LOAD ERROR',
            overviewError
          )
        }

      } catch (error) {
        console.error(
          'V3 CURRENT BLOCK RESTORE ERROR',
          error
        )

        v3BlocksError =
          error?.message ||
          'Impossible de revenir au bloc actuel.'
      } finally {
        v3SwitchingBlock = false
      }

      render()

      if (!v3BlocksError) {
        void hydrateFromCloud()
        void hydrateSessionsFromCloud()
        void hydrateSbdPrs()
        void hydrateAthleteSteps()
      }

      return
    }

    v3SwitchingBlock = true
    v3BlocksError = ''

    render()

    try {
      const payload =
        await getAthleteBlockV3(
          cloudAthleteSlug,
          cleanBlockKey
        )

      const nextProgram =
        payload?.program

      if (
        !nextProgram ||
        typeof nextProgram !==
          'object'
      ) {
        throw new Error(
          'Programme du bloc introuvable.'
        )
      }

      const nextBlocks =
        getBlocks(
          nextProgram
        )

      if (!nextBlocks.length) {
        throw new Error(
          'Ce bloc ne contient aucune semaine.'
        )
      }

      cloudLoadToken += 1

      program =
        nextProgram

      blocks =
        nextBlocks

      const nextBlock =
        blocks.find(
          item =>
            item.id ===
            cleanBlockKey
        ) ||
        blocks.find(
          item =>
            item.id ===
            nextProgram.defaultBlockId
        ) ||
        blocks[0]

      block =
        nextBlock

      selectedBlockId =
        nextBlock.id

      v3SelectedBlockKey =
        cleanBlockKey

      /*
       * Le même RPC renvoie aussi overview_json :
       * on le garde en cache pour éviter un second appel.
       */
      v3OverviewPayload =
        payload

      v3OverviewLoading =
        false

      v3OverviewError =
        ''

      /*
       * Bloc courant = modifiable selon les droits normaux.
       * Bloc archivé = consultation uniquement.
       */
      canEdit =
        baseCanEdit &&
        (
          meta?.status ===
            'current' ||
          payload?.status ===
            'current'
        )

      STORAGE_KEY =
        createStorageKey(
          program,
          block
        )

      state =
        loadState(
          STORAGE_KEY,
          block
        )

      normalizeSelection()

    } catch (error) {
      console.error(
        'V3 BLOCK SWITCH ERROR',
        error
      )

      v3BlocksError =
        error?.message ||
        'Impossible de charger ce bloc.'
    } finally {
      v3SwitchingBlock =
        false
    }

    render()

    if (!v3BlocksError) {
      void hydrateFromCloud()
      void hydrateSessionsFromCloud()
      void hydrateSbdPrs()
      void hydrateAthleteSteps()
    }
  }


  function selectedV3Meta() {
    return (
      v3ProgramBlocks.find(
        item =>
          item.block_key ===
          v3SelectedBlockKey
      ) ||
      v3ProgramBlocks.find(
        item =>
          item.status ===
          'current'
      ) ||
      null
    )
  }


  async function loadV3OverviewPayload({
    rerender = true,
    force = false,
  } = {}) {
    const blockKey =
      String(
        v3SelectedBlockKey ||
        block?.id ||
        ''
      ).trim()

    if (
      !cloudAthleteSlug ||
      !blockKey
    ) {
      v3OverviewPayload = null
      v3OverviewLoading = false
      v3OverviewError =
        'Overview indisponible.'

      if (rerender) {
        render()
      }

      return null
    }

    if (
      !force &&
      v3OverviewPayload?.blockKey ===
        blockKey
    ) {
      return v3OverviewPayload
    }

    v3OverviewLoading = true
    v3OverviewError = ''

    if (rerender) {
      render()
    }

    try {
      const payload =
        await getAthleteBlockV3(
          cloudAthleteSlug,
          blockKey
        )

      v3OverviewPayload =
        payload || null

      return v3OverviewPayload

    } catch (error) {
      console.error(
        'V3 OVERVIEW LOAD ERROR',
        error
      )

      v3OverviewPayload = null

      v3OverviewError =
        error?.message ||
        'Impossible de charger l’Overview.'

      return null

    } finally {
      v3OverviewLoading = false

      if (rerender) {
        render()
      }
    }
  }


  function exactNumber(
    value
  ) {
    const text =
      String(
        value ?? ''
      )
        .trim()
        .replace(',', '.')

    if (
      !text ||
      !/^-?\d+(?:\.\d+)?$/.test(
        text
      )
    ) {
      return null
    }

    const number =
      Number(text)

    return Number.isFinite(number)
      ? number
      : null
  }


  function formatOverviewNumber(
    value,
    maximumFractionDigits = 0
  ) {
    const number =
      Number(value)

    if (
      !Number.isFinite(number)
    ) {
      return '—'
    }

    return number.toLocaleString(
      'fr-FR',
      {
        maximumFractionDigits,
      }
    )
  }


  function formatOverviewTonnage(
    kilograms
  ) {
    const value =
      Number(kilograms)

    if (
      !Number.isFinite(value) ||
      value <= 0
    ) {
      return '—'
    }

    if (value >= 1000) {
      return `${
        (value / 1000)
          .toLocaleString(
            'fr-FR',
            {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }
          )
      } t`
    }

    return `${
      value.toLocaleString(
        'fr-FR',
        {
          maximumFractionDigits: 0,
        }
      )
    } kg`
  }


  function formatOverviewPercent(
    value
  ) {
    const number =
      Number(value)

    if (!Number.isFinite(number)) {
      return '—'
    }

    return `${
      number.toLocaleString(
        'fr-FR',
        {
          maximumFractionDigits: 1,
        }
      )
    } %`
  }


  function formatOverviewDate(
    value
  ) {
    if (!value) {
      return ''
    }

    const date =
      new Date(value)

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return String(value)
    }

    return new Intl.DateTimeFormat(
      'fr-FR',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    ).format(date)
  }


  function buildV3OverviewActuals() {
    const movement = {
      SQ: {
        planned: 0,
        done: 0,
        tonnageKg: 0,
      },
      BN: {
        planned: 0,
        done: 0,
        tonnageKg: 0,
      },
      DL: {
        planned: 0,
        done: 0,
        tonnageKg: 0,
      },
    }

    const weeks = []

    let totalSessions = 0
    let completedSessions = 0
    let startedSessions = 0

    let plannedSets = 0
    let treatedSets = 0
    let doneSets = 0
    let failedSets = 0

    let totalSeconds = 0
    let tonnageKg = 0
    let tonnageSetCount = 0

    const rpes = []

    block.weeks.forEach(
      (
        week,
        weekIndex
      ) => {
        let weekPlannedSets = 0
        let weekTreatedSets = 0
        let weekDoneSets = 0
        let weekFailedSets = 0
        let weekTonnageKg = 0
        let weekCompletedSessions = 0
        const weekBodyWeightsKg = []

        week.days.forEach(
          (
            day,
            dayIndex
          ) => {
            totalSessions += 1

            const progress =
              countDayProgress(
                state,
                day
              )

            const session =
              getSessionState(
                weekIndex,
                dayIndex
              )

            const bodyWeightKg =
              normalizeBodyWeightKg(
                session.bodyWeightKg
              )

            if (
              bodyWeightKg !== null
            ) {
              weekBodyWeightsKg.push(
                bodyWeightKg
              )
            }

            if (session.startedAt) {
              startedSessions += 1
            }

            if (
              progress.total > 0 &&
              progress.completed ===
                progress.total
            ) {
              completedSessions += 1
              weekCompletedSessions += 1
            }

            totalSeconds +=
              elapsedSeconds(
                session
              )

            listDaySets(day)
              .forEach(
                ({
                  exercise,
                  sourceSet,
                }) => {
                  plannedSets += 1
                  weekPlannedSets += 1

                  const type =
                    String(
                      exercise?.type ||
                      ''
                    )
                      .trim()
                      .toUpperCase()

                  if (
                    movement[type]
                  ) {
                    movement[
                      type
                    ].planned += 1
                  }

                  const set =
                    getSetState(
                      state,
                      sourceSet
                    )

                  const terminal =
                    set.status ===
                      'done' ||
                    set.status ===
                      'failed'

                  if (terminal) {
                    treatedSets += 1
                    weekTreatedSets += 1
                  }

                  if (
                    set.status ===
                      'failed'
                  ) {
                    failedSets += 1
                    weekFailedSets += 1
                    return
                  }

                  if (
                    set.status !==
                      'done'
                  ) {
                    return
                  }

                  doneSets += 1
                  weekDoneSets += 1

                  if (
                    movement[type]
                  ) {
                    movement[
                      type
                    ].done += 1
                  }

                  const rpe =
                    exactNumber(
                      set.rpe
                    )

                  if (
                    rpe !== null
                  ) {
                    rpes.push(rpe)
                  }

                  const load =
                    exactNumber(
                      set.load
                    )

                  const reps =
                    exactNumber(
                      sourceSet.reps
                    )

                  /*
                   * On ne devine jamais les reps d'une fourchette.
                   * Le tonnage n'utilise que les séries dont charge
                   * ET répétitions sont des valeurs exactes.
                   */
                  if (
                    load === null ||
                    reps === null ||
                    load <= 0 ||
                    reps <= 0
                  ) {
                    return
                  }

                  const setTonnage =
                    load * reps

                  tonnageKg +=
                    setTonnage

                  weekTonnageKg +=
                    setTonnage

                  tonnageSetCount += 1

                  if (
                    movement[type]
                  ) {
                    movement[
                      type
                    ].tonnageKg +=
                      setTonnage
                  }
                }
              )
          }
        )

        weeks.push({
          id:
            week.id,
          label:
            week.label,
          sessions:
            week.days.length,
          completedSessions:
            weekCompletedSessions,
          plannedSets:
            weekPlannedSets,
          treatedSets:
            weekTreatedSets,
          doneSets:
            weekDoneSets,
          failedSets:
            weekFailedSets,
          tonnageKg:
            weekTonnageKg,
          averageBodyWeightKg:
            averageBodyWeightsKg(
              weekBodyWeightsKg
            ),
        })
      }
    )

    const averageRpe =
      rpes.length
        ? (
            rpes.reduce(
              (
                sum,
                value
              ) =>
                sum + value,
              0
            ) /
            rpes.length
          )
        : null

    return {
      weeks,
      movement,
      totalSessions,
      completedSessions,
      startedSessions,
      plannedSets,
      treatedSets,
      doneSets,
      failedSets,
      totalSeconds,
      tonnageKg,
      tonnageSetCount,
      averageRpe,
      adherence:
        plannedSets > 0
          ? (
              doneSets /
              plannedSets *
              100
            )
          : 0,
      completion:
        plannedSets > 0
          ? (
              treatedSets /
              plannedSets *
              100
            )
          : 0,
    }
  }


  function renderV3OverviewLauncher() {
    const meta =
      selectedV3Meta()

    const title =
      meta?.title ||
      block?.label ||
      'Bloc'

    return `
      <section
        class="training-v3-overview-launcher"
        style="
          margin:0 0 14px;
          padding:14px;
          border:
            1px solid
            rgba(255,159,67,.46);
          border-radius:16px;
          background:
            linear-gradient(
              135deg,
              rgba(118,61,12,.34),
              rgba(24,18,12,.78)
            );
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:14px;
          flex-wrap:wrap;
        "
      >
        <div>
          <span
            style="
              display:block;
              color:#ffb45f;
              font-size:11px;
              font-weight:900;
              letter-spacing:.12em;
              text-transform:uppercase;
            "
          >
            ◈ DÉTAILS DU BLOC
          </span>

          <strong
            style="
              display:block;
              margin-top:4px;
              color:#fff6e9;
              font-size:15px;
            "
          >
            ${escapeHtml(title)}
          </strong>

          <small
            style="
              display:block;
              margin-top:4px;
              color:#aa9b89;
              font-size:11px;
            "
          >
            Programme, difficulté et charge totale.
          </small>
        </div>

        <div class="training-v3-detail-tabs" role="tablist" aria-label="Détails et outils de l’athlète">
          <button
            type="button"
            role="tab"
            aria-selected="${showV3Overview ? 'true' : 'false'}"
            class="${showV3Overview ? 'active' : ''}"
            data-action="${showV3Overview ? 'v3-overview-close' : 'v3-overview-open'}"
          >
            ${showV3Overview ? '← Séance' : 'Programme'}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected="${showBlockDifficulty ? 'true' : 'false'}"
            class="${showBlockDifficulty ? 'active' : ''}"
            data-action="${showBlockDifficulty ? 'block-difficulty-close' : 'block-difficulty-open'}"
          >
            ${showBlockDifficulty ? '← Séance' : 'Difficulté'}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected="${showIpfMatch ? 'true' : 'false'}"
            class="${showIpfMatch ? 'active' : ''}"
            data-action="${showIpfMatch ? 'ipf-match-close' : 'ipf-match-open'}"
          >
            ${showIpfMatch ? '← Séance' : 'Match IPF'}
          </button>
        </div>
      </section>
    `
  }

  function renderIpfMatch() {
    return renderIpfMatchTool({
      state:
        ipfMatchState,
      sbdPrs,
      athleteName:
        program.athlete?.name ||
        cloudAthleteSlug,
      bodyWeight:
        normalizeBodyWeightKg(
          options.bodyWeight ||
          program.athlete?.bodyWeight
        ),
      canEdit,
    })
  }

  function renderBlockDifficulty() {
    const analytics =
      analyzeTrainingBlock({
        block,
        state,
        bodyWeight:
          options.bodyWeight ||
          program.athlete?.bodyWeight,
        glMultiplier:
          athleteGlMultiplier,
      })

    const percent = value =>
      Number(value || 0)
        .toLocaleString('fr-FR', {
          maximumFractionDigits: 1,
        })

    const number = value =>
      Number(value || 0)
        .toLocaleString('fr-FR', {
          maximumFractionDigits: 0,
        })

    const factorRows = [
      ['Intensité', analytics.factors.intensity, `${percent(analytics.averageIntensity)} % moyen sur les mouvements de compétition`],
      [
        'Volume',
        analytics.factors.volume,
        `${number(analytics.averageEffectiveReps)} reps eff. · ${number(analytics.averageSets)} séries · ${number(analytics.averageHardReps)} reps lourdes / semaine`,
      ],
      ['Fréquence', analytics.factors.frequency, `${percent(analytics.averageFrequency)} séances SBD / semaine`],
      ['Tonnage', analytics.factors.tonnage, `${formatTonnes(analytics.averageTonnageKg)} t / semaine · barème relatif au PDC durci`],
      ['GL points', analytics.factors.gl, `${percent(analytics.glPoints)} GL théoriques`],
    ]

    return `
      <section class="block-difficulty block-difficulty--${escapeHtml(analytics.tier.key)}">
        <header class="block-difficulty__hero">
          <div>
            <span>DIFFICULTÉ THÉORIQUE DU BLOC</span>
            <h2>${escapeHtml(analytics.tier.label)}</h2>
            <p>${escapeHtml(analytics.tier.detail)} · score ${analytics.difficultyScore}/100</p>
          </div>

          <div class="block-difficulty__score" aria-label="Score de difficulté ${analytics.difficultyScore} sur 100">
            <strong>${analytics.difficultyScore}</strong>
            <small>/100</small>
          </div>
        </header>

        <p class="block-difficulty__method">
          Estimation fondée sur les charges et répétitions prévues, les max théoriques SBD et le profil de l’athlète. L’intensité utilise uniquement les mouvements de compétition : les variations comme le RDL, le pause, le tempo ou le Larsen n’entrent plus dans ce facteur. Le volume reste composite : répétitions effectives pondérées par la charge, nombre de séries, répétitions lourdes au-dessus de 80 %, densité par séance et pics de volume entre les semaines. Le tonnage suit désormais un barème relatif au poids de corps plus exigeant, qui ne plafonne que sur les volumes réellement extrêmes. Le score final combine ensuite intensité, volume, fréquence, tonnage et coefficient GL.
        </p>

        <div class="block-difficulty__maxes">
          ${Object.entries(analytics.theoreticalMaxes).map(([lift, value]) => `
            <article>
              <span>${escapeHtml(analyticsLiftLabel(lift))}</span>
              <strong>${value > 0 ? `${percent(value)} kg` : '—'}</strong>
              <small>max théorique utilisé</small>
            </article>
          `).join('')}

          <article class="block-difficulty__total">
            <span>Total SBD</span>
            <strong>${analytics.theoreticalTotal > 0 ? `${percent(analytics.theoreticalTotal)} kg` : '—'}</strong>
            <small>×${percent(analytics.glMultiplier)} = ${percent(analytics.glPoints)} GL</small>
          </article>
        </div>

        <div class="block-difficulty__factors">
          ${factorRows.map(([label, value, detail]) => `
            <article>
              <div>
                <strong>${escapeHtml(label)}</strong>
                <span>${escapeHtml(detail)}</span>
              </div>
              <b>${Math.round(value)}/100</b>
              <div class="block-difficulty__track" aria-hidden="true">
                <span style="width:${Math.min(100, Math.max(0, value))}%"></span>
              </div>
            </article>
          `).join('')}
        </div>

        <section class="block-difficulty__tonnage">
          <div>
            <span>TONNAGE SBD DU BLOC</span>
            <strong>
              ${formatTonnes(analytics.completedTonnageKg)} t
              <small>/ ${formatTonnes(analytics.plannedTonnageKg)} t</small>
            </strong>
          </div>

          <div class="block-difficulty__weeks">
            ${analytics.weeks.map(week => `
              <article>
                <strong>${escapeHtml(week.label)}</strong>
                <span>${formatTonnes(week.completedTonnageKg)} t / ${formatTonnes(week.plannedTonnageKg)} t</span>
                <small>${week.sets} séries · ${number(week.reps)} reps · ${week.frequency} séance${week.frequency > 1 ? 's' : ''}</small>
              </article>
            `).join('')}
          </div>
        </section>
      </section>
    `
  }


  function overviewSetPrescription(
    sourceSet
  ) {
    const parts = []

    const reps =
      String(
        sourceSet?.reps ?? ''
      ).trim()

    if (reps) {
      parts.push(
        `${escapeHtml(reps)} rep${
          reps === '1'
            ? ''
            : 's'
        }`
      )
    }

    if (
      sourceSet?.percent !== null &&
      sourceSet?.percent !== undefined &&
      sourceSet?.percent !== ''
    ) {
      parts.push(
        `${escapeHtml(
          sourceSet.percent
        )}%`
      )
    }

    const range =
      formatLoadRange(
        sourceSet?.loadRange
      )

    if (range) {
      parts.push(
        `${escapeHtml(
          range
        )} kg`
      )
    }

    if (sourceSet?.intensity) {
      parts.push(
        escapeHtml(
          sourceSet.intensity
        )
      )
    }

    return (
      parts.join(' · ') ||
      'Charge libre'
    )
  }


  function overviewExerciseLines(
    day
  ) {
    const rows = []

    const exercises =
      Array.isArray(
        day?.exercises
      )
        ? day.exercises
        : []

    exercises.forEach(
      exercise => {
        const name =
          exercise?.variant
            ? `${
                exercise.name
              } · ${
                exercise.variant
              }`
            : exercise?.name ||
              'Exercice'

        const type =
          String(
            exercise?.type ||
            'AC'
          )
            .trim()
            .toUpperCase()

        const sets =
          Array.isArray(
            exercise?.sets
          )
            ? exercise.sets
            : []

        const prescriptions =
          sets.map(
            sourceSet =>
              overviewSetPrescription(
                sourceSet
              )
          )

        rows.push({
          name,
          type,
          sets:
            sets.length,
          prescriptions,
        })
      }
    )

    return rows
  }


  function renderV3GlobalBlockPlan() {
    return `
      <section
        style="
          margin-bottom:24px;
        "
      >
        <div
          style="
            display:flex;
            justify-content:space-between;
            align-items:flex-end;
            gap:14px;
            flex-wrap:wrap;
          "
        >
          <div>
            <span
              style="
                color:#ff9f43;
                font-size:10px;
                font-weight:900;
                letter-spacing:.14em;
                text-transform:uppercase;
              "
            >
              VISION GLOBALE DU BLOC
            </span>

            <h3
              style="
                margin:5px 0 0;
                color:#fff4e8;
                font-size:20px;
                letter-spacing:-.025em;
              "
            >
              Toutes les séances, sans ouvrir les semaines une par une
            </h3>

            <p
              style="
                margin:6px 0 0;
                color:#8f857a;
                font-size:11px;
                line-height:1.55;
              "
            >
              Chaque jour du bloc est visible directement avec ses exercices
              et ses prescriptions prévues.
            </p>
          </div>

          <span
            style="
              padding:7px 10px;
              border-radius:999px;
              background:rgba(255,159,67,.08);
              border:1px solid rgba(255,159,67,.20);
              color:#bca58c;
              font-size:10px;
              font-weight:800;
            "
          >
            ${block.weeks.reduce(
              (
                total,
                week
              ) =>
                total +
                (
                  Array.isArray(
                    week?.days
                  )
                    ? week.days.length
                    : 0
                ),
              0
            )} séances
          </span>
        </div>

        <div
          style="
            display:grid;
            gap:16px;
            margin-top:14px;
          "
        >
          ${block.weeks.map(
            (
              week,
              weekIndex
            ) => `
              <section
                style="
                  padding:14px;
                  border-radius:16px;
                  border:
                    1px solid
                    rgba(255,255,255,.075);
                  background:
                    rgba(255,255,255,.022);
                "
              >
                <div
                  style="
                    display:flex;
                    align-items:center;
                    justify-content:space-between;
                    gap:12px;
                    margin-bottom:11px;
                  "
                >
                  <div>
                    <span
                      style="
                        color:#c67b3b;
                        font-size:9px;
                        font-weight:900;
                        letter-spacing:.13em;
                        text-transform:uppercase;
                      "
                    >
                      SEMAINE ${
                        week.number ||
                        weekIndex + 1
                      }
                    </span>

                    <strong
                      style="
                        display:block;
                        margin-top:2px;
                        color:#f5eadf;
                        font-size:17px;
                      "
                    >
                      ${escapeHtml(
                        week.label ||
                        `S${weekIndex + 1}`
                      )}
                    </strong>
                  </div>

                  <span
                    style="
                      color:#7e756c;
                      font-size:10px;
                    "
                  >
                    ${
                      Array.isArray(
                        week.days
                      )
                        ? week.days.length
                        : 0
                    } jours
                  </span>
                </div>

                <div
                  style="
                    display:grid;
                    grid-template-columns:
                      repeat(
                        auto-fit,
                        minmax(210px,1fr)
                      );
                    gap:10px;
                  "
                >
                  ${(week.days || []).map(
                    (
                      day,
                      dayIndex
                    ) => {
                      const lines =
                        overviewExerciseLines(
                          day
                        )

                      const totalSets =
                        lines.reduce(
                          (
                            sum,
                            row
                          ) =>
                            sum +
                            row.sets,
                          0
                        )

                      const liftCounts =
                        {
                          SQ: 0,
                          BN: 0,
                          DL: 0,
                          AC: 0,
                        }

                      lines.forEach(
                        row => {
                          if (
                            Object.prototype
                              .hasOwnProperty
                              .call(
                                liftCounts,
                                row.type
                              )
                          ) {
                            liftCounts[
                              row.type
                            ] +=
                              row.sets
                          } else {
                            liftCounts.AC +=
                              row.sets
                          }
                        }
                      )

                      return `
                        <article
                          style="
                            min-width:0;
                            padding:13px;
                            border-radius:14px;
                            border:
                              1px solid
                              rgba(255,255,255,.08);
                            background:
                              linear-gradient(
                                145deg,
                                rgba(255,255,255,.035),
                                rgba(0,0,0,.10)
                              );
                          "
                        >
                          <div
                            style="
                              display:flex;
                              justify-content:space-between;
                              align-items:flex-start;
                              gap:10px;
                            "
                          >
                            <div
                              style="
                                min-width:0;
                              "
                            >
                              <span
                                style="
                                  color:#806f61;
                                  font-size:9px;
                                  font-weight:900;
                                  text-transform:uppercase;
                                  letter-spacing:.10em;
                                "
                              >
                                ${
                                  escapeHtml(
                                    week.label ||
                                    `S${weekIndex + 1}`
                                  )
                                }
                                · JOUR ${
                                  dayIndex + 1
                                }
                              </span>

                              <strong
                                style="
                                  display:block;
                                  margin-top:4px;
                                  color:#fff3e5;
                                  font-size:13px;
                                  line-height:1.35;
                                "
                              >
                                ${
                                  day.emoji
                                    ? `${
                                        escapeHtml(
                                          day.emoji
                                        )
                                      } `
                                    : ''
                                }${escapeHtml(
                                  day.name ||
                                  `Jour ${dayIndex + 1}`
                                )}
                              </strong>
                            </div>

                            <span
                              style="
                                flex:0 0 auto;
                                padding:5px 7px;
                                border-radius:9px;
                                background:
                                  rgba(255,159,67,.08);
                                color:#c79b70;
                                font-size:9px;
                                font-weight:850;
                              "
                            >
                              ${totalSets} séries
                            </span>
                          </div>

                          <div
                            style="
                              display:flex;
                              flex-wrap:wrap;
                              gap:5px;
                              margin-top:9px;
                            "
                          >
                            ${[
                              ['SQ', liftCounts.SQ],
                              ['BN', liftCounts.BN],
                              ['DL', liftCounts.DL],
                              ['AC', liftCounts.AC],
                            ]
                              .filter(
                                (
                                  [
                                    ,
                                    count,
                                  ]
                                ) =>
                                  count > 0
                              )
                              .map(
                                (
                                  [
                                    code,
                                    count,
                                  ]
                                ) => `
                                  <span
                                    style="
                                      padding:4px 6px;
                                      border-radius:8px;
                                      border:
                                        1px solid
                                        rgba(255,255,255,.07);
                                      background:
                                        rgba(255,255,255,.025);
                                      color:#958a7f;
                                      font-size:8px;
                                      font-weight:850;
                                    "
                                  >
                                    ${code}
                                    ·
                                    ${count}
                                  </span>
                                `
                              )
                              .join('')}
                          </div>

                          <div
                            style="
                              display:grid;
                              gap:7px;
                              margin-top:11px;
                            "
                          >
                            ${lines.map(
                              row => `
                                <div
                                  style="
                                    padding-top:7px;
                                    border-top:
                                      1px solid
                                      rgba(255,255,255,.05);
                                  "
                                >
                                  <div
                                    style="
                                      display:flex;
                                      justify-content:space-between;
                                      gap:8px;
                                      align-items:flex-start;
                                    "
                                  >
                                    <strong
                                      style="
                                        min-width:0;
                                        color:#dcd1c5;
                                        font-size:10px;
                                        line-height:1.35;
                                      "
                                    >
                                      ${escapeHtml(
                                        row.name
                                      )}
                                    </strong>

                                    <span
                                      style="
                                        flex:0 0 auto;
                                        color:#b37742;
                                        font-size:8px;
                                        font-weight:900;
                                      "
                                    >
                                      ${escapeHtml(
                                        row.type
                                      )}
                                    </span>
                                  </div>

                                  <div
                                    style="
                                      display:grid;
                                      gap:3px;
                                      margin-top:4px;
                                    "
                                  >
                                    ${row.prescriptions.map(
                                      (
                                        prescription,
                                        setIndex
                                      ) => `
                                        <small
                                          style="
                                            color:#77716b;
                                            font-size:8px;
                                            line-height:1.35;
                                          "
                                        >
                                          S${setIndex + 1}
                                          ·
                                          ${prescription}
                                        </small>
                                      `
                                    ).join('')}
                                  </div>
                                </div>
                              `
                            ).join('')}
                          </div>
                        </article>
                      `
                    }
                  ).join('')}
                </div>
              </section>
            `
          ).join('')}
        </div>
      </section>
    `
  }


  function renderV3OverviewNarrative(
    overview
  ) {
    const sections =
      Array.isArray(
        overview?.sections
      )
        ? overview.sections
        : []

    const notes =
      Array.isArray(
        overview?.notes
      )
        ? overview.notes
        : []

    const instructions =
      Array.isArray(
        overview?.instructions
      )
        ? overview.instructions
        : Array.isArray(
            overview?.coachInstructions
          )
          ? overview.coachInstructions
          : []

    const tiers =
      Array.isArray(
        overview?.tiers
      )
        ? overview.tiers
        : []

    const parts = []

    if (sections.length) {
      parts.push(`
        <section
          style="
            display:grid;
            gap:10px;
          "
        >
          ${sections.map(
            section => `
              <article
                style="
                  padding:15px;
                  border-radius:14px;
                  border:
                    1px solid
                    rgba(255,255,255,.08);
                  background:
                    rgba(255,255,255,.035);
                "
              >
                ${section?.title
                  ? `
                    <strong
                      style="
                        color:#fff4e6;
                        font-size:14px;
                      "
                    >
                      ${escapeHtml(
                        section.title
                      )}
                    </strong>
                  `
                  : ''}

                ${section?.text
                  ? `
                    <p
                      style="
                        margin:7px 0 0;
                        color:#b9afa3;
                        font-size:12px;
                        line-height:1.65;
                      "
                    >
                      ${escapeHtml(
                        section.text
                      )}
                    </p>
                  `
                  : ''}

                ${Array.isArray(
                    section?.items
                  ) &&
                  section.items.length
                  ? `
                    <ul
                      style="
                        margin:9px 0 0;
                        padding-left:18px;
                        color:#c9bdb0;
                        font-size:12px;
                        line-height:1.65;
                      "
                    >
                      ${section.items.map(
                        item => `
                          <li>
                            ${escapeHtml(
                              typeof item ===
                                'string'
                                ? item
                                : item?.text ||
                                  item?.label ||
                                  JSON.stringify(
                                    item
                                  )
                            )}
                          </li>
                        `
                      ).join('')}
                    </ul>
                  `
                  : ''}
              </article>
            `
          ).join('')}
        </section>
      `)
    }

    if (tiers.length) {
      parts.push(`
        <section
          style="
            margin-top:14px;
          "
        >
          <span
            style="
              color:#ffb45f;
              font-size:10px;
              font-weight:900;
              letter-spacing:.12em;
              text-transform:uppercase;
            "
          >
            ARCHITECTURE DU BLOC
          </span>

          <div
            style="
              display:grid;
              gap:8px;
              margin-top:8px;
            "
          >
            ${tiers.map(
              tier => `
                <article
                  style="
                    display:grid;
                    grid-template-columns:
                      minmax(44px,70px)
                      minmax(0,1fr);
                    gap:12px;
                    padding:12px;
                    border-radius:12px;
                    border:
                      1px solid
                      rgba(255,255,255,.08);
                    background:
                      rgba(255,255,255,.03);
                  "
                >
                  <strong
                    style="
                      color:#ffb45f;
                      font-size:24px;
                    "
                  >
                    ${escapeHtml(
                      tier?.code ||
                      tier?.name ||
                      '—'
                    )}
                  </strong>

                  <div>
                    <strong
                      style="
                        color:#f5eee6;
                        font-size:12px;
                      "
                    >
                      ${escapeHtml(
                        tier?.title ||
                        tier?.days ||
                        tier?.label ||
                        ''
                      )}
                    </strong>

                    <p
                      style="
                        margin:4px 0 0;
                        color:#a99d90;
                        font-size:11px;
                        line-height:1.55;
                      "
                    >
                      ${escapeHtml(
                        tier?.role ||
                        tier?.text ||
                        ''
                      )}
                    </p>
                  </div>
                </article>
              `
            ).join('')}
          </div>
        </section>
      `)
    }

    if (
      instructions.length ||
      notes.length
    ) {
      const lines = [
        ...instructions,
        ...notes,
      ]

      parts.push(`
        <section
          style="
            margin-top:14px;
            padding:14px;
            border-radius:14px;
            border:
              1px solid
              rgba(255,177,91,.18);
            background:
              rgba(205,105,26,.055);
          "
        >
          <span
            style="
              color:#ffb45f;
              font-size:10px;
              font-weight:900;
              letter-spacing:.12em;
              text-transform:uppercase;
            "
          >
            CONSIGNES DU BLOC
          </span>

          <ul
            style="
              margin:9px 0 0;
              padding-left:18px;
              color:#c4b8aa;
              font-size:12px;
              line-height:1.65;
            "
          >
            ${lines.map(
              item => `
                <li>
                  ${escapeHtml(
                    typeof item ===
                      'string'
                      ? item
                      : item?.text ||
                        item?.label ||
                        JSON.stringify(
                          item
                        )
                  )}
                </li>
              `
            ).join('')}
          </ul>
        </section>
      `)
    }

    return parts.join('')
  }


  function renderV3Overview() {
    if (v3OverviewLoading) {
      return `
        <section
          style="
            padding:26px;
            border-radius:18px;
            border:
              1px solid
              rgba(255,159,67,.35);
            background:#10100f;
            color:#cbbdac;
          "
        >
          Chargement de l’Overview Supabase…
        </section>
      `
    }

    if (v3OverviewError) {
      return `
        <section
          style="
            padding:20px;
            border-radius:18px;
            border:
              1px solid
              rgba(255,110,110,.35);
            background:
              rgba(55,15,15,.32);
          "
        >
          <strong
            style="
              color:#ff9f91;
            "
          >
            Overview indisponible
          </strong>

          <p
            style="
              color:#c9a39d;
              font-size:12px;
            "
          >
            ${escapeHtml(
              v3OverviewError
            )}
          </p>

          <button
            type="button"
            data-action="v3-overview-retry"
            style="
              cursor:pointer;
              padding:9px 12px;
              border-radius:10px;
              border:
                1px solid
                rgba(255,159,67,.45);
              background:
                rgba(205,105,26,.16);
              color:#ffd19b;
              font-weight:800;
            "
          >
            Réessayer
          </button>
        </section>
      `
    }

    const payload =
      v3OverviewPayload || {}

    const overview =
      payload.overview || {}

    const hero =
      overview.hero || {}

    const planned =
      overview.planned || {}

    const source =
      overview.source || {}

    const meta =
      selectedV3Meta()

    const actual =
      buildV3OverviewActuals()

    const plannedTotalSets =
      Number.isFinite(
        Number(
          planned.totalSets
        )
      )
        ? Number(
            planned.totalSets
          )
        : actual.plannedSets

    const plannedMovement =
      planned.movementSets ||
      {}

    const plannedWeeks =
      Array.isArray(
        planned.setsPerWeek
      )
        ? planned.setsPerWeek
        : []

    const maxWeekTonnage =
      Math.max(
        1,
        ...actual.weeks.map(
          item =>
            item.tonnageKg
        )
      )

    const statusLabel =
      meta?.status ===
        'archived'
        ? 'ARCHIVÉ'
        : 'BLOC ACTUEL'

    const dateText =
      [
        meta?.starts_on
          ? `Début ${formatOverviewDate(
              meta.starts_on
            )}`
          : '',
        meta?.ends_on
          ? `Fin ${formatOverviewDate(
              meta.ends_on
            )}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ')

    return `
      <section
        class="training-v3-overview"
        style="
          border-radius:20px;
          overflow:hidden;
          border:
            1px solid
            rgba(255,159,67,.30);
          background:
            radial-gradient(
              circle at top right,
              rgba(177,78,13,.17),
              transparent 34%
            ),
            #0e0f0f;
          box-shadow:
            0 18px 60px
            rgba(0,0,0,.22);
        "
      >
        <header
          style="
            padding:
              clamp(20px,4vw,34px);
            border-bottom:
              1px solid
              rgba(255,255,255,.07);
            background:
              linear-gradient(
                135deg,
                rgba(118,61,12,.23),
                rgba(8,10,10,.1)
              );
          "
        >
          <div
            style="
              display:flex;
              justify-content:space-between;
              gap:18px;
              flex-wrap:wrap;
              align-items:flex-start;
            "
          >
            <div>
              <span
                style="
                  color:#ff9f43;
                  font-size:10px;
                  font-weight:900;
                  letter-spacing:.18em;
                  text-transform:uppercase;
                "
              >
                GA COACHING · BLOCK OVERVIEW
              </span>

              <h2
                style="
                  margin:8px 0 0;
                  color:#fff7ed;
                  font-size:
                    clamp(28px,5vw,50px);
                  line-height:.95;
                  letter-spacing:-.035em;
                "
              >
                ${escapeHtml(
                  payload.title ||
                  hero.title ||
                  meta?.title ||
                  block.label ||
                  'Bloc'
                )}
              </h2>

              <p
                style="
                  margin:10px 0 0;
                  color:#a99d90;
                  font-size:12px;
                "
              >
                ${escapeHtml(
                  payload.subtitle ||
                  hero.subtitle ||
                  meta?.subtitle ||
                  ''
                )}
              </p>

              ${dateText
                ? `
                  <small
                    style="
                      display:block;
                      margin-top:7px;
                      color:#766f67;
                      font-size:10px;
                    "
                  >
                    ${escapeHtml(
                      dateText
                    )}
                  </small>
                `
                : ''}
            </div>

            <span
              style="
                padding:7px 10px;
                border-radius:999px;
                border:
                  1px solid
                  rgba(255,159,67,.38);
                background:
                  rgba(205,105,26,.12);
                color:#ffb45f;
                font-size:10px;
                font-weight:900;
                letter-spacing:.09em;
              "
            >
              ${statusLabel}
            </span>
          </div>

          <div
            style="
              display:grid;
              grid-template-columns:
                repeat(
                  auto-fit,
                  minmax(120px,1fr)
                );
              gap:9px;
              margin-top:22px;
            "
          >
            ${[
              [
                'Semaines',
                hero.weeks ??
                  block.weeks.length,
              ],
              [
                'Séances',
                hero.sessions ??
                  actual.totalSessions,
              ],
              [
                'Séances / sem.',
                hero.sessionsPerWeek ??
                  (
                    block.weeks.length
                      ? (
                          actual.totalSessions /
                          block.weeks.length
                        ).toLocaleString(
                          'fr-FR',
                          {
                            maximumFractionDigits: 1,
                          }
                        )
                      : '—'
                  ),
              ],
              [
                'Séries prévues',
                plannedTotalSets,
              ],
            ].map(
              ([label, value]) => `
                <div
                  style="
                    padding:12px;
                    border-radius:12px;
                    background:
                      rgba(255,255,255,.035);
                    border:
                      1px solid
                      rgba(255,255,255,.07);
                  "
                >
                  <span
                    style="
                      color:#766f67;
                      font-size:9px;
                      font-weight:800;
                      letter-spacing:.10em;
                      text-transform:uppercase;
                    "
                  >
                    ${escapeHtml(label)}
                  </span>

                  <strong
                    style="
                      display:block;
                      margin-top:4px;
                      color:#f6eee5;
                      font-size:22px;
                    "
                  >
                    ${escapeHtml(value)}
                  </strong>
                </div>
              `
            ).join('')}
          </div>
        </header>


        <div
          style="
            padding:
              clamp(16px,3vw,26px);
          "
        >
          ${renderV3GlobalBlockPlan()}

          <section>
            <span
              style="
                color:#ff9f43;
                font-size:10px;
                font-weight:900;
                letter-spacing:.14em;
                text-transform:uppercase;
              "
            >
              PLANIFIÉ VS RÉALISÉ
            </span>

            <div
              style="
                display:grid;
                grid-template-columns:
                  repeat(
                    auto-fit,
                    minmax(145px,1fr)
                  );
                gap:10px;
                margin-top:9px;
              "
            >
              ${[
                [
                  'Séries réalisées',
                  `${actual.doneSets}/${plannedTotalSets}`,
                  formatOverviewPercent(
                    actual.adherence
                  ),
                ],
                [
                  'Séries traitées',
                  `${actual.treatedSets}/${plannedTotalSets}`,
                  actual.failedSets
                    ? `${actual.failedSets} skip/échec`
                    : 'aucun échec',
                ],
                [
                  'Séances terminées',
                  `${actual.completedSessions}/${actual.totalSessions}`,
                  `${actual.startedSessions} démarrée${
                    actual.startedSessions > 1
                      ? 's'
                      : ''
                  }`,
                ],
                [
                  'RPE moyen',
                  actual.averageRpe ===
                    null
                    ? '—'
                    : actual.averageRpe
                        .toLocaleString(
                          'fr-FR',
                          {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 2,
                          }
                        ),
                  actual.averageRpe ===
                    null
                    ? 'pas encore de RPE'
                    : `${actual.doneSets} séries validées`,
                ],
                [
                  'Tonnage réel',
                  formatOverviewTonnage(
                    actual.tonnageKg
                  ),
                  actual.tonnageSetCount
                    ? `${actual.tonnageSetCount} séries calculables`
                    : 'charges non renseignées',
                ],
                [
                  'Temps cumulé',
                  actual.totalSeconds
                    ? formatDuration(
                        actual.totalSeconds
                      )
                    : '—',
                  'temps de séance',
                ],
              ].map(
                (
                  [
                    label,
                    value,
                    sub,
                  ]
                ) => `
                  <article
                    style="
                      padding:14px;
                      border-radius:14px;
                      border:
                        1px solid
                        rgba(255,255,255,.07);
                      background:
                        rgba(255,255,255,.028);
                    "
                  >
                    <span
                      style="
                        color:#82786e;
                        font-size:9px;
                        font-weight:800;
                        letter-spacing:.10em;
                        text-transform:uppercase;
                      "
                    >
                      ${escapeHtml(label)}
                    </span>

                    <strong
                      style="
                        display:block;
                        margin-top:5px;
                        color:#fff3e5;
                        font-size:25px;
                        letter-spacing:-.035em;
                      "
                    >
                      ${escapeHtml(value)}
                    </strong>

                    <small
                      style="
                        display:block;
                        margin-top:4px;
                        color:#8f8479;
                        font-size:10px;
                      "
                    >
                      ${escapeHtml(sub)}
                    </small>
                  </article>
                `
              ).join('')}
            </div>
          </section>


          <section
            style="
              margin-top:22px;
            "
          >
            <span
              style="
                color:#ff9f43;
                font-size:10px;
                font-weight:900;
                letter-spacing:.14em;
                text-transform:uppercase;
              "
            >
              RÉPARTITION SBD
            </span>

            <div
              style="
                display:grid;
                grid-template-columns:
                  repeat(
                    3,
                    minmax(0,1fr)
                  );
                gap:9px;
                margin-top:9px;
              "
            >
              ${[
                ['SQ', 'Squat'],
                ['BN', 'Bench'],
                ['DL', 'Deadlift'],
              ].map(
                ([code, label]) => {
                  const plannedValue =
                    Number(
                      plannedMovement[
                        code
                      ]
                    )

                  const plan =
                    Number.isFinite(
                      plannedValue
                    )
                      ? plannedValue
                      : actual
                          .movement[
                            code
                          ].planned

                  const done =
                    actual
                      .movement[
                        code
                      ].done

                  const pct =
                    plan > 0
                      ? (
                          done /
                          plan *
                          100
                        )
                      : 0

                  return `
                    <article
                      style="
                        padding:13px;
                        border-radius:13px;
                        border:
                          1px solid
                          rgba(255,255,255,.07);
                        background:
                          rgba(255,255,255,.026);
                      "
                    >
                      <span
                        style="
                          color:#a28f7b;
                          font-size:9px;
                          font-weight:900;
                        "
                      >
                        ${code}
                      </span>

                      <strong
                        style="
                          display:block;
                          margin-top:3px;
                          color:#f8eee3;
                          font-size:15px;
                        "
                      >
                        ${label}
                      </strong>

                      <div
                        style="
                          margin-top:9px;
                          height:5px;
                          border-radius:999px;
                          overflow:hidden;
                          background:
                            rgba(255,255,255,.07);
                        "
                      >
                        <div
                          style="
                            width:${
                              Math.min(
                                100,
                                Math.max(
                                  0,
                                  pct
                                )
                              )
                            }%;
                            height:100%;
                            background:#d67a2d;
                          "
                        ></div>
                      </div>

                      <small
                        style="
                          display:block;
                          margin-top:7px;
                          color:#8d8379;
                          font-size:10px;
                        "
                      >
                        ${done}/${plan}
                        séries ·
                        ${formatOverviewTonnage(
                          actual
                            .movement[
                              code
                            ].tonnageKg
                        )}
                      </small>
                    </article>
                  `
                }
              ).join('')}
            </div>

            ${
              (
                planned.percentMin !==
                  undefined ||
                planned.percentMax !==
                  undefined ||
                planned.percentAverage !==
                  undefined
              )
                ? `
                  <div
                    style="
                      display:flex;
                      gap:16px;
                      flex-wrap:wrap;
                      margin-top:10px;
                      padding:10px 12px;
                      border-radius:11px;
                      background:
                        rgba(255,159,67,.055);
                      color:#9f9387;
                      font-size:10px;
                    "
                  >
                    <span>
                      Intensité min :
                      <strong
                        style="
                          color:#d6c7b6;
                        "
                      >
                        ${formatOverviewPercent(
                          planned.percentMin
                        )}
                      </strong>
                    </span>

                    <span>
                      moyenne :
                      <strong
                        style="
                          color:#d6c7b6;
                        "
                      >
                        ${formatOverviewPercent(
                          planned.percentAverage
                        )}
                      </strong>
                    </span>

                    <span>
                      max :
                      <strong
                        style="
                          color:#d6c7b6;
                        "
                      >
                        ${formatOverviewPercent(
                          planned.percentMax
                        )}
                      </strong>
                    </span>
                  </div>
                `
                : ''
            }
          </section>


          <section
            style="
              margin-top:22px;
            "
          >
            <span
              style="
                color:#ff9f43;
                font-size:10px;
                font-weight:900;
                letter-spacing:.14em;
                text-transform:uppercase;
              "
            >
              PROGRESSION PAR SEMAINE
            </span>

            <div
              style="
                display:grid;
                gap:9px;
                margin-top:9px;
              "
            >
              ${actual.weeks.map(
                (
                  week,
                  index
                ) => {
                  const plannedWeekSets =
                    Number(
                      plannedWeeks[
                        index
                      ]
                    )

                  const plan =
                    Number.isFinite(
                      plannedWeekSets
                    )
                      ? plannedWeekSets
                      : week.plannedSets

                  const setPct =
                    plan > 0
                      ? (
                          week.doneSets /
                          plan *
                          100
                        )
                      : 0

                  const tonnagePct =
                    week.tonnageKg > 0
                      ? (
                          week.tonnageKg /
                          maxWeekTonnage *
                          100
                        )
                      : 0

                  return `
                    <article
                      style="
                        padding:12px 13px;
                        border-radius:13px;
                        border:
                          1px solid
                          rgba(255,255,255,.07);
                        background:
                          rgba(255,255,255,.026);
                      "
                    >
                      <div
                        style="
                          display:flex;
                          justify-content:space-between;
                          gap:12px;
                          align-items:baseline;
                        "
                      >
                        <strong
                          style="
                            color:#f3e9dd;
                            font-size:13px;
                          "
                        >
                          ${escapeHtml(
                            week.label
                          )}
                        </strong>

                        <span
                          style="
                            color:#958a7f;
                            font-size:10px;
                          "
                        >
                          ${week.completedSessions}/${week.sessions}
                          séances ·
                          ${week.doneSets}/${plan}
                          séries
                        </span>
                      </div>

                      <div
                        style="
                          margin-top:8px;
                          height:6px;
                          border-radius:999px;
                          overflow:hidden;
                          background:
                            rgba(255,255,255,.06);
                        "
                      >
                        <div
                          style="
                            width:${
                              Math.min(
                                100,
                                Math.max(
                                  0,
                                  setPct
                                )
                              )
                            }%;
                            height:100%;
                            background:#cf7125;
                          "
                        ></div>
                      </div>

                      <div
                        style="
                          display:flex;
                          justify-content:space-between;
                          gap:12px;
                          margin-top:7px;
                          color:#7f776f;
                          font-size:9px;
                        "
                      >
                        <span>
                          ${
                            formatOverviewPercent(
                              setPct
                            )
                          }
                          réalisé
                        </span>

                        <span>
                          Tonnage :
                          ${formatOverviewTonnage(
                            week.tonnageKg
                          )}
                        </span>
                      </div>

                      ${
                        week.averageBodyWeightKg !== null
                          ? `
                            <div
                              style="
                                margin-top:7px;
                                color:#c5a77f;
                                font-size:10px;
                                font-weight:800;
                              "
                            >
                              BW moyen :
                              ${formatBodyWeightKg(
                                week.averageBodyWeightKg
                              )} kg
                            </div>
                          `
                          : ''
                      }

                      ${
                        week.tonnageKg > 0
                          ? `
                            <div
                              style="
                                margin-top:5px;
                                height:3px;
                                border-radius:999px;
                                overflow:hidden;
                                background:
                                  rgba(255,255,255,.04);
                              "
                            >
                              <div
                                style="
                                  width:${
                                    Math.min(
                                      100,
                                      Math.max(
                                        0,
                                        tonnagePct
                                      )
                                    )
                                  }%;
                                  height:100%;
                                  background:
                                    rgba(
                                      255,
                                      181,
                                      95,
                                      .55
                                    );
                                "
                              ></div>
                            </div>
                          `
                          : ''
                      }
                    </article>
                  `
                }
              ).join('')}
            </div>
          </section>


          ${renderV3OverviewNarrative(
            overview
          )}


          ${
            source?.sourceFile ||
            source?.sourceKey
              ? `
                <footer
                  style="
                    margin-top:18px;
                    padding-top:12px;
                    border-top:
                      1px solid
                      rgba(255,255,255,.055);
                    color:#5f5b56;
                    font-size:9px;
                    line-height:1.55;
                  "
                >
                  Source programme :
                  ${escapeHtml(
                    source.sourceFile ||
                    'Supabase'
                  )}
                  ${
                    source.sourceKey
                      ? ` · ${escapeHtml(
                          source.sourceKey
                        )}`
                      : ''
                  }
                </footer>
              `
              : ''
          }
        </div>
      </section>
    `
  }


  function renderV3BlockHistory() {
    if (v3BlocksLoading) {
      return `
        <section
          class="training-v3-history"
          style="
            margin:14px 0 12px;
            padding:14px;
            border:1px solid rgba(58,210,128,.35);
            border-radius:16px;
            background:linear-gradient(
              135deg,
              rgba(16,82,54,.26),
              rgba(10,22,19,.72)
            );
          "
        >
          <span
            style="
              display:block;
              color:#61e7a2;
              font-size:11px;
              font-weight:900;
              letter-spacing:.12em;
              text-transform:uppercase;
            "
          >
            ${pixelIcon('notes',20)} RETROUVE TON BLOC
          </span>

          <div
            style="
              margin-top:8px;
              color:#9db2a7;
              font-size:12px;
            "
          >
            Chargement des blocs Supabase…
          </div>
        </section>
      `
    }

    if (v3BlocksError) {
      return `
        <section
          class="training-v3-history"
          style="
            margin:14px 0 12px;
            padding:14px;
            border:1px solid rgba(255,110,110,.35);
            border-radius:16px;
            background:rgba(55,15,15,.35);
          "
        >
          <span
            style="
              display:block;
              color:#ff9f91;
              font-size:11px;
              font-weight:900;
              letter-spacing:.12em;
              text-transform:uppercase;
            "
          >
            ${pixelIcon('notes',20)} RETROUVE TON BLOC
          </span>

          <div
            style="
              margin-top:8px;
              color:#ffb6ab;
              font-size:12px;
            "
          >
            ${escapeHtml(v3BlocksError)}
          </div>
        </section>
      `
    }

    const current =
      v3ProgramBlocks.find(
        item =>
          item.status ===
          'current'
      )

    const archived =
      v3ProgramBlocks.filter(
        item =>
          item.status ===
          'archived'
      )

    const selectedMeta =
      v3ProgramBlocks.find(
        item =>
          item.block_key ===
          v3SelectedBlockKey
      )

    const displayedTitle =
      selectedMeta?.title ||
      current?.title ||
      'Retrouve ton bloc'

    return `
      <section
        class="training-v3-history"
        style="
          margin:14px 0 12px;
          padding:14px;
          border:1px solid rgba(58,210,128,.45);
          border-radius:16px;
          background:linear-gradient(
            135deg,
            rgba(16,82,54,.32),
            rgba(10,22,19,.72)
          );
          box-shadow:
            inset 0 0 0 1px rgba(110,255,177,.04);
        "
      >
        <div
          style="
            display:flex;
            align-items:flex-start;
            justify-content:space-between;
            gap:12px;
            margin-bottom:10px;
          "
        >
          <div>
            <span
              style="
                display:block;
                color:#61e7a2;
                font-size:11px;
                font-weight:900;
                letter-spacing:.12em;
                text-transform:uppercase;
              "
            >
              ${pixelIcon('notes',20)} RETROUVE TON BLOC
            </span>

            <strong
              style="
                display:block;
                margin-top:4px;
                color:#f3fff8;
                font-size:15px;
              "
            >
              ${escapeHtml(displayedTitle)}
            </strong>
          </div>

          ${selectedMeta?.status === 'archived'
            ? `
              <span
                style="
                  padding:5px 8px;
                  border-radius:999px;
                  background:rgba(255,255,255,.08);
                  color:#bfc9c3;
                  font-size:10px;
                  font-weight:800;
                  text-transform:uppercase;
                  letter-spacing:.08em;
                  white-space:nowrap;
                "
              >
                CONSULTATION
              </span>
            `
            : current
              ? `
                <span
                  style="
                    padding:5px 8px;
                    border-radius:999px;
                    background:rgba(39,210,120,.14);
                    color:#65eca7;
                    font-size:10px;
                    font-weight:800;
                    text-transform:uppercase;
                    letter-spacing:.08em;
                    white-space:nowrap;
                  "
                >
                  BLOC ACTUEL
                </span>
              `
              : ''}
        </div>

        <div
          style="
            display:flex;
            flex-wrap:wrap;
            gap:8px;
            align-items:center;
          "
        >
          ${current
            ? `
              <button
                type="button"
                data-action="v3-history-block"
                data-v3-block-key="${escapeHtml(current.block_key)}"
                ${
                  v3SwitchingBlock ||
                  (
                    v3SelectedBlockKey ===
                    current.block_key
                  )
                    ? 'disabled'
                    : ''
                }
                style="
                  cursor:${
                    v3SelectedBlockKey ===
                    current.block_key
                      ? 'default'
                      : 'pointer'
                  };
                  padding:9px 12px;
                  border-radius:12px;
                  border:${
                    v3SelectedBlockKey === current.block_key
                      ? '1px solid rgba(87,223,155,.80)'
                      : '1px solid rgba(87,223,155,.35)'
                  };
                  background:${
                    v3SelectedBlockKey === current.block_key
                      ? 'rgba(43,175,108,.28)'
                      : 'rgba(43,175,108,.13)'
                  };
                  color:#eafff2;
                  font-size:12px;
                  font-weight:800;
                "
              >
                ${escapeHtml(current.title)} · actuel
              </button>
            `
            : ''}

          ${archived.length
            ? archived.map(
                item => `
                  <button
                    type="button"
                    data-action="v3-history-block"
                    data-v3-block-key="${escapeHtml(item.block_key)}"
                    ${v3SwitchingBlock ? 'disabled' : ''}
                    style="
                      cursor:pointer;
                      padding:9px 12px;
                      border-radius:12px;
                      border:${
                        v3SelectedBlockKey === item.block_key
                          ? '1px solid rgba(87,223,155,.70)'
                          : '1px solid rgba(255,255,255,.12)'
                      };
                      background:${
                        v3SelectedBlockKey === item.block_key
                          ? 'rgba(43,175,108,.20)'
                          : 'rgba(0,0,0,.18)'
                      };
                      color:#d9e8e0;
                      font-size:12px;
                      font-weight:750;
                    "
                  >
                    ${escapeHtml(item.title)}
                  </button>
                `
              ).join('')
            : `
              <span
                style="
                  color:#90a39a;
                  font-size:12px;
                  padding:8px 2px;
                "
              >
                Aucun bloc précédent pour le moment.
              </span>
            `}
        </div>

        ${v3SwitchingBlock
          ? `
            <div
              style="
                margin-top:9px;
                color:#75e4aa;
                font-size:11px;
                font-weight:700;
              "
            >
              Chargement du bloc…
            </div>
          `
          : ''}

        ${selectedMeta?.status === 'archived'
          ? `
            <div
              style="
                margin-top:10px;
                padding:8px 10px;
                border-radius:10px;
                background:rgba(255,255,255,.05);
                color:#aebbb4;
                font-size:11px;
              "
            >
              Ancien bloc en lecture seule · aucune série ne peut être modifiée.
            </div>
          `
          : ''}
      </section>
    `
  }


/* GA V1.1 SESSION TRACKING CORE V2 */

  function liftLabel(
    lift
  ) {
    return {
      squat: 'Squat',
      bench: 'Bench',
      deadlift: 'Deadlift',
    }[lift] || lift
  }

  function renderAthleteThemeBanner() {
    const quote =
      String(
        athleteTheme?.quote ||
        athleteTheme?.noteText ||
        ''
      ).trim()

    const cite =
      String(
        athleteTheme?.cite ||
        athleteTheme?.noteTitle ||
        ''
      ).trim()

    if (athleteTheme?.cinematicProfile) {
      return renderCinematicAthleteBanner(athleteTheme, cloudAthleteSlug, program.athlete.name)
    }

    if (athleteTheme?.variant === 'timothee-bible-covenant') {
      return `${renderTimotheeThemeHero()}
        ${renderTimotheeVersePanel(timotheeVisitVerse)}`
    }

    if (athleteTheme?.variant === 'killian-yonko-grandline') {
      const heroImage = String(athleteTheme.heroImage || '').trim()
      const mobileHero = String(athleteTheme.heroMobileImage || '').trim()
      return `
        <section class="athlete-theme-banner athlete-theme-banner--killian-yonko"
          aria-label="Killian et les mondes des sept Empereurs de One Piece">
          <picture class="killian-yonko__picture">
            <source media="(max-width: 650px)" srcset="${escapeHtml(mobileHero)}">
            <img class="killian-yonko__art" src="${escapeHtml(heroImage)}"
              alt="Sept empereurs pirates et leurs territoires, du Pays des Wa au Nouveau Monde"
              width="1500" height="818" loading="eager" decoding="async">
          </picture>
          <div class="killian-yonko__haki" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="killian-yonko__ocean" aria-hidden="true"></div>
          <div class="killian-yonko__embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="killian-yonko__outline" aria-hidden="true"></div>
        </section>
      `
    }
    if (athleteTheme?.variant === 'noe-wakfu-skybound') {
      const heroImage = String(athleteTheme.heroImage || '').trim()
      const heroMobileImage = String(athleteTheme.heroMobileImage || '').trim()
      return `
        <section class="athlete-theme-banner athlete-theme-banner--noe-skybound"
          aria-label="Noé, le ciel des avions fantastiques et des chaussures volantes">
          <picture class="noe-skybound__picture">
            <source media="(max-width: 650px)" srcset="${escapeHtml(heroMobileImage)}">
            <img class="noe-skybound__hero"
              src="${escapeHtml(heroImage)}"
              alt="Aventurier aérien, avions magiques et chaussures enchantées dans un ciel de fantasy"
              width="1672" height="940" loading="eager" decoding="async">
          </picture>
          <div class="noe-skybound__light" aria-hidden="true"></div>
          <div class="noe-skybound__clouds" aria-hidden="true"></div>
          <div class="noe-skybound__flight-lines" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="noe-skybound__wind" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="noe-skybound__sparks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="noe-skybound__frame" aria-hidden="true"></div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'metaknight-moonlit-constellation'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const headbandImage =
        String(
          athleteTheme.headbandImage ||
          ''
        ).trim()

      const mewImage =
        String(
          athleteTheme.mewImage ||
          ''
        ).trim()

      const ghostImage =
        String(
          athleteTheme.ghostImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Clara'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--metaknight-moonlit"
          aria-label="Forêt lunaire de MetaKnight pour Clara"
        >
          ${
            heroImage
              ? `
                <img
                  class="metaknight-moonlit-forest"
                  src="${escapeHtml(heroImage)}"
                  alt="Créature rose dans une forêt enchantée éclairée par la lune"
                  width="736"
                  height="414"
                >
              `
              : ''
          }

          <div class="metaknight-moonlit-vignette" aria-hidden="true"></div>

          ${
            headbandImage
              ? `
                <div class="metaknight-moonlit-portal metaknight-moonlit-portal--headband">
                  <img
                    src="${escapeHtml(headbandImage)}"
                    alt="Créature rose portant un bandeau vert"
                    width="489"
                    height="408"
                  >
                </div>
              `
              : ''
          }

          ${
            mewImage
              ? `
                <img
                  class="metaknight-moonlit-character metaknight-moonlit-character--mew"
                  src="${escapeHtml(mewImage)}"
                  alt="Mew flottant dans la clairière"
                  width="475"
                  height="475"
                >
              `
              : ''
          }

          ${
            ghostImage
              ? `
                <img
                  class="metaknight-moonlit-character metaknight-moonlit-character--ghost"
                  src="${escapeHtml(ghostImage)}"
                  alt="Feuforêve flottant dans la forêt"
                  width="475"
                  height="475"
                >
              `
              : ''
          }

          <div class="metaknight-moonlit-stars" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="metaknight-moonlit-copy">
            
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'rudy-cosmic-clash'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Rudy'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--rudy-clash"
          aria-label="Univers combat cosmique de Rudy"
        >
          ${
            heroImage
              ? `
                <img
                  class="rudy-clash-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Rudy dans un univers de combat cosmique bleu et rose"
                  width="1086"
                  height="609"
                >
              `
              : ''
          }

          <div class="rudy-clash-energy rudy-clash-energy--blue" aria-hidden="true"></div>
          <div class="rudy-clash-energy rudy-clash-energy--pink" aria-hidden="true"></div>

          <div class="rudy-clash-lasers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="rudy-clash-impact" aria-hidden="true">
            <span></span>
          </div>

          <div class="rudy-clash-scanlines" aria-hidden="true"></div>
          <div class="rudy-clash-shade" aria-hidden="true"></div>

          <div class="rudy-clash-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'allan-crimson-trinity'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Allan'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--allan-inferno"
          aria-label="Univers de combat rouge et incandescent d’Allan"
        >
          ${
            heroImage
              ? `
                <picture class="allan-inferno-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="allan-inferno-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Trois guerriers dans un univers de feu et d’éclairs rouges"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="allan-inferno-energy allan-inferno-energy--crimson" aria-hidden="true"></div>
          <div class="allan-inferno-energy allan-inferno-energy--ember" aria-hidden="true"></div>

          <div class="allan-inferno-lightning" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="allan-inferno-impact" aria-hidden="true">
            <span></span>
          </div>

          <div class="allan-inferno-flames" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="allan-inferno-embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="allan-inferno-shade" aria-hidden="true"></div>

          <div class="allan-inferno-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'serena-turquoise-sovereign'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const crownImage =
        String(
          athleteTheme.crownImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Serena'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--serena-sovereign"
          aria-label="Univers royal turquoise de Serena"
        >
          ${
            heroImage
              ? `
                <picture class="serena-sovereign-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="serena-sovereign-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Quatre héroïnes autour d’une couronne dans un palais parcouru d’éclairs turquoise"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="serena-sovereign-energy" aria-hidden="true"></div>

          <div class="serena-sovereign-lightning" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="serena-sovereign-rings" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          ${
            crownImage
              ? `
                <img
                  class="serena-sovereign-crown"
                  src="${escapeHtml(crownImage)}"
                  alt=""
                  aria-hidden="true"
                  width="1452"
                  height="989"
                >
              `
              : ''
          }

          <div class="serena-sovereign-sparks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="serena-sovereign-shade" aria-hidden="true"></div>

          <div class="serena-sovereign-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'alexandre-bankai-warriors'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const athleteName =
        String(
          athleteTheme.displayName ||
          program.athlete?.name ||
          'Alexandre Portier'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--alexandre-bankai"
          aria-label="Univers Bankai aux pétales roses d’Alexandre Portier"
        >
          ${
            heroImage
              ? `
                <picture class="alexandre-bankai-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="alexandre-bankai-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Quatre guerriers réunis dans un Bankai de lames et de pétales roses"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="alexandre-bankai-aura" aria-hidden="true"></div>

          <div class="alexandre-bankai-wind" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="alexandre-bankai-petals" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="alexandre-bankai-shade" aria-hidden="true"></div>

          <div class="alexandre-bankai-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'anzalone-celestial-pantheon'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Anzalone'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--anzalone-pantheon"
          aria-label="Panthéon céleste d’Anzalone"
        >
          ${
            heroImage
              ? `
                <picture class="anzalone-pantheon-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="anzalone-pantheon-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Panthéon de guerriers, mages et légendes sportives sous une éclipse céleste"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="anzalone-pantheon-eclipse" aria-hidden="true"></div>

          <div class="anzalone-pantheon-orbits" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="anzalone-pantheon-rays" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="anzalone-pantheon-stars" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="anzalone-pantheon-grain" aria-hidden="true"></div>
          <div class="anzalone-pantheon-shade" aria-hidden="true"></div>

        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'kaoutar-moroccan-starry-medina'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Kaoutar'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--kaoutar-medina"
          aria-label="Médina étoilée et artistique du Maroc pour Kaoutar"
        >
          ${
            heroImage
              ? `
                <picture class="kaoutar-medina-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="kaoutar-medina-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Médina marocaine peinte sous un ciel étoilé avec des chats et des créatures surréalistes"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="kaoutar-medina-sky" aria-hidden="true"></div>

          <div class="kaoutar-medina-stars" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="kaoutar-medina-brushflow" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="kaoutar-medina-lanterns" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="kaoutar-medina-canvas" aria-hidden="true"></div>
          <div class="kaoutar-medina-shade" aria-hidden="true"></div>

          <div class="kaoutar-medina-copy">
            
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'clemosaurus-pactbound-duel'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      const athleteName =
        String(
          athleteTheme.displayName ||
          program.athlete?.name ||
          'Clemosaurus'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--clemosaurus-duel"
          aria-label="Duel gothique de Clemosaurus"
        >
          ${
            heroImage
              ? `
                <picture class="clemosaurus-duel-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="clemosaurus-duel-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Deux guerriers face à face dans une arène gothique au-dessus des abysses"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="clemosaurus-duel-aura clemosaurus-duel-aura--blue" aria-hidden="true"></div>
          <div class="clemosaurus-duel-aura clemosaurus-duel-aura--red" aria-hidden="true"></div>

          <div class="clemosaurus-duel-lightning clemosaurus-duel-lightning--blue" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="clemosaurus-duel-lightning clemosaurus-duel-lightning--red" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="clemosaurus-duel-vortex" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="clemosaurus-duel-particles" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="clemosaurus-duel-shade" aria-hidden="true"></div>

          <div class="clemosaurus-duel-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'tom-m8-cs2'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Tom Deneuville'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--tom-m8"
          aria-label="Arène esport CS2 de Tom Deneuville"
        >
          ${
            heroImage
              ? `
                <img
                  class="tom-m8-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Arène tactique inspirée de CS2 aux couleurs noir, blanc et rose"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="tom-m8-shade" aria-hidden="true"></div>
          <div class="tom-m8-scanlines" aria-hidden="true"></div>
          <div class="tom-m8-reticle" aria-hidden="true"><i></i></div>

          <div class="tom-m8-grenades" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="tom-m8-smoke" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="tom-m8-sparks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="tom-m8-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'north-strength'
    ) {
      const logoImage =
        String(
          athleteTheme.logoImage ||
          ''
        ).trim()

      const mascotImage =
        String(
          athleteTheme.mascotImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Tom Deneuville'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--north"
          aria-label="Univers The North Strength"
        >
          <div
            class="north-strength-snow"
            aria-hidden="true"
          ></div>

          <div class="north-strength-logo-wrap">
            ${
              logoImage
                ? `
                  <img
                    class="north-strength-logo"
                    src="${escapeHtml(logoImage)}"
                    alt="The North Strength"
                    width="560"
                    height="543"
                  >
                `
                : ''
            }
          </div>

          <div class="north-strength-copy">
            

            <h2>
              ${escapeHtml(athleteName)}
            </h2>

            

            ${
              cite
                ? `
                  
                `
                : ''
            }
          </div>

          ${
            mascotImage
              ? `
                <img
                  class="north-strength-mascot"
                  src="${escapeHtml(mascotImage)}"
                  alt="Ours polaire du thème de Tom"
                  width="250"
                  height="251"
                >
              `
              : ''
          }

          <div
            class="north-strength-ridge"
            aria-hidden="true"
          ></div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'lego-magicarpe'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const sceneImage =
        String(
          athleteTheme.sceneImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Clara Magiclarpe'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--magicarpe"
          aria-label="Univers LEGO et Magicarpe de Clara"
        >
          <div
            class="magicarpe-bubbles"
            aria-hidden="true"
          >
            <span></span><span></span><span></span><span></span>
          </div>

          <div class="magicarpe-lego-bricks" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>

          <div class="magicarpe-theme-copy">
            

            <h2>
              ${escapeHtml(athleteName)}
            </h2>

            

            ${
              cite
                ? `
                  
                `
                : ''
            }

            <div class="magicarpe-theme-badges" aria-label="Objectifs du thème">
              
              
              
            </div>
          </div>

          ${
            heroImage
              ? `
                <div class="magicarpe-hero-wrap">
                  <img
                    class="magicarpe-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Magicarpe, mascotte du programme de Clara"
                    width="960"
                    height="540"
                  >
                </div>
              `
              : ''
          }

          ${
            sceneImage
              ? `
                <figure class="magicarpe-fishing-card">
                  <img
                    src="${escapeHtml(sceneImage)}"
                    alt="Scène de pêche Pokémon au bord de l’eau"
                    width="474"
                    height="266"
                  >
                  <figcaption>Quête du jour</figcaption>
                </figure>
              `
              : ''
          }
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'maxence-mad-kings'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          heroImage
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--maxence-mad-kings"
          aria-label="Royaume des rois déchaînés de Maxence"
        >
          ${
            heroImage
              ? `
                <picture class="maxence-mad-kings-picture">
                  <source
                    media="(max-width: 620px)"
                    srcset="${escapeHtml(heroMobileImage)}"
                  >
                  <img
                    class="maxence-mad-kings-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Cour royale absurde peuplée de rois excentriques et couronnés"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="maxence-mad-kings-shade" aria-hidden="true"></div>
          <div class="maxence-mad-kings-glow" aria-hidden="true"></div>

          <div class="maxence-mad-kings-crowns" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="maxence-mad-kings-confetti" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'malo-purple-emperor'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          heroImage
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--malo-emperor"
          aria-label="Univers violet et bleu de Malo"
        >
          ${
            heroImage
              ? `
                <picture class="malo-emperor-picture">
                  <source
                    media="(max-width: 620px)"
                    srcset="${escapeHtml(heroMobileImage)}"
                  >
                  <img
                    class="malo-emperor-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Malo en souverain cosmique dans un univers violet et bleu"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="malo-emperor-shade" aria-hidden="true"></div>
          <div class="malo-emperor-aura" aria-hidden="true"></div>

          <div class="malo-emperor-lightning" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>

          <div class="malo-emperor-particles" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'jolan-eragon-clair-obscur'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          heroImage
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--jolan-epic"
          aria-label="Univers fantasy de Jolan, dragon, épéiste, Clair Obscur et marmotte"
        >
          ${
            heroImage
              ? `
                <picture>
                  <source
                    media="(max-width: 620px)"
                    srcset="${escapeHtml(heroMobileImage)}"
                  >
                  <img
                    class="jolan-epic-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Univers épique de Jolan entre dragon, duel au sabre, cité fantastique et marmotte"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="jolan-epic-shade" aria-hidden="true"></div>
          <div class="jolan-epic-moon-glow" aria-hidden="true"></div>
          <div class="jolan-epic-wind" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>
          <div class="jolan-epic-petals" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="jolan-epic-embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'krosmoz-dice'
    ) {
      const heroImage =
        String(athleteTheme.heroImage || '').trim()
      const duoImage =
        String(athleteTheme.duoImage || '').trim()
      const warriorImage =
        String(athleteTheme.warriorImage || '').trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--charles"
          aria-label="Univers Krosmoz de Charles"
        >
          ${heroImage ? `
            <img
              class="charles-krosmoz-hero"
              src="${escapeHtml(heroImage)}"
              alt="Gardien félin du Krosmoz"
              width="600"
              height="310"
            >
          ` : ''}

          <div class="charles-krosmoz-shade" aria-hidden="true"></div>
          <div class="charles-krosmoz-portal" aria-hidden="true"></div>

          ${duoImage ? `
            <img
              class="charles-krosmoz-duo"
              src="${escapeHtml(duoImage)}"
              alt="Duo d’aventuriers du Krosmoz"
              width="474"
              height="379"
            >
          ` : ''}

          ${warriorImage ? `
            <img
              class="charles-krosmoz-warrior"
              src="${escapeHtml(warriorImage)}"
              alt="Guerrière du Krosmoz"
              width="680"
              height="830"
            >
          ` : ''}

          <div class="charles-krosmoz-dice" aria-hidden="true">
            <i></i><i></i><i></i>
          </div>
          <div class="charles-krosmoz-sparks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'goat-meadow'
    ) {
      const heroImage =
        String(athleteTheme.heroImage || '').trim()
      const herdImage =
        String(athleteTheme.herdImage || '').trim()
      const portraitImage =
        String(athleteTheme.portraitImage || '').trim()
      const meadowImage =
        String(athleteTheme.meadowImage || '').trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--clemence"
          aria-label="Univers champêtre de Clémence"
        >
          ${heroImage ? `
            <img
              class="clemence-goat-hero"
              src="${escapeHtml(heroImage)}"
              alt="Deux chevreaux courant dans une prairie au soleil couchant"
              width="1800"
              height="1008"
            >
          ` : ''}

          <div class="clemence-goat-shade" aria-hidden="true"></div>
          <div class="clemence-goat-sun" aria-hidden="true"></div>

          ${meadowImage ? `
            <figure class="clemence-goat-card clemence-goat-card--meadow">
              <img
                src="${escapeHtml(meadowImage)}"
                alt="Chèvres blanches dans une prairie"
                width="1920"
                height="1280"
              >
            </figure>
          ` : ''}

          ${herdImage ? `
            <figure class="clemence-goat-card clemence-goat-card--herd">
              <img
                src="${escapeHtml(herdImage)}"
                alt="Petit troupeau de chèvres à la ferme"
                width="1200"
                height="800"
              >
            </figure>
          ` : ''}

          ${portraitImage ? `
            <figure class="clemence-goat-card clemence-goat-card--portrait">
              <img
                src="${escapeHtml(portraitImage)}"
                alt="Portrait d’un chevreau"
                width="1280"
                height="928"
              >
            </figure>
          ` : ''}

          <div class="clemence-goat-fireflies" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="clemence-goat-leaves" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'sun-champion'
    ) {
      const heroImage =
        String(athleteTheme.heroImage || '').trim()
      const strikeImage =
        String(athleteTheme.strikeImage || '').trim()
      const championImage =
        String(athleteTheme.championImage || '').trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--yann"
          aria-label="Univers solaire de Yannick"
        >
          ${heroImage ? `
            <img
              class="yann-sun-hero"
              src="${escapeHtml(heroImage)}"
              alt="Guerrier solaire devant l’emblème du lion"
              width="2048"
              height="1152"
            >
          ` : ''}

          <div class="yann-sun-shade" aria-hidden="true"></div>
          <div class="yann-sun-orbit" aria-hidden="true"></div>

          ${strikeImage ? `
            <figure class="yann-sun-card yann-sun-card--strike">
              <img
                src="${escapeHtml(strikeImage)}"
                alt="Guerrier solaire lançant une attaque dorée"
                width="2048"
                height="1280"
              >
            </figure>
          ` : ''}

          ${championImage ? `
            <figure class="yann-sun-card yann-sun-card--champion">
              <img
                src="${escapeHtml(championImage)}"
                alt="Kobe Bryant célébrant son titre de champion"
                width="1600"
                height="1066"
              >
            </figure>
          ` : ''}

          <div class="yann-sun-embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="yann-champion-confetti" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'mew-dream'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Flop'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--flop-mew"
          aria-label="Univers kawaii de Mew pour Flop"
        >
          ${
            heroImage
              ? `
                <img
                  class="flop-mew-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Flop et son équipe réunis dans le royaume de Mew"
                  width="1599"
                  height="900"
                >
              `
              : ''
          }

          <div class="flop-mew-vignette" aria-hidden="true"></div>

          <div class="flop-mew-sparkles" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>

          <div class="flop-mew-copy">
            

            <h2>
              ${escapeHtml(athleteName)}
            </h2>

            

            ${
              cite
                ? `
                  
                `
                : ''
            }

            <div class="flop-mew-badges" aria-label="Valeurs du thème">
              
              
              
            </div>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'cosmic-ascension'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--sarah-cosmic"
          aria-label="Univers cosmique animé de Sarah"
        >
          ${
            heroImage
              ? `
                <img
                  class="sarah-cosmic-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Sarah au centre de son univers cosmique"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="sarah-cosmic-shade" aria-hidden="true"></div>
          <div class="sarah-cosmic-orbit" aria-hidden="true"></div>
          <div class="sarah-cosmic-comets" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          <div class="sarah-cosmic-stars" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'saya-sharingan-macabre'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const helloKittyImage =
        String(
          athleteTheme.helloKittyImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Saya'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--saya-macabre"
          aria-label="Univers macabre du Sharingan de Saya"
        >
          ${
            heroImage
              ? `
                <img
                  class="saya-macabre-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Guerriers réunis sous un Sharingan rouge dans un paysage en ruines"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="saya-macabre-vignette" aria-hidden="true"></div>
          <div class="saya-macabre-sharingan" aria-hidden="true"></div>

          <div class="saya-macabre-storm" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
          </div>

          ${
            helloKittyImage
              ? `
                <img
                  class="saya-macabre-kitty"
                  src="${escapeHtml(helloKittyImage)}"
                  alt="Hello Kitty sombre aux yeux rouges devant un orage"
                  width="640"
                  height="640"
                >
              `
              : ''
          }

          <div class="saya-macabre-crows" aria-hidden="true">
            <span>🐦‍⬛</span><span>🐦‍⬛</span><span>🐦‍⬛</span>
            <span>🐦‍⬛</span><span>🐦‍⬛</span><span>🐦‍⬛</span>
          </div>

          <div class="saya-macabre-copy">
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'hugo-elemental-raid'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Hugo'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--hugo-raid"
          aria-label="Compagnie du raid élémentaire d’Hugo"
        >
          ${
            heroImage
              ? `
                <img
                  class="hugo-raid-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Guerriers, créatures et mascotte réunis dans une arène élémentaire"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="hugo-raid-shade" aria-hidden="true"></div>
          <div class="hugo-raid-nature" aria-hidden="true"></div>

          <div class="hugo-raid-ice" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="hugo-raid-petals" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="hugo-raid-embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="hugo-raid-copy">
            
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'janel-tokyo-burgundy'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--janel-drift"
          aria-label="Univers automobile rétro japonais de Janel"
        >
          ${
            heroImage
              ? `
                <img
                  class="janel-drift-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Voiture bordeaux en drift sur une route de montagne japonaise"
                  width="1672"
                  height="940"
                >
              `
              : ''
          }

          <div class="janel-drift-shade" aria-hidden="true"></div>
          <div class="janel-drift-speed" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
          <div class="janel-drift-lights" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>
          <div class="janel-drift-sparks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'lucine-burgundy-cat-manor'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Lucine'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--lucine-manor"
          aria-label="Manoir bordeaux du chat de Lucine"
        >
          ${
            heroImage
              ? `
                <img
                  class="lucine-manor-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Chat noir et blanc dans un élégant manoir bordeaux"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="lucine-manor-shade" aria-hidden="true"></div>
          <div class="lucine-manor-halo" aria-hidden="true"></div>

          <div class="lucine-manor-petals" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="lucine-manor-paws" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="lucine-manor-copy">
            
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'exocest-rift-arena'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const athleteName =
        String(
          program.athlete?.name ||
          'Exocest'
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--exocest-rift"
          aria-label="Arène multijeux glacée d’Exocest"
        >
          ${
            heroImage
              ? `
                <img
                  class="exocest-rift-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Guerriers réunis dans une arène nordique futuriste"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="exocest-rift-shade" aria-hidden="true"></div>
          <div class="exocest-rift-rune" aria-hidden="true"></div>

          <div class="exocest-rift-frost" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="exocest-rift-energy" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </div>

          <div class="exocest-rift-hud" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>

          <div class="exocest-rift-copy">
            
            <h2>${escapeHtml(athleteName)}</h2>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'nexus-arena'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const profileImage =
        String(
          athleteSprite(cloudAthleteSlug)?.avatar || athleteTheme.profileImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--dorian-nexus"
          aria-label="Arène multijeux néon de Dorian"
        >
          ${
            heroImage
              ? `
                <img
                  class="dorian-nexus-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Chat champion dans une arène fusionnant Brawlhalla, Cyberpunk et Rocket League"
                  width="1536"
                  height="1024"
                >
              `
              : ''
          }

          <div class="dorian-nexus-shade" aria-hidden="true"></div>
          <div class="dorian-nexus-portal" aria-hidden="true"></div>
          <div class="dorian-nexus-energy" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </div>
          <div class="dorian-nexus-pixels" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>

          ${
            profileImage
              ? `
                <div class="dorian-nexus-player-card">
                  <img
                    src="${escapeHtml(profileImage)}"
                    alt="Personnage de Dorian"
                    width="900"
                    height="900"
                  >
                  
                </div>
              `
              : ''
          }

          <div class="dorian-nexus-nasdas" aria-label="Clin d’œil à Nasdas">
            
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'lunar-rider'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--lou-lunar"
          aria-label="Univers Nouvel An chinois de Lou, dragon d’or et motarde"
        >
          ${
            heroImage
              ? `
                <img
                  class="lou-lunar-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Dragon chinois doré et motarde sous des lanternes rouges"
                  width="1536"
                  height="1024"
                >
              `
              : ''
          }

          <div class="lou-lunar-shade" aria-hidden="true"></div>
          <div class="lou-lunar-moon" aria-hidden="true"></div>
          <div class="lou-lunar-lantern-glow" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <div class="lou-lunar-sparks" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
            <span></span><span></span><span></span><span></span>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'emerald-realm'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--louis-emerald"
          aria-label="Univers émeraude animé de Louis"
        >
          ${
            heroImage
              ? `
                <img
                  class="louis-emerald-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Louis dans son royaume de jeu avec le dragon émeraude"
                  width="1983"
                  height="793"
                >
              `
              : ''
          }

          <div class="louis-emerald-shade" aria-hidden="true"></div>
          <div class="louis-emerald-dragon-aura" aria-hidden="true"></div>
          <div class="louis-emerald-blocks" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </div>
          <div class="louis-emerald-sparks" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'celia-luxio-army'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--celia-luxio"
          aria-label="Escouade Luxio et Lixy de Célia dans un univers militaire"
        >
          ${
            heroImage
              ? `
                <picture class="celia-luxio-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="celia-luxio-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Escouade de Luxio et de petits Lixy dans un camp militaire au coucher du soleil"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }

          <div class="celia-luxio-shade" aria-hidden="true"></div>

          <div class="celia-luxio-lightning" aria-hidden="true">
            <i></i><i></i><i></i><i></i>
          </div>

          <div class="celia-luxio-embers" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'sacred-emerald'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--benoit-sacred"
          aria-label="Univers Émeraude sacré animé de Benoît"
        >
          ${
            heroImage
              ? `
                <img
                  class="benoit-sacred-hero"
                  src="${escapeHtml(heroImage)}"
                  alt="Benoît face au temple Émeraude avec ses compagnons d’entraînement"
                  width="1672"
                  height="941"
                >
              `
              : ''
          }

          <div class="benoit-sacred-shade" aria-hidden="true"></div>
          <div class="benoit-sacred-rays" aria-hidden="true"></div>
          <div class="benoit-sacred-lightning" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          <div class="benoit-sacred-pixels" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>

          <div class="benoit-sacred-psalms" aria-label="Psaumes de force et de confiance">
            <article>
              
              
            </article>
            <article>
              
              
            </article>
            <article>
              
              
            </article>
          </div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'gibertini-atrew-rain'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          heroImage
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--gibertini-atrew"
          aria-label="ATREW — univers pluie sacrée de Tom Gibertini"
        >
          ${
            heroImage
              ? `
                <picture class="gibertini-atrew-picture">
                  ${
                    heroMobileImage
                      ? `
                        <source
                          media="(max-width: 650px)"
                          srcset="${escapeHtml(heroMobileImage)}"
                        >
                      `
                      : ''
                  }

                  <img
                    class="gibertini-atrew-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="ATREW — univers de Tom Gibertini sous la pluie sacrée"
                    width="941"
                    height="1672"
                  >
                </picture>
              `
              : ''
          }

          <div class="gibertini-atrew-shade" aria-hidden="true"></div>
          <div class="gibertini-atrew-rain" aria-hidden="true"></div>
          <div class="gibertini-atrew-glow" aria-hidden="true"></div>
        </section>
      `
    }

    if (
      athleteTheme?.variant ===
      'jonathan-journey'
    ) {
      const heroImage =
        String(
          athleteTheme.heroImage ||
          ''
        ).trim()

      const heroMobileImage =
        String(
          athleteTheme.heroMobileImage ||
          heroImage
        ).trim()

      return `
        <section
          class="athlete-theme-banner athlete-theme-banner--jonathan-journey"
          aria-label="Univers voyage spirituel de Jonathan"
        >
          ${
            heroImage
              ? `
                <picture class="jonathan-journey-picture">
                  <source
                    media="(max-width: 650px)"
                    srcset="${escapeHtml(heroMobileImage)}"
                  >
                  <img
                    class="jonathan-journey-hero"
                    src="${escapeHtml(heroImage)}"
                    alt="Univers voyage spirituel de Jonathan"
                    width="1672"
                    height="941"
                  >
                </picture>
              `
              : ''
          }
          <div class="jonathan-journey-shade" aria-hidden="true"></div>
          <div class="jonathan-journey-glow" aria-hidden="true"></div>
        </section>
      `
    }

    if (!quote) {
      return ''
    }

    return `
      <section class="athlete-theme-banner">
        <span class="athlete-theme-banner__mark">
          ${pixelIcon('spider',40)}
        </span>

        

        ${cite
          ? `
            
          `
          : ''}
      </section>
    `
  }

  function formatPrDate(row) {
    if (!row) {
      return 'Aucun PR'
    }

    const historical =
      String(
        row.achieved_label || ''
      ).trim()

    if (historical) {
      return historical
    }

    if (row.achieved_at) {
      const date =
        new Date(
          row.achieved_at
        )

      if (
        !Number.isNaN(
          date.getTime()
        )
      ) {
        return new Intl.DateTimeFormat(
          'fr-FR',
          {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit',
          }
        ).format(date)
      }
    }

    return String(
      row.source_label ||
      'Historique'
    )
  }

  function renderSbdPrPanel() {
    const rows = [
      ['squat', 'SQ'],
      ['bench', 'BN'],
      ['deadlift', 'DL'],
    ]

    return `
      <section class="athlete-pr-panel athlete-pr-panel--v249">
        <div class="athlete-pr-panel__head">
          <div class="athlete-record-identity">
            ${athleteSpriteHtml(cloudAthleteSlug)}
            <div>
            <span>
              RECORDS SBD
            </span>

            <strong>
              PR de ${escapeHtml(
                program.athlete?.name ||
                cloudAthleteSlug
              )}
            </strong>
            </div>
          </div>

          <div class="athlete-pr-panel__actions">
            <small>
              ×${selectedSbdReps} reps · historique + V2
            </small>

            ${baseCanEdit ? `
              <button
                type="button"
                data-action="${editingSbdPrs ? 'cancel-sbd-pr-edit' : 'edit-sbd-prs'}"
                ${sbdPrSaving ? 'disabled' : ''}
              >
                ${editingSbdPrs ? 'Annuler' : 'Modifier'}
              </button>
            ` : ''}
          </div>
        </div>

        <div class="athlete-pr-reps-v249" role="tablist" aria-label="Nombre de répétitions">
          ${Array.from(
            { length: 9 },
            (_, index) => index + 1
          ).map(reps => `
            <button
              type="button"
              role="tab"
              class="${reps === selectedSbdReps ? 'active' : ''}"
              aria-selected="${reps === selectedSbdReps ? 'true' : 'false'}"
              data-action="select-sbd-reps"
              data-reps="${reps}"
            >
              ×${reps}
            </button>
          `).join('')}
        </div>

        ${prFlash
          ? `
            <div class="athlete-pr-flash">
              ${pixelIcon('record',24)} Nouveau PR
              ${escapeHtml(
                liftLabel(
                  prFlash.lift
                )
              )}
              ·
              ${prFlash.previousLoad
                ? `${escapeHtml(prFlash.previousLoad)} kg → `
                : ''}
              ${escapeHtml(prFlash.currentLoad)} kg
              ${prFlash.reps
                ? `×${escapeHtml(prFlash.reps)}`
                : ''}
            </div>
          `
          : ''}

        <div class="athlete-pr-grid">
          ${rows.map(
            ([lift, shortLabel]) => {
              const row =
                sbdPrs[lift]?.[
                  selectedSbdReps
                ] || null

              return `
                <article class="athlete-pr-card athlete-pr-card--${lift}">
                  <span>
                    ${PixelExercise(lift,32)} ${shortLabel}
                  </span>

                  ${editingSbdPrs ? `
                    <label class="athlete-pr-edit-field">
                      <span class="sr-only">
                        PR ${escapeHtml(liftLabel(lift))} ×${selectedSbdReps}
                      </span>
                      <input
                        type="number"
                        min="0.5"
                        max="1000"
                        step="0.5"
                        inputmode="decimal"
                        value="${row ? escapeHtml(row.load_kg) : ''}"
                        placeholder="—"
                        data-sbd-manual-input
                        data-lift="${lift}"
                        aria-label="PR ${escapeHtml(liftLabel(lift))} ×${selectedSbdReps} en kilogrammes"
                      >
                      <small>kg</small>
                    </label>
                  ` : `
                    <strong>
                      ${row
                        ? `${escapeHtml(
                            row.load_kg
                          )}<small>kg</small>`
                        : '—'}
                    </strong>
                  `}

                  <small>
                    ${escapeHtml(
                      formatPrDate(row)
                    )}
                  </small>
                </article>
              `
            }
          ).join('')}
        </div>

        ${editingSbdPrs ? `
          <div class="athlete-pr-edit-actions">
            ${sbdPrError ? `
              <p role="alert">${escapeHtml(sbdPrError)}</p>
            ` : '<span></span>'}
            <button
              type="button"
              data-action="save-sbd-prs"
              ${sbdPrSaving ? 'disabled' : ''}
            >
              ${sbdPrSaving ? 'Enregistrement…' : 'Enregistrer les PR'}
            </button>
          </div>
        ` : ''}
      </section>
    `
  }

  function stepsXpMultiplierForPanel(
    value
  ) {
    const steps =
      Math.max(
        0,
        Number(value) || 0
      )

    if (steps <= 10000) {
      return 1 + steps / 10000
    }

    return Math.min(
      2.5,
      2 +
        (steps - 10000) /
        20000
    )
  }

  function renderAthleteStepsPanel() {
    const steps =
      Math.max(
        0,
        Math.floor(
          Number(
            athleteSteps.steps
          ) || 0
        )
      )

    const progress =
      Math.min(
        100,
        steps / 20000 * 100
      )

    const multiplier =
      stepsXpMultiplierForPanel(
        steps
      )

    return `
      <section class="athlete-steps-panel-v249">
        <div class="athlete-steps-head-v249">
          <div>
            <span>${pixelIcon('steps',24)} ACTIVITÉ DU JOUR</span>
            <strong>
              ${athleteSteps.loading
                ? 'Synchronisation…'
                : `${steps.toLocaleString('fr-FR')} pas`}
            </strong>
          </div>

          <div class="athlete-steps-bonus-v249">
            <small>XP séance demain</small>
            <strong>
              ×${multiplier.toLocaleString('fr-FR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        </div>

        <div class="athlete-steps-track-v249">
          <div
            class="athlete-steps-fill-v249"
            style="width:${progress}%"
          ></div>
          <i class="athlete-steps-marker-v249" aria-hidden="true"></i>
        </div>

        <div class="athlete-steps-scale-v249">
          <span>0</span>
          <span>10k · XP ×2</span>
          <span>20k · XP ×2,5</span>
        </div>

        ${athleteSteps.mobilityCompleted
          ? `
            <div class="athlete-steps-daily-v249 done">
              ✓ Daily mobilité validée · DROP ×2 actif aujourd’hui
            </div>
          `
          : `
            <div class="athlete-steps-daily-v249">
              Daily mobilité non validée
            </div>
          `}
      </section>
    `
  }

  function renderAthleteInsights() {
    return `
      <section class="athlete-insights-tabs">
        <div class="athlete-insights-tabs__nav" role="tablist" aria-label="Statistiques de l’athlète">
          <button
            type="button"
            role="tab"
            class="${activeAthleteInsight === 'prs' ? 'active' : ''}"
            aria-selected="${activeAthleteInsight === 'prs' ? 'true' : 'false'}"
            data-action="athlete-insight-tab"
            data-insight="prs"
          >
            ${PixelButton('PR SBD','record')}
          </button>

          <button
            type="button"
            role="tab"
            class="${activeAthleteInsight === 'stats' ? 'active' : ''}"
            aria-selected="${activeAthleteInsight === 'stats' ? 'true' : 'false'}"
            data-action="athlete-insight-tab"
            data-insight="stats"
          >
            ${PixelButton('Statistiques','stats')}
          </button>

          <button
            type="button"
            role="tab"
            class="${activeAthleteInsight === 'wellness' ? 'active' : ''}"
            aria-selected="${activeAthleteInsight === 'wellness' ? 'true' : 'false'}"
            data-action="athlete-insight-tab"
            data-insight="wellness"
          >
            ${PixelButton('Récupération & mobilité','recovery')}
            ${healthState.mobilityCompleted ? pixelIcon('check',18) : ''}
          </button>
        </div>

        <div class="athlete-insights-tabs__panel">
          ${activeAthleteInsight === 'wellness'
            ? `
                ${renderRecoveryPanel({
                  state: recoveryState,
                  canEdit,
                })}
                ${renderRpgHealth({
                  state: healthState,
                  canEdit,
                })}
              `
            : activeAthleteInsight === 'stats'
              ? renderPrStatsPanel({
                  athleteName:
                    program.athlete?.name ||
                    cloudAthleteSlug,
                  rows:
                    prStatsRows,
                  observedRows: prObservedRows,
                  observedError: prObservedError,
                  references: sbdPrs,
                  reps:
                    selectedSbdReps,
                  loading:
                    prStatsLoading ||
                    !prStatsLoaded &&
                    !prStatsError,
                  error:
                    prStatsError,
                })
              : renderSbdPrPanel()}
        </div>
      </section>
    `
  }

  function localActivityDateKey() {
    const now = new Date()
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
  }

  async function hydrateRecovery(
    rerender = true
  ) {
    await loadRecovery({
      athleteSlug:
        cloudAthleteSlug,
      state:
        recoveryState,
      bodyWeight:
        options.bodyWeight ||
        program.athlete?.bodyWeight,
      steps:
        athleteSteps.steps,
      isOwnAthlete:
        Boolean(
          options.isOwnAthlete
        ),
    })

    if (rerender) {
      render()
    }
  }

  async function hydrateAthleteSteps(
    rerender = true
  ) {
    athleteSteps = {
      ...athleteSteps,
      loading: true,
    }

    try {
      await loadRpgHealth({
        athleteSlug: cloudAthleteSlug,
        state: healthState,
      })

      athleteSteps = {
        steps:
          Number(healthState.steps || 0),
        mobilityCompleted:
          Boolean(healthState.mobilityCompleted),
        syncedAt:
          healthState.syncedAt || null,
        loading: false,
      }
    } catch (error) {
      console.warn(
        'ATHLETE STEPS LOAD ERROR',
        error
      )

      athleteSteps = {
        ...athleteSteps,
        loading: false,
      }
    }

    await hydrateRecovery(
      false
    )

    if (rerender) {
      render()
    }
  }

  async function hydrateAthleteGlMultiplier(
    rerender = true
  ) {
    try {
      const progress =
        await getAthleteProgress(
          cloudAthleteSlug
        )

      athleteGlMultiplier =
        Math.max(
          0.01,
          Number(
            progress?.gl_multiplier
          ) || 1
        )
    } catch (error) {
      console.warn(
        'ATHLETE GL LOAD ERROR',
        error
      )
    }

    if (rerender) {
      render()
    }
  }

  async function hydrateSbdPrs(
    rerender = true
  ) {
    sbdPrs =
      await loadAthleteSbdRepPrs(
        cloudAthleteSlug
      )

    if (rerender) {
      render()
    }
  }

  async function hydratePrStats(rerender = true, force = false) {
    if (prStatsLoading) {
      if (force) prStatsRefreshPending = true
      return
    }
    if (prStatsLoaded && !force) return
    prStatsLoading = true
    prStatsError = ''
    prObservedError = ''
    if (rerender && !prStatsLoaded) render()
    try {
      const [history, observed, prs] = await Promise.allSettled([
        loadAthletePrHistory(cloudAthleteSlug),
        loadAthleteObservedStats(cloudAthleteSlug),
        loadAthleteSbdRepPrs(cloudAthleteSlug),
      ])
      if (history.status === 'fulfilled') prStatsRows = history.value
      else prStatsError = history.reason?.message || 'Historique indisponible.'
      if (observed.status === 'fulfilled') prObservedRows = observed.value
      else prObservedError = observed.reason?.message || 'Performances indisponibles.'
      if (prs.status === 'fulfilled') sbdPrs = prs.value
      prStatsLoaded = true
    } finally {
      prStatsLoading = false
      if (rerender || activeAthleteInsight === 'stats') render()
      if (prStatsRefreshPending) {
        prStatsRefreshPending = false
        void hydratePrStats(true, true)
      }
    }
  }

  function capturePrForFound(
    found
  ) {
    if (!found) {
      return
    }

    const setState =
      getSetState(
        state,
        found.sourceSet
      )

    if (
      setState.status !==
      'done'
    ) {
      return
    }

    void recordValidatedSbdSet({
      athleteSlug:
        cloudAthleteSlug,
      exercise:
        found.exercise,
      load:
        setState.load,
      reps:
        found.sourceSet.reps,
      programKey:
        programKey(),
      weekIndex:
        found.weekIndex,
      dayIndex:
        found.dayIndex,
      setIndex:
        found.setIndex,
    })
      .then(
        async (result) => {
          if (
            !result ||
            result.queued ||
            !result.isPr
          ) {
            return
          }

          sbdPrs =
            await loadAthleteSbdRepPrs(
              cloudAthleteSlug
            )

          if (prStatsLoaded) {
            void hydratePrStats(
              false,
              true
            )
          }

          prFlash = {
            lift:
              result.lift,
            previousLoad:
              result.previousLoad,
            currentLoad:
              result.currentLoad,
            reps:
              result.reps ||
              parseInt(
                String(found.sourceSet.reps || '1'),
                10
              ) || 1,
          }

          if (prFlashTimer) {
            clearTimeout(
              prFlashTimer
            )
          }

          render()

          prFlashTimer =
            setTimeout(
              () => {
                prFlash = null
                render()
              },
              4500
            )
        }
      )
      .catch(
        (error) => {
          console.error(
            'SBD PR capture error:',
            error
          )
        }
      )
  }

  function sessionKey(
    weekIndex,
    dayIndex
  ) {
    return `${weekIndex}:${dayIndex}`
  }

  function emptySessionState() {
    return {
      startedAt: null,
      completedAt: null,
      durationSeconds: null,
      note: '',
      bodyWeightKg: null,
      hydrationLiters: null,
      sleepHours: null,
      painUpper: null,
      painLower: null,
      steps: null,
      status: 'pending',
      adaptation: null,
    }
  }

  function getSessionState(
    weekIndex,
    dayIndex
  ) {
    const key =
      sessionKey(
        weekIndex,
        dayIndex
      )

    return {
      ...emptySessionState(),
      ...(
        state.sessions?.[key] ||
        {}
      ),
    }
  }

  function setSessionState(
    weekIndex,
    dayIndex,
    next
  ) {
    state.sessions =
      state.sessions || {}

    const key =
      sessionKey(
        weekIndex,
        dayIndex
      )

    state.sessions[key] = {
      ...emptySessionState(),
      ...next,
    }

    return state.sessions[key]
  }

  function sessionPayload(
    weekIndex,
    dayIndex,
    overrideSession = null
  ) {
    return buildTrainingSessionPayload({
      athleteSlug:
        cloudAthleteSlug,

      programKey:
        programKey(),

      weekIndex,
      dayIndex,

      session:
        overrideSession ||
        getSessionState(
          weekIndex,
          dayIndex
        ),
    })
  }

  function queueSessionState(
    weekIndex,
    dayIndex,
    overrideSession = null
  ) {
    if (!cloudAthleteSlug) {
      return
    }

    queueTrainingSession(
      sessionPayload(
        weekIndex,
        dayIndex,
        overrideSession
      )
    )

    setSyncStatus(
      navigator.onLine === false
        ? 'offline'
        : 'syncing',

      navigator.onLine === false
        ? 'Hors ligne · sauvegardé localement'
        : 'Synchronisation…'
    )

    void flushTrainingSessionOutbox(setSyncStatus)
      .catch(error => console.error('Session sync error', error))
  }

  function scheduleSessionFlush(
    weekIndex,
    dayIndex
  ) {
    if (
      sessionNoteFlushTimer
    ) {
      clearTimeout(
        sessionNoteFlushTimer
      )
    }

    sessionNoteFlushTimer =
      setTimeout(
        () => {
          queueSessionState(
            weekIndex,
            dayIndex
          )
        },
        650
      )
  }

  async function hydrateSessionsFromCloud() {
    if (
      !cloudAthleteSlug ||
      navigator.onLine === false
    ) {
      return
    }

    const activeBlock =
      block

    const activeProgramKey =
      programKey()

    const result =
      await loadRemoteTrainingSessions({
        athleteSlug:
          cloudAthleteSlug,

        programKey:
          activeProgramKey,
      })

    if (
      activeBlock !== block
    ) {
      return
    }

    if (result.error) {
      console.error(
        'Chargement training_sessions_v2 impossible :',
        result.error
      )
      return
    }

    const remoteMap =
      new Map(
        (
          result.data ||
          []
        ).map(
          (row) => [
            trainingSessionIdentity({
              athleteSlug:
                cloudAthleteSlug,

              programKey:
                activeProgramKey,

              weekIndex:
                row.week_index,

              dayIndex:
                row.day_index,
            }),
            row,
          ]
        )
      )

    block.weeks.forEach(
      (
        week,
        weekIndex
      ) => {
        week.days.forEach(
          (
            day,
            dayIndex
          ) => {
            const payload =
              sessionPayload(
                weekIndex,
                dayIndex
              )

            if (
              isTrainingSessionPending(
                payload
              )
            ) {
              return
            }

            const identity =
              trainingSessionIdentity({
                athleteSlug:
                  cloudAthleteSlug,

                programKey:
                  activeProgramKey,

                weekIndex,
                dayIndex,
              })

            const remote =
              remoteMap.get(
                identity
              )

            if (remote) {
              setSessionState(
                weekIndex,
                dayIndex,
                remoteTrainingSessionToLocalState(
                  remote
                )
              )

              return
            }

            const local =
              getSessionState(
                weekIndex,
                dayIndex
              )

            const meaningful =
              Boolean(
                local.startedAt ||
                local.completedAt ||
                local.note ||
                local.bodyWeightKg !== null ||
                local.hydrationLiters !== null ||
                local.sleepHours !== null ||
                local.painUpper !== null ||
                local.painLower !== null ||
                local.steps !== null ||
                local.adaptation !== null
              )

            if (meaningful) {
              queueTrainingSession(
                payload
              )
            }
          }
        )
      }
    )

    persist()
    render()

    await flushTrainingSessionOutbox(
      setSyncStatus
    )
  }

  function isTerminalStatus(
    status
  ) {
    return (
      status === 'done' ||
      status === 'failed'
    )
  }

  function reconcileSessionClock(
    weekIndex,
    dayIndex,
    performedAt = null
  ) {
    const week =
      block.weeks[weekIndex]

    const day =
      week?.days?.[dayIndex]

    if (!day) {
      return
    }

    const rows =
      listDaySets(adaptedTrainingDay(week, day))
    const alternative = adaptationProgress(week, day)

    const doneCount =
      rows.filter(
        ({ sourceSet }) =>
          isTerminalStatus(
            getSetState(
              state,
              sourceSet
            ).status
          )
      ).length

    const current =
      getSessionState(
        weekIndex,
        dayIndex
      )

    const next = {
      ...current,
    }

    const now =
      new Date(performedAt ?? Date.now())

    if (
      doneCount + alternative.completed > 0 &&
      !next.startedAt
    ) {
      next.startedAt =
        now.toISOString()

      next.status =
        'in_progress'
    }

    if (
      rows.length + alternative.total > 0 &&
      doneCount === rows.length &&
      alternative.completed === alternative.total &&
      next.startedAt
    ) {
      if (
        !next.completedAt
      ) {
        next.completedAt =
          now.toISOString()
      }

      next.durationSeconds =
        Math.max(
          0,
          Math.round(
            (
              Date.parse(
                next.completedAt
              ) -
              Date.parse(
                next.startedAt
              )
            ) / 1000
          )
        )

      next.status =
        'completed'
    } else if (
      next.startedAt
    ) {
      next.completedAt =
        null

      next.durationSeconds =
        null

      next.status =
        'in_progress'
    } else {
      next.completedAt =
        null
      next.durationSeconds =
        null
      next.status =
        'pending'
    }

    setSessionState(
      weekIndex,
      dayIndex,
      next
    )
  }

  function formatDuration(
    rawSeconds
  ) {
    const total =
      Math.max(
        0,
        Math.floor(
          Number(
            rawSeconds
          ) || 0
        )
      )

    const hours =
      Math.floor(
        total / 3600
      )

    const minutes =
      Math.floor(
        (
          total % 3600
        ) / 60
      )

    const seconds =
      total % 60

    return [
      hours,
      minutes,
      seconds,
    ]
      .map(
        (value) =>
          String(value)
            .padStart(
              2,
              '0'
            )
      )
      .join(':')
  }

  function elapsedSeconds(
    session
  ) {
    if (
      session.completedAt &&
      Number.isFinite(
        Number(
          session.durationSeconds
        )
      )
    ) {
      return Math.max(
        0,
        Number(
          session.durationSeconds
        )
      )
    }

    if (!session.startedAt) {
      return 0
    }

    return Math.max(
      0,
      Math.floor(
        (
          Date.now() -
          Date.parse(
            session.startedAt
          )
        ) / 1000
      )
    )
  }

  function currentSessionContext() {
    const {
      week,
      day,
    } =
      normalizeSelection()

    if (!week || !day) {
      return null
    }

    const weekIndex =
      block.weeks.findIndex(
        (item) =>
          item.id ===
          week.id
      )

    const dayIndex =
      week.days.findIndex(
        (item) =>
          item.id ===
          day.id
      )

    if (
      weekIndex < 0 ||
      dayIndex < 0
    ) {
      return null
    }

    return {
      week,
      day,
      weekIndex,
      dayIndex,
      session:
        getSessionState(
          weekIndex,
          dayIndex
        ),
    }
  }

  function updateDisplayedTimer() {
    const node = root.querySelector('#trainingSessionTimer')
    const dockClock = root.querySelector('#trainingUxElapsed')
    if (!node && !dockClock) return
    const context = currentSessionContext()
    const elapsed = context
      ? formatDuration(elapsedSeconds(context.session))
      : '00:00:00'
    if (node) node.textContent = elapsed
    if (dockClock) dockClock.textContent = elapsed
  }

  function resetCurrentSessionTimer() {
    if (!canEdit) {
      return
    }

    const context =
      currentSessionContext()

    if (!context) {
      return
    }

    const {
      week,
      day,
      weekIndex,
      dayIndex,
      session,
    } = context

    const rows =
      listDaySets(day)

    const doneCount =
      rows.filter(
        ({ sourceSet }) =>
          isTerminalStatus(
            getSetState(
              state,
              sourceSet
            ).status
          )
      ).length

    const now =
      new Date()
        .toISOString()

    const next = {
      ...session,
    }

    /*
     * Reset chrono uniquement :
     * séries, RPE, notes et métriques restent intacts.
     */
    if (
      rows.length > 0 &&
      doneCount === rows.length
    ) {
      next.startedAt = now
      next.completedAt = now
      next.durationSeconds = 0
      next.status = 'completed'
    } else if (
      doneCount > 0 ||
      session.startedAt
    ) {
      next.startedAt = now
      next.completedAt = null
      next.durationSeconds = null
      next.status = 'in_progress'
    } else {
      next.startedAt = null
      next.completedAt = null
      next.durationSeconds = null
      next.status = 'pending'
    }

    setSessionState(
      weekIndex,
      dayIndex,
      next
    )

    persist()

    queueSessionState(
      weekIndex,
      dayIndex,
      next
    )

    render()
  }


  function renderSessionGauge(field, value, weekIndex, dayIndex) {
    const { label, icon, steps, minimum } = SESSION_GAUGES[field]
    const labelId = `training-session-gauge-${field}-label`
    const hintId = `training-session-gauge-${field}-hint`
    const selected = sessionGaugeValue(value)
    const isPain = icon === 'pain'
    const isWater = icon === 'water'
    const spritePath = `/training/session-gauges/${icon}`

    return `
      <fieldset
        class="training-session-gauge"
        data-field="${field}"
        data-week-index="${weekIndex}"
        data-day-index="${dayIndex}"
        aria-labelledby="${labelId}"
        ${isPain || isWater ? `aria-describedby="${hintId}"` : ''}
        ${canEdit ? '' : 'disabled'}
      >
        <legend>
          <span class="training-session-gauge__heading">
            <span id="${labelId}">${label}</span>
            <span class="training-session-gauge__value" role="status" data-recorded="${selected !== null}">${sessionGaugeLabel(field, selected)}</span>
          </span>
        </legend>
        <div class="training-session-gauge__options">
          ${Array.from({ length: steps }, (_, index) => {
            const score = index + 1
            let buttonLabel = `${score} heure${score === 1 ? '' : 's'}`
            if (isPain) buttonLabel = `${label} : ${score} sur ${steps}`
            if (isWater) buttonLabel = `${label} : ${sessionGaugeLabel(field, score)}`
            return `
              <button
                class="training-session-gauge__option"
                type="button"
                data-action="session-gauge"
                data-value="${score}"
                data-filled="${selected !== null && selected >= score}"
                aria-pressed="${selected === score}"
                aria-label="${buttonLabel}"
              >
                <img src="${spritePath}-empty.png" alt="" width="24" height="24" draggable="false">
                <img src="${spritePath}-full.png" alt="" width="24" height="24" draggable="false">
                <span aria-hidden="true">${score}</span>
              </button>
            `
          }).join('')}
        </div>
        ${isWater ? `<div id="${hintId}" class="training-session-gauge__hint">1 bouteille = 1 L</div>` : ''}
        ${minimum === 0 ? `
          <div id="${hintId}" class="training-session-gauge__hint">
            <span>1 = très légère</span>
            <span>10 = très forte</span>
          </div>
          <button
            class="training-session-gauge__zero"
            type="button"
            data-action="session-gauge"
            data-value="0"
            aria-pressed="${selected === 0}"
            aria-label="${label} : aucune douleur, 0 sur 10"
          >Aucune douleur</button>
        ` : ''}
      </fieldset>
    `
  }

  function renderSessionTracking(
    week,
    day
  ) {
    const weekIndex =
      block.weeks.findIndex(
        (item) =>
          item.id ===
          week.id
      )

    const dayIndex =
      week.days.findIndex(
        (item) =>
          item.id ===
          day.id
      )

    const session =
      getSessionState(
        weekIndex,
        dayIndex
      )

    const statusLabel =
      session.status ===
        'completed'
        ? 'Terminée'
        : session.status ===
            'in_progress'
          ? 'En cours'
          : 'En attente'

    return `
      <section class="training-session-v11">
        <div class="training-session-v11__top">
          <div>
            <span class="training-session-v11__kicker">
              ${PixelTimer(session.status)} CHRONO DE SÉANCE
            </span>

            <strong
              id="trainingSessionTimer"
              class="training-session-v11__timer"
            >
              ${formatDuration(
                elapsedSeconds(
                  session
                )
              )}
            </strong>

            <button
              type="button"
              class="training-session-v11__timer-reset"
              data-action="session-timer-reset"
              ${canEdit ? '' : 'disabled'}
            >
              ${PixelButton('Réinitialiser','reset')}
            </button>
          </div>

          <span
            class="training-session-v11__status training-session-v11__status--${escapeHtml(session.status)}"
          >
            ${escapeHtml(
              statusLabel
            )}
          </span>
        </div>

        <p class="training-session-v11__hint">
          Démarre à la première série validée et se fige automatiquement à la dernière série terminée.
        </p>

        <div class="training-session-v11__metrics">
          <label class="training-session-v11__metric-wide training-session-v11__metric-bodyweight">
            <span>Bodyweight</span>
            <div>
              <input
                type="number"
                min="20"
                max="400"
                step="0.1"
                inputmode="decimal"
                data-action="session-metric"
                data-field="bodyWeightKg"
                data-week-index="${weekIndex}"
                data-day-index="${dayIndex}"
                value="${escapeHtml(
                  session.bodyWeightKg ?? ''
                )}"
                placeholder="Ex. 72,5"
                aria-label="Bodyweight en kilogrammes"
                ${canEdit ? '' : 'disabled'}
              >
              <small>kg</small>
            </div>
          </label>

          <div class="training-session-gauges">
            ${renderSessionGauge('sleepHours', session.sleepHours, weekIndex, dayIndex)}
            ${renderSessionGauge('hydrationLiters', session.hydrationLiters, weekIndex, dayIndex)}
            ${renderSessionGauge('painUpper', session.painUpper, weekIndex, dayIndex)}
            ${renderSessionGauge('painLower', session.painLower, weekIndex, dayIndex)}
          </div>

        </div>

        <label class="training-session-v11__note-label">
          Notes de la séance
        </label>

        <textarea
          class="training-session-v11__note"
          data-action="session-note"
          data-week-index="${weekIndex}"
          data-day-index="${dayIndex}"
          ${canEdit ? '' : 'disabled'}
          placeholder="Sensations, douleur, technique, contexte de séance…"
        >${escapeHtml(session.note)}</textarea>
      </section>
    `
  }

  function buildBlockReport() {
    const sessions = []

    let totalSets = 0
    let completedSets = 0
    let completedDays = 0
    let totalSeconds = 0

    block.weeks.forEach(
      (
        week,
        weekIndex
      ) => {
        week.days.forEach(
          (
            day,
            dayIndex
          ) => {
            const progress =
              countDayProgress(
                state,
                day
              )

            const session =
              getSessionState(
                weekIndex,
                dayIndex
              )

            const duration =
              elapsedSeconds(
                session
              )

            totalSets +=
              progress.total

            completedSets +=
              progress.completed

            if (
              progress.total > 0 &&
              progress.completed ===
                progress.total
            ) {
              completedDays += 1
            }

            totalSeconds +=
              duration

            sessions.push({
              weekLabel:
                week.label,
              dayName:
                day.name,
              completed:
                progress.completed,
              total:
                progress.total,
              duration,
              note:
                session.note,
              bodyWeightKg:
                session.bodyWeightKg,
              hydrationLiters:
                session.hydrationLiters,
              sleepHours:
                session.sleepHours,
              painUpper:
                session.painUpper,
              painLower:
                session.painLower,
              steps:
                session.steps,
            })
          }
        )
      }
    )

    return {
      sessions,
      totalDays:
        sessions.length,
      completedDays,
      totalSets,
      completedSets,
      totalSeconds,
    }
  }

  function renderBlockSummary() {
    const report =
      buildBlockReport()

    const context =
      currentSessionContext()

    const storySummary =
      context
        ? buildSessionStorySummary({
            athleteName:
              program.athlete?.name ||
              cloudAthleteSlug ||
              'Athlète',
            blockLabel:
              block.label,
            weekLabel:
              context.week.label,
            dayName:
              context.day.name,
            session:
              context.session,
            exercises:
              context.day.exercises,
            getSetState:
              sourceSet =>
                getSetState(
                  state,
                  sourceSet
                ),
          })
        : null

    const storyReady =
      isSessionStoryReady(
        storySummary
      )

    return `
      <section class="training-block-report-v11">
        <div class="training-block-report-v11__head">
          <div>
            <span class="training-block-report-v11__kicker">
              COMPTE RENDU TOTAL DU BLOC
            </span>
            <h2>
              ${escapeHtml(
                block.label
              )}
            </h2>
          </div>

          <strong>
            ${report.completedDays}/${report.totalDays}
            séances
          </strong>
        </div>

        <div class="training-block-report-v11__stats">
          <div>
            <span>Séries réalisées</span>
            <strong>
              ${report.completedSets}/${report.totalSets}
            </strong>
          </div>

          <div>
            <span>Temps cumulé</span>
            <strong>
              ${formatDuration(
                report.totalSeconds
              )}
            </strong>
          </div>
        </div>

        <div class="training-block-report-v11__actions">
          <button
            class="training-block-report-v11__toggle"
            data-action="block-report"
          >
            ${showBlockReport
              ? 'Masquer le détail'
              : 'Voir le compte rendu complet'}
          </button>

          <button
            class="training-block-report-v11__pdf"
            data-action="session-story-open"
            ${storyReady ? '' : 'disabled'}
          >
            ${storyReady
              ? 'Débrief de séance'
              : 'Termine la séance pour ouvrir le débrief'}
          </button>
        </div>

        ${showBlockReport
          ? `
            <div class="training-block-report-v11__list">
              <button
                class="training-block-report-v11__download"
                data-action="block-report-pdf"
                type="button"
              >
                Télécharger le compte rendu PDF du bloc
              </button>

              ${report.sessions.map(
                (item) => `
                  <article class="training-block-report-v11__session">
                    <div class="training-block-report-v11__session-head">
                      <strong>
                        ${escapeHtml(
                          item.weekLabel
                        )}
                        ·
                        ${escapeHtml(
                          item.dayName
                        )}
                      </strong>

                      <span>
                        ${item.completed}/${item.total}
                        séries
                      </span>
                    </div>

                    <div class="training-block-report-v11__duration">
                      ⏱
                      ${formatDuration(
                        item.duration
                      )}
                    </div>

                    <p>
                      ${item.note
                        ? escapeHtml(
                            item.note
                          )
                        : 'Aucune note pour cette séance.'}
                    </p>
                  </article>
                `
              ).join('')}
            </div>
          `
          : ''}
      </section>
    `
  }

  function formatStoryTonnage(
    kilograms
  ) {
    const value =
      Math.max(
        0,
        Number(kilograms) || 0
      )

    if (value >= 1000) {
      return `${(value / 1000).toLocaleString('fr-FR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })} t`
    }

    return `${Math.round(value).toLocaleString('fr-FR')} kg`
  }

  function renderSessionStory() {
    const context =
      currentSessionContext()

    if (!context) {
      return ''
    }

    const summary =
      buildSessionStorySummary({
        athleteName:
          program.athlete?.name ||
          cloudAthleteSlug ||
          'Athlète',
        blockLabel:
          block.label,
        weekLabel:
          context.week.label,
        dayName:
          context.day.name,
        session:
          context.session,
        exercises:
          context.day.exercises,
        getSetState:
          sourceSet =>
            getSetState(
              state,
              sourceSet
            ),
      })

    if (!isSessionStoryReady(summary)) {
      return ''
    }

    const note =
      summary.note.length > 105
        ? `${summary.note.slice(0, 102)}…`
        : summary.note

    return `
      <div
        class="session-story-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Récapitulatif Story de la séance"
      >
        <div class="session-story-modal__toolbar">
          <button
            type="button"
            data-action="session-story-close"
          >
            ← Retour
          </button>

          <p>
            Fais une capture d’écran puis recadre au bord de la carte.
          </p>
        </div>

        <article class="session-story-card ${
          summary.seriesGroupCount > 14
            ? 'session-story-card--ultra-dense'
            : summary.seriesGroupCount > 8
              ? 'session-story-card--dense'
              : ''
        }">
          <div class="session-story-card__web session-story-card__web--left" aria-hidden="true"></div>
          <div class="session-story-card__web session-story-card__web--right" aria-hidden="true"></div>
          <div class="session-story-card__glow" aria-hidden="true"></div>

          <header class="session-story-card__header">
            <img
              src="/spider.png"
              alt=""
              aria-hidden="true"
            >

            <div>
              <span>LA BRIGADE FANTÔME</span>
              <strong>L’ARAIGNÉE COACHING</strong>
            </div>
          </header>

          <div class="session-story-card__identity">
            <span>${escapeHtml(summary.dateLabel)}</span>
            <p>
              ${escapeHtml(summary.blockLabel)} ·
              ${escapeHtml(summary.weekLabel)} ·
              ${escapeHtml(summary.dayName)}
            </p>
          </div>

          <div class="session-story-card__stats">
            <div>
              <small>DURÉE</small>
              <strong>${formatDuration(summary.durationSeconds)}</strong>
            </div>

            <div>
              <small>TONNAGE</small>
              <strong>${formatStoryTonnage(summary.tonnageKg)}</strong>
            </div>

            <div>
              <small>SÉRIES</small>
              <strong>${summary.completedSets}/${summary.totalSets}</strong>
            </div>

            <div>
              <small>BODYWEIGHT</small>
              <strong>
                ${summary.bodyWeightKg === null
                  ? '—'
                  : `${formatBodyWeightKg(summary.bodyWeightKg)} kg`}
              </strong>
            </div>
          </div>

          <div class="session-story-card__series">
            <span>TOUTES LES SÉRIES RÉALISÉES</span>

            ${summary.exercises.map(
              (item, index) => `
                <div class="session-story-card__exercise">
                  <div class="session-story-card__exercise-head">
                    <b>${String(index + 1).padStart(2, '0')}</b>
                    <p>${escapeHtml(item.name)}</p>
                    <small>${item.completed}/${item.total}</small>
                  </div>

                  <div class="session-story-card__set-stacks">
                    ${item.groups.map(group => `
                      <strong class="${group.failed ? 'is-failed' : ''}">
                        ${escapeHtml(group.label)}
                      </strong>
                    `).join('')}
                  </div>
                </div>
              `
            ).join('')}
          </div>

          ${note
            ? `
              <blockquote>
                “${escapeHtml(note)}”
              </blockquote>
            `
            : ''}

          <footer>
            <span>
              ${summary.exerciseCount} exercices ·
              ${summary.successfulSets} séries validées
              ${summary.failedSets
                ? ` · ${summary.failedSets} échec${summary.failedSets > 1 ? 's' : ''}`
                : ''}
            </span>
          </footer>
        </article>
      </div>
    `
  }

  // Build the projection from the original indices (adaptations can hide rows).
  // Only an authenticated personal session can supply the watch on this phone.
  let publishWatch
  function watchIdentity(weekIndex,dayIndex) {
    return options.watchOwner+":"+trainingSessionIdentity({
      athleteSlug:cloudAthleteSlug,programKey:programKey(),weekIndex,dayIndex,
    })
  }
  function watchContext() {
    if (!canEdit || showIpfMatch || showV3Overview || showBlockDifficulty) return null
    const weekIndex=block.weeks.findIndex(w=>w.id===state.selectedWeekId)
    const week=block.weeks[weekIndex]
    const dayIndex=week?.days.findIndex(d=>d.id===state.selectedDayId)
    const day=week?.days[dayIndex]
    if (!day) return null
    const visible=new Set(listDaySets(adaptedTrainingDay(week,day)).map(r=>r.sourceSet.id))
    const found=new Map()
    const lines=[]
    for (const row of listDaySets(day)) {
      const {sourceSet,exercise,setInExerciseIndex}=row
      if (!visible.has(sourceSet.id)) continue
      const current=getSetState(state,sourceSet)
      const key=String(sourceSet.id)
      if (!sourceSet.id || found.has(key)) return null
      found.set(key,{...row,week,day,weekIndex,dayIndex})
      const kg=asKg(current.load) ?? recoveryLoadForAthlete(exercise,sourceSet,sbdPrs,recoveryState)?.loadKg ?? null
      const plan=formatReps(sourceSet.reps)
      const target=repTarget(sourceSet.reps)
      const line={
        key,name:String(exerciseDisplayName(exercise)||'Exercice'),
        number:setInExerciseIndex+1,count:exercise.sets.length,
        needsRPE:isSbdExercise(exercise),plan,kg,loadHint:timerLoadLabel(row),
        reps:target==null ? null : current.actualReps ?? target,
        rest:restSecondsForExercise(exercise),
      }
      lines.push({line,current})
    }
    const identity=watchIdentity(weekIndex,dayIndex)
    const before=JSON.stringify(state.watchSessions?.[identity])
    const snapshot=workoutFrame(state,identity,lines,activeRestTimer?.endAt || 0)
    if (RPG_ENABLED) snapshot.frame.fonteEpoch=fonteEpoch(cloudAthleteSlug)
    // A cold start can follow a local save but precede the outbox write. Repair
    // only that exact validation, never award XP or restart rest on replay.
    for (const [id,change] of Object.entries(snapshot.journal.unsent || {})) {
      const row=found.get(change.key)
      if (!row) continue
      const saved=getSetState(state,row.sourceSet)
      if (saved.status==='done' && saved.performedAt===change.performedAt) {
        queueFoundSet(row)
        queueSessionState(weekIndex,dayIndex)
      }
      delete snapshot.journal.unsent[id]
    }
    if (JSON.stringify(snapshot.journal)!==before) saveState(STORAGE_KEY,state)
    return {...snapshot,found}
  }

  function receiveWatchSet(action,{found,journal}) {
    const row=found.get(action.key)
    if (!row || !canEdit) throw Error('Séance indisponible')
    const changes=actionChanges(action)
    if (RPG_ENABLED) changes.fonteEpoch=action.fonteEpoch ?? null
    journal.applied[action.id]=action.key
    journal.unsent ||= {}
    journal.unsent[action.id]={key:action.key,performedAt:changes.performedAt}
    try {
      const rest=completeFoundSet(row,changes)
      delete journal.unsent[action.id]
      persist()
      return rest
    } catch (error) {
      // Keep the durable receipt if the local commit succeeded before a later error.
      const saved=loadState(STORAGE_KEY,block)
      if (!Object.values(saved.watchSessions || {}).some(x=>x.applied[action.id]===action.key)) {
        delete journal.applied[action.id]
        delete journal.unsent[action.id]
        state=saved
      }
      throw error
    }
  }

  function payloadForFound(
    found,
    overrideState = null
  ) {
    const payload = buildWorkoutSetPayload({
      athleteSlug:
        cloudAthleteSlug,

      athleteName:
        program.athlete?.name ||
        cloudAthleteSlug,

      programKey:
        programKey(),

      weekIndex:
        found.weekIndex,

      dayIndex:
        found.dayIndex,

      setIndex:
        found.setIndex,

      exercise:
        found.exercise,

      sourceSet:
        found.sourceSet,

      setState:
        overrideState ||
        getSetState(
          state,
          found.sourceSet
        ),
    })
    if (RPG_ENABLED) payload.fonteSource = {
      source:found.sourceSet.id, version:program.cloudVersion || 0,
      epoch:state.sets[found.sourceSet.id]?.fonteEpoch ?? null,
    }
    return payload
  }

  function queueFoundSet(
    found,
    overrideState = null
  ) {
    const payload =
      payloadForFound(
        found,
        overrideState
      )

    queueWorkoutSet(
      payload
    )

    setSyncStatus(
      navigator.onLine === false
        ? 'offline'
        : 'syncing',

      navigator.onLine === false
        ? 'Hors ligne · sauvegardé localement'
        : 'Synchronisation…'
    )

    void flushWorkoutOutbox(setSyncStatus)
      .then(result => {
        if (result?.ok && activeAthleteInsight === 'stats') {
          void hydratePrStats(true, true)
        }
      })
      .catch(error => console.warn('STATS SET SYNC ERROR', error))
  }

  function normalizeSelection() {
    let week =
      findWeek(
        block,
        state.selectedWeekId
      )

    if (!week) {
      week =
        block.weeks[0]

      state.selectedWeekId =
        week?.id ?? null
    }

    let day =
      findDay(
        week,
        state.selectedDayId
      )

    if (!day) {
      day =
        week?.days[0]

      state.selectedDayId =
        day?.id ?? null
    }

    persist()

    return {
      week,
      day,
    }
  }

  function updateSet(
    sourceSet,
    changes
  ) {
    if (!canEdit) {
      return
    }

    const current =
      getSetState(
        state,
        sourceSet
      )

    const nextChanges = { ...changes }
    if (RPG_ENABLED && current.status !== 'done' && !('fonteEpoch' in nextChanges)) {
      nextChanges.fonteEpoch = fonteEpoch(cloudAthleteSlug)
    }
    if (changes.status && changes.status!=='done') {
      nextChanges.actualReps=null
      nextChanges.performedAt=null
    }

    /*
     * Une valeur RPE renseignee correspond a une serie realisee.
     * On force cette regle au niveau central pour que tous les chemins
     * (input/change, mobile WebView, futures UI) valident la serie.
     */
    if (
      Object.prototype.hasOwnProperty.call(
        nextChanges,
        'rpe'
      ) &&
      String(
        nextChanges.rpe ?? ''
      ).trim() !== '' &&
      nextChanges.rpe !==
        'failed'
    ) {
      nextChanges.status =
        'done'
    }

    state.sets[
      sourceSet.id
    ] = {
      ...current,
      ...nextChanges,
    }

    const found =
      findSourceSet(
        block,
        sourceSet.id
      )

    let sessionWasCompleted =
      false
    let sessionIsCompleted =
      false

    if (found) {
      sessionWasCompleted =
        getSessionState(
          found.weekIndex,
          found.dayIndex
        ).status ===
          'completed'

      reconcileSessionClock(
        found.weekIndex,
        found.dayIndex,
        changes.performedAt
      )

      sessionIsCompleted =
        getSessionState(
          found.weekIndex,
          found.dayIndex
        ).status ===
          'completed'
    }

    persist()


    if (found) {
      queueFoundSet(
        found
      )

      queueSessionState(
        found.weekIndex,
        found.dayIndex
      )

      capturePrForFound(
        found
      )
    }

    render()
  }

  function awardCompletedSetXp(
    found
  ) {
    const xpPayload =
      payloadForFound(
        found
      )

    const exerciseCode =
      String(
        xpPayload[
          'exercise' + '_' + 'code'
        ] || ''
      ).toLowerCase()

    const dayRows =
      listDaySets(
        found.day
      )

    const sbdSets =
      dayRows.filter(
        (row) => {
          const rowPayload =
            payloadForFound({
              ...row,
              weekIndex:
                found.weekIndex,
              dayIndex:
                found.dayIndex,
            })

          const code =
            String(
              rowPayload[
                'exercise' + '_' + 'code'
              ] || ''
            ).toLowerCase()

          return [
            'sq',
            'bn',
            'dl',
          ].includes(code)
        }
      ).length

    const totalSets =
      dayRows.length

    const accessorySets =
      Math.max(
        0,
        totalSets -
          sbdSets
      )

    void awardSetXp({
      athleteSlug:
        cloudAthleteSlug,

      programKey:
        programKey(),

      weekIndex:
        found.weekIndex,

      dayIndex:
        found.dayIndex,

      setIndex:
        found.setIndex,

      exerciseCode,

      isPr:
        false,

      previousPrKg:
        null,

      totalSets,
      sbdSets,
      accessorySets,
    })
      .then((result) => {
        if (
          !result ||
          result.offline
        ) {
          return
        }

        console.log(
          'XP RESULT',
          {
            duplicate:
              result.duplicate,
            setPoints:
              result.setPoints,
            totalXp:
              result.totalXp,
            level:
              result.level,
            packEarned:
              result.packEarned,
          }
        )
      })
      .catch((error) => {
        console.error(
          'XP ERROR',
          error
        )
      })
  }

  function completeFoundSet(
    found,
    changes = {}
  ) {
    if (
      !found ||
      !canEdit
    ) {
      return
    }

    const previous =
      getSetState(
        state,
        found.sourceSet
      )

    // A render rebuilds every row. Only the newly completed set earns a flash.
    if (previous.status !== 'done') {
      lastConfirmation = {id: found.sourceSet.id, until: performance.now() + 180}
    }
    updateSet(
      found.sourceSet,
      {
        ...changes,
        status:
          'done',
      }
    )

    if (
      previous.status !==
        'done'
    ) {
      awardCompletedSetXp(
        found
      )

      return startRestAfterFoundSet(found,changes.performedAt ? Date.parse(changes.performedAt) : Date.now(),!!changes.performedAt)
    }
  }

  function saveLoadWithoutRender(
    sourceSet,
    value,
    syncCloud = false
  ) {
    // READ ONLY LOAD GUARD
    if (!canEdit) {
      return
    }

    const current =
      getSetState(
        state,
        sourceSet
      )

    state.sets[
      sourceSet.id
    ] = {
      ...current,
      load:
        String(value ?? ''),
    }

    persist()

    if (syncCloud) {
      const found =
        findSourceSet(
          block,
          sourceSet.id
        )

      if (found) {
        queueFoundSet(
          found
        )

        capturePrForFound(
          found
        )
      }
    }
  }

  function resetCurrentDay() {
    const {
      week,
      day,
    } =
      normalizeSelection()

    if (!week || !day) {
      return
    }

    const weekIndex =
      block.weeks.findIndex(
        (item) =>
          item.id ===
          week.id
      )

    const dayIndex =
      week.days.findIndex(
        (item) =>
          item.id ===
          day.id
      )

    const setsToReset =
      listDaySets(day)

    setsToReset.forEach(
      ({ sourceSet }) => {
        delete state.sets[
          sourceSet.id
        ]
      }
    )

    // A watch may still hold pending tokens for a reset day.
    const identity=watchIdentity(weekIndex,dayIndex)
    if (state.watchSessions?.[identity]) state.watchSessions[identity].marks={}
    const resetSession = emptySessionState()

    setSessionState(
      weekIndex,
      dayIndex,
      resetSession
    )

    persist()
    render()

    queueSessionState(
      weekIndex,
      dayIndex,
      resetSession
    )

    setsToReset.forEach(
      ({ sourceSet }) => {
        const found =
          findSourceSet(
            block,
            sourceSet.id
          )

        if (found) {
          queueFoundSet(
            found,
            {
              load: '',
              rpe: '',
              status:
                'pending',
            }
          )
        }
      }
    )
  }

  async function hydrateFromCloud() {
    const token =
      ++cloudLoadToken

    if (!cloudAthleteSlug) {
      setSyncStatus(
        'error',
        'Profil cloud introuvable'
      )
      return
    }

    setSyncStatus(
      navigator.onLine === false
        ? 'offline'
        : 'syncing',

      navigator.onLine === false
        ? 'Hors ligne · données locales'
        : 'Chargement cloud…'
    )

    if (
      navigator.onLine === false
    ) {
      return
    }

    const activeBlock = block
    // Do not hydrate over a validation that finished during a slow network read.
    const beforeFetch = new Map(Object.entries(state.sets))
    const activeProgramKey = programKey()

    const result =
      await loadRemoteWorkoutSets({
        athleteSlug:
          cloudAthleteSlug,

        programKey:
          activeProgramKey,
      })

    if (
      token !==
        cloudLoadToken ||
      activeBlock !== block
    ) {
      return
    }

    if (result.error) {
      console.error(
        'Chargement workout_sets impossible :',
        result.error
      )

      setSyncStatus(
        'error',
        'Cloud indisponible · données locales'
      )
      return
    }

    const remoteMap =
      new Map(
        (result.data || [])
          .map(
            (row) => [
              remoteIdentityKey({
                athleteSlug:
                  cloudAthleteSlug,

                programKey:
                  activeProgramKey,

                weekIndex:
                  row.week_index,

                dayIndex:
                  row.day_index,

                setIndex:
                  row.set_index,
              }),
              row,
            ]
          )
      )

    /*
     * Le cloud gagne lorsqu'il possède une ligne,
     * sauf si une modification locale attend encore
     * dans l'outbox. Une ancienne progression locale
     * sans ligne cloud est automatiquement migrée.
     */
    block.weeks.forEach(
      (
        week,
        weekIndex
      ) => {
        week.days.forEach(
          (
            day,
            dayIndex
          ) => {
            listDaySets(day)
              .forEach(
                (row) => {
                  const found = {
                    ...row,
                    week,
                    day,
                    weekIndex,
                    dayIndex,
                  }

                  const payload =
                    payloadForFound(
                      found
                    )

                  if (
                    isPayloadPending(
                      payload
                    )
                  ) {
                    return
                  }

                  const identity =
                    remoteIdentityKey({
                      athleteSlug:
                        cloudAthleteSlug,

                      programKey:
                        activeProgramKey,

                      weekIndex,
                      dayIndex,

                      setIndex:
                        row.setIndex,
                    })

                  const remote =
                    remoteMap.get(
                      identity
                    )

                  if (remote) {
                    const localSnapshot=state.sets[row.sourceSet.id]
                    if (beforeFetch.get(row.sourceSet.id)!==localSnapshot) return
                    rememberRevision(identity,remote.fonte_revision)
                    state.sets[
                      row.sourceSet.id
                    ] =
                      remoteRowToLocalState(
                        remote
                      )

                    return
                  }

                  const local =
                    getSetState(
                      state,
                      row.sourceSet
                    )

                  if (
                    isMeaningfulState(
                      local
                    )
                  ) {
                    queueWorkoutSet(
                      payloadForFound(
                        found,
                        local
                      )
                    )
                  }
                }
              )
          }
        )
      }
    )

    persist()
    render()

    const statsSyncResult = await flushWorkoutOutbox(setSyncStatus)
    if (statsSyncResult?.ok && activeAthleteInsight === 'stats') {
      void hydratePrStats(true, true)
    }

    if (
      !pendingWorkoutSetCount()
    ) {
      setSyncStatus(
        'synced',
        'Synchronisé'
      )
    }
  }

  function selectBlock(
    blockId
  ) {
    const nextBlock =
      blocks.find(
        (item) =>
          item.id === blockId
      )

    if (!nextBlock) {
      return
    }

    cloudLoadToken += 1

    selectedBlockId =
      nextBlock.id

    block =
      nextBlock

    localStorage.setItem(
      BLOCK_SELECTION_KEY,
      selectedBlockId
    )

    STORAGE_KEY =
      createStorageKey(
        program,
        block
      )

    state =
      loadState(
        STORAGE_KEY,
        block
      )

    normalizeSelection()
    render()
    void hydrateFromCloud()
    void hydrateSessionsFromCloud()
    void hydrateSbdPrs()
    void hydrateAthleteSteps()
  }

  function renderBlocks() {
    if (
      blocks.length <= 1
    ) {
      return ''
    }

    return `
      <div
        class="week-tabs"
        style="--tab-count:${blocks.length}"
      >
        ${blocks.map(
          (item) => {
            const active =
              item.id ===
              block.id

            return `
              <button
                class="
                  week-tab
                  ${
                    active
                      ? 'week-tab--active'
                      : ''
                  }
                "
                data-action="block"
                data-block-id="${escapeHtml(item.id)}"
                aria-pressed="${active}"
              >
                <strong>
                  ${escapeHtml(item.label)}
                </strong>

                <span>
                  ${escapeHtml(item.kicker || '')}
                </span>
              </button>
            `
          }
        ).join('')}
      </div>
    `
  }

  function renderWeeks(
    currentWeek
  ) {
    const analytics =
      analyzeTrainingBlock({
        block,
        state,
        bodyWeight:
          options.bodyWeight ||
          program.athlete?.bodyWeight,
        glMultiplier:
          athleteGlMultiplier,
      })

    return `
      ${PixelPanel("Chapitres","notes")}
      <div
        class="week-tabs"
        style="--tab-count:${Math.max(block.weeks.length, 1)}"
      >
        ${block.weeks.map(
          (week, weekIndex) => {
            const progress =
              countWeekProgress(
                state,
                week
              )

            const active =
              week.id ===
              currentWeek?.id

            const weekTonnage =
              analytics.weeks.find(
                item => item.id === week.id
              )

            const averageBodyWeightKg =
              averageBodyWeightsKg(
                week.days.map(
                  (day, dayIndex) =>
                    getSessionState(
                      weekIndex,
                      dayIndex
                    ).bodyWeightKg
                )
              )

            return `
              <button
                class="
                  week-tab
                  ${
                    active
                      ? 'week-tab--active'
                      : ''
                  }
                "
                data-action="week"
                data-week-id="${escapeHtml(week.id)}" aria-pressed="${active}"
              >
                ${PixelTabs("Chap.",weekIndex)}
                <strong>
                  ${escapeHtml(week.label)}
                </strong>

                <span>
                  ${progress.completed}/${progress.total} séries
                  ${PixelProgressBar(progress)}
                </span>

                <small class="week-tab__tonnage">
                  ${formatTonnes(
                    weekTonnage?.completedTonnageKg
                  )} t / ${formatTonnes(
                    weekTonnage?.plannedTonnageKg
                  )} t
                </small>

                ${
                  averageBodyWeightKg !== null
                    ? `
                      <small class="week-tab__bodyweight">
                        BW moy. ${formatBodyWeightKg(
                          averageBodyWeightKg
                        )} kg
                      </small>
                    `
                    : ''
                }
              </button>
            `
          }
        ).join('')}
      </div>
    `
  }


  // Per-day adaptations do not change the original program or set identities.
  function adaptationTarget(exercise) {
    const name = String(exercise?.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const type = String(exercise?.type || '').toUpperCase()
    if (cloudAthleteSlug === 'lou') {
      return type === 'DL' || /deadlift|souleve de terre|\brdl\b/.test(name) ? 'hinge' : ''
    }
    if (cloudAthleteSlug !== 'clemence') return ''
    if (/rehab asi|placement mid-bar|charnieres de hanches sans charge|repos|cardio/.test(name)) return ''
    if (type === 'DL' || /deadlift|souleve de terre|good morn|\brdl\b/.test(name)) return 'hinge'
    if (type === 'SQ' || /squat|presse|\bfente|jambes · variante/.test(name)) return 'legs'
    if (type === 'BN' || /bench|chest press|developpe|pompes|\bdips\b/.test(name)) return 'push'
    if (/tirage|rameur|rammeur|rowing|tractions/.test(name)) return 'pull'
    return ''
  }

  function adaptationFor(week, day) {
    if (!week || !day || !['lou', 'clemence'].includes(cloudAthleteSlug)) return null
    const wi = block.weeks.findIndex(item => item.id === week.id)
    const di = week.days.findIndex(item => item.id === day.id)
    if (wi < 0 || di < 0) return null
    const value = getSessionState(wi, di).adaptation
    const expected = cloudAthleteSlug === 'lou' ? 'sciatique' : 'bobo'
    return value?.kind === expected && value.active === true ? value : null
  }

  function adaptationItems(day) {
    const targets = new Set(day.exercises
      .filter(exercise => !/^EN PAUSE/i.test(String(exercise.name || '')))
      .map(adaptationTarget).filter(Boolean))
    if (cloudAthleteSlug === 'lou' && targets.has('hinge')) return [
      ['position', 'Position de confort sur le dos, jambes soutenues', 'Respiration calme ; quelques instants si cela améliore les symptômes.'],
      ['psoas', 'Mobilité douce du psoas', 'Sans forcer, uniquement si aucune douleur irradiée ne se déclenche.'],
      ['90-90', 'Mobilité 90/90 des hanches', 'Amplitude confortable, sans chercher à étirer le nerf.'],
      ['bridge', 'Hip bridge sans charge', 'Petit mouvement contrôlé, seulement s’il est indolore.'],
      ['walk', 'Marche douce', 'Quelques minutes à allure confortable si tolérée.'],
    ]
    if (cloudAthleteSlug !== 'clemence') return []
    const items = []
    if (targets.has('legs')) items.push(['leg-extension', 'Leg extension légère', 'Amplitude indolore ; 1 à 2 séries faciles si autorisées.'])
    if (targets.has('hinge')) items.push(['leg-curl', 'Leg curl léger', 'Sans charge axiale ; 1 à 2 séries faciles si tolérées.'])
    if (targets.has('push')) items.push(['triceps', 'Extension triceps à la poulie', 'Sans compensation ni douleur ; 1 à 2 séries faciles.'], ['laterals', 'Élévations latérales légères', 'Uniquement si la zone douloureuse le permet.'])
    if (targets.has('pull')) items.push(['curl', 'Curl biceps léger et soutenu', 'Sans mouvement du tronc ; uniquement si indolore.'])
    return items
  }

  function adaptedTrainingDay(week, day) {
    if (!day || !adaptationFor(week, day)) return day
    return {
      ...day,
      exercises: day.exercises.flatMap(exercise => {
        if (!adaptationTarget(exercise)) return [exercise]
        const sets = exercise.sets.filter(sourceSet => isTerminalStatus(getSetState(state, sourceSet).status))
        return sets.length ? [{ ...exercise, sets }] : []
      }),
    }
  }

  function adaptationProgress(week, day) {
    const active = adaptationFor(week, day)
    if (!active) return { total: 0, completed: 0 }
    const items = adaptationItems(day)
    return {
      total: items.length,
      completed: items.filter(([key]) => ['done', 'skipped'].includes(active.items?.[key])).length,
    }
  }

  function renderDayAdaptation(week, day) {
    if (!['lou', 'clemence'].includes(cloudAthleteSlug)) return ''
    const label = cloudAthleteSlug === 'lou' ? 'Alerte sciatique' : 'Alerte bobo'
    const active = adaptationFor(week, day)
    const targets = day.exercises.filter(exercise => adaptationTarget(exercise))
    const items = adaptationItems(day)
    const wi = block.weeks.findIndex(item => item.id === week.id)
    const di = week.days.findIndex(item => item.id === day.id)
    const locked = !canEdit || getSessionState(wi, di).status === 'completed'
    const disabled = locked || (!active && !targets.length)
    const omitted = targets.flatMap(exercise => exercise.sets)
      .filter(sourceSet => !isTerminalStatus(getSetState(state, sourceSet).status)).length
    const p = adaptationProgress(week, day)
    return `
      <section id="trainingDayAdaptation" class="training-session-v11" style="border:1px solid rgba(245,158,11,.6);padding:12px;margin:10px 0">
        <button type="button" class="reset-button" style="width:100%;min-height:44px" data-action="day-adaptation-toggle"
          aria-pressed="${Boolean(active)}" ${disabled ? 'disabled' : ''}>
          ${active ? '✓ ' + label + ' activée' + (locked ? '' : ' · revenir au programme') : '⚠ ' + label}
        </button>
        ${!active ? `<p style="margin:8px 0 0">${targets.length ? 'Adapte uniquement cette journée. Les séries déjà réalisées restent enregistrées.' : 'Aucun mouvement concerné dans cette journée.'}</p>` : `
          <p><strong>Séance adaptée · ${omitted} séries d’origine mises de côté</strong> · ${p.completed}/${p.total} exercices alternatifs traités.</p>
          <p>Ne réaliser que les mouvements tolérés et autorisés par le professionnel de santé. Arrêter si les symptômes augmentent ; ne pas forcer les étirements. Si la douleur est importante ou nouvelle, arrêter la séance et demander un avis médical. Une faiblesse nouvelle de la jambe, une perte de sensibilité périnéale ou des troubles urinaires/sphinctériens nécessitent une évaluation urgente.</p>
          ${items.map(([key, title, detail]) => {
            const status = active.items?.[key] || ''
            return `<article class="training-exercise" style="padding:10px;margin:8px 0">
              <strong>${escapeHtml(title)}</strong><p>${escapeHtml(detail)}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="reset-button" data-action="day-adaptation-item" data-item="${escapeHtml(key)}" data-status="done"
                  aria-pressed="${status === 'done'}" ${locked ? 'disabled' : ''}>${status === 'done' ? '✓ Réalisé' : 'Réalisé'}</button>
                <button type="button" class="reset-button" data-action="day-adaptation-item" data-item="${escapeHtml(key)}" data-status="skipped"
                  aria-pressed="${status === 'skipped'}" ${locked ? 'disabled' : ''}>${status === 'skipped' ? '✓ Passé' : 'Passer'}</button>
              </div></article>`
          }).join('')}
          <small>Les alternatives sont suivies séparément, sans faux PR, charge ou XP SBD. Les consignes de réhab déjà programmées restent en place.</small>
        `}
      </section>
    `
  }

  function handleDayAdaptation(action, actionName) {
    if (!canEdit || !['lou', 'clemence'].includes(cloudAthleteSlug)) return
    const context = currentSessionContext()
    if (!context || context.session.status === 'completed') return
    const { week, day, weekIndex, dayIndex, session } = context
    const active = adaptationFor(week, day)
    let next
    if (actionName === 'day-adaptation-toggle') {
      if (!active && !day.exercises.some(adaptationTarget)) return
      if (active && !window.confirm('Revenir au programme normal de cette journée ? Les alternatives déjà cochées seront retirées.')) return
      next = active ? null : { kind: cloudAthleteSlug === 'lou' ? 'sciatique' : 'bobo', active: true, items: {} }
    } else {
      const key = action.dataset.item
      const status = action.dataset.status
      if (!active || !adaptationItems(day).some(item => item[0] === key) || !['done', 'skipped'].includes(status)) return
      const items = { ...(active.items || {}) }
      if (items[key] === status) delete items[key]
      else items[key] = status
      next = { ...active, items }
    }
    setSessionState(weekIndex, dayIndex, { ...session, adaptation: next })
    reconcileSessionClock(weekIndex, dayIndex)
    persist()
    queueSessionState(weekIndex, dayIndex)
    render()
  }

  function renderDays(
    currentWeek,
    currentDay
  ) {
    if (!currentWeek) {
      return ''
    }

    return `
      ${PixelPanel("Missions","crest")}
      <div
        class="day-tabs-v2"
        style="--tab-count:${Math.max(currentWeek.days.length, 1)}"
      >
        ${currentWeek.days.map(
          (day, dayIndex) => {
            const progress =
              countDayProgress(
                state,
                adaptedTrainingDay(currentWeek, day)
              )

            const active =
              day.id ===
              currentDay?.id

            const weekIndex =
              block.weeks.findIndex(
                item => item.id === currentWeek.id
              )

            const session =
              getSessionState(
                weekIndex,
                dayIndex
              )

            const hasNote =
              String(
                session.note || ''
              ).trim().length > 0

            const bodyWeightKg =
              normalizeBodyWeightKg(
                session.bodyWeightKg
              )

            return `
              <button
                class="
                  day-tab-v2
                  ${
                    active
                      ? 'day-tab-v2--active'
                      : ''
                  }
                "
                data-action="day"
                data-day-id="${escapeHtml(day.id)}" aria-pressed="${active}">
                ${PixelTabs("Mission",dayIndex)}
                <strong>${escapeHtml(day.name)}

                  ${hasNote
                    ? `<span class="day-note-indicator" title="Notes renseignées" aria-label="Notes renseignées">${pixelIcon("notes",16)}</span>`
                    : ''}
                </strong>

                <span>
                  ${progress.completed}/${progress.total} séries
                  ${PixelProgressBar(progress)}
                </span>

                ${
                  bodyWeightKg !== null
                    ? `
                      <small class="day-tab-v2__bodyweight">
                        BW ${formatBodyWeightKg(
                          bodyWeightKg
                        )} kg
                      </small>
                    `
                    : ''
                }
              </button>
            `
          }
        ).join('')}
      </div>
    `
  }

  function isSbdExercise(
    exercise
  ) {
    const code =
      String(
        exercise?.type || ''
      )
        .trim()
        .toLowerCase()

    return [
      'sq',
      'bn',
      'dl',
    ].includes(code)
  }

  function renderTrainingQuickDock(day, progress, adapted = false) {
    if (activeRestTimer) return ''
    const next = nextPendingSet(day, sourceSet => getSetState(state, sourceSet).status)
    const percent = progressPercent(progress.completed, progress.total)
    const label = next ? next.exercise + ' · série ' + next.number : adapted ? 'Voir les exercices adaptés' : 'Séance enregistrée'
    return [
      '<aside class="training-ux-dock" aria-label="Progression de la séance">',
      '<div class="training-ux-dock__progress"><i style="width:' + percent + '%"></i></div>',
      '<div class="training-ux-dock__inner">',
      '<div class="training-ux-dock__info">',
      '<strong>' + progress.completed + ' / ' + progress.total + ' séries · ' + pixelIcon('clock',18) + ' <span id="trainingUxElapsed">00:00:00</span></strong>',
      '<span>' + escapeHtml(label) + '</span>',
      '<small data-training-ux-sync data-sync-kind="' + escapeHtml(syncStatus.kind) + '">' + escapeHtml(syncStatus.label) + '</small>',
      '</div>',
      '<button type="button" data-action="training-next-set" class="training-ux-dock__next">',
      next ? PixelButton('Série suivante','start') : PixelButton('Voir la séance','check'),
      '</button></div></aside>',
    ].join('')
  }

  function scrollToNextSet() {
    const { week, day } = normalizeSelection()
    const next = nextPendingSet(adaptedTrainingDay(week, day), sourceSet => getSetState(state, sourceSet).status)
    const target = next
      ? [...root.querySelectorAll('.training-set[data-set-id]')]
        .find(node => node.dataset.setId === next.setId)
      : root.querySelector(adaptationFor(week, day) ? '#trainingDayAdaptation' : '.training-summary')
    if (!target) return
    root.querySelectorAll('.training-set--targeted')
      .forEach(node => node.classList.remove('training-set--targeted'))
    if (next) target.classList.add('training-set--targeted')
    target.scrollIntoView({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'auto' : 'smooth',
      block: 'center',
    })
  }

  function renderRpe(
    exercise,
    sourceSet,
    set,
    index
  ) {
    if (
      !isSbdExercise(
        exercise
      )
    ) {
      return ''
    }

    const values = RPE_VALUES

    return `
      <select
        class="set-rpe"
        ${canEdit ? '' : 'disabled'}
        data-action="rpe"
        data-set-id="${escapeHtml(sourceSet.id)}"
        aria-label="RPE série ${index + 1}"
      >
        <option value="">
          RPE
        </option>

        ${values.map(
          (value) => `
            <option
              value="${value}"
              ${
                String(set.rpe) ===
                String(value)
                  ? 'selected'
                  : ''
              }
            >
              ${value}
            </option>
          `
        ).join('')}

        <option
          value="failed"
          ${
            set.status ===
            'failed'
              ? 'selected'
              : ''
          }
        >
          ÉCHEC
        </option>
      </select>
    `
  }

  function renderSet(
    exercise,
    sourceSet,
    index
  ) {
    const set =
      getSetState(
        state,
        sourceSet
      )

    const isDone =
      set.status ===
        'done'

    const isFailed =
      set.status ===
        'failed'

    const isSbd =
      isSbdExercise(
        exercise
      )

    const planned = recoveryLoadForAthlete(exercise, sourceSet, sbdPrs, recoveryState)
    const plannedKg = planned?.loadKg ?? null
    const isPrBased = planned?.source === 'pr' || planned?.source === 'pr-estime'
    const prReference = planned?.reference || null
    const prBasisLabel = prReference
      ? (prReference.estimated ? 'PR estimé' : 'PR ×1') + ' '
        + formatPlannedLoad(prReference.oneRmKg) + ' kg'
      : ''

    const meta = []

    if (
      sourceSet.percent !==
        null &&
      sourceSet.percent !==
        undefined &&
      sourceSet.percent !== ''
    ) {
      meta.push(
        `${sourceSet.percent} %`
      )
    }

    const loadRange =
      formatLoadRange(
        sourceSet.loadRange
      )

    if (planned?.interval) {
      meta.push(`${formatPlannedLoad(planned.interval.minKg)} – ${formatPlannedLoad(planned.interval.maxKg)} kg`)
    } else if (isPrBased) {
      meta.push(
        `${formatPlannedLoad(plannedKg)} kg · ${prBasisLabel}`
      )
    } else if (loadRange) {
      meta.push(
        `${loadRange} kg`
      )
    }

    if (
      sourceSet.intensity
    ) {
      meta.push(
        String(
          sourceSet.intensity
        )
      )
    }

    const placeholder =
      plannedKg !== null ? formatPlannedLoad(plannedKg) + ' kg' : loadRange || 'kg'
    const usePlanned = canEdit && !isDone && !isFailed && plannedKg !== null && !String(set.load || '').trim()
    const recoveryLabel = planned?.interval
      ? planned.recoveryHp === null ? 'HP indisponibles · borne basse' : `HP ${Math.round(planned.recoveryHp)}/100`
      : ''
    const plannedButtonLabel = planned?.interval
      ? `Saisir ${formatPlannedLoad(plannedKg)} kg`
      : isPrBased
      ? formatPlannedLoad(plannedKg) + ' kg · ' + (prReference.estimated ? 'e1RM' : 'PR ×1')
      : formatPlannedLoad(plannedKg) + ' kg · programme'
    const plannedExplanation = planned?.interval
      ? `Charge conseillée dans la fourchette du coach · ${recoveryLabel}. Adapte selon tes sensations et le RPE.`
      : isPrBased
      ? 'Charge calculée : ' + planned.percent + ' % de ' + prBasisLabel
        + ' (arrondi à 2,5 kg)'
      : 'Charge indicative issue du programme'

    return `
      <div
        class="
          training-set
          ${isDone && lastConfirmation?.id === sourceSet.id && lastConfirmation.until > performance.now() ? 'ps-just-confirmed' : ''}
          ${isSbd
            ? 'training-set--sbd'
            : 'training-set--accessory'}
          ${
            isDone
              ? 'training-set--done'
              : ''
          }
          ${
            isFailed
              ? 'training-set--failed'
              : ''
          }
        "
        data-set-id="${escapeHtml(sourceSet.id)}"
      >
        ${PixelSetRow(index,isDone,isFailed,isSbd)}

        <div class="set-prescription">
          <strong>${escapeHtml(set.actualReps!=null ? set.actualReps+' reps réalisées' : formatReps(sourceSet.reps))}</strong>
          ${set.actualReps!=null ? '<span>Prévu · '+escapeHtml(formatReps(sourceSet.reps))+'</span>':''}

          <span>
            ${
              meta.length
                ? escapeHtml(
                    meta.join(
                      ' · '
                    )
                  )
                : 'Charge libre'
            }
          </span>
        ${planned?.interval && !isDone && !isFailed ? `<span class="set-recovery-advice">${escapeHtml('Conseil : ' + formatPlannedLoad(plannedKg) + ' kg · ' + recoveryLabel)}</span>` : ''}
        </div>

        ${PixelInput({
          id: escapeHtml(sourceSet.id), value: escapeHtml(set.load),
          placeholder: escapeHtml(placeholder), index, canEdit
        })}

        ${usePlanned ? `
          <button class="training-ux-planned" type="button"
            data-action="training-use-load"
            data-planned-kg="${plannedKg}"
            data-set-id="${escapeHtml(sourceSet.id)}"
            title="${escapeHtml(plannedExplanation)}"
            aria-label="${escapeHtml(plannedExplanation)} : saisir ${formatPlannedLoad(plannedKg)} kilogrammes">
            ${escapeHtml(plannedButtonLabel)}
          </button>
        ` : ''}

        ${renderRpe(
          exercise,
          sourceSet,
          set,
          index
        )}

        ${isSbd && canEdit ? `
          <div class="training-ux-rpe-chips" aria-label="Choisir et valider le RPE en un toucher">
            <span class="ps-field-name">RPE · toucher pour valider</span>
            ${QUICK_RPE_VALUES.map(value => `
              <button type="button"
                class="training-ux-rpe-chip ${String(set.rpe) === String(value) && isDone ? 'is-active' : ''}"
                data-action="training-quick-rpe"
                data-rpe="${value}"
                data-set-id="${escapeHtml(sourceSet.id)}"
                aria-label="Valider série ${index + 1} à RPE ${value}"
                aria-pressed="${String(set.rpe) === String(value) && isDone}">
                ${String(value).replace('.', ',')}
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${isSbd
          ? `
            <div class="set-actions" aria-label="Validation de la série ${index + 1}">
              <button
                class="set-validate ${isDone ? 'set-validate--active' : ''}"
                aria-pressed="${isDone}"
                aria-label="${isDone ? 'Annuler la validation' : 'Valider le RPE'} · série ${index+1}"
                ${canEdit ? '' : 'disabled'}
                data-action="toggle"
                data-set-id="${escapeHtml(sourceSet.id)}"
                type="button"
              >
                ${isDone ? PixelButton('Validée','check') : 'Valider le RPE'}
              </button>
            </div>
          `
          : `
            <div
              class="set-actions"
              aria-label="Actions série ${index + 1}"
            >
              <button
                class="set-validate ${isDone ? 'set-validate--active' : ''}"
                ${canEdit ? '' : 'disabled'}
                data-action="toggle"
                data-set-id="${escapeHtml(sourceSet.id)}"
                type="button"
                aria-pressed="${isDone}"
                aria-label="${isDone ? 'Annuler la validation' : 'Valider série accessoire'} ${index + 1}"
              >
                ${isDone ? PixelButton('Validée','check') : 'Valider'}
              </button>

              <button
                class="set-skip ${isFailed ? 'set-skip--undo' : ''}"
                ${canEdit ? '' : 'disabled'}
                data-action="skip-set"
                data-set-id="${escapeHtml(sourceSet.id)}"
                type="button"
                aria-pressed="${isFailed}"
                aria-label="${isFailed ? 'Annuler le skip' : 'Passer série accessoire'} ${index + 1}"
              >
                ${isFailed ? 'Revenir' : 'Passer'}
              </button>
            </div>
          `}
      </div>
    `
  }

  function renderExercise(
    exercise
  ) {
    const completed = exercise.sets.filter(source => getSetState(state,source).status === "done").length

    const displayName =
      exerciseDisplayName(
        exercise
      )

    const restSeconds =
      restSecondsForExercise(
        exercise
      )

    const restKey =
      restTimerExerciseKey(
        exercise
      )

    return `
      <section
        class="training-exercise"
      >
        <header
          class="exercise-header"
        >
          <div
            class="exercise-heading"
          >
            <span
              class="exercise-type"
            >
              ${PixelExercise(exercise.type)}
            </span>

            <div
              class="exercise-heading__copy"
            >
              <h2>
                ${escapeHtml(displayName)}
              </h2>

              ${exercise.description
                ? `
                  <p
                    class="exercise-description"
                  >
                    ${escapeHtml(
                      exercise.description
                    )}
                  </p>
                `
                : ''}
            </div>
          </div>

          <div class="exercise-header__actions">
            <button
              type="button"
              class="exercise-rest-control ${restSeconds <= 0 ? 'is-off' : ''}"
              data-action="rest-timer-open"
              data-rest-key="${escapeHtml(restKey)}"
              ${canEdit ? '' : 'disabled'}
              aria-label="Régler le temps de repos"
            >
              ${pixelIcon("clock",20)}
              <b>
                ${restSeconds <= 0
                  ? 'OFF'
                  : escapeHtml(
                      formatRestDuration(
                        restSeconds
                      )
                    )}
              </b>
            </button>

            <span
              class="exercise-progress"
            >
              ${completed}/${exercise.sets.length} validées
            </span>
          </div>
        </header>

        <div
          class="training-sets"
        >
          ${exercise.sets.map(
            (
              sourceSet,
              index
            ) =>
              renderSet(
                exercise,
                sourceSet,
                index
              )
          ).join('')}
        </div>
      </section>
    `
  }

  function render() {
    const {
      week,
      day,
    } =
      normalizeSelection()

    if (!week || !day) {
      root.innerHTML = `
        <main
          class="training-page"
        >
          <p>
            Aucun programme disponible.
          </p>
        </main>
      `
      return
    }

    const displayDay = adaptedTrainingDay(week, day)
    const progress = countDayProgress(state, displayDay)

    const trainingBody =
      showIpfMatch
        ? renderIpfMatch()
        : showBlockDifficulty
        ? renderBlockDifficulty()
        : showV3Overview
        ? renderV3Overview()
        : `
          ${focusMode ? '' : renderBlocks()}

          ${renderWeeks(
            week
          )}

          ${renderDays(
            week,
            day
          )}

          ${renderDayAdaptation(week, day)}

          <section
            class="training-summary"
          >
            <span>
              ${escapeHtml(block.label)}
              ·
              ${escapeHtml(week.label)}
              ·
              ${escapeHtml(day.name)}
            </span>

            <strong>
              ${progress.completed}
              /
              ${progress.total}
              séries
            </strong>
            ${PixelProgressBar(progress)}
          </section>

          ${focusMode ? `
            <details class="training-ux-session-details">
              <summary>Chrono, notes et mesures de la séance</summary>
              ${renderSessionTracking(week, day)}
            </details>
          ` : renderSessionTracking(week, day)}

          <div
            class="training-exercises"
            id="trainingExercises"
          >
            ${displayDay.exercises.map(
              (exercise) =>
                renderExercise(
                  exercise
                )
            ).join('')}
          </div>

          ${focusMode ? '' : renderBlockSummary()}
        `

    root.innerHTML = `
      <main
        class="training-page pixel-spider ${athleteTheme?.cinematicProfile ? 'training-page--cinematic-profile' : ''} ${focusMode ? 'training-page--focus' : ''} ${activeRestTimer ? 'training-page--rest-active' : ''}"
        data-athlete-theme="${escapeHtml(cloudAthleteSlug)}"
        style="${escapeHtml(
          athleteThemeStyle(
            athleteTheme
          )
        )}"
      >
        <header
          class="training-topbar"
        >
          <button
            class="back-button"
            data-action="back"
          >
            ← Athlètes
          </button>

          <div>
            <span
              class="training-kicker"
            >
              ${athleteTheme?.hideHeaderKicker
                ? ''
                : escapeHtml(
                    athleteTheme?.headerKicker ||
                    'PIXEL SPIDER'
                  )}
            </span>

            <h1>
              ${escapeHtml(
                program.athlete.name
              )}
            </h1>
          </div>

          <button
            class="reset-button"
            ${canEdit ? '' : 'disabled'}
            data-action="reset"
          >
            Réinitialiser
          </button>
        </header>

        <div class="training-ux-mode-switch">
          <div><strong>Entraînement</strong><span>${focusMode ? 'Mode concentré · sans distractions' : 'Profil complet · tous les outils'}</span></div>
          <button type="button" class="training-ux-focus-toggle"
            data-action="training-focus-toggle"
            aria-pressed="${focusMode}">
            ${focusMode ? PixelButton('Vue complète','notes') : PixelButton('Mode séance','accessory')}
          </button>
        </div>

        ${focusMode ? '' : renderAthleteThemeBanner()}
        ${focusMode ? '' : renderRecoverySnapshot({ state: recoveryState })}
        ${focusMode ? '' : renderAthleteInsights()}

        <div
          id="trainingSyncStatus"
          class="training-sync training-sync--${syncStatus.kind}"
        >
          ${escapeHtml(syncStatus.label)}
        </div>

        ${focusMode ? '' : renderV3BlockHistory()}

        ${focusMode ? '' : renderV3OverviewLauncher()}

        ${trainingBody}

        ${showSessionStory
          ? renderSessionStory()
          : ''}

        ${!showIpfMatch && !showBlockDifficulty && !showV3Overview ? renderTrainingQuickDock(displayDay, progress, Boolean(adaptationFor(week, day))) : ''}
        ${renderRestTimerDock()}
        ${renderRestTimerEditor()}

      </main>
    `

    // Only scroll the chapter and mission strips, never the active set.
    for (const tab of root.querySelectorAll('.week-tab--active,.day-tab-v2--active')) {
      const strip = tab.parentElement
      const { left, right } = tab.getBoundingClientRect()
      const bounds = strip.getBoundingClientRect()
      if (right > bounds.right || left < bounds.left) strip.scrollLeft += left - bounds.left
    }
    publishWatch?.()
    updateDisplayedTimer()
    restoreSetViewport()

  }

  root.onclick = async (
    event
  ) => {
    const healthAction =
      event.target.closest(
        '[data-rpg-health-sync-v47], [data-rpg-mobility-set-v47], [data-rpg-mobility-validate-v47]'
      )

    if (healthAction) {
      const handled =
        await handleRpgHealthAction({
          element: healthAction,
          athleteSlug:
            cloudAthleteSlug,
          state: healthState,
          canEdit,
        })

      if (handled) {
        athleteSteps = {
          steps:
            Number(
              healthState.steps || 0
            ),
          mobilityCompleted:
            Boolean(
              healthState.mobilityCompleted
            ),
          syncedAt:
            healthState.syncedAt || null,
          loading: false,
        }
        render()
        return
      }
    }

    const action =
      event.target.closest(
        '[data-action]'
      )

    if (!action) {
      return
    }

    const actionName =
      action.dataset.action

    if (actionName === 'day-adaptation-toggle' || actionName === 'day-adaptation-item') {
      handleDayAdaptation(action, actionName)
      return
    }

    if (actionName === 'training-focus-toggle') {
      focusMode = !focusMode
      localStorage.setItem(TRAINING_FOCUS_KEY, focusMode ? '1' : '0')
      showBlockDifficulty = false
      showV3Overview = false
      showIpfMatch = false
      render()
      root.querySelector('.training-ux-mode-switch')?.scrollIntoView({
        block: 'start', behavior: 'auto',
      })
      return
    }

    if (actionName === 'training-next-set') {
      scrollToNextSet()
      return
    }

    if (
      actionName ===
        'rest-timer-card'
    ) {
      return
    }

    if (
      actionName ===
        'rest-timer-open'
    ) {
      if (!canEdit) {
        return
      }

      restTimerEditorKey =
        String(
          action.dataset.restKey ||
          ''
        )

      render()
      return
    }

    if (
      actionName ===
        'rest-timer-close'
    ) {
      restTimerEditorKey = ''
      render()
      return
    }

    if (
      actionName ===
        'rest-timer-preset'
    ) {
      if (!canEdit) {
        return
      }

      const key =
        String(
          action.dataset.restKey ||
          restTimerEditorKey ||
          ''
        )

      const exercise =
        findExerciseByRestKey(
          key
        )

      if (!exercise) {
        return
      }

      saveRestPreference(
        cloudAthleteSlug,
        exercise,
        Number(
          action.dataset.restSeconds
        ) || 0
      )

      restTimerEditorKey = ''
      render()
      return
    }

    if (
      actionName ===
        'rest-timer-adjust'
    ) {
      if (!activeRestTimer) {
        return
      }

      activeRestTimer =
        await adjustRestTimer(
          activeRestTimer,
          Number(
            action.dataset.restDelta
          ) || 0
        )

      scheduleRestTimerTicker()
      render()
      return
    }

    if (
      actionName ===
        'rest-timer-skip'
    ) {
      if (activeRestTimer) {
        activeRestTimer =
          await stopRestTimer(
            activeRestTimer
          )
      }

      if (restTimerInterval) {
        clearInterval(
          restTimerInterval
        )

        restTimerInterval = null
      }

      render()
      return
    }

    if (
      actionName ===
        'athlete-insight-tab'
    ) {
      const next =
        action.dataset.insight

      if (
        next === 'prs' ||
        next === 'stats' ||
        next === 'wellness'
      ) {
        activeAthleteInsight = next
        localStorage.setItem(
          ATHLETE_INSIGHT_KEY,
          next
        )

        render()

        if (next === 'stats') {
          void hydratePrStats(true, true)
        }
      }

      return
    }

    if (
      actionName ===
        'reload-pr-stats'
    ) {
      prStatsLoaded = false
      void hydratePrStats(
        true,
        true
      )
      return
    }

    if (
      actionName ===
        'select-sbd-reps'
    ) {
      const nextReps =
        Math.max(
          1,
          Math.min(
            9,
            Number(
              action.dataset.reps
            ) || 1
          )
        )

      selectedSbdReps =
        nextReps

      localStorage.setItem(
        SBD_REP_SELECTION_KEY,
        String(nextReps)
      )

      render()
      return
    }

    if (actionName === 'edit-sbd-prs') {
      if (!baseCanEdit) {
        return
      }

      editingSbdPrs = true
      sbdPrError = ''
      render()
      return
    }

    if (actionName === 'cancel-sbd-pr-edit') {
      editingSbdPrs = false
      sbdPrError = ''
      render()
      return
    }

    if (actionName === 'save-sbd-prs') {
      if (!baseCanEdit || sbdPrSaving) {
        return
      }

      const inputs = [
        ...root.querySelectorAll('[data-sbd-manual-input]'),
      ]

      const changes = inputs
        .map(input => ({
          lift: input.dataset.lift,
          raw: String(input.value || '').trim(),
        }))
        .filter(item => item.raw)
        .map(item => ({
          ...item,
          loadKg: Number(item.raw.replace(',', '.')),
        }))
        .filter(item => {
          const previous = Number(
            sbdPrs[item.lift]?.[selectedSbdReps]?.load_kg
          )
          return !Number.isFinite(previous) || previous !== item.loadKg
        })

      if (!changes.length) {
        sbdPrError = 'Aucune modification à enregistrer.'
        render()
        return
      }

      if (changes.some(item => (
        !Number.isFinite(item.loadKg) ||
        item.loadKg <= 0 ||
        item.loadKg > 1000
      ))) {
        sbdPrError = 'Chaque charge doit être comprise entre 0 et 1000 kg.'
        render()
        return
      }

      sbdPrSaving = true
      sbdPrError = ''
      render()

      try {
        await Promise.all(
          changes.map(item => setManualSbdRepPr({
            athleteSlug: cloudAthleteSlug,
            lift: item.lift,
            reps: selectedSbdReps,
            loadKg: item.loadKg,
          }))
        )

        sbdPrs = await loadAthleteSbdRepPrs(cloudAthleteSlug)

        if (prStatsLoaded) {
          await hydratePrStats(
            false,
            true
          )
        }

        editingSbdPrs = false
        prFlash = null
      } catch (error) {
        sbdPrError = error?.message || 'Impossible d’enregistrer ces PR.'
      } finally {
        sbdPrSaving = false
        render()
      }
      return
    }

    // READ ONLY CLICK GUARD
    if (
      !canEdit &&
      (
        actionName === 'reset' ||
        actionName === 'session-timer-reset' ||
        actionName === 'session-gauge' ||
        actionName === 'toggle' ||
        actionName === 'skip-set' ||
        actionName === 'training-quick-rpe' ||
        actionName === 'training-use-load'
      )
    ) {
      return
    }

    if (
      actionName === 'back'
    ) {
      cloudLoadToken += 1
      root.onclick = null
      root.onchange = null
      root.oninput = null

      if (
        sessionTimerInterval
      ) {
        clearInterval(
          sessionTimerInterval
        )
      }

      if (
        sessionNoteFlushTimer
      ) {
        clearTimeout(
          sessionNoteFlushTimer
        )
      }

      if (
        prFlashTimer
      ) {
        clearTimeout(
          prFlashTimer
        )
      }

      if (
        restTimerInterval
      ) {
        clearInterval(
          restTimerInterval
        )

        restTimerInterval = null
      }

      document.removeEventListener(
        'visibilitychange',
        handleRestTimerVisibility
      )

      onBack()
      return
    }

    if (
      actionName ===
        'session-timer-reset'
    ) {
      const confirmed =
        window.confirm(
          'Réinitialiser uniquement le chrono de cette séance ? Les séries, RPE, notes et métriques resteront inchangés.'
        )

      if (confirmed) {
        resetCurrentSessionTimer()
      }

      return
    }

    if (actionName === 'session-gauge') {
      const gauge = action.closest('.training-session-gauge')
      if (!gauge) return

      const { field, weekIndex: week, dayIndex: day } = gauge.dataset
      if (!Object.hasOwn(SESSION_GAUGES, field)) return

      const { steps, minimum } = SESSION_GAUGES[field]
      const score = Number(action.dataset.value)
      const weekIndex = Number(week)
      const dayIndex = Number(day)

      if (
        !Number.isInteger(score) || score < minimum || score > steps ||
        !block.weeks[weekIndex]?.days[dayIndex]
      ) return

      const current = getSessionState(weekIndex, dayIndex)
      if (current[field] === score) return

      const next = setSessionState(weekIndex, dayIndex, { ...current, [field]: score })
      persist()
      for (const button of gauge.querySelectorAll('button[data-action="session-gauge"]')) {
        button.setAttribute('aria-pressed', String(button === action))
      }
      for (const button of gauge.querySelectorAll('.training-session-gauge__option')) {
        button.dataset.filled = String(Number(button.dataset.value) <= score)
      }
      const gaugeValue = gauge.querySelector('.training-session-gauge__value')
      gaugeValue.dataset.recorded = 'true'
      gaugeValue.textContent = sessionGaugeLabel(field, score)
      queueSessionState(weekIndex, dayIndex, next)
      return
    }

    if (
      actionName ===
        'session-story-open'
    ) {
      const context =
        currentSessionContext()

      if (!context) {
        return
      }

      const progress =
        countDayProgress(
          state,
          context.day
        )

      if (
        progress.total > 0 &&
        progress.completed ===
          progress.total
      ) {
        showSessionStory = true
        render()
      }

      return
    }

    if (
      actionName ===
        'session-story-close'
    ) {
      showSessionStory = false
      render()
      return
    }

    if (
      actionName ===
        'reset'
    ) {
      const confirmed =
        window.confirm(
          'Réinitialiser uniquement cette séance ?'
        )

      if (confirmed) {
        resetCurrentDay()
      }

      return
    }

    if (
      actionName ===
        'v3-overview-open'
    ) {
      showV3Overview = true
      showBlockDifficulty = false
      showIpfMatch = false
      render()

      void loadV3OverviewPayload({
        rerender: true,
        force: false,
      })

      return
    }

    if (
      actionName ===
        'v3-overview-close'
    ) {
      showV3Overview = false
      render()
      return
    }

    if (
      actionName ===
        'block-difficulty-open'
    ) {
      showBlockDifficulty = true
      showV3Overview = false
      showIpfMatch = false
      render()
      return
    }

    if (
      actionName ===
        'block-difficulty-close'
    ) {
      showBlockDifficulty = false
      render()
      return
    }

    if (
      actionName ===
        'ipf-match-open'
    ) {
      if (
        !hasIpfMatchData(
          ipfMatchState
        )
      ) {
        ipfMatchState =
          seedIpfMatchFromPrs(
            ipfMatchState,
            sbdPrs
          )
        persistIpfMatch()
      }

      showIpfMatch = true
      showV3Overview = false
      showBlockDifficulty = false
      render()
      return
    }

    if (
      actionName ===
        'ipf-match-close'
    ) {
      showIpfMatch = false
      render()
      return
    }

    if (
      actionName ===
        'ipf-match-seed'
    ) {
      if (!canEdit) return

      ipfMatchState =
        seedIpfMatchFromPrs(
          ipfMatchState,
          sbdPrs
        )
      persistIpfMatch()
      render()
      return
    }

    if (
      actionName ===
        'ipf-match-apply'
    ) {
      if (!canEdit) return

      ipfMatchState =
        applyIpfRecommendation(
          ipfMatchState,
          action.dataset.ipfLift,
          Number(
            action.dataset.ipfAttempt
          )
        )
      persistIpfMatch()
      render()
      return
    }

    if (
      actionName ===
        'ipf-match-reset'
    ) {
      if (!canEdit) return

      const confirmed =
        window.confirm(
          'Effacer toutes les barres et tous les résultats de ce match IPF ?'
        )

      if (confirmed) {
        ipfMatchState =
          createIpfMatchState({
            bodyWeight:
              ipfMatchState.bodyWeight ||
              initialIpfBodyWeight,
            sex:
              ipfMatchState.sex,
          })
        persistIpfMatch()
        render()
      }

      return
    }

    if (
      actionName ===
        'v3-overview-retry'
    ) {
      void loadV3OverviewPayload({
        rerender: true,
        force: true,
      })
      return
    }

    if (
      actionName ===
        'v3-history-block'
    ) {
      void selectV3ProgramBlock(
        action.dataset.v3BlockKey
      )
      return
    }

    if (
      actionName ===
        'block'
    ) {
      selectBlock(
        action.dataset.blockId
      )
      return
    }

    if (
      actionName ===
        'week'
    ) {
      const week =
        findWeek(
          block,
          action.dataset.weekId
        )

      if (!week) {
        return
      }

      state.selectedWeekId =
        week.id

      state.selectedDayId =
        week.days[0]?.id ??
        null

      persist()
      render()
      return
    }

    if (
      actionName ===
        'day'
    ) {
      const { week } =
        normalizeSelection()

      const day =
        findDay(
          week,
          action.dataset.dayId
        )

      if (!day) {
        return
      }

      state.selectedDayId =
        day.id

      persist()
      render()
      return
    }

    if (
      actionName ===
        'block-report'
    ) {
      showBlockReport =
        !showBlockReport

      render()
      return
    }

    if (
      actionName ===
        'block-report-pdf'
    ) {
      exportBlockReportPdf({
        athleteName:
          program.athlete?.name ||
          cloudAthleteSlug ||
          'Athlète',

        blockLabel:
          block.label ||
          'Bloc',

        report:
          buildBlockReport(),
      })

      return
    }

    const setId =
      action.dataset.setId

    if (!setId) {
      return
    }

    const found =
      findSourceSet(
        block,
        setId
      )

    if (!found) {
      return
    }

    const {
      exercise,
      sourceSet,
    } =
      found

    const set =
      getSetState(
        state,
        sourceSet
      )

    if (actionName === 'training-use-load') {
      if (!canEdit || set.status === 'done' || set.status === 'failed' || String(set.load || '').trim()) return
      // Recalculer depuis la programmation, les PR et les HP actuels, jamais depuis le DOM.
      const planned = recoveryLoadForAthlete(exercise, sourceSet, sbdPrs, recoveryState)
      if (!planned) return
      const plannedKg = planned.loadKg
      saveLoadWithoutRender(sourceSet, formatPlannedLoad(plannedKg), true)
      const row = [...root.querySelectorAll('.training-set[data-set-id]')]
        .find(node => node.dataset.setId === sourceSet.id)
      const input = row?.querySelector('[data-action="load"]')
      if (input) input.value = formatPlannedLoad(plannedKg)
      row?.querySelector('[data-action="training-use-load"]')?.remove()
      setSyncStatus('local', 'Charge enregistrée localement')
      return
    }

    if (actionName === 'training-quick-rpe') {
      if (!canEdit || !isSbdExercise(exercise)) return
      const picked = Number(action.dataset.rpe)
      if (!QUICK_RPE_VALUES.includes(picked)) return
      rememberSetViewport(sourceSet.id)
      completeFoundSet(found, { rpe: String(picked) })
      return
    }

    if (!isSbdExercise(exercise) && (actionName === 'toggle' || actionName === 'skip-set')) {
      if (!canEdit) return
      event.preventDefault()
      rememberSetViewport(sourceSet.id)
      const next = accessorySetAction(set.status, actionName)
      if (next === 'done') {
        completeFoundSet(found, { rpe: '' })
      } else if (next) {
        updateSet(sourceSet, { rpe: '', status: next })
      }
      return
    }

    if (actionName === 'toggle' && isSbdExercise(exercise)) {
      rememberSetViewport(sourceSet.id)
      // Mobile Safari can drop a select's change event if the training
      // view is refreshed while the native RPE picker is open. Keep an
      // explicit validation button as a reliable fallback.
      if (set.status === 'done') {
        updateSet(sourceSet, {
          rpe: '',
          status: 'pending',
        })
        return
      }

      const rpeControl = [...root.querySelectorAll('[data-action="rpe"]')]
        .find(control => control.dataset.setId === sourceSet.id)
      const selectedRpe = String(rpeControl?.value || set.rpe || '').trim()

      if (!selectedRpe || selectedRpe === 'failed') {
        setSyncStatus(
          'local',
          'Choisis un RPE avant de valider cette série.'
        )
        rpeControl?.focus()
        return
      }

      completeFoundSet(found, { rpe: selectedRpe })
      return
    }
  }

  root.oninput = (
    event
  ) => {

    // READ ONLY INPUT GUARD
    if (!canEdit) {
      return
    }
    const input =
      event.target

    const actionName =
      input.dataset.action

    if (
      actionName ===
        'session-note' ||
      actionName ===
        'session-metric'
    ) {
      const weekIndex =
        Number.parseInt(
          input.dataset.weekIndex,
          10
        )

      const dayIndex =
        Number.parseInt(
          input.dataset.dayIndex,
          10
        )

      if (
        !Number.isFinite(
          weekIndex
        ) ||
        !Number.isFinite(
          dayIndex
        )
      ) {
        return
      }

      const current =
        getSessionState(
          weekIndex,
          dayIndex
        )

      const next = {
        ...current,
      }

      if (
        actionName ===
          'session-note'
      ) {
        next.note =
          input.value
      } else {
        const field =
          input.dataset.field

        if (!field) {
          return
        }

        next[field] =
          input.value === ''
            ? null
            : Number(
                String(
                  input.value
                )
                  .replace(
                    ',',
                    '.'
                  )
              )
      }

      setSessionState(
        weekIndex,
        dayIndex,
        next
      )

      persist()

      scheduleSessionFlush(
        weekIndex,
        dayIndex
      )

      return
    }

    const setId =
      input.dataset.setId

    if (
      !actionName ||
      !setId
    ) {
      return
    }

    const found =
      findSourceSet(
        block,
        setId
      )

    if (!found) {
      return
    }

    /*
     * CHARGE :
     * - sauvegarde locale à chaque frappe ;
     * - mise en outbox immédiate, même avant le blur ;
     * - l'envoi réseau reste déclenché au change/blur.
     *
     * Résultat : même si l'app est fermée juste après
     * la saisie ou si Internet coupe, la modification
     * attend bien dans ga-v2-workout-outbox-v1.
     */
    if (
      actionName ===
        'load'
    ) {
      saveLoadWithoutRender(
        found.sourceSet,
        input.value,
        false
      )

      queueWorkoutSet(
        payloadForFound(
          found
        )
      )

      setSyncStatus(
        navigator.onLine === false
          ? 'offline'
          : 'local',

        navigator.onLine === false
          ? 'Hors ligne · sauvegardé localement'
          : 'Modification locale…'
      )

      return
    }

    /*
     * Mobile Safari / Capacitor: remember the selected RPE without
     * re-rendering or awarding XP. If the native picker loses its
     * change event, the explicit button can still validate it.
     */
    if (actionName === 'rpe') {
      const found = findSourceSet(block, setId)
      if (found && isSbdExercise(found.exercise)) {
        const current = getSetState(state, found.sourceSet)
        if (current.status !== 'done') {
          state.sets[found.sourceSet.id] = {
            ...current,
            rpe: input.value === 'failed' ? '' : input.value,
          }
          persist()
        }
      }
      return
    }

  }

  root.onchange = (
    event
  ) => {

    // READ ONLY CHANGE GUARD
    if (!canEdit) {
      return
    }
    const input =
      event.target

    if (
      input.matches?.(
        '[data-recovery-toggle-v1]'
      )
    ) {
      void handleRecoveryToggle({
        input,
        athleteSlug:
          cloudAthleteSlug,
        state:
          recoveryState,
        canEdit,
        isOwnAthlete:
          Boolean(
            options.isOwnAthlete
          ),
      }).then(
        handled => {
          if (handled) {
            render()
          }
        }
      )

      return
    }

    if (
      input.matches?.(
        '[data-recovery-input-v1]'
      )
    ) {
      void handleRecoveryInput({
        input,
        athleteSlug:
          cloudAthleteSlug,
        state:
          recoveryState,
        bodyWeight:
          options.bodyWeight ||
          program.athlete?.bodyWeight,
        steps:
          athleteSteps.steps,
        canEdit,
        isOwnAthlete:
          Boolean(
            options.isOwnAthlete
          ),
      }).then(
        handled => {
          if (handled) {
            render()
          }
        }
      )

      return
    }

    const actionName =
      input.dataset.action

    if (
      actionName ===
        'ipf-match-field'
    ) {
      const field =
        input.dataset.ipfField

      ipfMatchState =
        updateIpfMatchField(
          ipfMatchState,
          {
            field,
            lift:
              input.dataset.ipfLift,
            attemptIndex:
              Number(
                input.dataset.ipfAttempt
              ),
            value:
              field ===
                'targetEnabled'
                ? input.checked
                : input.value,
          }
        )

      persistIpfMatch()
      render()
      return
    }

    if (
      actionName ===
        'session-note' ||
      actionName ===
        'session-metric'
    ) {
      const weekIndex =
        Number.parseInt(
          input.dataset.weekIndex,
          10
        )

      const dayIndex =
        Number.parseInt(
          input.dataset.dayIndex,
          10
        )

      if (
        Number.isFinite(
          weekIndex
        ) &&
        Number.isFinite(
          dayIndex
        )
      ) {
        if (
          actionName ===
            'session-metric' &&
          input.dataset.field ===
            'bodyWeightKg'
        ) {
          const current =
            getSessionState(
              weekIndex,
              dayIndex
            )

          setSessionState(
            weekIndex,
            dayIndex,
            {
              ...current,
              bodyWeightKg:
                normalizeBodyWeightKg(
                  current.bodyWeightKg
                ),
            }
          )

          persist()
        }

        queueSessionState(
          weekIndex,
          dayIndex
        )

        if (
          actionName ===
            'session-metric' &&
          input.dataset.field ===
            'bodyWeightKg'
        ) {
          render()
        }
      }

      return
    }

    const setId =
      input.dataset.setId

    if (
      !actionName ||
      !setId
    ) {
      return
    }

    const found =
      findSourceSet(
        block,
        setId
      )

    if (!found) {
      return
    }

    const {
      exercise,
      sourceSet,
    } =
      found

    if (
      actionName ===
        'load'
    ) {
      saveLoadWithoutRender(
        sourceSet,
        input.value,
        true
      )
      return
    }

    if (
      actionName ===
        'rpe'
    ) {
      rememberSetViewport(sourceSet.id)
      if (
        !isSbdExercise(
          exercise
        )
      ) {
        return
      }

      if (
        input.value ===
          'failed'
      ) {
        updateSet(
          sourceSet,
          {
            rpe: '',
            status:
              'failed',
          }
        )
        return
      }

      if (
        input.value === ''
      ) {
        updateSet(
          sourceSet,
          {
            rpe: '',
            status:
              'pending',
          }
        )
        return
      }

      completeFoundSet(
        found,
        {
          rpe:
            input.value,
        }
      )
    }
  }

  window.addEventListener(
    'online',
    () => {
      void flushWorkoutOutbox(setSyncStatus).then(result => {
        if (result?.ok && activeAthleteInsight === 'stats') void hydratePrStats(true, true)
      }).catch(error => console.warn('STATS RECONNECT ERROR', error))

      void flushXpOutbox()
        .then((result) => {
          if (
            result?.flushed > 0
          ) {
            console.log(
              'XP OUTBOX FLUSHED',
              result
            )
          }
        })
        .catch((error) => {
          console.error(
            'XP OUTBOX FLUSH ERROR',
            error
          )
        })

      void hydrateFromCloud()
      void hydrateSessionsFromCloud()
      void hydrateRecovery()
      void flushTrainingSessionOutbox(
        setSyncStatus
      )

      void flushSbdPrOutbox()
        .then(
          (result) => {
            if (
              result?.flushed > 0
            ) {
              void hydrateSbdPrs()
              void hydrateAthleteSteps()

              if (
                prStatsLoaded ||
                activeAthleteInsight === 'stats'
              ) {
                void hydratePrStats(
                  true,
                  true
                )
              }
            }
          }
        )
    },
    {
      once: false,
    }
  )

  window.addEventListener(
    'offline',
    () => {
      setSyncStatus(
        'offline',
        'Hors ligne · sauvegardé localement'
      )
    },
    {
      once: false,
    }
  )

  const handleRestTimerVisibility =
    () => {
      if (
        document.visibilityState !==
          'visible'
      ) {
        return
      }

      void syncRestTimerFromNative(
        cloudAthleteSlug
      ).then(
        timer => {
          activeRestTimer =
            timer

          scheduleRestTimerTicker()
          render()
        }
      )
    }

  document.addEventListener(
    'visibilitychange',
    handleRestTimerVisibility
  )

  const workoutClick = root.onclick
  if (RPG_ENABLED) onFonteConflict(payload => {
    if (root.onclick===workoutClick && payload.athlete_slug===cloudAthleteSlug && payload.program_key===programKey()) {
      void hydrateFromCloud()
    }
  })
  publishWatch=connectWatch({
    root,
    enabled:!!options.watchOwner && canEdit,
    active:()=>root.onclick===workoutClick && !!root.querySelector('.training-page'),
    snapshot:watchContext,
    commit:receiveWatchSet,
    notice:message=>setSyncStatus('error',message),
  })

  sessionTimerInterval =
    setInterval(
      updateDisplayedTimer,
      1000
    )

  render()
  scheduleRestTimerTicker()

  void syncRestTimerFromNative(
    cloudAthleteSlug
  ).then(
    timer => {
      activeRestTimer =
        timer

      scheduleRestTimerTicker()
      render()
    }
  )

  void hydrateProgramBlocksV3()

  void hydrateFromCloud()
  void hydrateSessionsFromCloud()
  void hydrateSbdPrs()
  void hydrateAthleteSteps()
  void hydrateAthleteGlMultiplier()

  if (
    activeAthleteInsight === 'stats'
  ) {
    void hydratePrStats()
  }

  void flushSbdPrOutbox().then(result => {
    if (result?.flushed > 0) {
      void hydrateSbdPrs()
      if (activeAthleteInsight === 'stats') void hydratePrStats(true, true)
    }
  })
}
