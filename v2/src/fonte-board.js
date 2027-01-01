import { athleteSprite } from './athlete-sprites.js'
import { CLASS_LABELS } from './rpg-class-labels.js'

const regions = {
  squat: 'Les Pics de la Charge', bench: 'La Grande Forge',
  deadlift: 'Les Mines du Tirage', camp: 'Le Camp des Écuyers',
}
const base = import.meta.env?.BASE_URL ?? './'
const fmt = n => Number(n).toLocaleString('fr-FR')
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const image = (name,size) => `<img width="${size}" height="${size}" alt="" src="${base}assets/rpg/${name}.png">`
const title = n => n>=40?'Légende':n>=30?'Seigneur de Fonte':n>=20?'Champion':n>=10?'Chevalier de la Barre':n>=5?'Porte-Fonte':'Écuyer'

function player(row, podium) {
  const avatar = athleteSprite(row.avatar)?.avatar
  const level = Number(row.level)
  const job = Object.hasOwn(CLASS_LABELS,row.rpg_class) ? CLASS_LABELS[row.rpg_class] : 'Classe non choisie'
  const medal = ['','gold','silver','bronze'][row.rank]
  return `<li class="fonte-player ${row.me?'fonte-me':''}">
    <span class="fonte-rank">${podium?image('icons/medal_'+medal,32):''}${row.rank?'#'+row.rank:'—'}</span>
    <span class="fonte-avatar">${avatar ? `<picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="${/\/(celia|jonathan-bull|lucine|timothee)\.png$/.test(avatar) ? avatar : avatar.replace(/\.png$/, '-still.png')}">
      <img width="64" height="64" alt="" decoding="async" loading="${podium?'eager':'lazy'}" src="${avatar}"></picture>` : image('avatars/avatar_default',64)}</span>
    <div><strong>${escape(row.pseudo)}${row.me?' · Moi':''}</strong>
      <small>${level>0 ? 'Niv. '+level+' · '+title(level) : 'Niveau non renseigné'}</small>
      <small>${job}</small>
      ${podium?'':`<small>${regions[row.favorite] || 'Région à découvrir'}</small>`}
    </div>
    <b>${fmt(row.xp)} XP</b>
    ${!podium && regions[row.favorite]?image('icons/emblem_'+row.favorite,32):''}
  </li>`
}

export function renderFonte(rows) {
  const podium = rows.filter(row => row.rank && row.rank<=3)
  const me = rows.find(row=>row.me)
  return `<div class="fonte-hall">
    <h2>La Taverne de la Fonte</h2>
    ${podium.length?`<ol class="fonte-podium">${podium.map(r=>player(r,true)).join('')}</ol>`
      :'<p>Aucune série classée sur cette période.</p>'}
  </div>
  ${rows.length?`<div class="fonte-list"><h3>Rang <span>XP de la période</span></h3>
    <ol>${rows.map(r=>player(r,false)).join('')}</ol></div>`:''}
  ${me?.regions?`<h3>Mes régions <span>${image('icons/xp_orb',32)} ${fmt(me.total)} XP cumulés</span></h3>
    <div class="fonte-regions">${Object.entries(regions).map(([id,name],i)=>`
      <div class="fonte-${id}">${image('region_'+id,160)}<span>${name}<b>${fmt(me.regions[i])} XP</b></span></div>`).join('')}</div>
    <small>Les bonus de séance et de semaine comptent uniquement dans le cumul et le classement.</small>`:''}`
}

export async function mountFonte(shell, api) {
  const nav = shell.querySelector('[data-fonte-nav]')
  const panel = shell.querySelector('[data-fonte-panel]')
  let mode, open=false, period='week', serial=0
  try { mode=await api.mode() } catch {
    if (!nav.isConnected) return
    nav.innerHTML='<small role="status">Mode RPG indisponible pour le moment.</small> <button type="button">Réessayer</button>'
    nav.querySelector('button').onclick=()=>{
      nav.replaceChildren()
      void mountFonte(shell, api)
    }
    return
  }
  if (!mode?.enabled || !nav.isConnected) return
  panel.addEventListener('error', event => {
    const img=event.target
    if (img.tagName!=='IMG') return
    if (img.closest('.fonte-avatar') && !img.src.endsWith('/avatar_default.png')) {
      img.parentElement.querySelector('source')?.remove()
      img.src=base+'assets/rpg/avatars/avatar_default.png'
    } else {
      img.hidden=true
      if (img.parentElement?.classList.contains('fonte-avatar')) img.parentElement.textContent='GA'
    }
  },true)
  function draw() {
    if (!nav.isConnected) return
    if (!mode?.enabled) {
      shell.classList.remove('fonte-open')
      nav.replaceChildren()
      panel.hidden=true
      panel.replaceChildren()
      return
    }
    shell.classList.toggle('fonte-open',open)
    nav.innerHTML=`<label class="fonte-switch">Mode RPG
      <input type="checkbox" role="switch" ${mode.epoch?'checked':''}></label>
      ${mode.epoch?`<div class="fonte-buttons">
        <button aria-pressed="${!open}">Classement</button>
        <button aria-pressed="${open}" data-kingdom>Royaume de la Fonte</button>
      </div>`:''}
      ${!mode.epoch ? '<small>Active le Royaume de la Fonte pour partager ton nom, ton niveau, ta classe et tes scores avec les membres participants.</small>' : ''}
      <small role="status"></small>`
    panel.hidden=!open
    if (!open) { serial++; panel.replaceChildren() }
  }
  async function load(refresh=false) {
    const ticket=++serial
    if (!refresh) panel.innerHTML=`<div class="fonte-buttons">
      <button data-period="week" aria-pressed="${period==='week'}">Semaine</button>
      <button data-period="season" aria-pressed="${period==='season'}">Saison</button></div>
      <div role="status">Lecture du classement…</div>`
    const content=panel.lastElementChild
    try {
      const {data,error}=await api.board(period)
      if (error) throw error
      if (serial===ticket) {
        const key=JSON.stringify(data)
        if (content.lastRows!==key) content.innerHTML=renderFonte(data)
        content.lastRows=key
      }
    } catch {
      if (serial!==ticket) return
      content.lastRows=null
      content.innerHTML='Classement indisponible. <button data-period="'+period+'">Réessayer</button>'
    }
  }
  nav.onchange=async e=>{
    e.target.disabled=true
    let error=false
    try {
      mode=await api.mode(e.target.checked)
      open=false
    } catch { error=true }
    draw()
    if (error && mode?.enabled) nav.querySelector('[role=status]').textContent='Connexion nécessaire pour modifier ton choix.'
  }
  nav.onclick=e=>{
    const button=e.target.closest('button')
    if (!button) return
    open=button.hasAttribute('data-kingdom')
    draw()
    if (open) void load()
  }
  panel.onclick=e=>{
    const chosen=e.target.closest('[data-period]')?.dataset.period
    if (chosen) { period=chosen; void load() }
  }
  draw()
  const refresh = () => {
    if (open && !document.hidden && shell.isConnected && panel.getClientRects().length) void load(true)
  }
  const timer = setInterval(refresh,45000)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('focus',refresh)
  const observer = new MutationObserver(() => {
    if (nav.isConnected) return
    clearInterval(timer)
    window.removeEventListener('focus',refresh)
    document.removeEventListener('visibilitychange',refresh)
    observer.disconnect()
  })
  observer.observe(document.body,{childList:true,subtree:true})
}
