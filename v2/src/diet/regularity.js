import { dateLabel, shift, totals } from './model.mjs'
import { esc, button, options, field, submit, title, icon, macros } from './views.js'
import { activityIndex, monday, weekdays, milestones, groups } from './week.mjs'

const names={nutrition:'Nutrition',train:'Entraînement',any:'Activité'}
const flame=count=>`<img class="dd-flame" alt="" width="34" height="34" data-tier="${milestones.filter(m=>count>=m).length}" data-lit="${count>0}" src="${import.meta.env.BASE_URL}diet-pixel/energy.png">`
export function streakBar(s) {
  return `<section class="dd-streaks" aria-label="Séries et records">${Object.entries(names).map(([id,label])=>{
    const row=s.records[id]
    return `<button type="button" class="dd-streak" data-diet="history" data-value="${id}">
      <small>${label}</small><span>${flame(row.current)}<b>${row.current}</b></span><small>Record · ${row.best}</small></button>`
  }).join('')}</section>`
}
export function history(s,id) {
  const stat=s.records[id]
  const bars=milestones.map(day=>`<span class="dd-badge" data-earned="${stat.best>=day}">${day} j</span>`).join('')
  return `<p>${names[id]} · Série actuelle <b>${stat.current}</b> · Record <b>${stat.best}</b></p>
    <div class="dd-tools">${bars}</div><p>Une saisie alimentaire compte pour le suivi, même en cas d’adaptation. Une séance terminée compte une fois par date. Le repos prévu maintient la série d’entraînement sans ajouter de séance. L’activité compte les jours avec suivi ou séance.</p>
    <small>La journée en cours est ouverte jusqu’à minuit · ${esc(s.zone)}. Les corrections recalculent les séries et les records.</small>
    ${stat.periods.map(p=>`<p><b>${p.count} j</b> · ${esc(dateLabel(p.first))}${p.last!==p.first?' → '+esc(dateLabel(p.last)):''}</p>`).join('') || '<p>La première saisie lancera ta série.</p>'}
    ${button('calendar','Ouvrir le calendrier')}`
}
export function calendar(s) {
  const at=activityIndex(s.activity)
  const first=(s.month||s.day).slice(0,7)+'-01'
  const month=new Date(first+'T12:00Z').toLocaleString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'})
  const start=monday(first)
  const cells=Array.from({length:42},(_,i)=>{
    const date=shift(start,i)
    if (date.slice(0,7)!==first.slice(0,7)) return '<span></span>'
    const x=at(date)
    const labels=[x.nutrition?x.partial?'Partiel':'Repas renseignés':x.planned?'Prévu':'',x.train?'Entraînement':x.rest?'Repos':''].filter(Boolean)
    return `<button type="button" data-diet="calendar-day" data-value="${date}" aria-label="${esc(dateLabel(date))} · ${labels.join(', ')||'Libre'}" ${date===s.today?'aria-current="date"':''} aria-pressed="${date===s.day}">
      ${Number(date.slice(8))}<small>${x.nutrition ? x.partial?'◐':'●':x.planned?'○':''}${x.train?' S':x.rest?' R':''}</small></button>`
  })
  return `<div class="dd-row">${button('month','‹','-1')}<strong>${esc(month)}</strong>${button('month','›','1')}</div>
    <div class="dd-month">${weekdays.map(d=>'<b>'+d.slice(0,2)+'</b>').join('')}${cells.join('')}</div>
    <small>● Renseigné · ◐ Partiel · ○ Prévu · S Séance · R Repos</small>
    <p>Choisis un jour pour ouvrir son journal. Les jours libres restent disponibles pour une saisie.</p>${button('calendar-day','Aujourd’hui',s.today,'dd-main')}`
}
export function planner(s) {
  const w=s.week
  const views=w.slots.map((slot,i)=>`<article class="dd-panel"><div class="dd-row"><h3>${icon('book',26)}${weekdays[i]}</h3>
    ${slot.rest?'<small>Repos</small>':''}</div>
    ${slot.entries.length?`<strong>${esc(slot.title)}</strong><small>${groups(slot.entries).length} repas · ${macros(totals(slot.entries))}</small>`:'<small>Repas libres</small>'}
    <div class="dd-tools">${button('set-slot',slot.entries.length?'Changer':'Choisir un modèle',i,'dd-gold')}
    ${button('adapt-slot',slot.entries.length?'Adapter les repas':'Composer',i)}
    ${slot.entries.length?button('repeat-slot','Dupliquer',i):''}
    ${button('rest-slot',slot.rest?'Retirer le repos':'Prévoir un repos',i)}
    ${slot.entries.length?button('clear-slot','Repas libres',i):''}</div></article>`).join('')
  return `<section>${title('Semaine type','book')}<p>Les repas se répètent du lundi au dimanche à partir de la date choisie. Les journées déjà enregistrées gardent leurs propres quantités.</p>
    ${field('start','Début du planning',w.effective,'type="date" data-effective required min="'+s.today+'"')}
    <small>Fuseau du journal · ${esc(s.zone)}. Les modifications prennent effet jusqu’à la prochaine programmation.</small>
    ${w.next?`<p>Autre version programmée le ${esc(dateLabel(w.next))}.</p>`:''}
    ${s.suggestion?button('import-week','Charger les sept modèles numérotés'):''}
    <div class="dd-grid">${views}</div>
    <div class="dd-tools dd-sticky">${button('save-week','Enregistrer la semaine','','dd-main')}${button('cancel-week','Annuler')}</div></section>`
}
export function assignment(s,index) {
  return `<form data-diet-form="slot"><input type="hidden" name="index" value="${index}">
    <label>Modèle<select name="model" required><option value="">Choisir un modèle</option>${options(Object.fromEntries(s.data.templates.map(d=>[d.id,d.title])),null)}</select></label>
    <small>La copie pourra être modifiée séparément.</small>${submit('Choisir pour '+weekdays[index])}</form>`
}
export function repeat(s,index) {
  return `<form data-diet-form="repeat"><input type="hidden" name="index" value="${index}">
    ${weekdays.map((label,i)=>i===index?'':`<label class="dd-check"><input type="checkbox" name="dest" value="${i}">${label}</label>`).join('')}
    <p>Remplace les repas des jours cochés dans le brouillon. Leurs repos sont conservés.</p>${submit('Dupliquer les repas')}</form>`
}

