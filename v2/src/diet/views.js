import { roundedShares, fiberSource } from './nutrition.mjs'
import { groups, consumed } from './week.mjs'
import { meals, nutrients, goalKeys, fmt, visibility, dateLabel, localDay, shift, totals, splitMacros, trends, goalAt } from './model.mjs'
import { athleteSpriteHtml } from '../athlete-sprites.js'

export const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icons = new Set(['diet','book','scale','produce','meat','dish','starch','dairy','drink',...Object.keys(nutrients),...Object.keys(meals)])
export const icon = (id, size=32) => '<img class="dd-icon" alt="" width="'+size+'" height="'+size+'" src="'+import.meta.env.BASE_URL+'diet-pixel/'+(icons.has(id) ? id:'dish')+'.png">'
export const button = (action, label, value='', cls='') => `<button type="button" class="dd-btn ${cls}" data-diet="${action}" data-value="${esc(value)}">${label}</button>`
export const options = (values,current) => Object.entries(values).map(([v,label])=>`<option value="${esc(v)}"${String(current)===v?' selected':''}>${esc(label)}</option>`).join('')
export const field = (name,label,value='',attrs='') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
export const numberField = (name,label,value,required=true) => field(name,label,value,'type="number" step="any" min="0" inputmode="decimal" '+(required?'required':''))
export const title = (label,id) => `<h2>${icon(id)}${esc(label)}</h2>`
export const submit = label => `<button type="submit" class="dd-btn dd-main">${label}</button>`
// Only round for display. A lower bound must not be rounded upwards.
function amount(n,index,partial,suffix='') {
  if (!partial) return fmt(n,n>0 && n<0.1 ? 3 : index===0 ? 0 : 1)+suffix
  if (n===0) return 'Non renseigné'
  const scale=index===0 ? 1 : 10
  // Trim only machine precision before taking a conservative display bound.
  const floor=power=>Math.floor(Number((n*power).toPrecision(14)))/power
  const lower=floor(scale)||floor(1000)
  return lower ? 'Au moins '+fmt(lower,3)+suffix : 'Quantité partielle'
}
export const macros = ({values,missing}) => values.map((n,i)=>amount(n,i,missing[i],i===0?' kcal':' g')+['',' P',' G',' L',' fibres'][i]).join(' · ')

