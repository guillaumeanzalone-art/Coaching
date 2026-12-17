import { createClient } from 'npm:@supabase/supabase-js@2.112.2'
import { createCalendarService, CalendarError } from './service.mjs'
import { googleClient, hashToken } from '../_shared/calendar-google.mjs'

const env = (key: string) => Deno.env.get(key) || ''
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false }
})
const credentials = {
  clientId: env('CALENDAR_GOOGLE_CLIENT_ID'),
  clientSecret: env('CALENDAR_GOOGLE_CLIENT_SECRET'),
  redirectUri: env('CALENDAR_GOOGLE_REDIRECT_URI') || env('SUPABASE_URL') + '/functions/v1/calendar'
}
const secret = env('CALENDAR_ENCRYPTION_KEY')
const google = credentials.clientId && credentials.clientSecret && secret ? googleClient(credentials) : null
const service = createCalendarService({ db, google, secret })
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type, x-calendar-cron',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Cache-Control': 'no-store'
}
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })
const callbackPage = (ok: boolean) => new Response(
  '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GA Coaching</title><body style="font:18px system-ui;background:#171b20;color:#fff4d8;padding:32px"><h1>GA Coaching</h1><p>' +
  (ok ? 'Google Agenda est connecté. Vous pouvez fermer cette fenêtre et revenir au calendrier.' : 'La connexion Google n’a pas abouti. Revenez dans GA Coaching pour réessayer.') +
  '</p></body></html>', { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" } }
)

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (request.method === 'GET') {
    try {
      const url = new URL(request.url)
      await service.oauthCallback(url.searchParams.get('state'), url.searchParams.get('code'))
      return callbackPage(true)
    } catch { return callbackPage(false) }
  }
  if (request.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405)
  let body
  try {
    body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Données invalides' }, 400)
  } catch { return json({ error: 'Données invalides' }, 400) }
  try {
    if (body.action === 'maintenance') {
      const expected = env('CALENDAR_CRON_SECRET')
      const supplied = request.headers.get('x-calendar-cron') || ''
      if (!expected || await hashToken(expected) !== await hashToken(supplied)) return json({ error: 'Non autorisé' }, 403)
      return json(await service.maintenance())
    }
    const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
    if (!token) return json({ error: 'Connexion requise' }, 401)
    const { data: auth, error } = await db.auth.getUser(token)
    if (error || !auth.user) return json({ error: 'Session expirée' }, 401)
    const { data: actor, error: roleError } = await db.from('app_users').select('user_id,role,display_name,athlete_slug').eq('user_id', auth.user.id).maybeSingle()
    if (roleError || !actor || !['athlete', 'coach'].includes(actor.role)) return json({ error: 'Profil non autorisé' }, 403)
    return json(await service.action(actor, body))
  } catch (error) {
    if (error instanceof CalendarError) return json({ error: error.message }, error.status)
    // Avoid returning raw upstream errors or credentials to clients.
    return json({ error: 'Le calendrier est momentanément indisponible. Réessayez.' }, 503)
  }
})
