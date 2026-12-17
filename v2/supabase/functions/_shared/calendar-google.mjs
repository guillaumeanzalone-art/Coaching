const BASE = 'https://www.googleapis.com/calendar/v3'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const SCOPES = ['https://www.googleapis.com/auth/calendar.events.owned', 'https://www.googleapis.com/auth/calendar.freebusy', 'https://www.googleapis.com/auth/calendar.calendars.readonly']
const encoder = new TextEncoder()
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const decode = value => Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
export const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)))
export const hashToken = async value => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))))
async function encryptionKey(value) {
  const bytes = decode(value)
  if (bytes.length !== 32) throw new Error('Clé de chiffrement calendrier invalide')
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])
}
export async function seal(value, secret) {
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await encryptionKey(secret), encoder.encode(value))
  return b64url(nonce) + '.' + b64url(new Uint8Array(data))
}
export async function unseal(value, secret) {
  const [nonce, data] = value.split('.')
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(nonce) }, await encryptionKey(secret), decode(data))
  return new TextDecoder().decode(plain)
}
export class GoogleError extends Error {
  constructor(status, code) {
    super(status === 401 || code === 'invalid_grant' ? 'Autorisation Google expirée' : 'Google Agenda temporairement indisponible')
    this.status = status
    this.code = code
  }
}
export function googleClient(config, fetcher = fetch) {
  async function request(url, options) {
    let response
    try { response = await fetcher(url, { ...options, signal: AbortSignal.timeout(15000) }) }
    catch { throw new GoogleError(503, 'network') }
    const body = response.status === 204 ? null : await response.json().catch(() => null)
    if (!response.ok) throw new GoogleError(response.status, typeof body?.error === 'string' ? body.error : undefined)
    return body
  }
  const token = fields => request(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret, ...fields }) })
  const api = (access, path, method = 'GET', body, etag) => request(BASE + path, { method, headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json', ...(etag ? { 'If-Match': etag } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  const eventPath = (calendar, id) => '/calendars/' + encodeURIComponent(calendar) + '/events' + (id ? '/' + encodeURIComponent(id) : '')
  return {
    async authorizationUrl(state, verifier) {
      const params = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: 'code', access_type: 'offline', prompt: 'consent', scope: SCOPES.join(' '), state, code_challenge: await hashToken(verifier), code_challenge_method: 'S256' })
      return 'https://accounts.google.com/o/oauth2/v2/auth?' + params
    },
    exchange: (code, verifier) => token({ code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: config.redirectUri }),
    refresh: refresh_token => token({ refresh_token, grant_type: 'refresh_token' }),
    revoke: token => request('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token }) }),
    primary: access => api(access, '/calendars/primary'),
    async listEvents(access, calendar, start, end, zone) {
      const params = new URLSearchParams({
        timeMin: start, timeMax: end, timeZone: zone,
        singleEvents: 'true', showDeleted: 'false', orderBy: 'startTime',
        maxResults: '250', fields: 'nextPageToken,items(id,summary,start,end,status,transparency,location,extendedProperties/private)'
      })
      const rows = []
      do {
        const page = await api(access, eventPath(calendar) + '?' + params)
        if (!page || !Array.isArray(page.items ?? [])) throw new GoogleError(503, 'events')
        rows.push(...(page.items || []))
        if (!page.nextPageToken) return rows
        params.set('pageToken', page.nextPageToken)
      } while (true)
    },
    async freeBusy(access, calendar, start, end) {
      const response = await api(access, '/freeBusy', 'POST', { timeMin: start, timeMax: end, items: [{ id: calendar }] })
      const result = response?.calendars?.[calendar]
      if (!result || result.errors?.length || !Array.isArray(result.busy)) throw new GoogleError(503, 'freebusy')
      return result.busy
    },
    async getEvent(access, calendar, id) {
      try { return await api(access, eventPath(calendar, id)) }
      catch (error) { if ([404, 410].includes(error.status)) return null; throw error }
    },
    insert: (access, calendar, event) => api(access, eventPath(calendar), 'POST', event),
    move: (access, calendar, id, fields, etag) => api(access, eventPath(calendar, id), 'PATCH', fields, etag),
    async remove(access, calendar, id, etag) {
      try { await api(access, eventPath(calendar, id), 'DELETE', undefined, etag) }
      catch (error) { if (![404, 410].includes(error.status)) throw error }
    }
  }
}
export function googleEvent(booking, athleteName) {
  return {
    id: booking.google_event_id,
    summary: 'GA Coaching — ' + booking.type_title + ' — ' + athleteName,
    description: [athleteName, booking.type_title, new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: booking.timezone }).format(new Date(booking.starts_at)), 'Durée : ' + booking.duration_minutes + ' min', booking.note, 'Référence GA : ' + booking.id].filter(Boolean).join('\n'),
    start: { dateTime: booking.starts_at, timeZone: booking.timezone },
    end: { dateTime: booking.ends_at, timeZone: booking.timezone },
    visibility: 'private',
    extendedProperties: { private: { gaBookingId: booking.id } }
  }
}