export function dayProgress(s) {
  const doc=s.data.doc
  const rows=doc?.entries || []
  const state=activityIndex(s.activity)(s.day)
  const slot=s.slot
  const done=groups(rows).filter(g=>g.rows.every(x=>!x.entry.pending)).length
  const count=groups(rows).length
  const energy=totals(rows.map(({pending,...r})=>r))
  return `<div class="dd-tools">${button('calendar','Calendrier','','dd-gold')}${s.mine ? button('week','Ma semaine','','dd-gold'):''}
    ${s.mine?button('rest-date',state.rest?'Repos prévu · modifier':'Repos du jour'):''}</div>
    ${streakBar(s)}
    <div class="dd-panel dd-today">
      <div class="dd-row"><b>${esc(doc?.virtual?slot.title:state.train?'Séance terminée':state.rest?'Repos prévu':'Suivi du jour')}</b><small>${esc(s.zone)}</small></div>
      ${count?`<span>${done} / ${count} repas validés · ${energy.missing[0]?'≈ ':''}${Math.round(energy.values[0])} kcal au menu</span><progress aria-label="Repas validés" value="${done}" max="${count}"></progress>`:''}
      ${s.mine && slot?.entries.length && doc && !doc.virtual && s.day>=s.today ? button('refresh-plan','Adapter au planning du jour'):''}
      ${s.mine && doc?.virtual ? '<small>Les aliments prévus compteront une fois le repas coché.</small>':''}
    </div>`
}
