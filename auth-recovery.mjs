// Canonical HTTPS callback: opens in the browser from iOS, Android or desktop.
export const RECOVERY_REDIRECT_URL = 'https://guillaumeanzalone-art.github.io/Coaching/'
export const RECOVERY_REQUEST_MESSAGE =
  'Si un compte correspond à cette adresse, tu recevras un lien de réinitialisation. Vérifie aussi tes indésirables.'

export async function requestPasswordRecovery(auth, address) {
  const email = String(address ?? '').trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: 'Renseigne une adresse e-mail valide.' }
  }
  try {
    const { error } = await auth.resetPasswordForEmail(email, { redirectTo: RECOVERY_REDIRECT_URL })
    // Never reveal whether a particular account exists.
    if (!error || error.code === 'user_not_found') return { ok: true, message: RECOVERY_REQUEST_MESSAGE }
    if (error.status === 429 || /rate_limit/.test(error.code || '')) {
      return { ok: false, message: 'Trop de demandes. Patiente quelques minutes avant de réessayer.' }
    }
  } catch {
    // A transport failure is displayed without exposing internal auth data.
  }
  return { ok: false, message: 'Impossible d’envoyer la demande pour le moment. Réessaie dans quelques instants ou contacte ton coach.' }
}

export function parseRecoveryUrl(href) {
  const url = new URL(href)
  const fragment = new URLSearchParams(url.hash.slice(1))
  const query = url.searchParams
  if (fragment.has('error') || query.has('error') || fragment.has('error_code') || query.has('error_code')) {
    return { kind: 'expired' }
  }
  if (query.get('type') === 'recovery' && query.get('token_hash')) {
    return { kind: 'otp', token_hash: query.get('token_hash') }
  }
  if (fragment.get('type') === 'recovery' && fragment.get('access_token') && fragment.get('refresh_token')) {
    return { kind: 'session', access_token: fragment.get('access_token'), refresh_token: fragment.get('refresh_token') }
  }
  if (fragment.get('type') === 'recovery' || query.get('type') === 'recovery' || query.has('code')) {
    return { kind: 'expired' }
  }
  return { kind: 'request' }
}

export async function openRecoverySession(auth, callback) {
  try {
    let result
    if (callback.kind === 'session') {
      result = await auth.setSession({
        access_token: callback.access_token,
        refresh_token: callback.refresh_token,
      })
    } else if (callback.kind === 'otp') {
      result = await auth.verifyOtp({ type: 'recovery', token_hash: callback.token_hash })
    } else return false
    return !result.error && Boolean(result.data?.session?.user?.id)
  } catch {
    return false
  }
}

export function validateRecoveryPassword(password, confirmation) {
  if (typeof password !== 'string' || password.length < 8) return 'Choisis au moins 8 caractères.'
  if (password !== confirmation) return 'Les deux mots de passe doivent être identiques.'
  return ''
}

export async function finishPasswordRecovery(auth, authorized, password, confirmation) {
  if (!authorized) return { ok: false, message: 'Ce lien est invalide ou expiré. Demande un nouveau lien.' }
  const validation = validateRecoveryPassword(password, confirmation)
  if (validation) return { ok: false, message: validation }
  try {
    const { data, error } = await auth.updateUser({ password })
    if (!error && data?.user?.id) return { ok: true, message: 'Mot de passe modifié. Tu peux te reconnecter dans GA Coaching.' }
    if (error?.code === 'same_password') return { ok: false, message: 'Choisis un mot de passe différent de l’ancien.' }
    if (error?.code === 'weak_password') return { ok: false, message: 'Ce mot de passe n’est pas assez robuste. Choisis-en un autre.' }
    if (error?.status === 401 || error?.code === 'session_not_found') {
      return { ok: false, expired: true, message: 'Ce lien est invalide ou expiré. Demande un nouveau lien.' }
    }
  } catch {
    // Never display raw recovery credentials or provider error objects.
  }
  return { ok: false, message: 'La modification n’a pas abouti. Vérifie ta connexion et réessaie.' }
}
