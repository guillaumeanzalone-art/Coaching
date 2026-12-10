import { sign } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

const {
  APP_STORE_CONNECT_KEY_ID: keyId,
  APP_STORE_CONNECT_ISSUER_ID: issuer,
  ASC_KEY_PATH: keyPath,
  GITHUB_ENV: githubEnv,
  GITHUB_STEP_SUMMARY: summaryFile,
  RELEASE_VERSION: version,
  IOS_BUILD_NUMBER: buildNumber,
} = process.env
const appId = '6800421242'
const bundleId = 'com.gacoaching.app'
const privateKey = readFileSync(keyPath)
const editable = new Set(['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'])
const inReview = new Set(['WAITING_FOR_REVIEW', 'IN_REVIEW', 'WAITING_FOR_EXPORT_COMPLIANCE', 'PENDING_APPLE_RELEASE', 'PENDING_DEVELOPER_RELEASE'])

function appleToken() {
  const stringify = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const expiry = Math.floor(Date.now() / 1000) + 600
  const header = stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' })
  const payload = stringify({ iss: issuer, exp: expiry, aud: 'appstoreconnect-v1' })
  const jwt = header + '.' + payload
  const signature = sign('sha256', Buffer.from(jwt), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  })
  return jwt + '.' + signature.toString('base64url')
}

async function apple(path, { query = {}, method = 'GET', data } = {}) {
  const url = new URL('/v1/' + path, 'https://api.appstoreconnect.apple.com')
  for (const [field, value] of Object.entries(query)) url.searchParams.set(field, value)
  const response = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer ' + appleToken(), 'Content-Type': 'application/json' },
    body: data ? JSON.stringify({ data }) : undefined,
    signal: AbortSignal.timeout(30000),
  })
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) {
    const details = result.errors?.map(error => [error.code, error.title, error.detail].filter(Boolean).join(' ')).join('\n')
    throw new Error(method + ' ' + path + ' · HTTP ' + response.status + '\n' + (details || ''))
  }
  return result
}

const stateOf = version => version.attributes.appVersionState ?? version.attributes.appStoreState
const relationship = (type, id) => ({ data: { type, id } })
const compareVersions = (a, b) => a.localeCompare(b, 'en', { numeric: true })

async function listVersions() {
  const { data } = await apple('apps/' + appId + '/appStoreVersions', {
    query: { 'filter[platform]': 'IOS', limit: '50' },
  })
  return data.sort((a, b) => compareVersions(b.attributes.versionString, a.attributes.versionString))
}

async function selectVersion() {
  const { data: app } = await apple('apps/' + appId)
  if (app.attributes.bundleId !== bundleId) throw new Error('Identifiant d’application Apple différent de ' + bundleId)
  const [latest] = await listVersions()
  let selected = '2.7'
  if (latest) {
    const current = latest.attributes.versionString
    const state = stateOf(latest)
    console.log('Version iOS la plus récente dans Apple :', current, state)
    if (compareVersions(current, selected) >= 0) {
      const [major, minor, patch = 0] = current.split('.').map(Number)
      selected = editable.has(state) ? current : [major, minor, patch + 1].join('.')
    }
  }
  console.log('Version choisie pour ce build :', selected)
  appendFileSync(githubEnv, 'RELEASE_VERSION=' + selected + '\n')
}

async function processedBuild() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const { data: [build] } = await apple('builds', {
      query: {
        'filter[app]': appId,
        'filter[preReleaseVersion.version]': version,
        'filter[version]': buildNumber,
      },
    })
    const state = build?.attributes.processingState
    if (state === 'VALID') return build
    if (state === 'FAILED' || state === 'INVALID') throw new Error('Apple a invalidé le build ' + buildNumber + '.')
    console.log('Traitement Apple du build', buildNumber, state ?? 'en attente')
    if (attempt < 29) await wait(30000)
  }
  throw new Error('Build envoyé, traitement Apple toujours en cours après 15 minutes.')
}