const goalNames = Object.values(nutrients)
const unitName = k => k==='kcal' ? ' kcal':' g'
function explainMissing(details) {
  if (!details.length) return ''
  return `<details class="dd-incomplete">
    <summary><span aria-hidden="true">i</span>Données nutritionnelles incomplètes</summary>
    <ul>${details.map(({food,issues,qty,unit})=>`<li><b>${esc(food.name)}</b> · ${fmt(qty,2)} ${esc(unit)}
      <small>${issues.map(item=>{
        const state=item.kind==='trace'?'traces':item.kind==='limit'?'&lt; '+fmt(item.limit,5)+(item.index?' g':' kcal')+' pour '+food.basis+' '+esc(food.unit):item.kind==='partial'?'recette partielle':'valeur inconnue'
        return esc(goalNames[item.index])+' · '+state
      }).join(' · ')}</small></li>`).join('')}</ul>
    <small>Le total inclut les valeurs connues. Dans « Modifier », tu peux compléter les fibres à partir de l’étiquette.</small>
  </details>`
}
export function summary(entries,goal) {
  const { values,missing,details }=totals(entries)
  const forecast=entries.length>0 && entries.every(e=>e.pending) ? totals(entries.map(e=>({...e,pending:false}))) : null
  const percentages=missing.slice(1,4).some(Boolean) ? null : splitMacros(values)
  const shares=percentages && roundedShares(percentages)
  return `<section class="dd-dashboard">
    <div class="dd-power"><span>${icon('energy',42)}<strong>${amount(values[0],0,missing[0])}</strong> kcal</span><small>${goal ? 'Objectif '+fmt(goal.kcal,0)+' kcal' : 'Objectifs à définir'}</small></div>
    <div class="dd-bars">${goalKeys.slice(1).map((key,j)=>{
      const index=j+1, current=values[index], target=goal?.[key]
      return `<div class="dd-meter"><div>${icon(Object.keys(nutrients)[index],26)}<span>${goalNames[index]}</span><b>${missing[index] ? amount(current,index,true,' g')+(target!=null?`<small>Objectif ${fmt(target)} g</small>`:'') : fmt(current,current>0 && current<0.1?3:1)+(target!=null?' / '+fmt(target):'')+' g'}</b></div>
        ${target>0?`<progress value="${Math.min(current,Number(target))}" max="${Number(target)}" aria-label="${goalNames[index]}"></progress>`:''}</div>`
    }).join('')}</div>
    ${goal?.kcal ? `<progress class="dd-energy" aria-label="Objectif énergétique" value="${Math.min(values[0],Number(goal.kcal))}" max="${Number(goal.kcal)}"></progress>` : ''}
    ${percentages && values[1]+values[2]+values[3]>0 ? `<div class="dd-split" aria-label="Répartition des macronutriments">${percentages.map((v,i)=>`<span style="flex:${v}"></span>`).join('')}</div><small>Répartition énergétique P/G/L · ${shares.map((v,i)=>['P','G','L'][i]+' '+fmt(v,0)+' %').join(' · ')}</small>` : ''}
    ${forecast ? '<small>Menu prévu · '+macros(forecast)+'</small>' : ''}
    ${explainMissing(forecast?.details || details)}
  </section>`
}
export function lineView(row,i,editable=true) {
  const f=row.food
  return `<div class="dd-line">${icon(f.category,34)}<div><strong>${esc(f.name)}</strong><small>${fmt(row.qty,2)} ${esc(row.unit)} · ${esc(f.source)}</small>${fiberSource(f)?`<small>Fibres · ${esc(fiberSource(f))}</small>`:''}<small>${row.pending?'Prévu · '+macros(totals([{...row,pending:false}])):macros(totals([row]))}</small></div>
    ${editable ? button('edit','Modifier',i,'dd-small') : ''}</div>`
}
export function mealList(entries,editable=true,all=true,labels=meals,journal=false,canLog=true) {
  const sections=groups(entries)
  if(all) for(const meal of Object.keys(meals)) {
    if(!sections.some(group=>group.meal===meal)) sections.push({key:meal,meal,rows:[]})
  }
  if (!sections.some(g=>g.time)) {
    const order=Object.keys(meals)
    sections.sort((a,b)=>order.indexOf(a.meal)-order.indexOf(b.meal))
  }
  return sections.map(({key,meal,time,rows})=>{
    const label=labels?.[meal] || meals[meal]
    const lines=rows.map(x=>x.entry)
    const logged=consumed(lines)
    const kcal=totals(logged)
    const done=rows.length>0 && logged.length===rows.length
    const planned=totals(lines.map(({pending,...line})=>line))
    const status=done?'Validé':logged.length?'En partie':'Prévu'
    const check=journal && rows.length ? `<button type="button" class="dd-check-meal" role="checkbox" aria-label="Valider ${esc(label)} ${time||''}" aria-checked="${done?'true':logged.length?'mixed':'false'}" data-diet="check-meal" data-value="${esc(key)}" ${editable&&canLog?'':'disabled'}>
      <span aria-hidden="true">${done?'✓':logged.length?'–':''}</span>${status}</button>` : ''
    return `<article class="dd-panel dd-meal${done && journal?' dd-checked':''}"><div class="dd-row">
      <h3>${icon(meal,34)}${esc(label)}${time?' · '+esc(time):''}</h3>
      <span>${amount(kcal.values[0],0,kcal.missing[0])}${journal && logged.length<lines.length?' / '+fmt(planned.values[0],0):''} kcal</span></div>
      ${check}
      ${rows.map(x=>lineView(x.entry,x.index,editable)).join('')}
      ${editable ? `<div class="dd-tools">${button('add','+ Aliment',key,'dd-gold')}${rows.length?button('copy-meal','Dupliquer',key):''}
        ${journal && canLog && logged.length && !done ? button('keep-logged','Garder uniquement ma saisie',key):''}</div>`:''}</article>`
  }).join('')
}
export function navDay(day,today=localDay()) {
  return `<div class="dd-date">${button('prev','‹<span class="dd-sr">Jour précédent</span>')}<label>${esc(dateLabel(day))}<input type="date" aria-label="Jour du journal" data-day value="${esc(day)}"></label>${button('next','›<span class="dd-sr">Jour suivant</span>')}${day!==today?button('today','Aujourd’hui'):''}</div>`
}
export function journal(s,tracker='') {
  const d=s.data, doc=d.doc
  const shared=d.permissions.journal
  const weight=d.weights.find(w=>w.day===s.day)
  const goal=goalAt(d.goals,s.day,s.owner)
  const assigned=goal && goal.author_id!==s.owner
  return `${navDay(s.day,s.today)}
    ${tracker}
    <div class="dd-row"><span class="dd-kicker">${goal ? (assigned?'Objectifs du coach':'Objectifs personnels')+' · '+esc(dateLabel(goal.effective)) : 'Journal alimentaire'}</span>
    ${button('goals','Objectifs')}</div>
    ${summary(doc?.entries||[],goal)}
    <div class="dd-tools">${s.mine ? button('weight',icon('scale',24)+(weight?fmt(weight.kg,2)+' kg':'Poids')) + button('copy-day','Copier une journée') + button('labels','Mes repas') + button('permissions','Accès coach') : ''}
    ${button('trends','Tendances')}${doc?.id && s.mine ? button('share',esc(visibility[doc.visibility]),doc.id):''}</div>
    ${s.mine && shared ? '<p class="dd-note">Lecture du journal par le coach activée dans Accès coach.</p>':''}
    ${!s.mine && !doc ? '<p class="dd-note">Aucune journée partagée à cette date. Tu peux attribuer un modèle ou définir des objectifs.</p>':''}
    <div class="dd-grid">${mealList(doc?.entries||[],s.mine,s.mine,s.meals,true,s.day<=s.today)}</div>
    ${doc?.id ? `<article class="dd-panel">${title('Conseils du coach','book')}${d.comments.map(c=>`<p>${esc(c.body)}<small>${esc(new Date(c.created_at).toLocaleDateString('fr-FR'))}</small>${c.coach_id===s.uid?button('remove-comment','Retirer',c.id):''}</p>`).join('') || '<p>Aucun commentaire pour cette journée.</p>'}
      ${!s.mine && s.coach ? `<form data-diet-form="comment"><label>Recommandation privée<textarea required name="body" maxlength="2500"></textarea></label>${submit('Envoyer au sportif')}</form>`:''}</article>` : ''}
    ${s.mine && doc?.entries.length ? `<div class="dd-tools">${button('as-template','Créer un modèle à partir du jour')}${button('duplicate','Dupliquer vers une autre date')}${button('delete-day','Supprimer la journée','','dd-danger')}</div>` : ''}`
}
// Imported plans may include an original coaching page with preparation notes and shopping lists.
export function planSource(doc, uid) {
  if (doc?.kind!=='template' || doc.user_id!==uid || doc.visibility!=='private') return null
  const root='https://guillaumeanzalone-art.github.io/Coaching/'
  const link=doc.entries.find(entry=>entry.food.sourceUrl)?.food.sourceUrl
  if (typeof link!=='string' || !link.startsWith(root)) return null
  const file=link.slice(root.length)
  return /^[\w.%~-]+\.html$/i.test(file) && !/%(?:2f|5c|25)/i.test(file) ? link : null
}
export function library(s) {
  const templates=s.data.templates
  const originals=new Map()
  for (const doc of templates) {
    const url=planSource(doc,s.uid)
    if (url && !originals.has(url)) originals.set(url,doc)
  }
  return `<div class="dd-tools">${button('new-template','+ Modèle','','dd-main')}${button('assistant','Importer un texte')}${button('generate','Composer un modèle')}${button('recipes',icon('book',26)+' Recettes et aliments')}</div>
    ${[...originals.values()].map(doc=>button('original',icon('book',26)+(originals.size===1?'Ouvrir le plan complet':'Plan complet · '+esc(doc.title)),doc.id,'dd-gold')).join('')}
    ${s.mine ? button('week','Planifier ma semaine','','dd-main'):''}
    ${title(s.mine?'Mes modèles':'Modèles attribués','book')}
    <div class="dd-grid">${templates.map(doc=>`<article class="dd-panel"><small>${doc.user_id!==doc.author_id?'Prescrit par le coach':esc(visibility[doc.visibility])}</small><h3>${esc(doc.title)}</h3><p>${macros(totals(doc.entries))}</p>
      <div class="dd-tools">${button('model','Consulter',doc.id)}${s.mine ? button('apply','Ajouter au journal',doc.id) : ''}
      ${doc.author_id===s.uid ? button('edit-model','Modifier',doc.id)+(s.mine ? button('share','Partage',doc.id):'') : ''}
      ${s.mine ? button('clone-model','Dupliquer',doc.id) : ''}
      ${s.coach && s.people.length ? button('assign-model','Attribuer',doc.id):''}
      ${button('delete-model','Supprimer',doc.id,'dd-danger')}</div></article>`).join('') || '<p class="dd-note">Aucun modèle pour le moment.</p>'}</div>
    ${s.mine ? `<details class="dd-panel"><summary>Journées partagées · 90 derniers jours</summary>${s.data.days.filter(d=>d.visibility!=='private').map(d=>`<div class="dd-row"><span>${esc(dateLabel(d.day))}</span>${button('share',esc(visibility[d.visibility]),d.id)}</div>`).join('') || '<p>Aucune journée publiée sur cette période.</p>'}</details>` : ''}`
}
export function community(s) {
  const docs = s.publications.filter(d=> !s.onlyStars || s.data.stars.some(f=>f.document_id===d.id))
  return `<form class="dd-search" data-diet-form="community">${field('author','Athlète',s.query,'type="search" placeholder="Rechercher un athlète" maxlength="80"')}${submit('Rechercher')}</form>
    <div class="dd-row"><small>Publications volontaires de l’équipe</small>${button('stars',s.onlyStars?'Toutes les diètes':'Mes favoris')}</div>
    <div class="dd-grid">${docs.map(doc=>`<article class="dd-panel"><div class="dd-author">${athleteSpriteHtml(doc.slug)}<div><strong>${esc(doc.author)}</strong><small>${doc.day ? esc(dateLabel(doc.day)) : 'Modèle partagé'}</small></div></div>
      <h3>${esc(doc.title)}</h3><p>${macros(totals(doc.entries))}</p>
      <div class="dd-tools">${button('public-detail','Voir les repas',doc.id,'dd-gold')}${button('star',s.data.stars.some(f=>f.document_id===doc.id)?'Retirer des favoris':'Favori',doc.id)}${button('copy-public','Copier le modèle',doc.id)}</div></article>`).join('')||'<p class="dd-note">Aucune diète partagée pour cette recherche.</p>'}</div>
    <div class="dd-tools">${s.offset ? button('feed-page','Page précédente',-12):''}${s.more ? button('feed-page','Page suivante',12):''}</div>`
}
export function trendsView(s,period) {
  const rows=trends(s.data.days,s.data.goals,s.data.weights,s.day,period,s.owner)
  const max=Math.max(1,...rows.weights.map(w=>Number(w.kg)))
  const min=Math.min(max,...rows.weights.map(w=>Number(w.kg)))
  return `<div class="dd-tools">${[7,30,90].map(t=>button('period',t+' jours',t,period===t?'dd-main':'')).join('')}</div>
    <p>Jusqu’au ${esc(dateLabel(s.day))} · ${rows.days} journées renseignées et visibles sur ${period}.</p>
    <table><thead><tr><th>Mesure</th><th>Moyenne</th><th>Cible</th><th>Jours</th></tr></thead><tbody>${rows.metrics.map((m,i)=>`<tr><th>${goalNames[i]}</th><td>${fmt(m.average)}</td><td>${fmt(m.target)}</td><td>${m.complete}</td></tr>`).join('')}</tbody></table>
    <small>Énergie en kcal, autres valeurs en g. Moyennes sur les jours renseignés avec valeurs complètes. Objectifs à la date de chaque journal.</small>
    ${title('Évolution du poids','scale')}
    ${rows.weights.length ? `<div class="dd-chart">${rows.weights.map(w=>`<div><b>${fmt(w.kg,2)}</b><i style="height:${8+68*(w.kg-min)/Math.max(0.1,max-min)}px"></i><small>${esc(w.day.slice(5))}</small></div>`).join('')}</div><small>Poids en kg · ${fmt(min,2)} à ${fmt(max,2)} kg, échelle ajustée.</small>`: '<p>Aucune pesée visible sur cette période.</p>'}`
}
export function coachTeam(s) {
  const data=s.team
  return `<p class="dd-note">Journaux et pesées autorisés · 30 jours jusqu’au ${esc(dateLabel(s.day))}. Les modèles et objectifs prescrits se gèrent dans chaque dossier.</p>
    <div class="dd-grid">${s.people.map(person=>{
      const id=person.user_id
      const days=data.days.filter(d=>d.user_id===id && d.entries.some(r=>!r.pending))
      const weights=data.weights.filter(d=>d.user_id===id)
      const goals=data.goals.filter(d=>d.user_id===id)
      const metrics=trends(days,goals,weights,s.day,30,id)
      const target=goalAt(goals,s.day,id)
      return `<article class="dd-panel"><div class="dd-author">${athleteSpriteHtml(person.athlete_slug)}<h3>${esc(person.display_name || person.athlete_slug)}</h3></div>
        <p>${metrics.days} ${metrics.days===1?'journée visible':'journées visibles'} · ${weights.length} ${weights.length===1?'pesée visible':'pesées visibles'}</p>
        <small>Moyenne · ${fmt(metrics.metrics[0].average,0)} kcal / j · ${fmt(metrics.metrics[1].average)} g de protéines</small>
        <small>Objectif · ${fmt(target?.kcal,0)} kcal · ${fmt(target?.protein)} g de protéines</small>
        ${button('athlete','Ouvrir le suivi',id)}</article>`
    }).join('')}</div>`
}
