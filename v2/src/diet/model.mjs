import { reading, measure, completeFood } from './nutrition.mjs'

export const meals = {
  breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner',
  snack: 'Collations', pre: 'Pré-entraînement', post: 'Post-entraînement'
}
export const categories = { produce: 'Fruits et légumes', meat: 'Viandes et poissons', starch: 'Féculents', dairy: 'Produits laitiers', drink: 'Boissons', dish: 'Plats préparés', book: 'Recettes' }
export const nutrients = { energy: 'Calories', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides', fiber: 'Fibres' }
export const goalKeys = ['kcal','protein','carbs','fat','fiber']
export const visibility = { private: 'Privé', coach: 'Coach uniquement', community: 'Communauté' }
export const fmt = (n, precision = 1) => n == null ? '—' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: precision })
export const localDay = (now = new Date()) => [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
export const shift = (date, offset) => new Date(Date.parse(date + 'T12:00Z') + offset*86400000).toISOString().slice(0,10)
export const dateLabel = day => new Date(day + 'T12:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday:'short', day:'numeric', month:'short', year:'numeric' })
export function positive(n, label = 'Quantité') {
  if (!Number.isFinite(n) || n <= 0 || n > 100000) throw Error(label + ' invalide.')
  return n
}
export function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('œ','oe').replace(/[^a-z0-9]+/g,' ').trim()
}
const categoryByGroup = { '02':'produce', '03':'starch', '04':'meat', '05':'dairy', '06':'drink' }
export function ciqualFood([id,name,kcal,p,c,f,fiber,group]) {
  const values = [kcal,p,c,f,fiber].map(s=>reading(s).value)
  return { id:'ciqual:'+id, name, source:'Ciqual 2025', category:categoryByGroup[group] || 'dish', unit:'g', basis:100, values, labels:[kcal,p,c,f,fiber] }
}
export function validFood(food) {
  return food && typeof food.name === 'string' && food.name.trim() && typeof food.id === 'string' &&
    ['g','ml','portion'].includes(food.unit) && food.basis === (food.unit === 'portion' ? 1 : 100) &&
    Array.isArray(food.values) && food.values.length === 5 && food.values.every((n,i) => n === null || (Number.isFinite(n) && n >= 0 && n <= (food.unit === 'portion' ? 100000 : i === 0 ? 1500 : 155))) &&
    food.values.some(n => n !== null)
}
export function foodIndex(foods) {
  return foods.filter(validFood).map(food => ({ food, text:normalize(food.name), code:food.barcode || '' }))
}
export function findFoods(index, query, limit = 30) {
  const q = normalize(query)
  const terms = q.split(' ').filter(x => !['de','du','la','le','des','les','d','un','une','aux','au','a'].includes(x))
  if (!terms.length) return []
  const ranked = []
  for (const {food,text,code} of index) {
    if (text === q || code === q) ranked.push({food, score:-1000})
    else if (terms.every(term => text.includes(term))) {
      const first = text.startsWith(terms[0]) ? -100 : 0
      ranked.push({food, score:first + text.length + (food.values.slice(0,4).includes(null) ? 80 : 0)})
    }
  }
  return ranked.sort((a,b) => a.score-b.score).slice(0,limit).map(r=>r.food)
}
export function makeEntry(food, qty, unit, meal, portion = food?.portion, density = food?.density) {
  if (!validFood(food) || !Object.hasOwn(meals,meal)) throw Error('Sélectionne un aliment et un repas valides.')
  positive(qty)
  if (!['g','ml','portion'].includes(unit)) throw Error('Unité inconnue.')
  food=completeFood(food)
  const snapshot = { ...food, values:[...food.values] }
  if (portion != null) snapshot.portion = positive(portion,'Portion')
  if (density != null) snapshot.density = positive(density,'Masse volumique')
  const entry = { food:snapshot, meal, qty, unit }
  factor(entry)
  return entry
}
function factor({food,qty,unit}) {
  positive(qty)
  if (!validFood(food)) throw Error('Fiche alimentaire incomplète.')
  if (unit === food.unit) return qty / food.basis
  if (!['portion','ml','g'].includes(unit)) throw Error('Unité inconnue.')
  if (unit === 'portion') return qty * positive(food.portion,'Taille de la portion') / food.basis
  if (food.unit === 'portion') {
    // Older per-serving snapshots never distinguished a volume from a mass.
    if (!['g','ml'].includes(food.portionUnit)) throw Error('Indique le poids ou le volume de référence de la portion.')
    if (food.portionUnit!==unit) throw Error('Vérifie l’unité de référence de la portion.')
    return qty/positive(food.portion,'Taille de la portion')
  }
  // Density is provided by the user or label, never guessed.
  const density = positive(food.density,'Masse volumique (g par ml)')
  return qty * (unit === 'ml' ? density : 1/density) / food.basis
}
export function totals(entries) {
  const values = [0,0,0,0,0]
  const missing = [0,0,0,0,0]
  const details=[]
  for (const line of entries) {
    if (line.pending===true) continue
    const ratio=factor(line)
    const food=completeFood(line.food)
    const issues=[]
    for (let i=0;i<values.length;i++) {
      const reading=measure(food,i)
      if (reading.value===null) {
        missing[i]++
        issues.push({index:i,...reading})
      }
      // A partial recipe still supplies a measured minimum. The missing
      // ingredient remains marked unknown throughout the calculation.
      if (reading.value!==null || reading.kind==='partial') {
        values[i]+=(reading.value ?? reading.minimum)*ratio
      }
    }
    if (issues.length) details.push({food,issues,qty:line.qty,unit:line.unit})
  }
  return {values,missing,details}
}
export function splitMacros(values) {
  if (values.slice(1,4).some(v=>v==null)) return null
  const kcal = [values[1]*4,values[2]*4,values[3]*9]
  const sum = kcal.reduce((a,b) => a+b, 0)
  return kcal.map(v => sum ? v/sum*100 : 0)
}
export function recipe(id, name, ingredients, servings, yieldG = null) {
  if (!ingredients.length || !name.trim()) throw Error('Nomme la recette et ajoute au moins un ingrédient.')
  positive(servings,'Nombre de portions')
  const { values,missing } = totals(ingredients)
  const ratio = yieldG == null ? 1/servings : 100/positive(yieldG,'Poids final')
  const food = { id, name:name.trim(), category:'book', source:'Recette', unit:yieldG == null ? 'portion':'g', basis:yieldG == null ? 1:100,
    portion:yieldG == null ? null : yieldG/servings, values:values.map((n,i) => missing[i] ? null : n*ratio) }
  if (missing.some(Boolean)) food.minimum=values.map((n,i)=>missing[i] && n>0 ? n*ratio : null)
  if (!validFood(food)) throw Error('Vérifie les données manquantes et le poids final de la recette.')
  return food
}
export function goalAt(rows,day,userId) {
  return rows.filter(r=>r.effective<=day).sort((a,b) => b.effective.localeCompare(a.effective) ||
    Number(b.author_id!==userId)-Number(a.author_id!==userId))[0] || null
}
export function trends(days, goals, weights, through, count, userId) {
  const from = shift(through,1-count)
  const inRange = r => r.day >= from && r.day <= through
  const logged = days.filter(r => inRange(r) && r.entries.some(i=>i.pending!==true))
  const actual = logged.map(d => totals(d.entries))
  const targets = logged.map(d => goalAt(goals,d.day,userId))
  const mean = values => values.length ? values.reduce((a,b)=>a+Number(b),0)/values.length : null
  return { days: logged.length, weights: weights.filter(inRange).sort((a,b)=>a.day.localeCompare(b.day)),
    metrics:goalKeys.map((key,i) => {
      const rows = actual.filter(t=>!t.missing[i])
      return { average:mean(rows.map(t=>t.values[i])), target:mean(targets.filter((g,j)=>g?.[key]!=null && !actual[j].missing[i]).map(g=>g[key])), complete:rows.length }
    }) }
}
export function recentFoods(days) {
  const unique = new Map()
  for (const day of [...days].sort((a,b)=>b.day.localeCompare(a.day))) {
    for (const row of [...day.entries].reverse()) if (!row.pending && !unique.has(row.food.id)) unique.set(row.food.id,row.food)
  }
  return [...unique.values()]
}
export function mergeEntries(entries, additions, mode = 'append') {
  if (!additions.length) throw Error('Ce repas est vide.')
  const result = mode === 'replace' ? additions : [...entries,...additions]
  if (result.length>250) throw Error('Ce journal dépasse 250 aliments.')
  return structuredClone(result)
}