async function setReleaseNotes(versionId) {
  const { data: locales } = await apple('appStoreVersions/' + versionId + '/appStoreVersionLocalizations')
  for (const locale of locales) {
    const notes = locale.attributes.locale.startsWith('fr')
      ? 'Amélioration des combats et de la fluidité de Valebrume, nouvelles animations et dangers dans les salles, et adaptation personnalisée de certaines séances d’entraînement.'
      : 'Improved Valebrume combat responsiveness, boss animations and room hazards, plus personalized workout adaptation controls.'
    const existing = locale.attributes.whatsNew?.trim()
    if (existing?.includes(notes)) continue
    await apple('appStoreVersionLocalizations/' + locale.id, {
      method: 'PATCH',
      data: {
        type: 'appStoreVersionLocalizations',
        id: locale.id,
        attributes: { whatsNew: existing ? existing + '\n\n' + notes : notes },
      },
    })
  }
}

async function submitBuild() {
  if (!version || !buildNumber) throw new Error('Version ou numéro de build manquant.')
  const build = await processedBuild()
  console.log('Build traité par Apple :', version, buildNumber, build.attributes.processingState)
  appendFileSync(summaryFile, 'Build iOS ' + version + ' (' + buildNumber + ') reçu et traité par Apple.\n\n')
  const versions = await listVersions()
  let target = versions.find(item => item.attributes.versionString === version)
  const active = versions.find(item => inReview.has(stateOf(item)))
  if (active) {
    throw new Error('La version iOS ' + active.attributes.versionString + ' est déjà engagée dans le circuit Apple (' + stateOf(active) + '). Le nouveau build est disponible dans App Store Connect.')
  }
  if (target && !editable.has(stateOf(target))) {
    throw new Error('La version ' + version + ' ne peut plus être modifiée (' + stateOf(target) + ').')
  }
  if (!target) {
    const { data } = await apple('appStoreVersions', {
      method: 'POST',
      data: {
        type: 'appStoreVersions',
        attributes: { platform: 'IOS', versionString: version, releaseType: 'AFTER_APPROVAL' },
        relationships: { app: relationship('apps', appId) },
      },
    })
    target = data
  }

  await apple('appStoreVersions/' + target.id + '/relationships/build', {
    method: 'PATCH', data: { type: 'builds', id: build.id },
  })
  await setReleaseNotes(target.id)

  if (target.attributes.releaseType === 'MANUAL') {
    await apple('appStoreVersions/' + target.id, {
      method: 'PATCH',
      data: { type: 'appStoreVersions', id: target.id, attributes: { releaseType: 'AFTER_APPROVAL' } },
    })
  }

  let submission
  if (stateOf(target) === 'READY_FOR_REVIEW') {
    const { data: drafts } = await apple('apps/' + appId + '/reviewSubmissions', {
      query: { 'filter[platform]': 'IOS', 'filter[state]': 'READY_FOR_REVIEW' },
    })
    for (const draft of drafts) {
      const { data: items } = await apple('reviewSubmissions/' + draft.id + '/items', {
        query: { include: 'appStoreVersion' },
      })
      if (items.length === 1 && items[0].relationships.appStoreVersion?.data?.id === target.id) {
        submission = draft
        break
      }
    }
    if (!submission) throw new Error('La soumission Apple existante contient d’autres éléments ou est introuvable.')
  } else {
    const response = await apple('reviewSubmissions', {
      method: 'POST',
      data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: relationship('apps', appId) } },
    })
    submission = response.data
    await apple('reviewSubmissionItems', {
      method: 'POST',
      data: {
        type: 'reviewSubmissionItems',
        relationships: {
          reviewSubmission: relationship('reviewSubmissions', submission.id),
          appStoreVersion: relationship('appStoreVersions', target.id),
        },
      },
    })
  }

  const { data } = await apple('reviewSubmissions/' + submission.id, {
    method: 'PATCH',
    data: { type: 'reviewSubmissions', id: submission.id, attributes: { submitted: true } },
  })
  const review = 'Apple a reçu la soumission ' + version + ' (' + buildNumber + ') · ' + data.attributes.state
  console.log(review)
  appendFileSync(summaryFile, review + '\n')
}

if (process.argv[2] === 'select-version') await selectVersion()
else if (process.argv[2] === 'submit') await submitBuild()
else throw new Error('Action App Store inconnue.')
