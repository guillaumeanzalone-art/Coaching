// The GitHub Pages portal uses its own Supabase client and classic ranking.
import { mountFonte } from './fonte-board.js'

export function attachFonte(client, host) {
  let identity
  function render(session) {
    const uid = session?.user?.id ?? null
    if (identity === uid) return
    identity = uid
    host.classList.remove('fonte-open')
    if (!uid) {
      host.innerHTML = `<details class="fonte-login">
        <summary>Royaume de la Fonte · Connexion</summary>
        <form>
          <label>E-mail GA Coaching<input name="email" type="email" autocomplete="username" required></label>
          <label>Mot de passe<input name="password" type="password" autocomplete="current-password" required></label>
          <button type="submit">Se connecter</button><small role="status"></small>
        </form></details>`
      const form = host.querySelector('form')
      form.onsubmit = async event => {
        event.preventDefault()
        const submit = form.querySelector('button')
        submit.disabled = true
        try {
          const {data,error} = await client.auth.signInWithPassword(Object.fromEntries(new FormData(form)))
          if (error || !data.session) throw error
          render(data.session)
        } catch {
          form.querySelector('[role=status]').textContent = 'Connexion impossible. Vérifie tes identifiants et ta connexion.'
        } finally {
          form.reset()
          submit.disabled = false
        }
      }
      return
    }
    host.innerHTML = `<div class="fonte-session">
        <button type="button">Se déconnecter</button><small role="status"></small>
      </div><div data-fonte-nav></div><div data-fonte-panel hidden></div>`
    const button = host.querySelector('button')
    button.onclick = async () => {
      button.disabled = true
      try {
        const {error} = await client.auth.signOut({scope:'local'})
        if (error) throw error
        render(null)
      } catch {
        button.nextElementSibling.textContent = 'Déconnexion impossible. Réessaie.'
      } finally { button.disabled = false }
    }
    void mountFonte(host, {
      async mode(enabled=null) {
        const {data,error}=await client.rpc('fonte_mode',{p_enabled:enabled})
        if (error) throw error
        return data
      },
      board:period=>client.rpc('fonte_board',{p_period:period})
    })
  }
  client.auth.onAuthStateChange((_event, session)=>render(session))
  client.auth.getSession().then(({data})=>{ if (identity===undefined) render(data.session) })
}
