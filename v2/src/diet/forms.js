import { completeFood, fiberSource, withLabel } from './nutrition.mjs'
import { categories, meals, nutrients, goalKeys, fmt, dateLabel, totals, makeEntry, goalAt } from './model.mjs'
import { esc, icon, button, options, field, numberField, title, submit, macros, mealList, summary, lineView } from './views.js'

export const units={g:'Grammes',ml:'Millilitres',portion:'Portions'}
const choose=(name,label,choices,current)=>`<label>${label}<select name="${name}" required>${options(choices,current)}</select></label>`
const dataNote = '<small>Vérifie la référence, la préparation (crue ou cuite) et les quantités. Une valeur manquante rend le total correspondant partiel.</small>'
const numberLabels=Object.values(nutrients)
export function goalForm(s) {
  const values=goalAt(s.data.goals,s.day,s.owner)
  return `<form data-diet-form="goals">${field('effective','À partir du',s.day,'type="date" required')}
    <div class="dd-columns">${goalKeys.map((key,i)=>numberField(key,numberLabels[i]+(i?' (g)':' (kcal)'),values?.[key],key!=='fiber')).join('')}</div>
    <p>Objectifs ${s.mine?'personnels':'prescrits au sportif'}. Les prescriptions du coach sont prioritaires à date égale. La saisie ne modifie aucune consommation.</p>
    <p class="dd-note">Aucune restriction ou perte rapide n’est recommandée. Valide les objectifs avec un professionnel de santé. Ne limite pas ton hydratation.</p>
    ${submit('Enregistrer les objectifs')}</form>`
}
export function foodForm(food) {
  return `<form data-diet-form="food">${field('name','Nom de l’aliment',food?.name,'maxlength="150" required')}
    ${choose('unit','Valeurs pour', {g:'100 g',ml:'100 ml',portion:'Une portion'},food?.unit || 'g')}
    <div class="dd-columns">${Object.keys(nutrients).map((key,i)=> numberField(key,numberLabels[i]+(i?' (g)':' (kcal)'),food?.values[i],i!==4)).join('')}</div>
    ${numberField('portion','Taille d’une portion dans l’unité de référence (facultatif)',food?.portion,false)}
    <div data-portion-unit ${food?.unit==='portion'?'':'hidden'}>
      ${choose('portionUnit','Unité d’une portion sur l’étiquette',{unknown:'Non précisée',g:'Grammes',ml:'Millilitres'},food?.portionUnit||'unknown')}
    </div>
    <small>Aliment personnel · recopie les valeurs de l’étiquette. Fibres inconnues ? Laisse le champ vide. Saisis 0 si l’étiquette indique zéro.</small>
    ${submit('Enregistrer cet aliment')}</form>`
}
export function foodPicker(s) {
  return `<div class="dd-search">
    <label>Rechercher un aliment<input data-query type="search" autocapitalize="off" placeholder="Riz cuit, pomme, tofu…" maxlength="120" value="${esc(s.term)}"></label>
    ${button('online','Marques')}
    </div>
    <div class="dd-tools">${button('catalog','Ciqual')}${button('recent','Récents')}${button('favorites','Favoris')}${button('my-foods','Mes aliments')}${button('scan','Code-barres')}${button('manual','+ Créer')}</div>
    <div class="dd-tools">${Object.entries(categories).map(([id,label])=>button('catalog',icon(id,23)+esc(label),id)).join('')}</div>
    <div class="dd-results" data-results aria-live="polite"></div>
    <small>Ciqual 2025 · Anses, 3 484 fiches. Marques et codes-barres · Open Food Facts (ODbL), données contributives à vérifier sur l’étiquette. La recherche de marque envoie le nom du produit à Open Food Facts.</small>`
}
export function resultRows(foods) {
  return foods.map((food,i)=>`<button class="dd-result" type="button" data-diet="pick" data-value="${i}">${icon(food.category,36)}
    <span><b>${esc(food.name)}</b><small>${esc(food.source)} · ${fmt(food.basis)} ${esc(food.unit)} · ${fmt(food.values[0],0)} kcal</small></span><strong>›</strong></button>`).join('') || '<p>Aucun résultat. Essaie un autre terme, un code-barres ou une saisie manuelle.</p>'
}
export function entryForm(s,row) {
  const food=completeFood(row.food)
  const fav=s.data.foods.find(r=>r.food_id===food.id)?.favorite
  const recipe=food.unit==='portion'
  return `<form data-diet-form="entry">
    <div class="dd-author">${icon(food.category,44)}<div><h3>${esc(food.name)}</h3><small>${esc(food.source)} · valeurs pour ${fmt(food.basis)} ${esc(food.unit)}</small></div></div>
    <small>${food.values.map((n,i)=>esc(numberLabels[i])+' '+esc(n==null ? food.labels?.[i] || 'n.d.' : fmt(n,3))).join(' · ')}</small>
    ${food.source==='Open Food Facts'?'<p class="dd-warn">Vérifie le produit, son unité et les macros sur l’emballage avant ajout.</p>':''}
    ${fiberSource(food)?'<small>Fibres · '+esc(fiberSource(food))+'</small>':''}
    ${(food.values[4]===null || food.fiberFromLabel) && !food.minimum?.[4] ? `<div class="dd-fiber-input">
      ${numberField('fiberLabel','Fibres en g pour '+food.basis+' '+food.unit+' (facultatif)',food.fiberFromLabel?food.values[4]:null,false)}
      <small>Recopie la valeur de l’étiquette. Laisse vide si elle est inconnue.</small></div>`:''}
    ${row.pending ? '<p class="dd-note">La quantité sera appliquée quand tu valideras le repas.</p>':''}
    ${s.draft?.type==='recipe'?'':choose('meal','Repas',s.meals,row.meal)}
    <div class="dd-columns">${numberField('qty','Quantité',row.qty)}${choose('unit','Unité',recipe ? {portion:'Portion',...(['g','ml'].includes(food.portionUnit)&&food.portion?{[food.portionUnit]:units[food.portionUnit]}:{})}:units,row.unit)}</div>
    ${recipe?'':`<div data-portion>${numberField('portion','Taille d’une portion ('+food.unit+')',food.portion,false)}</div>
      <div data-density>${numberField('density','Masse volumique connue (g/ml)',food.density,false)}<small>Pour convertir un poids en volume ou inversement, indique la valeur réelle du produit.</small></div>`}
    <div data-preview class="dd-note" aria-live="polite"></div>
    <div class="dd-tools">${submit(s.edit>=0?'Mettre à jour':'Ajouter')}${button('favorite-food',fav?'Retirer des favoris':'Favori')}
      ${s.edit>=0 ? button('remove-entry','Supprimer',s.edit,'dd-danger'):button('search-back','Autre aliment')}</div></form>`
}
export function entryFromForm(form,row) {
  const values=new FormData(form)
  const number=key=>values.get(key)?Number(values.get(key)):null
  const food=withLabel(row.food,values.get('fiberLabel'))
  return makeEntry(food,number('qty'),values.get('unit'),values.get('meal')||row.meal,number('portion'),number('density'))
}
export function recipeView(draft) {
  return `<form class="dd-panel" data-diet-form="recipe">${title('Atelier des recettes','book')}
    ${field('name','Nom de la recette',draft.title,'required maxlength="120" data-draft')}
    <div class="dd-columns">${numberField('servings','Nombre de portions',draft.servings)}${numberField('yieldG','Poids final en g (facultatif)',draft.yieldG,false)}</div>
    <small>Le poids final permet de peser une part après cuisson. Sinon, saisis la recette en portions.</small>
    ${draft.entries.map((row,i)=>lineView(row,i)).join('')}${button('add','+ Ajouter un ingrédient','snack','dd-gold')}
    <strong>Total · ${macros(totals(draft.entries))}</strong>
    <small data-serving>Par portion · ${macros(totals(draft.entries.map(row=>({...row,qty:row.qty/(Number(draft.servings)||1)}))))}</small>
    ${submit('Enregistrer la recette')}${button('discard','Annuler')}</form>`
}
export function editor(s) {
  const draft=s.draft
  if (draft.type==='recipe') return recipeView(draft)
  if (draft.type==='review') return reviewView(s)
  return `<form class="dd-panel" data-diet-form="template">${title('Modèle de diète','book')}
    ${field('title','Nom du modèle',draft.title,'required maxlength="120" data-draft')}
    <small>${s.mine ? 'Privé par défaut · partage depuis Mes diètes.' : 'Attribution privée à '+esc(s.person.display_name || s.person.athlete_slug)}</small>
    ${summary(draft.entries,goalAt(s.data.goals,s.day,s.owner))}
    <div class="dd-grid">${mealList(draft.entries,true,true,s.meals)}</div>
    ${submit(draft.weekIndex!=null?'Garder dans la semaine':s.mine?'Sauvegarder le modèle':'Attribuer ce modèle')}${button('discard','Annuler')}</form>`
}
export function assistantForm(s,generate,ai) {
  const goals=goalAt(s.data.goals,s.day,s.owner)
  return `<form data-diet-form="assistant">
    ${generate ? `<p>Objectifs renseignés · ${goals ? goalKeys.map((k,i)=>numberLabels[i]+' '+fmt(goals[k])).join(' · ') : 'Aucun objectif'}</p>
      ${choose('pattern','Préférences',{mixed:'Variée',vegetarian:'Végétarienne',plant:'Végétale'},'mixed')}
      ${field('exclude','Aliments exclus et allergies (séparés par des virgules)','','maxlength="500"')}
      <small>Le modèle local filtre les termes saisis dans les noms. Il ne garantit pas l’absence d’allergènes ou de traces.</small>` : ''}
    <label>${generate?'Préférences et contraintes pour l’IA':'Diète à importer'}<textarea rows="7" name="text" maxlength="6000" placeholder="${generate?'Horaires, aliments préférés, exclusions…':'Petit-déjeuner : 60 g de flocons d’avoine&#10;Déjeuner : 150 g de riz blanc cuit&#10;100 g de poulet grillé'}" ${generate?'':'required'}></textarea></label>
    <input type="hidden" name="mode" value="${generate?'generate':'import'}">
    <small>${generate?'Le modèle local propose une composition modifiable en fonction des objectifs et du régime choisi. Les contraintes libres exigent une vérification manuelle.':'Lecture locale : un aliment par ligne en g, kg, ml, cl, l ou portions. Les éléments ambigus restent à préciser.'}</small>
    <button class="dd-btn dd-main" type="submit" value="local">${generate?'Composer localement':'Analyser localement'}</button>
    ${ai ? `<label class="dd-check"><input type="checkbox" name="consent"> J’accepte d’envoyer ce texte${generate?', mes objectifs et mes contraintes':''} à OpenAI. Retire les identifiants et données sensibles.</label>
      <button class="dd-btn" type="submit" value="ai">${generate?'Composer avec OpenAI':'Analyser avec OpenAI'}</button>`
    : '<small>OpenAI indisponible sur ce serveur. Les outils locaux restent accessibles.</small>'}
    <p class="dd-note">Brouillon à relire avec le coach. Aucune valeur nutritionnelle fournie par l’IA ne sera enregistrée. Vérifie allergies et emballages.</p></form>`
}
export function reviewView(s) {
  const draft=s.draft
  const rows=draft.lines
  return `<form data-diet-form="review" class="dd-panel">${title('Vérifier la diète','book')}
    <p class="dd-note">${esc(draft.warning)} Vérifie les libellés, les quantités, la cuisson et les portions. Aucun ajout avant confirmation.</p>
    ${draft.original ? `<details><summary>Texte source</summary><p class="dd-text">${esc(draft.original)}</p></details>` : ''}
    ${rows.map((row,i)=>`<article data-line="${i}" class="dd-review-row">
      <div class="dd-row"><b>${i+1} · ${esc(row.query)}</b>${button('remove-import','Retirer',i)}</div>
      ${row.warning ? `<small class="dd-warn">${esc(row.warning)}</small>`:''}
      ${button('match',row.food?icon(row.food.category,28)+esc(row.food.name)+' · '+esc(row.food.source):'Associer un aliment',i,'dd-select-food')}
      <div class="dd-columns">${choose('meal','Repas',s.meals,row.meal)}${numberField('quantity','Quantité',row.quantity)}
      ${choose('unit','Unité',units,row.unit)}
      ${row.food && row.unit==='portion' && row.food.unit!=='portion' ? numberField('portion','Poids / volume par portion ('+row.food.unit+')',row.portion):''}
      ${row.food && row.unit!=='portion' && row.unit!==row.food.unit && row.food.unit!=='portion' ? numberField('density','Masse volumique (g/ml)',row.density):''}</div>
      ${row.food && (row.food.values[4]==null || row.food.fiberFromLabel) && !row.food.minimum?.[4] ?
        numberField('fiberLabel','Fibres de l’étiquette en g pour '+row.food.basis+' '+row.food.unit+' (facultatif)',row.food.fiberFromLabel?row.food.values[4]:null,false):''}
      <small data-row-totals></small>
    </article>`).join('')}
    ${button('add-import','+ Aliment oublié')}
    <div class="dd-note" data-draft-total aria-live="polite"></div>
    ${field('title','Nom du modèle',draft.title,'maxlength="120" required')}
    ${choose('target','Destination',s.mine?{template:'Nouveau modèle privé',day:'Ajouter au journal du '+dateLabel(s.day)}:{template:'Modèle attribué au sportif'},draft.target)}
    <label class="dd-check"><input type="checkbox" required name="reviewed"> J’ai contrôlé toutes les correspondances et les quantités.</label>
    ${submit('Confirmer la diète')}${button('discard','Annuler')}</form>`
}
