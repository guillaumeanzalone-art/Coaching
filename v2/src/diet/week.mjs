import { meals, shift, validFood, totals } from './model.mjs'

export const weekdays=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche']
export const milestones=[3,7,14,30,60,100,365]
export const weekday=day=>(new Date(day+'T12:00Z').getUTCDay()+6)%7
export const monday=day=>shift(day,-weekday(day))
export const emptyWeek=()=>weekdays.map(()=>({title:'',entries:[],rest:false}))

export function zonedDay(zone,now=new Date()) {
  const format=new Intl.DateTimeFormat('fr-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
  const date=Object.fromEntries(format.formatToParts(now).map(p=>[p.type,p.value]))
  return date.year+'-'+date.month+'-'+date.day
}
export function activePlan(weeks,day) {
  for(let i=weeks.length-1;i>=0;i--) if (weeks[i].effective<=day) return weeks[i]
}
export function validWeek(slots) {
  try {
    return Array.isArray(slots) && slots.length===7 && slots.every(slot=>{
      if (typeof slot?.title!=='string' || typeof slot.rest!=='boolean' || !Array.isArray(slot.entries) || slot.entries.length>250) return false
      if (!slot.entries.every(e=>validFood(e.food) && Object.hasOwn(meals,e.meal))) return false
      totals(slot.entries)
      return true
    })
  } catch { return false }
}

// Recognise a single, complete set of numbered imports with one shared source.
// Ambiguous weeks are configured manually instead of silently assigning a model.
export function suggestedWeek(templates) {
  const groups=new Map()
  for (const doc of templates) {
    const source=doc.entries[0]?.food.sourceUrl
    const index=Number(doc.title.match(/^0([1-7])\s*[·.-]/)?.[1])-1
    if (!source || !Number.isInteger(index)) continue
    const group=groups.get(source)||[]
    group.push({index,doc})
    groups.set(source,group)
  }
  const sets=[...groups.values()].filter(g=>g.length===7 && new Set(g.map(r=>r.index)).size===7)
  if (sets.length!==1) return null
  const slots=emptyWeek()
  for (const {index,doc} of sets[0]) slots[index]=slotFrom(doc)
  return slots
}
export function slotFrom(doc,rest=false) {
  return {title:doc.title,entries:structuredClone(doc.entries),rest}
}
export function plainRows(entries) {
  return entries.map(({pending,...row})=>row)
}
export const consumed=entries=>entries.filter(row=>row.pending!==true)
export function scheduled(doc,slot) {
  if (doc || !slot?.entries.length) return doc
  return {title:slot.title,kind:'day',visibility:'private',virtual:true,entries:slot.entries.map(row=>({...row,pending:true}))}
}
export function groupKey(row) {
  // A template can have two snacks at distinct times, e.g. afternoon and bedtime.
  if (typeof row.slotTime==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.slotTime)) return row.meal+'@'+row.slotTime
  const time=typeof row.food.source==='string' && row.food.source.match(/^([01]\d|2[0-3]):[0-5]\d(?= |$)/)
  return time ? row.meal+'@'+time[0] : row.meal
}
export function groups(entries) {
  const map=new Map()
  entries.forEach((entry,index)=>{
    const key=groupKey(entry)
    if (!map.has(key)) map.set(key,{key,meal:entry.meal,time:key.split('@')[1],rows:[]})
    map.get(key).rows.push({entry,index})
  })
  return [...map.values()].sort((a,b)=>a.time&&b.time ? a.time.localeCompare(b.time) : 0)
}
export function toggleGroup(rows,key) {
  const lines=rows.filter(r=>groupKey(r)===key)
  if (!lines.length) throw Error('Aucun aliment dans ce repas.')
  const pending=lines.every(r=>!r.pending)
  return rows.map(r=>groupKey(r)===key ? {...r,pending} : r)
}

export function keepLogged(rows,key) {
  const logged=rows.filter(e=>groupKey(e)===key && !e.pending)
  if (!logged.length) throw Error('Ajoute au moins un aliment consommé à ce repas.')
  return rows.filter(e=>groupKey(e)!==key || !e.pending)
}
// Match a manual addition to one planned serving, including its time slot.
// A second deliberate serving remains possible after the first one was logged.
export function addLogged(rows,additional) {
  if (!additional.length) throw Error('Repas vide.')
  const result=[...rows]
  for(const entry of additional) {
    const ix=result.findIndex(r=>r.pending && r.meal===entry.meal && r.food.id===entry.food.id && (!groupKey(entry).includes('@') || groupKey(r)===groupKey(entry)))
    if (ix===-1) result.push({...entry,pending:false})
    else {
      const slotTime=groupKey(result[ix]).split('@')[1]
      result[ix]={...entry,pending:false,...(slotTime?{slotTime}:{})}
    }
  }
  if(result.length>250) throw Error('Limite de 250 aliments par jour.')
  return result
}
// Applying a template twice preserves actual quantities already recorded.
export function applyModel(rows,entries) {
  const available=consumed(rows)
  const missing=entries.filter(item=>{
    const ix=available.findIndex(r=>groupKey(r)===groupKey(item) && r.food.id===item.food.id)
    if (ix===-1) return true
    available.splice(ix,1)
    return false
  })
  return missing.length ? addLogged(rows,missing) : rows
}
export function replan(rows,slot) {
  const logged=consumed(rows)
  const checkedMeals=new Set(logged.map(groupKey))
  const next=scheduled(null,slot)?.entries || []
  return [...logged,...next.filter(i=>!checkedMeals.has(groupKey(i)))]
}

export function activityIndex(data) {
  const weeks=data.weeks||[]
  const days=new Map((data.days||[]).map(d=>[d.day,d]))
  const training=new Set(data.training || [])
  return day=>{
    const met=days.get(day)
    const train=training.has(day)
    const plan=activePlan(weeks,day)
    const index=weekday(day)
    const partial=met?.logged>0 && met.logged<met.total
    const nutrition=met?.logged>0
    const rest=!train && (met?.rest ?? !!plan?.rests[index])
    return {day,train,rest,nutrition,partial,planned:met ? met.total>0 : !!plan?.planned[index],any:nutrition||train}
  }
}
function streak(at,start,today,kind) {
  let count=0, best=0, first=null, last=null
  const periods=[]
  function close() {
    if (count) periods.push({first,last,count})
    count=0;first=last=null
  }
  for(let day=start;day<=today;day=shift(day,1)) {
    const state=at(day)
    if(state[kind]) {
      first ||= day
      last=day
      count++
      best=Math.max(best,count)
    } else if (day!==today && !(kind==='train' && state.rest)) close()
  }
  const current=count
  close()
  return {current,best,periods:periods.reverse()}
}
export function progress(data,today) {
  const start=[...(data.days||[]).filter(r=>r.logged).map(r=>r.day),...(data.training||[]),today].sort()[0]
  const at=activityIndex(data)
  const cache=new Map()
  const lookup=day=>{
    if(!cache.has(day)) cache.set(day,at(day))
    return cache.get(day)
  }
  return Object.fromEntries(['nutrition','train','any'].map(key=>[key,streak(lookup,start,today,key)]))
}
export function updateLog(data,doc) {
  const summary={day:doc.day,rest:doc.rest_day,logged:consumed(doc.entries).length,total:doc.entries.length}
  return {...data,days:[...data.days.filter(d=>d.day!==doc.day),summary]}
}
