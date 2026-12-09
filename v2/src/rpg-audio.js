const AUDIO_KEY = 'ga_rpg_audio_settings_v2'

const DEFAULTS = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 1,
  sfxVolume: 1,
}

const TRACKS = {
  menu: [
    'main-menu.mp3',
  ],

  battle_normal: [
    'combat-normal.mp3',
  ],

  battle_epic: [
    'mobs-epiques.mp3',
  ],

  battle_stage_67: [
    'palier-67.mp3',
  ],

  battle_boss_1_9: [
    'boss-1-9.mp3',
  ],

  battle_boss_10_19: [
    'boss-10-19.mp3',
  ],

  battle_boss_20_29: [
    'boss-20-29.mp3',
  ],

  battle_boss_30_39: [
    'boss-30-39.mp3',
  ],

  battle_boss_40_49: [
    'boss-40-49.mp3',
  ],

  battle_boss_50_59: [
    'boss-50-59.mp3',
  ],

  battle_boss_60_69: [
    'boss-60-69.mp3',
  ],

  battle_boss_70_79: [
    'boss-70-79.mp3',
    'boss-60-69.mp3',
  ],

  battle_boss_80_89: [
    'boss-80-89.mp3',
    'boss-100.mp3',
  ],

  battle_boss_90_99: [
    'boss-90-99.mp3',
    'boss-100.mp3',
  ],

  battle_boss_100: [
    'boss-100.mp3',
  ],

  damage_trial: [
    'test-degats.mp3',
  ],

  raid: [
    'raid.mp3',
    'sweatiershop-boss-theme.mp3',
  ],

  case_opening: [
    'casino.mp3',
  ],

  jackpot: [
    'jackpot.mp3',
  ],

  theme_noah: [
    'theme-noah.mp3',
  ],

  theme_hanzalone: [
    'theme-hanzalone.mp3',
  ],

  theme_kali: [
    'theme-kali.mp3',
  ],

  theme_greg: [
    'theme-greg.mp3',
  ],

  theme_jo: [
    'theme-jo.mp3',
  ],

  theme_rich: [
    'theme-rich.mp3',
  ],

  theme_val: [
    'theme-val.mp3',
  ],
}

const settings =
  loadSettings()

let music = null
let currentKey = ''
let currentIndex = 0
let currentMode = 'menu'

const CRITICAL_SFX_FILE = 'critical-ragnarok.mp3'
const CRITICAL_SFX_POOL_SIZE = 4
let criticalPool = []
let criticalPoolIndex = 0
let criticalUnavailable = false
let criticalFallbackContext = null
let criticalRestoreTimer = null

function clamp(value) {
  const number =
    Number(value)

  if (!Number.isFinite(number)) {
    return 1
  }

  return Math.max(
    0,
    Math.min(
      1,
      number
    )
  )
}

function loadSettings() {
  try {
    const saved =
      JSON.parse(
        localStorage.getItem(
          AUDIO_KEY
        ) || '{}'
      )

    return {
      musicEnabled:
        saved.musicEnabled !==
        false,

      sfxEnabled:
        saved.sfxEnabled !==
        false,

      musicVolume:
        clamp(
          saved.musicVolume ??
          1
        ),

      sfxVolume:
        clamp(
          saved.sfxVolume ??
          1
        ),
    }
  } catch {
    return {
      ...DEFAULTS,
    }
  }
}

function audioUrl(file) {
  return new URL(
    file,
    document.baseURI
  ).href
}

function ensureMusic() {
  if (music) {
    return music
  }

  music =
    new Audio()

  music.id =
    'gaRpgMusicV2'

  music.preload =
    'auto'

  music.loop =
    true

  music.volume =
    0.42 *
    settings.musicVolume

  music.addEventListener(
    'error',
    () => {
      const alternatives =
        TRACKS[currentKey] ||
        []

      if (
        currentIndex + 1 <
        alternatives.length
      ) {
        currentIndex++

        music.src =
          audioUrl(
            alternatives[
              currentIndex
            ]
          )

        music.load()

        if (
          settings.musicEnabled
        ) {
          music.play()
            .catch(() => {})
        }
      }
    }
  )

  return music
}

function setTrack(
  key,
  {
    loop = true,
    restart = true,
    mode = 'menu',
    volume = 0.42,
  } = {}
) {
  const tracks =
    TRACKS[key]

  if (
    !tracks ||
    !tracks.length
  ) {
    return false
  }

  const player =
    ensureMusic()

  const same =
    currentKey === key

  currentKey = key
  currentMode = mode

  if (!same) {
    currentIndex = 0

    player.src =
      audioUrl(
        tracks[0]
      )

    player.load()
  }

  if (
    same &&
    restart
  ) {
    try {
      player.currentTime = 0
    } catch {}
  }

  player.loop =
    loop

  player.volume =
    clamp(volume) *
    settings.musicVolume

  return true
}

