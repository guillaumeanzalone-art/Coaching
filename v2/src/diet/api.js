import { supabase } from '../supabase.js'
import { shift } from './model.mjs'

async function read(request) {
  const { data,error } = await request
  if (error) {
    if (error.code==='23505' || error.code==='PGRST116') throw Error('La version a changé. Actualise avant de réessayer.')
    if (error.code==='42501') throw Error('Cet accès nutrition n’est plus autorisé.')
    throw Error('Synchronisation impossible. Vérifie ta connexion et réessaie.')
  }
  return data
}
// Team summaries may cover more rows than PostgREST's default response limit.
async function pages(request) {
  const rows=[]
  for (;;) {
    const next=await read(request.range(rows.length,rows.length+499))
    rows.push(...next)
    if (next.length<500) return rows
  }
}
export function dietApi(db = supabase) {
  const from = table => db.from('diet_'+table)
  const own = (table,uid) => from(table).select().eq('user_id',uid)
  async function invoke(action,params={}) {
    const {data,error} = await db.functions.invoke('diet',{body:{action,...params}})
    if (error) {
      let msg
      try { msg=(await error.context?.json())?.error } catch { /* No public error. */ }
      throw Error(msg || 'Service indisponible. Réessaie.')
    }
    return data
  }
  return {
    invoke,
    async tracking(userId,ownProfile,time_zone) {
      // The athlete's zone is shared with the calendar, regardless of coach location.
      if (ownProfile) {
        const pref=await read(own('permissions',userId).maybeSingle())
        if (!pref) {
          await read(from('permissions').upsert({user_id:userId,time_zone},{onConflict:'user_id',ignoreDuplicates:true}))
        }
      }
      return read(db.rpc('diet_activity',{profile:userId}))
    },
    week: (userId,day) => read(own('weeks',userId).lte('effective',day).order('effective',{ascending:false}).limit(1).maybeSingle()),
    saveWeek: (user_id,effective,slots,revision) => read((revision ?
      from('weeks').update({slots}).eq('user_id',user_id).eq('effective',effective).eq('revision',revision) :
      from('weeks').insert({user_id,effective,slots})).select().single()),
    roster: () => read(db.from('app_users').select('user_id,athlete_slug,display_name').eq('role','athlete').order('display_name')),
    day: (id,date) => read(own('documents',id).eq('kind','day').eq('day',date).maybeSingle()),
    async load(userId,actorId,day) {
      const range = shift(day,-89)
      const [days,templates,goals,weights,permissions,foods,stars,labels] = await Promise.all([
        read(own('documents',userId).eq('kind','day').gte('day',range).lte('day',day).order('day',{ascending:false})),
        pages(own('documents',userId).eq('kind','template').order('updated_at',{ascending:false}).order('id')),
        read(own('goals',userId).lte('effective',day).order('effective',{ascending:false})),
        read(own('weights',userId).gte('day',range).lte('day',day).order('day')),
        read(own('permissions',userId).maybeSingle()),
        pages(own('foods',actorId).order('food_id')),
        pages(own('stars',actorId).order('document_id')),
        read(own('meal_names',actorId).maybeSingle())
      ])
      const doc = days.find(d=>d.day===day)
      const comments=doc ? await read(from('comments').select().eq('document_id',doc.id).order('created_at')) : []
      return {days,templates,goals,weights,names:labels?.names,permissions:permissions||{},foods,stars,comments,doc}
    },
    async saveDoc(doc) {
      const {id,revision,title,entries,visibility} = doc
      if (id) return read(from('documents').update({title,entries,visibility,rest_day:doc.rest_day}).eq('id',id).eq('revision',revision).select().single())
      return read(from('documents').insert({user_id:doc.user_id,author_id:doc.author_id,kind:doc.kind,day:doc.day || null,rest_day:doc.rest_day ?? null,title,entries,visibility:visibility || 'private'}).select().single())
    },
    removeDoc: doc => read(from('documents').delete().eq('id',doc.id).eq('revision',doc.revision).select('id').single()),
    saveFood: fields => read(from('foods').upsert(fields,{onConflict:'user_id,food_id'}).select().single()),
    removeFood: id => read(from('foods').delete().eq('food_id',id)),
    star: (user_id,document_id,enabled) => read(enabled ? from('stars').upsert({user_id,document_id},{ignoreDuplicates:true}) :
      from('stars').delete().eq('user_id',user_id).eq('document_id',document_id)),
    labels: fields => read(from('meal_names').upsert(fields).select().single()),
    permissions: fields => read(from('permissions').upsert(fields).select().single()),
    goal: fields => read(from('goals').upsert(fields).select().single()),
    weight: fields => read(from('weights').upsert(fields).select().single()),
    comment: fields => read(from('comments').insert(fields).select().single()),
    removeComment: id => read(from('comments').delete().eq('id',id)),
    async team(ids,through) {
      if (!ids.length) return {days:[],permissions:[],goals:[],weights:[]}
      const queries = ['documents','permissions','goals','weights'].map(t => from(t).select().in('user_id',ids))
      const [days,permissions,goals,weights]=await Promise.all([
        pages(queries[0].order('id').eq('kind','day').gte('day',shift(through,-29)).lte('day',through)),
        pages(queries[1].order('user_id')),pages(queries[2].order('user_id').order('effective').order('author_id').lte('effective',through)),
        pages(queries[3].order('user_id').order('day').gte('day',shift(through,-29)).lte('day',through))
      ])
      return {days,permissions,goals,weights}
    }
  }
}
