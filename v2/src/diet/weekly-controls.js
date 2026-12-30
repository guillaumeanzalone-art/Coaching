import { dateLabel, shift } from './model.mjs'
import { activePlan, activityIndex, progress, scheduled, suggestedWeek, emptyWeek, slotFrom, validWeek,
  zonedDay, weekday, weekdays, toggleGroup, keepLogged, replan } from './week.mjs'
import { calendar, history, assignment, repeat } from './regularity.js'
import { esc, button, options, submit } from './views.js'

export function projectDay(s,day,doc,plan) {
  const snapshot=plan?.slots
  if (snapshot && !validWeek(snapshot)) throw Error('Vérifie le planning avec ton coach avant de renseigner la journée.')
  const slot=snapshot?.[weekday(day)]
  return {slot,doc:scheduled(doc,slot)}
}
export function localZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'
}
export function connectWeek(s,{api,load,draw,modal,close,draft,saveDay}) {
  const uid=s.uid
  async function review(effective) {
    if (!s.mine) throw Error('Le planning se règle dans l’espace personnel.')
    if (!effective || effective<s.today) throw Error('Choisis une date à partir d’aujourd’hui.')
    const version=await api.week(uid,effective)
    const exists=version?.effective===effective
    const next=s.activity.weeks.find(w=>w.effective>effective)?.effective
    if (version && !validWeek(version.slots)) throw Error('Planning invalide. Vérifie la semaine avant de la modifier.')
    s.week={effective,revision:exists?version.revision:null,slots:structuredClone(version?.slots || s.suggestion || emptyWeek()),next,changed:false}
    s.tab='week'
    draw()
    window.scrollTo(0,0)
  }
  function change(index,slot) {
    s.week.slots[index]=slot
    s.week.changed=true
    draw()
  }
  function showCalendar() {
    modal('Calendrier de suivi',calendar(s))
  }
  function assertDay() {
    if (!s.mine || s.day>zonedDay(s.zone)) throw Error('Validation disponible le jour prévu.')
  }
  return {
    async tracking() {
      if (!s.profile) {
        s.profile=await api.tracking(s.owner,s.mine,localZone())
        s.zone=s.profile?.zone || 'Europe/Paris'
        const now=zonedDay(s.zone)
        if (!s.pinned) s.day=now
        s.today=now
      }
      return s.profile
    },
    async enrich(data) {
      const current=s.profile
      s.activity=current||{days:[],training:[],weeks:[]}
      s.suggestion=s.mine ? suggestedWeek(data.templates) : null
      const version=current && activePlan(current.weeks,s.day)
      const plan=version?await api.week(s.owner,s.day):null
      const snapshot=projectDay(s,s.day,data.doc,plan)
      s.slot=snapshot.slot
      data.doc=snapshot.doc
      s.records=progress(s.activity,s.today)
    },
    async select(day) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return
      s.day=day;s.pinned=day!==s.today;s.tab='journal'
      await load()
      window.scrollTo(0,0)
    },
    async action(action,v) {
      const n=Number(v)
      const w=s.week
      const slot=w?.slots[n]
      const doc=s.data.doc
      const rows=doc?.entries || []
      switch(action) {
        case 'week': {
          const start=s.day<s.today?s.today:s.day
          const next=s.activity.weeks.find(snapshot=>snapshot.effective>start)
          if (next && !activePlan(s.activity.weeks,start)) return review(next.effective)
          return review(start)
        }
        case 'cancel-week':
          if (!w.changed || confirm('Quitter la semaine sans enregistrer le brouillon ?')) { s.week=null;s.tab='journal';return load() }
          return
        case 'import-week':
          if (w.slots.some(d=>d.entries.length) && !confirm('Remplacer les sept repas types du brouillon ?')) return
          w.slots=s.suggestion.map((slot,i)=>({...structuredClone(slot),rest:w.slots[i].rest}))
          w.changed=true;return draw()
        case 'save-week': {
          if (!validWeek(w.slots)) throw Error('Vérifie les sept journées du planning.')
          const version=await api.saveWeek(uid,w.effective,w.slots,w.revision)
          const affected=s.day>=w.effective && (!w.next || s.day<w.next)
          if (!affected) {s.day=version.effective;s.pinned=s.day!==s.today}
          s.week=null;s.tab='journal'
          return load('Semaine enregistrée. Les journées déjà saisies sont conservées.')
        }
        case 'set-slot': return modal(weekdays[n],assignment(s,n))
        case 'adapt-slot': return draft('template',{weekIndex:n,title:slot.title||weekdays[n],entries:structuredClone(slot.entries)})
        case 'rest-slot': return change(n,{...slot,rest:!slot.rest})
        case 'clear-slot': return change(n,{title:'',entries:[],rest:slot.rest})
        case 'repeat-slot': return modal('Copier '+weekdays[n].toLowerCase(),repeat(s,n))
        case 'calendar': s.month=s.day;return showCalendar()
        case 'month': {
          const start=s.month.slice(0,7)+'-01'
          s.month=shift(start,n>0?32:-1)
          return showCalendar()
        }
        case 'calendar-day': close();return this.select(v)
        case 'history': return modal('Historique · séries',history(s,v))
        case 'rest-date': {
          const status=activityIndex(s.activity)(s.day)
          return modal('Repos du jour',`<form data-diet-form="rest-date">
            <label>${esc(dateLabel(s.day))}
              <select name="rest">${options({'':'Selon la semaine',yes:'Repos prévu',no:'Jour actif'},doc?.rest_day==null?'':doc.rest_day?'yes':'no')}</select></label>
            <p>Un repos protège la série de séances. Une séance terminée reste prioritaire.</p>
            ${status.train?'<small>Séance déjà enregistrée à cette date.</small>':''}${submit('Confirmer pour ce jour')}</form>`)
        }
        case 'refresh-plan':
          if (confirm('Actualiser les repas prévus ? Les repas déjà renseignés et leurs quantités seront conservés.')) return saveDay(replan(rows,s.slot))
          return
        case 'keep-logged':
          assertDay()
          return saveDay(keepLogged(rows,v))
        case 'check-meal':
          assertDay()
          return saveDay(toggleGroup(rows,v))
      }
    },
    async form(form,fd) {
      const index=Number(fd.get('index'))
      switch(form.dataset.dietForm) {
        case 'slot': {
          const model=s.data.templates.find(doc=>doc.id===fd.get('model'))
          if (!model) throw Error('Sélectionne un modèle.')
          return change(index,slotFrom(model,s.week.slots[index].rest))
        }
        case 'repeat': {
          const days=fd.getAll('dest').map(Number)
          if (!days.length) throw Error('Coche au moins une journée.')
          for(const d of days) s.week.slots[d]=slotFrom(s.week.slots[index],s.week.slots[d].rest)
          s.week.changed=true;return draw('Repas dupliqués dans le brouillon.')
        }
        case 'rest-date': {
          const mode=fd.get('rest')
          return saveDay(s.data.doc?.entries||[],s.day,s.data.doc,{rest_day:mode===''?null:mode==='yes'})
        }
      }
    },
    editSlot(name,rows) {
      if (!name || !rows.length) throw Error('Donne un nom à la journée et ajoute des aliments.')
      const index=s.draft.weekIndex
      s.draft=null
      s.tab='week'
      change(index,slotFrom({title:name,entries:rows},s.week.slots[index].rest))
    },
    async effective(day) {
      if (s.week.changed && !confirm('Changer de date recharge le programme enregistré et ferme ce brouillon. Continuer ?')) return draw()
      return review(day)
    }
  }
}
