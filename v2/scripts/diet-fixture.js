// Imported exclusively by the isolated Playwright server. No real API calls.
import '../src/style.css'
import '../src/athlete-sprites.css'
import '../src/athlete-sprites-motion.css'
import '../src/calendar.css'
import { mountDiet } from '../src/diet/diet.js'
import { localDay } from '../src/diet/model.mjs'
const app=document.querySelector('#app')
const coach=location.search.includes('coach')
const who=coach?'trainer':'test'
const people=[{user_id:'test',athlete_slug:'marvin',display_name:'Sportif QA'}]
const state=JSON.parse(localStorage.getItem('mock-daily-qa') || 'null') || {docs:[],weights:[],goals:[],foods:[],stars:[],comments:[],permissions:{}}
const clone=v=>JSON.parse(JSON.stringify(v))
const save=()=>localStorage.setItem('mock-daily-qa',JSON.stringify(state))
const visible=d=>d.user_id===who || d.author_id===who || d.visibility==='community' || coach && (d.visibility==='coach' || state.permissions.journal)
const days=()=>state.docs.filter(d=>d.kind==='day' && visible(d))
const fake={
  roster: async()=>people,
  tracking:async id=>{
    if(id!==who && !state.permissions.journal) return null
    return clone({zone:'Europe/Paris',training:state.training||[],
      weeks:(state.weeks||[]).filter(w=>w.user_id===id).sort((a,b)=>a.effective.localeCompare(b.effective)).map(w=>({
        effective:w.effective,planned:w.slots.map(r=>r.entries.length>0),rests:w.slots.map(r=>r.rest)})),
      days:days().filter(d=>d.user_id===id).map(d=>({day:d.day,logged:d.entries.filter(row=>!row.pending).length,total:d.entries.length,rest:d.rest_day??null}))})
  },
  week:async(id,day)=>clone((state.weeks||[]).filter(w=>w.user_id===id && w.effective<=day).sort((a,b)=>b.effective.localeCompare(a.effective))[0]||null),
  async saveWeek(user_id,effective,slots,revision) {
    const versions=state.weeks ||= []
    const ix=versions.findIndex(w=>w.user_id===user_id && w.effective===effective)
    if((versions[ix]?.revision || null)!==revision) throw Error('Planning modifié.')
    const w={user_id,effective,slots:clone(slots),revision:(revision||0)+1}
    if(ix<0) versions.push(w)
    else versions[ix]=w
    save();return clone(w)
  },
  team:async()=>clone({days:days(),weights:state.permissions.weight?state.weights:[],goals:state.goals,permissions:[]}),
  day:async(id,day)=>clone(days().find(d=>d.day===day && d.user_id===id)||null),
  async load(id,actor,day){
    const rows=days().filter(d=>d.user_id===id && d.day<=day)
    const doc=rows.find(d=>d.day===day)
    return clone({days:rows,doc,names:state.names,templates:state.docs.filter(d=>d.user_id===id && d.kind==='template' && visible(d)),weights:coach&&!state.permissions.weight?[]:state.weights,goals:state.goals,permissions:state.permissions,foods:state.foods.filter(f=>f.user_id===actor),stars:state.stars,comments:state.comments.filter(c=>c.document_id===doc?.id)})
  },
  async saveDoc(d) {
    const saved={visibility:'private',...d,id:d.id||crypto.randomUUID(),revision:(d.revision||0)+1}
    state.docs=state.docs.filter(doc=>doc.id!==saved.id).concat([clone(saved)])
    save();return saved
  },
  async saveFood(f){state.foods=state.foods.filter(r=>r.food_id!==f.food_id).concat([clone(f)]);save();return f},
  async removeFood(id){state.foods=state.foods.filter(f=>f.food_id!==id);save()},
  async goal(v){state.goals=state.goals.filter(g=>g.effective!==v.effective || g.author_id!==v.author_id).concat([v]);save()},
  async weight(v){state.weights=state.weights.filter(r=>r.day!==v.day).concat([v]);save()},
  async labels(v){state.names=v.names;save()},
  async permissions(v){state.permissions=v;save()},
  async star(user_id,document_id,enabled){state.stars=state.stars.filter(i=>i.document_id!==document_id);if(enabled) state.stars.push({user_id,document_id});save()},
  async comment(fields){state.comments.push({...fields,id:crypto.randomUUID(),created_at:new Date().toISOString()});save()},
  async removeComment(id){state.comments=state.comments.filter(r=>r.id!==id);save()},
  async removeDoc(d){state.docs=state.docs.filter(r=>r.id!==d.id);save()},
  async invoke(action,params){
    if (action==='configuration') return {ai:true}
    if (action==='community') return {items:clone(state.docs.filter(d=>d.visibility==='community').map(d=>({...d,slug:'marvin',author:'Sportif QA'})))}
    if (action==='assistant') return {items:[{query:'Riz blanc, cuit, sans sel ajouté',meal:'lunch',unit:'g',quantity:200,warning:''},{query:'Ingrédient non identifié',meal:'snack',unit:'g',quantity:10,warning:'À vérifier'}],warning:'Prévisualisation de test'}
    if (action==='off') window.scannedDietCode=params.code
    if (action==='off') return {foods:[{id:'off:test',name:'Produit de contrôle',basis:100,unit:'ml',source:'Open Food Facts',values:[100,4,12,4,1],category:'drink'}]}
    throw Error('Action inattendue '+action)
  }
}
window.dietFixture=()=>clone(state)
window.appDispose=mountDiet(app,{user:{id:who},member:{role:coach?'coach':'athlete'},onBack:()=>{app.innerHTML='Sortie test'},onCut:()=>{app.innerHTML='Entrée CUT appelée'},initialSlug:coach?'team':'',api:fake})
