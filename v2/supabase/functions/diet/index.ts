import { createClient } from 'npm:@supabase/supabase-js@2.112.2'
import { askDietAssistant, clean, openFoodFacts } from './providers.mjs'

const env = (key:string) => Deno.env.get(key) || ''
const db = createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{autoRefreshToken:false,persistSession:false}})
const headers = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type', 'Cache-Control':'no-store' }
const send = (body:unknown,status=200) => Response.json(body,{status,headers})
const cache = new Map<string,{ expires:number, rows:unknown[] }>()
const recent = new Map<string,number>()
Deno.serve(async req => {
  if (req.method==='OPTIONS') return new Response(null,{headers})
  if (req.method!=='POST') return send({error:'Méthode inconnue.'},405)
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1]
  if (!token) return send({error:'Connexion requise.'},401)
  const {data:auth,error}=await db.auth.getUser(token)
  if (error || !auth.user) return send({error:'Session expirée.'},401)
  const actor=auth.user.id
  const {data:member}=await db.from('app_users').select('role').eq('user_id',actor).maybeSingle()
  if (!['athlete','coach'].includes(member?.role || '')) return send({error:'Profil non autorisé.'},403)
  try {
    const raw=await req.text()
    if (raw.length>16000) return send({error:'Texte trop long.'},413)
    const b=JSON.parse(raw)
    if (b.action==='configuration') return send({ai:!!env('OPENAI_API_KEY')})
    if (b.action==='off') {
      const query=clean(b.query,80),code=clean(b.code,14)
      const key=code ? 'code:'+code : 'search:'+query.toLowerCase()
      const cached=cache.get(key)
      if (cached && cached.expires>Date.now()) return send({foods:cached.rows})
      const last=recent.get(actor) || 0
      if (Date.now()-last<(code?800:6000)) return send({error:'Patiente quelques secondes avant une nouvelle recherche de marque.'},429)
      if (recent.size>1000) recent.clear()
      recent.set(actor,Date.now())
      const rows=await openFoodFacts({query,code})
      if (cache.size>=250) cache.delete(cache.keys().next().value!)
      cache.set(key,{rows,expires:Date.now()+3600000})
      return send({foods:rows})
    }
    if (b.action==='assistant') {
      const key=env('OPENAI_API_KEY')
      if (!key) return send({error:'OpenAI non configuré côté serveur. Choisis l’import local.'},503)
      if (!b.consent || typeof b.text!=='string' || !b.text.trim() || b.text.length>6000 || !['import','generate'].includes(b.mode)) return send({error:'Vérifie le texte et ton accord.'},400)
      const {data:allowed,error:rateError}=await db.rpc('diet_take_ai_call',{actor})
      if (rateError || !allowed) return send({error:'Limite horaire des analyses atteinte. Utilise l’import local.'},429)
      return send(await askDietAssistant(b,key,env('OPENAI_DIET_MODEL'),fetch))
    }
    if (b.action==='community') {
      // Only public snapshots are projected. No private metrics, emails or comments.
      const q=clean(b.search,80).toLowerCase()
      const {data:people,error:rosterError}=await db.from('app_users').select('user_id,athlete_slug,display_name').in('role',['athlete','coach'])
      if (rosterError) throw Error()
      const roster=(people || []).filter(u=>(u.display_name||u.athlete_slug||'').toLowerCase().includes(q))
      if (!roster.length) return send({items:[]})
      const offset=Number.isSafeInteger(b.offset) && b.offset>=0 ? b.offset : 0
      const size=12
      let query=db.from('diet_documents').select('id,user_id,title,kind,day,entries,updated_at')
        .eq('visibility','community').in('user_id',roster.map(p=>p.user_id)).order('updated_at',{ascending:false}).order('id')
      if (b.onlyStars===true) {
        const {data:stars,error}=await db.from('diet_stars').select('document_id').eq('user_id',actor)
        if (error) throw Error()
        if (!stars?.length) return send({items:[]})
        query=query.in('id',stars.map(row=>row.document_id))
      }
      const {data:docs,error:readError}=await query.range(offset,offset+size)
      if (readError) throw Error()
      return send({more:docs.length>size,items:docs.slice(0,size).map(({user_id,...doc})=>{
        const person=roster.find(u=>u.user_id===user_id)
        return {...doc,author:person?.display_name || person?.athlete_slug || 'Membre',slug:person?.athlete_slug}
      })})
    }
    return send({error:'Action inconnue.'},400)
  } catch (e) {
    const message = e instanceof Error && /^(Aucun repas|Service IA|Analyse incomplète|Ce type de restriction|Vérifie le code-barres|Aliment non identifié|Catalogue de marques)/.test(e.message) ? e.message : 'Service nutrition indisponible. Réessaie.'
    return send({error:message}, 422)
  }
})
