import { withLabel } from './nutrition.mjs'
import { connectWeek, projectDay } from './weekly-controls.js'
import { planner, dayProgress } from './regularity.js'
import { groupKey, applyModel, addLogged, zonedDay, updateLog, progress, plainRows } from './week.mjs'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import catalog from '../../supabase/functions/diet/ciqual.json'
import { dietApi } from './api.js'
import { categories, meals, nutrients, goalKeys, visibility, fmt, dateLabel, localDay, shift, totals, makeEntry, normalize,
  positive, validFood, recipe, goalAt, recentFoods, foodIndex, ciqualFood, findFoods, mergeEntries } from './model.mjs'
import { localDraft, matchDraft, previewEntries, templateDraft } from './import.mjs'
import { esc, icon, button, options, field, numberField, title, submit, macros, mealList, summary, journal, planSource, library, community, trendsView, coachTeam } from './views.js'
import { entryForm, entryFromForm, foodForm, foodPicker, resultRows, goalForm, assistantForm, editor } from './forms.js'
import { athleteSpriteHtml } from '../athlete-sprites.js'
import './diet.css'

const foods = catalog.map(ciqualFood)
const dateField = (key,label,date) => field(key,label,date,'type="date" required')
const blank = () => ({days:[],templates:[],goals:[],weights:[],foods:[],comments:[],stars:[],permissions:{},doc:null})
const idFor = () => crypto.randomUUID()
const safeDoc = doc => {
  try {
    if (!Array.isArray(doc.entries) || doc.entries.length>250 || !doc.entries.every(i=>Object.hasOwn(meals,i.meal) && validFood(i.food))) return false
    totals(doc.entries)
    return true
  } catch { return false }
}
const checked = enabled => enabled ? ' checked' : ''
const homeTabs = {journal:'Mon journal',library:'Mes diètes',community:'Communauté'}