async function playTrack(
  key,
  options = {}
) {
  if (
    !settings.musicEnabled ||
    settings.musicVolume <= 0
  ) {
    return false
  }

  if (
    !setTrack(
      key,
      options
    )
  ) {
    return false
  }

  try {
    await ensureMusic().play()
    return true
  } catch {
    return false
  }
}

export function rpgMusicAllowed() {
  return (
    settings.musicEnabled &&
    settings.musicVolume > 0
  )
}

export function rpgSfxAllowed() {
  return (
    settings.sfxEnabled &&
    settings.sfxVolume > 0
  )
}

export function rpgSfxVolume(
  base = 1
) {
  return (
    clamp(base) *
    settings.sfxVolume
  )
}

function musicBaseVolume() {
  return currentMode === 'battle'
    ? 0.55
    : currentMode === 'event'
      ? 0.65
      : 0.42
}

function duckMusicForImpact(
  duration = 155
) {
  if (
    !music ||
    music.paused ||
    !settings.musicEnabled
  ) {
    return
  }

  const normal =
    musicBaseVolume() *
    settings.musicVolume

  music.volume =
    Math.max(
      0,
      normal * 0.34
    )

  if (criticalRestoreTimer) {
    clearTimeout(
      criticalRestoreTimer
    )
  }

  criticalRestoreTimer =
    setTimeout(
      () => {
        if (music) {
          music.volume =
            musicBaseVolume() *
            settings.musicVolume
        }
      },
      duration
    )
}

function ensureCriticalPool() {
  if (
    criticalUnavailable ||
    criticalPool.length
  ) {
    return criticalPool
  }

  for (
    let index = 0;
    index < CRITICAL_SFX_POOL_SIZE;
    index++
  ) {
    const audio =
      new Audio(
        audioUrl(
          CRITICAL_SFX_FILE
        )
      )

    audio.preload = 'auto'
    audio.setAttribute(
      'playsinline',
      ''
    )
    audio.setAttribute(
      'webkit-playsinline',
      ''
    )

    audio.addEventListener(
      'error',
      () => {
        criticalUnavailable =
          true
      },
      { once: true }
    )

    criticalPool.push(audio)
  }

  return criticalPool
}

function criticalFallback() {
  if (!rpgSfxAllowed()) {
    return
  }

  try {
    const AudioContextClass =
      window.AudioContext ||
      window.webkitAudioContext

    if (!AudioContextClass) {
      return
    }

    criticalFallbackContext ||=
      new AudioContextClass()

    const context =
      criticalFallbackContext

    if (
      context.state ===
      'suspended'
    ) {
      void context.resume()
    }

    const now =
      context.currentTime

    const master =
      context.createGain()

    const amount =
      Math.max(
        0.001,
        rpgSfxVolume(0.23)
      )

    master.gain
      .setValueAtTime(
        amount,
        now
      )

    master.gain
      .exponentialRampToValueAtTime(
        0.001,
        now + 0.16
      )

    master.connect(
      context.destination
    )

    const high =
      context.createOscillator()

    high.type = 'square'
    high.frequency
      .setValueAtTime(
        1180,
        now
      )
    high.frequency
      .exponentialRampToValueAtTime(
        410,
        now + 0.11
      )
    high.connect(master)
    high.start(now)
    high.stop(now + 0.13)

    const low =
      context.createOscillator()

    low.type = 'sawtooth'
    low.frequency
      .setValueAtTime(
        310,
        now
      )
    low.frequency
      .exponentialRampToValueAtTime(
        105,
        now + 0.14
      )
    low.connect(master)
    low.start(now)
    low.stop(now + 0.15)

    const buffer =
      context.createBuffer(
        1,
        Math.max(
          1,
          Math.floor(
            context.sampleRate *
            0.055
          )
        ),
        context.sampleRate
      )

    const channel =
      buffer.getChannelData(0)

    for (
      let i = 0;
      i < channel.length;
      i++
    ) {
      channel[i] =
        (Math.random() * 2 - 1) *
        (1 - i / channel.length)
    }

    const noise =
      context.createBufferSource()
    const filter =
      context.createBiquadFilter()

    filter.type = 'bandpass'
    filter.frequency.value = 1750
    filter.Q.value = 0.8

    noise.buffer = buffer
    noise.connect(filter)
    filter.connect(master)
    noise.start(now)
  } catch {
    // Le visuel critique reste actif
    // même sans audio disponible.
  }
}

export function preloadRpgCriticalSfx() {
  const pool =
    ensureCriticalPool()

  pool.forEach(
    audio => {
      try {
        audio.load()
      } catch {}
    }
  )
}

