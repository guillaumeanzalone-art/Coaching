import { parseRecoveryUrl, openRecoverySession, requestPasswordRecovery, finishPasswordRecovery } from './auth-recovery.mjs'
const callback = parseRecoveryUrl(location.href)
// Fragments and token hashes must not remain in copied links or browser history.
history.replaceState(null, '', location.pathname)
const $ = id => document.getElementById(id)
const request = $('request'), reset = $('reset'), message = $('message')
function status(text, error = false) {
  message.textContent = text
  message.dataset.error = String(error)
}
function showRequest(text = '', error = false) {
  request.hidden = false
  reset.hidden = true
  $('heading').textContent = 'Mot de passe oublié'
  status(text, error)
}
function showReset() {
  request.hidden = true
  reset.hidden = false
  $('heading').textContent = 'Nouveau mot de passe'
  $('description').textContent = 'Choisis un nouveau mot de passe pour ton compte GA Coaching.'
  status('')
}
async function initialize() {
  const config = window.COACHING_SUPABASE
  if (!window.supabase?.createClient || !config?.url || !config?.publishableKey) {
    status('Impossible de charger la récupération. Actualise la page ou contacte ton coach.', true)
    $('retry').hidden = false
    return
  }
  // An isolated in-memory session: never overwrite the signed-in browser or app session.
  const { auth } = window.supabase.createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, flowType: 'implicit' }
  })
  let authorized = false
  request.addEventListener('submit', async event => {
    event.preventDefault()
    const button = request.querySelector('button')
    if (button.disabled) return
    button.disabled = true
    status('Envoi de la demande…')
    try {
      const result = await requestPasswordRecovery(auth, $('email').value)
      status(result.message, !result.ok)
      if (result.ok) {
        request.hidden = true
        $('retry').hidden = false
      }
    } finally { button.disabled = false }
  })
  reset.addEventListener('submit', async event => {
    event.preventDefault()
    const button = reset.querySelector('button')
    if (button.disabled || !authorized) return
    button.disabled = true
    status('Enregistrement…')
    try {
      const result = await finishPasswordRecovery(auth, authorized, $('password').value, $('confirm').value)
      status(result.message, !result.ok)
      if (result.ok || result.expired) {
        authorized = false
        reset.reset()
        reset.hidden = true
        // Discard the isolated recovery session; do not revoke other devices.
        void auth.signOut({ scope: 'local' }).catch(() => {})
        if (result.expired) $('retry').hidden = false
        else $('heading').textContent = 'Mot de passe modifié'
      }
    } finally { button.disabled = false }
  })
  if (callback.kind === 'session' || callback.kind === 'otp') {
    authorized = await openRecoverySession(auth, callback)
    if (authorized) showReset()
    else showRequest('Ce lien est invalide ou expiré. Demande un nouveau lien.', true)
  } else if (callback.kind === 'expired') showRequest('Ce lien est invalide ou expiré. Demande un nouveau lien.', true)
  else showRequest()
}
void initialize().catch(() => status('Impossible de charger la récupération. Réessaie.', true))
