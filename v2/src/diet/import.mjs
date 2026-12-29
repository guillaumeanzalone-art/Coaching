import { findFoods, meals, normalize, makeEntry, totals } from './model.mjs'

const mealNames = {
  breakfast:/^(petit dejeuner|petit dej|matin|breakfast)$/, lunch:/^(dejeuner|midi|lunch)$/,
  dinner:/^(diner|dinner|souper|soir)$/, snack:/^(collation[s]?|snack|gouter)$/,
  pre:/^(pre entrainement|pre workout|avant entrainement)$/, post:/^(post entrainement|post workout|apres entrainement)$/
}
export function localDraft(text) {
  let meal='snack', known=false
  const items=[]
  for (let line of text.split(/[\n;•+]|,\s+(?=\d)|\s+et\s+(?=\d)/i)) {
    line=line.trim().replace(/^[-*]\s*/,'')
    if (!line) continue
    const [label,...rest] = line.split(':')
    const heading=Object.keys(mealNames).find(k=>mealNames[k].test(normalize(label)))
    if (heading) { meal=heading; known=true; line=rest.join(':').trim() }
    if (!line) continue
    const quantities=[...line.matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|portions?|unités?|pièces?)\b/gi)]
    const match=quantities.length===1 && !/(?:\d\s*(?:[-–/]|à|ou|a)|-)\s*\d/.test(line) ? quantities[0] : null
    const suffix=match?.[2].toLowerCase()
    const unit=['ml','cl','l'].includes(suffix) ? 'ml' : ['kg','g'].includes(suffix) ? 'g' : 'portion'
    const quantity=match ? Number(match[1].replace(',','.')) * ({kg:1000,cl:10,l:1000}[suffix] || 1) : null
    const query=(match ? line.replace(match[0],'') : line).replace(/^\s*(de |d['’])/i,'').trim()
    items.push({meal, query, quantity, unit, warning:!match ? 'Quantité ou unité à préciser.' : !known ? 'Repas à confirmer.' : ''})
  }
  if (!items.length || items.length>80) throw Error('Saisis entre 1 et 80 lignes de repas.')
  return {items,warning:'Lecture locale · une ligne par aliment. Compare les lignes au texte avant de valider.'}
}

// A proposal always needs a human review, including when there is a single match.
// The assistant can supply labels, never nutrient values or paths to resources.
export function matchDraft(draft,index) {
  return draft.items.map(row=>{
    const candidates=findFoods(index,row.query,12)
    const exact=candidates.find(f=>normalize(f.name)===normalize(row.query))
    const food=exact || (candidates.length===1 ? candidates[0] : null)
    return { ...row, candidates, food, portion:food?.portion || null, density:food?.density || null,
      warning:[row.warning,!candidates.length ? 'Aucune correspondance.' : !exact && candidates.length>1 ? 'Plusieurs aliments possibles.' : !exact ? 'Correspondance approximative.' : ''].filter(Boolean).join(' ') }
  })
}
export function previewEntries(lines) {
  if (!lines.length) throw Error('Aucun aliment à importer.')
  return lines.map((row,i)=>{
    try {
      if (!row.food || !Object.hasOwn(meals,row.meal)) throw Error('Repas ou aliment non identifié.')
      if (row.food.values.slice(0,4).includes(null)) throw Error('Choisis une fiche avec énergie et macronutriments chiffrés.')
      return makeEntry(row.food,Number(row.quantity),row.unit,row.meal,row.portion,row.density)
    } catch (e) { throw Error('Ligne '+(i+1)+' · '+e.message) }
  })
}

// Editable catalogue examples, deliberately independent of weigh-ins or CUT.
// Choose the nearest combination of normal portions, without prescribing a deficit.
export function templateDraft(catalog,goals,pattern,exclude) {
  const vegetarian=pattern!=='mixed', vegan=pattern==='plant'
  const rejected=exclude.split(/[,;\n]/).map(normalize).filter(Boolean)
  const banned = food => rejected.some(x=>normalize(food.name).includes(x))
  const ids=new Map(catalog.map(f=>[f.id,f]))
  const menu=[
    ['breakfast',vegan ? 18900:19646,200],['breakfast',32140,60],['breakfast',13039,140],
    ['lunch',9104,180],['lunch',vegetarian?20587:36018,140],['lunch',20304,180],
    ['snack',15000,30],['snack',13039,150],
    ['dinner',vegetarian?20507:26038,170],['dinner',4014,230],['dinner',20030,180],['dinner',15004,20]
  ].map(([meal,id,qty])=>({meal,food:ids.get('ciqual:'+id),qty})).filter(row=>row.food && !banned(row.food))
  if (menu.length<10) throw Error('Trop d’exclusions pour ce modèle. Compose un modèle manuellement.')
  let chosen=null, score=Infinity
  for (const protein of [1,1.25,1.5]) for (const starch of [1,1.25,1.5]) for (const fat of [1,1.25,1.5]) {
    const lines=menu.map(({food,meal,qty})=>makeEntry(food,Math.round(qty*(food.category==='meat'||food.category==='dairy'||food.name.startsWith('Lentille')||food.name.startsWith('Pois chiche') ? protein : food.category==='starch' ? starch : /^(Amande|Noisette)/.test(food.name) ? fat : 1)), 'g',meal))
    const {values}=totals(lines)
    const delta=['kcal','protein','carbs','fat'].reduce((sum,k,i)=>sum+(goals?.[k] ? Math.abs(values[i]/goals[k]-1) : 0),0)
    if (delta<score) { chosen=lines; score=delta }
  }
  return {warning:'Exemple Ciqual à adapter. Vérifie les ingrédients, les traces et les allergies sur les emballages. Les portions restent à confirmer.', items:chosen.map(i=>({meal:i.meal,query:i.food.name,quantity:i.qty,unit:i.unit}))}
}