export function playRpgCriticalSfx() {
  if (!rpgSfxAllowed()) {
    return false
  }

  duckMusicForImpact()

  if (navigator.vibrate) {
    try {
      navigator.vibrate(
        [18, 14, 38]
      )
    } catch {}
  }

  if (criticalUnavailable) {
    criticalFallback()
    return false
  }

  const pool =
    ensureCriticalPool()

  if (!pool.length) {
    criticalFallback()
    return false
  }

  const audio =
    pool[
      criticalPoolIndex %
      pool.length
    ]

  criticalPoolIndex =
    (
      criticalPoolIndex + 1
    ) % pool.length

  try {
    audio.pause()
    audio.currentTime = 0
    audio.volume =
      Math.max(
        0,
        Math.min(
          1,
          rpgSfxVolume(0.92)
        )
      )

    const attempt =
      audio.play()

    attempt?.catch?.(
      () => {
        criticalUnavailable = true
        criticalFallback()
      }
    )

    return true
  } catch {
    criticalUnavailable = true
    criticalFallback()
    return false
  }
}

export async function playRpgMenuMusic() {
  return playTrack(
    'menu',
    {
      loop: true,
      restart: false,
      mode: 'menu',
      volume: 0.42,
    }
  )
}

function normalizeName(value) {
  return String(
    value || ''
  )
    .normalize('NFD')
    .replace(
      /[\u0300-\u036f]/g,
      ''
    )
    .toLowerCase()
}

export function resolveRpgBattleTrack(
  context = {}
) {
  const name =
    normalizeName(
      context.monsterName ||
      context.bossName
    )

  const difficulty =
    Math.max(
      1,
      Math.trunc(
        Number(
          context.difficulty ||
          context.raidLevel ||
          1
        )
      )
    )

  const cycle =
    (
      (
        difficulty - 1
      ) %
      100
    ) + 1

  if (
    name.includes('noah') ||
    name.includes(
      'nain furtif'
    )
  ) {
    return 'theme_noah'
  }

  if (
    name.includes(
      'hanzalone'
    )
  ) {
    return 'theme_hanzalone'
  }

  if (
    name.includes(
      'kali muscleton'
    ) ||
    name.includes(
      'prisonnier proteine'
    )
  ) {
    return 'theme_kali'
  }

  if (
    name.includes(
      'greg doucette de porc'
    ) ||
    name.includes(
      'crieur hypocalorique'
    )
  ) {
    return 'theme_greg'
  }

  if (
    name.includes(
      'jo lindner'
    ) ||
    name.includes(
      'jo lindnergarten'
    ) ||
    name.includes(
      'jardinier veineux'
    )
  ) {
    return 'theme_jo'
  }

  if (
    name.includes(
      'rich piano'
    ) ||
    name.includes(
      'musicien a huit repas'
    )
  ) {
    return 'theme_rich'
  }

  if (
    name.includes('kazuto') ||
    name.includes(
      'lonely shadow cowboy'
    ) ||
    name.startsWith('val')
  ) {
    return 'theme_val'
  }

  if (
    context.mode ===
    'trial'
  ) {
    return 'damage_trial'
  }

  if (
    context.mode ===
    'raid'
  ) {
    return 'raid'
  }

  if (cycle === 67) {
    return 'battle_stage_67'
  }

  if (context.isBoss) {
    if (cycle === 100) {
      return 'battle_boss_100'
    }

    if (cycle >= 90) {
      return 'battle_boss_90_99'
    }

    if (cycle >= 80) {
      return 'battle_boss_80_89'
    }

    if (cycle >= 70) {
      return 'battle_boss_70_79'
    }

    if (cycle >= 60) {
      return 'battle_boss_60_69'
    }

    if (cycle >= 50) {
      return 'battle_boss_50_59'
    }

    if (cycle >= 40) {
      return 'battle_boss_40_49'
    }

    if (cycle >= 30) {
      return 'battle_boss_30_39'
    }

    if (cycle >= 20) {
      return 'battle_boss_20_29'
    }

    if (cycle >= 10) {
      return 'battle_boss_10_19'
    }

    return 'battle_boss_1_9'
  }

  return context.isEliteSpecial
    ? 'battle_epic'
    : 'battle_normal'
}

export async function playRpgBattleMusic(
  context = {}
) {
  return playTrack(
    resolveRpgBattleTrack(
      context
    ),
    {
      loop: true,
      restart: true,
      mode: 'battle',
      volume: 0.55,
    }
  )
}

export async function playRpgEventMusic(
  key
) {
  return playTrack(
    key,
    {
      loop: false,
      restart: true,
      mode: 'event',
      volume: 0.65,
    }
  )
}

export function pauseRpgMusic() {
  if (!music) {
    return
  }

  try {
    music.pause()
  } catch {}
}

export function stopRpgMusic() {
  if (!music) {
    return
  }

  try {
    music.pause()
    music.currentTime = 0
  } catch {}

  currentKey = ''
  currentIndex = 0
}
