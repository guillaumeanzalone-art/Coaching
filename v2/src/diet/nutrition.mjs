import table from '../../supabase/functions/diet/ciqual.json' with {type:'json'}

// Explicit matches only. Brand, preparation and volume cannot be inferred by a
// text similarity search. Never substitute a different product's entire label.
const imports=new Map([
  ['lidl-power:avoine',["Flocons d'avoine",'32140']],
  ['lidl-power:riz',["Riz basmati · poids cru",'9119']],
  ['lidl-power:fb0',["Fromage blanc 0 %",'19644']],
  ['lidl-power:banane',["Banane",'13005']],
  ['lidl-power:cacahuete',["Beurre de cacahuète",'15202']],
  ['lidl-power:huile',["Huile d'olive",'17270']],
  ['lidl-power:miel',["Miel",'31008']],
  ['lidl-power:pain',["Pain complet",'7110']],
  ['lidl-power:amandes',["Amandes",'15000']],
  ['lidl-power:poulet',["Filet de poulet · poids cru",'36017']],
  ['lidl-power:dinde',["Escalope de dinde · poids cru",'36304']],
  ['lidl-power:hache5',["Steak haché 5 % · poids cru",'6250']],
  ['lidl-power:filetmignon',["Filet mignon de porc · poids cru",'28204']],
])
const records=new Map(table.map(row=>[row[0],row]))
const decimal=/^\d+(?:[.,]\d+)?$/
export function reading(raw) {
  const text=String(raw??'').trim()
  if (decimal.test(text)) return {kind:'number',value:Number(text.replace(',','.'))}
  if (/^traces?$/i.test(text)) return {kind:'trace',value:null}
  const limit=text.match(/^<\s*(\d+(?:[.,]\d+)?)$/)
  if (limit) return {kind:'limit',value:null,limit:Number(limit[1].replace(',','.'))}
  return {kind:'unknown',value:null}
}

export function completeFood(food) {
  if (food?.fiberFromLabel) return food
  if (food?.unit!=='g' || food.basis!==100 || !Array.isArray(food.values) || food.values.length!==5) return food
  const match=imports.get(food.id)
  const code=match && match[0]===food.name ? match[1] : typeof food.id==='string' && food.id.startsWith('ciqual:') ? food.id.slice(7) : null
  const row=records.get(code)
  if (!row || (!match && row[1]!==food.name)) return food
  let next=food
  for (let i=match?4:0;i<5;i++) {
    if (food.values[i]!==null || food.minimum?.[i]!=null || reading(food.labels?.[i]).kind!=='unknown') continue
    const datum=reading(row[i+2])
    if (datum.kind==='unknown') continue
    if (next===food) next={...food,values:[...food.values],labels:food.values.map((n,j)=>food.labels?.[j]??n)}
    next.values[i]=datum.value
    next.labels[i]=row[i+2]
    if (match) next.fiberCiqual=code
  }
  return next
}
// A value confirmed on the package belongs to this snapshot only.
export function withLabel(food,input) {
  const resolved=completeFood(food)
  if (input==null || String(input).trim()==='') {
    if (!resolved.fiberFromLabel) return resolved
    const {fiberFromLabel,originalFiberLabel,...before}=resolved
    const values=before.values.slice()
    values[4]=null
    return {...before,values,labels:values.map((v,i)=>i===4 ? originalFiberLabel??null : before.labels?.[i]??v)}
  }
  if ((!resolved.fiberFromLabel && resolved.values[4]!==null) || resolved.minimum?.[4]) return resolved
  const fiber=reading(input).value
  if (fiber===null || fiber>(resolved.unit==='portion'?100000:resolved.unit==='ml'?155:100)) {
    throw Error('Vérifie les fibres sur l’étiquette.')
  }
  const values=resolved.values.slice()
  values[4]=fiber
  return {...resolved,values,fiberFromLabel:true,originalFiberLabel:resolved.originalFiberLabel??(resolved.fiberFromLabel?null:resolved.labels?.[4]??null),
    labels:values.map((v,i)=>i===4 ? String(fiber) : resolved.labels?.[i]??v)}
}
export function fiberSource(food) {
  if (food.fiberFromLabel) return 'Étiquette renseignée'
  const row=records.get(food.fiberCiqual)
  return row ? 'Ciqual 2025 · '+row[0]+' · '+row[1] : ''
}

export function measure(food,i) {
  const n=food.values[i]
  if (n!==null) return {kind:'number',value:n}
  const label=reading(food.labels?.[i])
  if (label.kind==='trace'||label.kind==='limit') return label
  const minimum=food.minimum?.[i]
  return Number.isFinite(minimum) && minimum>0 ? {kind:'partial',value:null,minimum} : {kind:'unknown',value:null}
}

// Integer percentages by largest remainder. The bar uses unrounded ratios.
export function roundedShares(shares) {
  const result=shares.map(Math.floor)
  if (!shares.some(Boolean)) return result
  const order=shares.map((v,i)=>({i,fraction:v-result[i]})).sort((a,b)=>b.fraction-a.fraction)
  for(const item of order.slice(0,100-result.reduce((a,b)=>a+b,0))) result[item.i]++
  return result
}
