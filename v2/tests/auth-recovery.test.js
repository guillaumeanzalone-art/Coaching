import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RECOVERY_REDIRECT_URL, RECOVERY_REQUEST_MESSAGE, requestPasswordRecovery,
  parseRecoveryUrl, openRecoverySession, finishPasswordRecovery,
} from '../../auth-recovery.mjs'

test('demande de récupération : adresse nettoyée, destination HTTPS et réponse neutre', async () => {
  const calls = []
  const auth = { resetPasswordForEmail: async (...args) => { calls.push(args); return { error: null } } }
  assert.deepEqual(await requestPasswordRecovery(auth, '  test@example.com  '), { ok: true, message: RECOVERY_REQUEST_MESSAGE })
  assert.deepEqual(calls, [['test@example.com', { redirectTo: RECOVERY_REDIRECT_URL }]])
  assert.deepEqual(await requestPasswordRecovery({ resetPasswordForEmail: async () => ({error:{code:'user_not_found'}}) }, 'unknown@example.com'), { ok: true, message: RECOVERY_REQUEST_MESSAGE })
  assert.equal((await requestPasswordRecovery(auth, 'not-an-email')).ok, false)
  assert.equal(calls.length, 1)
})

test('demande : quota et erreur réseau restent visibles sans détails internes', async () => {
  assert.match((await requestPasswordRecovery({resetPasswordForEmail: async () => ({error:{status:429}})}, 'test@example.com')).message, /Trop de demandes/)
  assert.equal((await requestPasswordRecovery({resetPasswordForEmail: async () => { throw Error('private') }}, 'test@example.com')).ok, false)
})

test('lien de récupération : session, jeton OTP, lien expiré et connexion ordinaire', () => {
  const base = RECOVERY_REDIRECT_URL + 'reset-password.html'
  assert.deepEqual(parseRecoveryUrl(base), {kind:'request'})
  assert.deepEqual(parseRecoveryUrl(base + '#type=recovery&access_token=a&refresh_token=b'), {kind:'session',access_token:'a',refresh_token:'b'})
  assert.deepEqual(parseRecoveryUrl(base + '?type=recovery&token_hash=abc'), {kind:'otp',token_hash:'abc'})
  assert.equal(parseRecoveryUrl(base + '#error_code=otp_expired').kind, 'expired')
  assert.equal(parseRecoveryUrl(base + '#type=recovery').kind, 'expired')
  assert.equal(parseRecoveryUrl(base + '#type=signup&access_token=a&refresh_token=b').kind, 'request')
})

test('session de récupération obligatoire : valide les jetons auprès du serveur', async () => {
  const accepted = {data:{session:{user:{id:'test-id'}}},error:null}
  const auth = {
    setSession: async args => { assert.deepEqual(args,{access_token:'a',refresh_token:'b'}); return accepted },
    verifyOtp: async args => { assert.deepEqual(args,{type:'recovery',token_hash:'abc'}); return accepted },
  }
  assert.equal(await openRecoverySession(auth,{kind:'session',access_token:'a',refresh_token:'b'}),true)
  assert.equal(await openRecoverySession(auth,{kind:'otp',token_hash:'abc'}),true)
  assert.equal(await openRecoverySession(auth,{kind:'request'}),false)
  assert.equal(await openRecoverySession({setSession: async () => ({error:{status:401}})},{kind:'session'}),false)
  assert.equal(await openRecoverySession({setSession: async () => ({data:{session:null}})},{kind:'session'}),false)
})

test('modification : pas de changement sans récupération authentifiée et confirmation correcte', async () => {
  const calls = []
  const auth = {updateUser: async args => { calls.push(args); return {data:{user:{id:'test-id'}},error:null} }}
  assert.equal((await finishPasswordRecovery(auth,false,'password-test','password-test')).ok,false)
  assert.equal((await finishPasswordRecovery(auth,true,'short','short')).ok,false)
  assert.equal((await finishPasswordRecovery(auth,true,'password-test','different-test')).ok,false)
  assert.equal(calls.length,0)
  assert.equal((await finishPasswordRecovery(auth,true,'password-test','password-test')).ok,true)
  assert.deepEqual(calls,[{password:'password-test'}])
  assert.equal((await finishPasswordRecovery({updateUser:async()=>({error:{code:'session_not_found'}})},true,'password-test','password-test')).expired,true)
})