export function mountDiet(root, { member,user,onBack,onCut,initialSlug='', api=dietApi() }) {
  const uid=user.id, coach=member.role==='coach'
  let active=true, busy=false, loading=0
  const s = { uid, coach, owner:uid, mine:true, tab:'journal', day:localDay(), data:blank(), people:[], publications:[], term:'', query:'', onlyStars:false, offset:0, more:false }
  const live=()=>active && !!root.querySelector('[data-diet-app]')
  root.innerHTML='<main class="dd-shell" data-diet-app></main>'
  const main=root.querySelector('[data-diet-app]')
  const header = (name,back) => `<header class="dd-header">${button(back,'‹ Retour')}<div><small>GA COACHING</small><h1>${esc(name)}</h1></div>${icon('diet',52)}</header>`
  function menu() {
    main.innerHTML=header('Diète','home')+`
      <section class="dd-launch"><button type="button" class="dd-door" data-diet="daily">
      ${icon('diet',88)}<span><b>Daily Diète</b><small>Journal, recettes et modèles</small></span><i>›</i></button>
      <button type="button" class="dd-door" data-diet="cut"><img class="dd-icon" alt="" style="object-fit:cover;object-position:left" src="${import.meta.env.BASE_URL}home-icons/cut-v2.png" width="88" height="88"><span><b>CUT</b><small>Suivi de compétition · module existant</small></span><i>›</i></button></section>
      <p class="dd-note">Daily Diète est un journal alimentaire indépendant. Pour la préparation d’une pesée, fais-toi accompagner par un professionnel de santé.</p>`
  }
  function notify(message, error=false) {
    if (!live()) return
    const node=main.querySelector('dialog[open] [data-feedback]') || main.querySelector('[data-status]')
    if (node) { node.textContent=message; node.classList.toggle('dd-warn',error); node.hidden=false }
  }
  function modal(label,html) {
    if (!live()) return
    let dialog=main.querySelector('dialog')
    if (!dialog) { dialog=document.createElement('dialog'); dialog.className='dd-dialog'; main.append(dialog) }
    dialog.innerHTML=`<header class="dd-row"><h2 id="dd-modal-title">${esc(label)}</h2>${button('close','Fermer')}</header><p data-feedback role="alert" hidden></p>${html}`
    dialog.setAttribute('aria-labelledby','dd-modal-title')
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop=0
  }
  const close=()=>main.querySelector('dialog')?.close()
  function draw(message='') {
    if (!live()) return
    const tabs=s.coach ? {...homeTabs,team:'Coach HQ'} : homeTabs
    const tab=s.tab
    const person=s.person
    const zone=tab==='team' ? coachTeam(s) : s.draft ? editor(s) : tab==='journal'?journal(s,s.activity?.zone ? dayProgress(s) : ''):s.tab==='week'?planner(s):tab==='library'?library(s):community(s)
    main.innerHTML=header(s.draft?'Préparation':'Daily Diète',s.draft?'discard':s.tab==='week'?'cancel-week':'back')+`
      <p data-status role="status" ${message?'':'hidden'}>${esc(message)}</p>
      ${s.draft || s.tab==='week'?'':`<nav class="dd-tabs" aria-label="Daily Diète">${Object.entries(tabs).map(([id,name])=>`<button type="button" data-diet="tab" data-value="${id}" aria-pressed="${id===tab}">${name}</button>`).join('')}</nav>`}
      ${!s.mine && tab!=='team' && tab!=='community' ? `<div class="dd-panel dd-author">${athleteSpriteHtml(person.athlete_slug)}<div><small>Suivi du coach</small><b>${esc(person.display_name || person.athlete_slug)}</b></div>${s.draft?'':button('self','Mon espace')}</div>` : ''}
      ${zone}
      <footer class="dd-foot"><p>Journal de suivi · Repères personnels, sans diagnostic ni prescription médicale. Les jours non saisis sont exclus des moyennes.</p>
      <details><summary>Sources et confidentialité</summary>
      <p>Anses. 2025. Table de composition nutritionnelle des aliments Ciqual 2025 · <a href="https://ciqual.anses.fr/#/cms/telechargement/node/20" target="_blank" rel="noopener noreferrer">Licence ouverte</a>. Valeurs pour 100 g, protéines N × 6,25. Les traces, seuils et valeurs inconnues sont signalés.</p>
      <p>Produits de marque · <a href="https://world.openfoodfacts.org/terms-of-use" target="_blank" rel="noopener noreferrer">Open Food Facts · ODbL</a>. Fiches déclaratives, à vérifier sur l’emballage. Les portions et recettes personnelles sont identifiées.</p>
      <p>Privé par défaut. Tu peux partager une journée ou un modèle séparément. La publication montre ton nom, tes repas, leurs quantités et les macros. Tes pesées, objectifs et commentaires restent hors publication.</p></details></footer>`
    updateReview()
  }
  function rebuildIndex() {
    const personal=s.data.foods.filter(r=>validFood(r.food)).map(r=>r.food)
    const map=new Map([...personal,...foods].map(f=>[f.id,f]))
    s.index=foodIndex([...map.values()])
  }
  async function load(message='') {
    const ticket=++loading
    if (!live()) return
    main.innerHTML=header('Daily Diète','back')+'<p class="dd-note" role="status">Synchronisation du journal…</p>'
    try {
      if (coach && !s.rosterLoaded) {
        s.people=await api.roster()
        s.rosterLoaded=true
        const person=s.people.find(p=>p.athlete_slug===initialSlug)
        if (person) s.owner=person.user_id
      }
      if (!live() || ticket!==loading) return
      s.mine=s.owner===uid
      s.person=s.people.find(p=>p.user_id===s.owner)
      if (!s.mine && !s.person) throw Error('Profil non disponible.')
      s.profile=null
      if (s.tab==='team') {
        s.team=await api.team(s.people.map(p=>p.user_id),s.day)
        s.team.days=s.team.days.filter(safeDoc)
      } else {
        await cycle.tracking()
        if (!live() || ticket!==loading) return
        const d=await api.load(s.owner,uid,s.day)
        if (!live() || ticket!==loading) return
        if (d.doc && !safeDoc(d.doc)) throw Error('Cette journée contient une fiche invalide. Écriture suspendue pour préserver le journal.')
        d.days=d.days.filter(safeDoc)
        d.templates=d.templates.filter(safeDoc)
        s.meals=Object.fromEntries(Object.entries(meals).map(([id,label])=>{
          const name=d.names?.[id]
          return [id,s.mine && typeof name==='string' && name.trim() ? name.trim().slice(0,32) : label]
        }))
        await cycle.enrich(d)
        if (!live() || ticket!==loading) return
        s.data=d
        rebuildIndex()
        if (s.tab==='community') {
          const result=await api.invoke('community',{search:s.query,onlyStars:s.onlyStars,offset:s.offset})
          s.more=!!result.more
          s.publications=result.items.filter(safeDoc)
        }
      }
      if (live() && ticket===loading) draw(message)
    } catch (error) {
      if (!live() || ticket!==loading) return
      main.innerHTML=header('Daily Diète','back')+`<div class="dd-panel"><p data-status role="alert">${esc(error.message)}</p>${button('reload','Réessayer')}${button('tab','Mon journal','journal')}${button('back','Menu Diète')}</div>`
    }
  }
  function draft(type,fields={}) {
    s.draft={type,entries:[],title:'',servings:1,...fields}
    draw()
    window.scrollTo(0,0)
  }
  const entries = () => s.draft?.entries || s.data.doc?.entries || []
  const byId = id => [...s.data.templates,...s.data.days].find(d=>d.id===id)
  const personal = id => s.data.foods.find(r=>r.food_id===id)
  const target = () => goalAt(s.data.goals,s.day,s.owner)
  async function saveDay(rows,day=s.day,base=s.data.doc,extras={}) {
    if (!s.mine) throw Error('Seul le titulaire peut écrire dans son journal.')
    if (rows.length>250) throw Error('Maximum de 250 aliments par jour.')
    if (base?.visibility && base.visibility!=='private' && !confirm('Cette journée est partagée. Mettre à jour son contenu visible ?')) return
    const source=base?.id ? base : {kind:'day',day,title:'Journal du '+dateLabel(day),user_id:uid,author_id:uid}
    const frozenRest=base?.id ? base.rest_day : (day===s.day && s.slot ? s.slot.rest : null)
    const synced=await api.saveDoc({...source,rest_day:frozenRest,...extras,entries:rows})
    const changed = s.day!==day
    s.pinned=day!==s.today
    s.day=day; s.tab='journal'; s.draft=null
    if (changed) return load('Journal synchronisé.')
    const previous=s.records
    if (!live()) return
    s.data.doc=synced
    s.data.days=[synced,...s.data.days.filter(d=>d.id!==synced.id)]
    s.activity=updateLog(s.activity,synced)
    s.records=progress(s.activity,s.today)
    const reward=Object.keys(s.records).some(key=>s.records[key].current>previous[key].current)
    const focus=main.querySelector('[data-diet="check-meal"]:focus')?.dataset.value
    draw(reward?'Journée renseignée · série mise à jour.':'Journal synchronisé.')
    if (focus) main.querySelector('[data-diet="check-meal"][data-value="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
  }
  async function saveModel(name,rows,original=null,owner=s.owner) {
    if (!name.trim() || !rows.length) throw Error('Donne un nom au modèle et ajoute des aliments.')
    if (original?.visibility==='community' && !confirm('Mettre à jour ce modèle publié ?')) return
    await api.saveDoc(original ? {...original,title:name.trim(),entries:rows} : { kind:'template',user_id:owner,author_id:uid,title:name.trim().slice(0,120),entries:rows })
    s.owner=owner; s.draft=null; s.tab='library'
    await load('Modèle enregistré.')
  }
  async function writeEntries(rows) {
    if (s.draft) { s.draft.entries=rows; draw() }
    else if (s.day>s.today) await saveDay(rows.map(i=>({...i,pending:true})))
    else await saveDay(rows)
  }
  function showResults(list) {
    s.results=list
    const el=main.querySelector('[data-results]')
    if (el) el.innerHTML=resultRows(list)
  }
  function searchLocal() {
    const needle=normalize(s.term)
    if (s.source==='catalog' && needle) return showResults(findFoods(s.index,s.term))
    const mine=s.data.foods.filter(r=>validFood(r.food))
    let pool=s.source==='favorites' ? mine.filter(f=>f.favorite).map(f=>f.food) :
      s.source==='my-foods' ? mine.map(f=>f.food) : s.source && Object.hasOwn(categories,s.source) ? foods.filter(f=>f.category===s.source) : recentFoods(s.mine?s.data.days:[])
    if (!pool.length && s.source==='catalog') pool=foods.filter(f=>['13039','9104','32140','36018','26038','19646','20304','20587'].includes(f.id.split(':')[1]))
    showResults(needle ? findFoods(foodIndex(pool),s.term) : pool.slice(0,50))
  }
  function openSearch(term='') {
    s.source='catalog'; s.term=term
    modal('Inventaire alimentaire',foodPicker(s))
    searchLocal()
    main.querySelector('[data-query]').focus()
  }
  function chooseFood(food) {
    if (s.matchIndex!=null) {
      const row=s.draft.lines[s.matchIndex]
      Object.assign(row,{food,portion:food.portion||null,density:food.density||null,warning:'Vérifie la nouvelle correspondance.'})
      if (food.unit==='portion' && (!food.portion || row.unit!==food.portionUnit)) row.unit='portion'
      s.matchIndex=null;draw();return
    }
    s.row={food,qty:food.basis,unit:food.unit,meal:s.meal}
    showEntry()
  }
  function showEntry() {
    modal(s.edit>=0?'Modifier la ligne':'Ajouter un aliment',entryForm(s,s.row))
    updateEntry(main.querySelector('[data-diet-form="entry"]'))
  }
  function updateEntry(form) {
    const food=s.row.food, unit=form.elements.unit.value
    const portion=form.querySelector('[data-portion]'), density=form.querySelector('[data-density]')
    if (portion) {
      portion.hidden=unit!=='portion'
      density.hidden=unit===food.unit || unit==='portion'
    }
    const preview=form.querySelector('[data-preview]')
    try { preview.textContent=macros(totals([entryFromForm(form,s.row)])) }
    catch (e) { preview.textContent=e.message }
  }
  function reviewLines() {
    const form=main.querySelector('[data-diet-form="review"]')
    if (!form) return
    const draft=s.draft
    draft.title=form.elements.namedItem('title').value
    draft.target=form.elements.namedItem('target').value
    for (const card of form.querySelectorAll('[data-line]')) {
      const row=draft.lines[Number(card.dataset.line)]
      const val=k=>card.querySelector('[name="'+k+'"]')?.value
      row.meal=val('meal');row.unit=val('unit');row.quantity=val('quantity') ? Number(val('quantity')):null
      for (const k of ['density','portion']) if (val(k)!=null) row[k]=val(k)?Number(val(k)):null
      const info=card.querySelector('[data-row-totals]')
      const fiberInput=card.querySelector('[name="fiberLabel"]')
      fiberInput?.setCustomValidity('')
      try {
        if (row.food && fiberInput) row.food=withLabel(row.food,fiberInput.value)
        info.textContent=macros(totals(previewEntries([row])))
      }
      catch (e) {
        info.textContent=e.message.replace(/^Ligne 1 · /,'')
        if (fiberInput && e.message.includes('fibres')) fiberInput.setCustomValidity(e.message)
      }
    }
  }
  function updateReview() {
    const box=main.querySelector('[data-draft-total]')
    if (!box) return
    reviewLines()
    if (main.querySelector('[data-diet-form="review"] :invalid[name="fiberLabel"]')) {box.textContent='Vérifie les fibres sur l’étiquette.';return}
    try { box.innerHTML=summary(previewEntries(s.draft.lines),target()) }
    catch(e) { box.textContent=e.message }
  }
  function showPantry() {
    modal('Mon grimoire',`<div class="dd-tools">${button('new-recipe','+ Recette','','dd-main')}${button('manual','+ Aliment')}</div>
      ${s.data.foods.filter(r=>validFood(r.food) && ['Recette','Personnel'].includes(r.food.source)).map(r=>`<div class="dd-panel"><strong>${esc(r.food.name)}</strong><small>${esc(r.food.source)} · ${fmt(r.food.values[0],0)} kcal / ${fmt(r.food.basis)} ${esc(r.food.unit)}</small>
        <div class="dd-tools">${button('edit-food','Modifier',r.food_id)}${button('remove-food','Supprimer',r.food_id,'dd-danger')}</div></div>`).join('') || '<p>Crée une recette à partir de tes aliments et retrouve-la dans le journal.</p>'}`)
  }
  function showDoc(doc) {
    modal(doc.title,`${summary(doc.entries,target())}${mealList(doc.entries,false,false)}${s.mine ? button('apply','Ajouter au journal',doc.id,'dd-main'):''}`)
  }
  function showFoodList() {
    const panel=main.querySelector('[data-results]')
    if (panel) panel.innerHTML='<p role="status">Recherche du produit…</p>'
  }
  async function branded(query,code='') {
    showFoodList()
    try {
      const r=await api.invoke('off',{code,query})
      if (!live()) return
      if (code && r.foods.length===1) return chooseFood(r.foods[0])
      showResults(r.foods)
    } catch(e) {
      showResults([])
      throw e
    }
  }
  function preview(draftData,original='') {
    const lines=matchDraft(draftData,s.index)
    draft('review',{title:'Modèle du '+dateLabel(s.day),lines,original,warning:draftData.warning,target:'template'})
    updateReview()
  }
  function copyForm(day) {
    return `<form data-diet-form="copy">
      ${field('from','Journée source',day,'type="date" required')}
      ${field('to','Journée de destination',s.day===day?shift(day,1):s.day,'type="date" required')}
      <label>Repas<select name="meal">${options({'':'Journée entière',...s.meals},'')}</select></label>
      <small>Ajoute les aliments sans effacer ceux déjà présents. Le partage, les commentaires et les pesées ne sont pas copiés.</small>
      ${submit('Confirmer la copie')}</form>`
  }
  async function handle(action,v,el) {
    const idx=Number(v)
    if (['week','set-slot','repeat-slot','adapt-slot','rest-slot','clear-slot','import-week','save-week','cancel-week','history','calendar','month','calendar-day','check-meal','keep-logged','rest-date','refresh-plan'].includes(action)) return cycle.action(action,v)
    const doc=byId(v)
    const item=s.publications.find(d=>d.id===v)
    switch(action) {
      case 'home': return onBack()
      case 'cut': return onCut()
      case 'back': s.tab='journal';s.owner=uid;return menu()
      case 'daily': s.tab='journal';s.pinned=false;return load()
      case 'refresh-day': return load()
      case 'reload': return load()
      case 'close': return close()
      case 'tab':
        if(s.tab==='week' && s.week?.changed && !confirm('Quitter la semaine sans enregistrer le brouillon ?')) return
        s.tab=v;return load()
      case 'athlete': s.owner=v;s.tab='journal';return load()
      case 'self': s.owner=uid;s.tab='journal';return load()
      case 'prev': case 'next': case 'today': return cycle.select(action==='today'?s.today:shift(s.day,action==='next'?1:-1))
      case 'goals': return modal('Objectifs nutritionnels',goalForm(s))
      case 'trends': case 'period': return modal('Tendances',trendsView(s,idx||7))
      case 'labels': return modal('Mes repas',`<form data-diet-form="labels">
        <p>Personnalise tes six repas. Les autres membres verront les intitulés habituels.</p>
        <div class="dd-columns">${Object.entries(meals).map(([key,label])=>field(key,label,s.meals[key],'maxlength="32" required')).join('')}</div>
        ${submit('Enregistrer les noms')}</form>`)
      case 'permissions': return modal('Confidentialité',`<form data-diet-form="permissions">
        <label class="dd-check"><input name="journal" type="checkbox"${checked(s.data.permissions.journal)}> Autoriser le coach à consulter mes journaux, mon planning, mes séries, mes dates de séance et mes objectifs</label>
        <label class="dd-check"><input name="weight" type="checkbox"${checked(s.data.permissions.weight)}> Autoriser mon coach à voir mon historique de poids</label>
        <label>Fuseau du calendrier<select name="time_zone">${options(Object.fromEntries([...new Set([s.zone,Intl.DateTimeFormat().resolvedOptions().timeZone,'Europe/Paris',...(Intl.supportedValuesOf?.('timeZone')||[])])].filter(Boolean).map(zone=>[zone,zone])),s.zone)}</select></label>
        <small>Les séances suivent ce fuseau. Les dates de tes journaux restent fixes.</small>
        <p>Tu peux retirer chaque autorisation ici. Les journées partagées individuellement restent visibles selon leur propre réglage.</p>${submit('Mettre à jour les accès')}</form>`)
      case 'weight': return modal('Pesée du jour',`<form data-diet-form="weight">${numberField('kg','Poids (kg)',s.data.weights.find(w=>w.day===s.day)?.kg)}<small>${esc(dateLabel(s.day))} · Indépendant de CUT et des programmes.</small>${submit('Enregistrer la pesée')}</form>`)
      case 'add': s.matchIndex=null;[s.meal,s.slotTime]=v.split('@');s.edit=-1;s.inPantry=false;return openSearch()
      case 'edit': s.edit=idx;s.row=entries()[idx];[s.meal,s.slotTime]=groupKey(s.row).split('@');s.matchIndex=null;return showEntry()
      case 'remove-entry': return writeEntries(entries().filter((_,i)=>i!==idx))
      case 'copy-meal': return modal('Dupliquer le repas',`<form data-diet-form="copy-meal"><input type="hidden" name="from" value="${esc(v)}"><label>Repas cible<select name="dest">${options(s.meals,v.split('@')[0])}</select></label><small>Les aliments seront ajoutés aux entrées existantes.</small>${submit('Dupliquer le repas')}</form>`)
      case 'duplicate': case 'copy-day': return modal('Copier une journée',copyForm(action==='duplicate'?s.day:shift(s.day,-1)))
      case 'delete-day': case 'delete-model':
        if (action==='delete-day' && s.data.doc?.virtual) {
          if (confirm('Masquer le planning pour cette date ?')) return saveDay([])
          return
        }
        if (confirm('Supprimer ce document, son partage et ses commentaires ?')) { await api.removeDoc(action==='delete-day'?s.data.doc:doc);return load('Suppression enregistrée.') }
        return
      case 'add-import': s.draft.lines.push({query:'À associer',meal:'snack',unit:'g',quantity:null,food:null});draw();return
      case 'match': s.matchIndex=idx;s.inPantry=false;s.edit=-1;return openSearch(s.draft.lines[idx].query)
      case 'remove-import': s.draft.lines.splice(idx,1);draw();return
      case 'pick': return chooseFood(s.results[idx])
      case 'search-back': return openSearch(s.term)
      case 'scan': return modal('Scanner un produit',`<form data-diet-form="barcode">
        ${field('code','Code EAN / UPC','','inputmode="numeric" pattern="[0-9]{8,14}" required')}
        ${submit('Chercher par code-barres')}<label>Prendre une photo ou ouvrir une image<input data-photo type="file" accept="image/*" capture="environment"></label>
        <small>Cadre les barres horizontalement, en pleine lumière. La lecture se fait sur cet appareil. Seul le numéro est envoyé à Open Food Facts.</small>${button('search-back','Retour à la recherche')}</form>`)
      case 'online': return branded(s.term)
      case 'recent': case 'favorites': case 'my-foods': case 'catalog':
        s.source=v || action;s.term='';main.querySelector('[data-query]').value='';searchLocal();return
      case 'manual': s.manual=null;return modal('Nouvel aliment',foodForm())
      case 'recipes': s.inPantry=true;s.matchIndex=null;return showPantry()
      case 'new-recipe': return draft('recipe')
      case 'edit-food': {
        const saved=personal(v)
        if (saved.ingredients.length) return draft('recipe',{id:v,title:saved.food.name,entries:saved.ingredients,servings:saved.servings,yieldG:saved.food.portion ? saved.food.portion*saved.servings:null})
        s.manual=saved.food;return modal('Modifier ma fiche',foodForm(s.manual))
      }
      case 'remove-food':
        if (confirm('Supprimer cette fiche personnelle ? Les repas déjà enregistrés conservent leurs données.')) {
          await api.removeFood(v);s.data.foods=s.data.foods.filter(f=>f.food_id!==v);rebuildIndex();showPantry()
        }
        return
      case 'favorite-food': {
        const f=s.row.food, saved=personal(f.id)
        await saveFood(f,{favorite:!saved?.favorite})
        el.textContent=saved?.favorite?'Favori':'Retirer des favoris'
        return
      }
      case 'new-template': return draft('template')
      case 'as-template': return draft('template',{title:'Modèle du '+dateLabel(s.day),entries:structuredClone(plainRows(entries()))})
      case 'edit-model': return draft('template',{id:doc.id,original:doc,title:doc.title,entries:structuredClone(doc.entries)})
      case 'clone-model': return draft('template',{entries:structuredClone(doc.entries),title:('Copie · '+doc.title).slice(0,120)})
      case 'assign-model': {
        const choices=Object.fromEntries(s.people.filter(p=>p.user_id!==doc.user_id).map(p=>[p.user_id,p.display_name || p.athlete_slug]))
        return modal('Attribuer un modèle',`<form data-diet-form="assign"><input type="hidden" name="model" value="${esc(doc.id)}"><strong>${esc(doc.title)}</strong>
          <label>Destinataire<select required name="recipient"><option value="">Choisir un athlète</option>${options(choices)}</select></label>
          <small>Une copie privée sera déposée dans ses modèles. Son journal restera intact.</small>${submit('Attribuer le modèle')}</form>`)
      }
      case 'original': {
        const url=planSource(doc,uid)
        if (!url) throw Error('Document indisponible.')
        if (Capacitor.isNativePlatform()) return Browser.open({url})
        window.open(url,'_blank','noopener,noreferrer')
        return
      }
      case 'model': return showDoc(doc)
      case 'public-detail': return showDoc(item)
      case 'copy-public': return draft('template',{entries:structuredClone(item.entries),title:('Copie · '+item.title).slice(0,120)})
      case 'apply': {
        const source=doc||item
        return modal('Utiliser cette diète',`<form data-diet-form="apply"><input type="hidden" name="source" value="${esc(v)}"><p>${esc(source.title)}</p>${field('date','Ajouter au journal du',s.day,'type="date" required')}<small>Les repas existants seront conservés. Une copie est indépendante du modèle.</small>${submit('Ajouter les repas')}</form>`)
      }
      case 'star': {
        const enabled=!s.data.stars.some(f=>f.document_id===v)
        await api.star(uid,v,enabled)
        s.data.stars=s.data.stars.filter(f=>f.document_id!==v)
        if(enabled) s.data.stars.push({document_id:v})
        if (!enabled && s.onlyStars) { s.offset=0;return load() }
        return draw()
      }
      case 'stars': s.onlyStars=!s.onlyStars;s.offset=0;return load()
      case 'feed-page': s.offset=Math.max(0,s.offset+Number(v));window.scrollTo(0,0);return load()
      case 'share':
        return modal('Visibilité',`<form data-diet-form="share"><input name="id" type="hidden" value="${esc(doc.id)}"><strong>${esc(doc.title)}</strong>
          <label>Qui peut voir ce contenu ?<select name="visibility">${options(visibility,doc.visibility)}</select></label>
          <p>En communauté, ton nom, les repas et les quantités deviennent visibles et copiables. Les copies déjà effectuées restent indépendantes. Tes pesées et commentaires ne sont jamais publiés.</p>
          ${s.data.permissions.journal && doc.kind==='day'?'<p class="dd-warn">Le coach a également accès à tous tes journaux via Accès coach.</p>':''}${submit('Confirmer la visibilité')}</form>`)
      case 'assistant': case 'generate': {
        const config=await api.invoke('configuration').catch(()=>({ai:false}))
        return modal(action==='generate'?'Composer un modèle':'Importer une diète',assistantForm(s,action==='generate',config.ai))
      }
      case 'discard': if (confirm('Quitter ce brouillon sans enregistrer ?')) { s.draft=null;draw() };return
      case 'remove-comment': await api.removeComment(v);return load('Commentaire retiré.')
    }
  }
  async function saveFood(food,extras={}) {
    const saved=personal(food.id)
    const result=await api.saveFood({user_id:uid,food_id:food.id,food,ingredients:saved?.ingredients || [],servings:saved?.servings || null,favorite:!!saved?.favorite,...extras})
    s.data.foods=[result,...s.data.foods.filter(f=>f.food_id!==food.id)]
    rebuildIndex()
  }
  async function append(rows,day,model=false) {
    let dest=s.data.doc
    if(day!==s.day) {
      const [stored,plan]=await Promise.all([api.day(uid,day),api.week(uid,day)])
      dest=projectDay(s,day,stored,plan).doc
    }
    const selected=plainRows(rows)
    const combined=(model?applyModel:addLogged)(dest?.entries||[],selected)
    if (combined===dest?.entries) throw Error('Ces aliments sont déjà enregistrés pour cette journée.')
    if(day>s.today) combined.forEach(i=>i.pending=true)
    await saveDay(combined,day,dest)
  }
  async function send(form,submitter) {
    const fd=new FormData(form)
    const get=key=>String(fd.get(key)||'').trim()
    const n=key=>get(key)===''?null:Number(get(key).replace(',','.'))
    switch (form.dataset.dietForm) {
      case 'entry': {
        const line=entryFromForm(form,s.row)
        if (s.slotTime && line.meal===s.meal) line.slotTime=s.slotTime
        const rows=[...entries()]
        if (s.edit>=0) rows[s.edit]=s.draft ? line : {...line,pending:!!rows[s.edit].pending}
        else if (!s.draft) return saveDay(s.day>s.today ? [...rows,{...line,pending:true}] : addLogged(rows,[line]))
        else rows.push(line)
        return writeEntries(rows)
      }
      case 'food': {
        const values=Object.keys(nutrients).map(n)
        const unit=get('unit')
        const f={id:s.manual?.id || 'my:'+idFor(),name:get('name'),values,unit,basis:unit==='portion'?1:100,
          source:'Personnel', category:unit==='ml'?'drink':'dish',portion:n('portion')}
        if (unit==='portion' && ['g','ml'].includes(get('portionUnit'))) {
          f.portionUnit=get('portionUnit')
          positive(f.portion,'Taille de la portion')
        }
        if (!f.name || !validFood(f) || f.values.slice(0,4).includes(null) || f.portion!=null && f.portion<=0) throw Error('Vérifie les valeurs de la fiche.')
        await saveFood(f)
        return s.inPantry ? showPantry():chooseFood(f)
      }
      case 'copy-meal': {
        const more=entries().filter(i=>groupKey(i)===get('from')).map(({slotTime,...i})=>({...i,meal:get('dest')}))
        return writeEntries(s.draft?mergeEntries(entries(),more):addLogged(entries(),more))
      }
      case 'copy': {
        const from=get('from')
        const source=from===s.day?s.data.doc:projectDay(s,from,await api.day(uid,from),await api.week(uid,from)).doc
        if (!source) throw Error('Aucun repas à cette date.')
        return append(source.entries.filter(i=>!get('meal') || i.meal===get('meal')),get('to'))
      }
      case 'apply': {
        const doc=byId(get('source')) || s.publications.find(d=>d.id===get('source'))
        return append(doc.entries,get('date'),true)
      }
      case 'goals': {
        const values={user_id:s.owner,author_id:uid,effective:get('effective')}
        for (const key of goalKeys) values[key]=n(key)
        if (!(values.kcal>0 && values.protein>0 && values.fat>0 && values.carbs>=0 && (!values.fiber || values.fiber>0))) throw Error('Renseigne des objectifs valides.')
        const energy=values.protein*4+values.carbs*4+values.fat*9
        if (Math.abs(energy-values.kcal)>values.kcal*0.15 && !confirm('Les macros indiquent environ '+fmt(energy,0)+' kcal. Conserver ces objectifs indépendants ?')) return
        await api.goal(values)
        s.day=values.effective;return load('Objectifs enregistrés.')
      }
      case 'weight': await api.weight({user_id:uid,day:s.day,kg:positive(n('kg'),'Poids')});return load('Pesée enregistrée.')
      case 'labels': {
        const names=Object.fromEntries(Object.keys(meals).map(id=>[id,get(id)]))
        if (new Set(Object.values(names).map(normalize)).size!==6 || Object.values(names).some(value=>!normalize(value))) throw Error('Donne un nom distinct à chaque repas.')
        await api.labels({user_id:uid,names})
        return load('Repas personnalisés.')
      }
      case 'permissions': await api.permissions({user_id:uid,time_zone:get('time_zone'),journal:fd.has('journal'),weight:fd.has('weight')});return load('Autorisations mises à jour.')
      case 'comment': await api.comment({document_id:s.data.doc.id,coach_id:uid,body:get('body')});return load('Recommandation envoyée.')
      case 'share': {
        const doc=byId(get('id'))
        if(doc.entries.some(r=>r.pending) && get('visibility')!=='private' && !confirm('Les repas prévus seront également visibles. Confirmer le partage ?')) return
        await api.saveDoc({...doc,visibility:get('visibility')})
        return load('Visibilité enregistrée.')
      }
      case 'community': s.query=get('author');s.onlyStars=false;s.offset=0;return load()
      case 'barcode': {
        const code=get('code')
        openSearch(code);return branded('',code)
      }
      case 'recipe': {
        const {id,entries}=s.draft
        const food=recipe(id || 'recipe:'+idFor(),get('name'),entries,n('servings'),n('yieldG'))
        await saveFood(food,{ingredients:entries,servings:n('servings')})
        s.draft=null;draw('Recette enregistrée dans Mes aliments.');return
      }
      case 'assign': {
        const source=byId(get('model')), recipient=get('recipient')
        if (!s.coach || !source || source.kind!=='template' || recipient===source.user_id || !s.people.some(p=>p.user_id===recipient)) throw Error('Vérifie le modèle et le destinataire.')
        return saveModel(source.title,source.entries,null,recipient)
      }
      case 'slot': case 'repeat': case 'rest-date': return cycle.form(form,fd)
      case 'template':
        if (s.draft.weekIndex!=null) return cycle.editSlot(get('title'),s.draft.entries)
        return saveModel(get('title'),s.draft.entries,s.draft.original)
      case 'assistant': {
        const generate=get('mode')==='generate'
        const text=get('text')
        const goals=goalAt(s.data.goals,s.day,s.owner)
        if (submitter?.value==='ai') {
          if (!fd.has('consent')) throw Error('Confirme l’envoi à OpenAI.')
          const preferred={mixed:'Variée',vegetarian:'Végétarienne',plant:'Végétale'}
          const prompt=generate ? ['Préférences : '+preferred[get('pattern')],'Exclusions : '+get('exclude'),text].join('\n') : text
          const draft=await api.invoke('assistant',{mode:get('mode'),text:prompt,consent:true,goals:generate?Object.fromEntries(goalKeys.map(k=>[k,goals?.[k]||null])):null})
          return preview(draft,text)
        }
        if (generate && text) throw Error('Le générateur local utilise les préférences et exclusions des champs dédiés. Retire le texte libre ou choisis l’IA.')
        return preview(generate ? templateDraft(foods,goals,get('pattern'),get('exclude')) : localDraft(text),text)
      }
      case 'review': {
        reviewLines()
        if (!fd.has('reviewed')) throw Error('Vérifie la prévisualisation.')
        const rows=previewEntries(s.draft.lines)
        if (get('target')==='day' && s.mine) return append(rows,s.day)
        return saveModel(get('title'),rows)
      }
    }
  }
  function preserveDraft(form) {
    if (form?.dataset.dietForm==='recipe') {
      s.draft.title=form.elements.namedItem('name').value
      s.draft.servings=form.elements.servings.value
      s.draft.yieldG=form.elements.yieldG.value
    } else if (form?.dataset.dietForm==='template') s.draft.title=form.elements.namedItem('title').value
    else if (form?.dataset.dietForm==='review') reviewLines()
  }
  async function run(task) {
    if (busy || !live()) return
    busy=true
    main.setAttribute('aria-busy','true')
    const panel=main.querySelector('dialog[open]')
    try { await task() }
    catch (e) { notify(e.message || 'Impossible de terminer cette action.',true) }
    finally {
      busy=false
      if (live()) {
        main.removeAttribute('aria-busy')
        if (panel?.open && !panel.isConnected) panel.close()
      }
    }
  }
  function click(e) {
    const el=e.target.closest('[data-diet]')
    if (!el || !main.contains(el)) return
    e.preventDefault()
    if (busy && el.dataset.diet==='close') return
    if (['close','home','back'].includes(el.dataset.diet)) { if (el.dataset.diet==='close') close();else void handle(el.dataset.diet);return }
    preserveDraft(el.closest('form'))
    void run(()=>handle(el.dataset.diet,el.dataset.value,el))
  }
  function input(e) {
    const el=e.target
    const form=el.closest('form')
    if (el.matches('[data-query]')) { s.term=el.value; if (s.source==='online') s.source='catalog';searchLocal() }
    if (form?.dataset.dietForm==='entry') updateEntry(form)
    if (form?.dataset.dietForm==='food') form.querySelector('[data-portion-unit]').hidden=form.elements.unit.value!=='portion'
    if (form?.dataset.dietForm==='recipe') {
      preserveDraft(form)
      if (el.name==='servings') {
        const subtotal=totals(s.draft.entries.map(row=>({...row,qty:row.qty/(Number(s.draft.servings)||1)})))
        form.querySelector('[data-serving]').textContent='Par portion · '+macros(subtotal)
      }
    }
    if (form?.dataset.dietForm==='review') {
      reviewLines()
      if (el.name==='unit') draw()
      else updateReview()
    }
  }
  function change(e) {
    const el=e.target
    if (el.matches('[data-day]') && el.value) void run(()=>cycle.select(el.value))
    if (el.matches('[data-effective]') && el.value) void run(()=>cycle.effective(el.value))
    if (el.matches('[data-photo]') && el.files[0]) void run(async ()=>{
      const {scanBarcode}=await import('./scan.js')
      const code=await scanBarcode(el.files[0])
      if (live() && el.isConnected) { openSearch(code);await branded('',code) }
    })
  }
  function save(e) {
    if (!e.target.dataset.dietForm) return
    e.preventDefault()
    void run(()=>send(e.target,e.submitter))
  }
  const cycle=connectWeek(s,{api,load,draw,modal,close,draft,saveDay})
  function refreshClock(event) {
    if (!live() || !s.today || busy || s.tab!=='journal' || s.draft || main.querySelector('dialog[open]') || document.hidden) return
    const now=zonedDay(s.zone)
    if (now===s.today && !(event?.type==='visibilitychange' || event?.persisted)) return
    if (!s.pinned) s.day=now
    void run(load)
  }
  const clock=setInterval(refreshClock,15000)
  document.addEventListener('visibilitychange',refreshClock)
  window.addEventListener('pageshow',refreshClock)
  main.addEventListener('click',click)
  main.addEventListener('input',input)
  main.addEventListener('change',change)
  main.addEventListener('submit',save)
  if (coach && initialSlug) { s.tab=initialSlug==='team'?'team':'journal';void run(load) }
  else menu()
  return () => {
    clearInterval(clock)
    document.removeEventListener('visibilitychange',refreshClock)
    window.removeEventListener('pageshow',refreshClock)
    active=false;loading++;close()
    main.removeEventListener('click',click)
    main.removeEventListener('input',input)
    main.removeEventListener('change',change)
    main.removeEventListener('submit',save)
  }
}
