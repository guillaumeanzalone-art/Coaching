// Offline integration: only the native WCSession boundary is replaced.
// The actual mountTraining, storage, timer and outboxes run in the WebView-sized page.
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium,webkit} from 'playwright-core'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5257,strictPort:true,hmr:false,watch:null},plugins:[{
  name:'qa-workout-watch',enforce:'pre',
  resolveId(id,importer) {
    if (importer?.endsWith('/watch-bridge.js') && id==='@capacitor/core') return '\0qa-watch'
  },
  load(id) {
    if (id!=='\0qa-watch') return
    return `
      export const Capacitor={getPlatform:()=>'ios',isPluginAvailable:()=>true}
      export const registerPlugin=()=>({
        clear:async()=>{},
        addListener:async (_,handler)=>{window.deliver=handler;return {remove(){}}},
        async exchange({session,frame}) {
          if(frame) window.plan=JSON.parse(frame)
          return {actions:window.inbox.filter(x=>x.session===session)}
        },
        async finish(msg) {
          window.plan=JSON.parse(msg.frame)
          window.inbox=window.inbox.filter(x=>x.id!==msg.id)
          window.receipts.push(msg.conflict?'conflict':'saved')
        },
      })`
  },
  configureServer(v) {
    v.middlewares.use('/__workout-watch',(_,res)=>{
      res.setHeader('content-type','text/html;charset=utf-8')
      res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="mount"></main>')
    })
  }
}]})
const origin='http://127.0.0.1:5257'
let browser
try {
  await server.listen()
  browser=process.env.QA_WATCH_BROWSER==='webkit'? await webkit.launch() : await chromium.launch({channel:'msedge'})
  const ctx=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,locale:'fr-FR'})
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  const page=await ctx.newPage()
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('dialog',d=>d.accept())
  const launch=async()=>{
    await page.goto(origin+'/__workout-watch')
    await page.evaluate(async()=>{
      Object.defineProperty(navigator,'onLine',{value:false,configurable:true})
      await import('/src/style.css')
      await import('/src/training-ux.css')
      window.inbox=JSON.parse(localStorage.getItem('qa-native-wc')||'[]')
      window.receipts=[]
      if (window.inbox.length) { const real=Date.now.bind(Date); Date.now=()=>real()+19000 }
      const {mountTraining}=await import('/src/training.js')
      const {RPG_ENABLED,startFonte}=await import('/src/fonte-sync.js')
      if(RPG_ENABLED) {
        const {supabase}=await import('/src/supabase.js')
        supabase.rpc=async name=>({data:name==='fonte_mode'?{enabled:true,epoch:'qa-watch-epoch'}:null,error:null})
        startFonte({user_id:'qa',athlete_slug:'qa-watch'})
        await Promise.resolve()
      }
      const athlete={id:'qa-watch',slug:'qa-watch',name:'QA'}
      const exercises=[
        {id:'sq-1',name:'Squat',type:'sq',sets:[1,2,3,4].map(n=>({id:'s'+n,reps:'4–6',load:'125'}))},
        {id:'a',name:'Tirage',type:'ac',sets:[{id:'a1',reps:'12',load:'30'}]},
      ]
      const program={id:'qa-watch',athlete,weeks:[{id:'w1',label:'Semaine 1',days:[{id:'d1',name:'Séance QA',exercises}]}]}
      mountTraining(document.getElementById('mount'),()=>{},program,{canEdit:true,cloudAthleteSlug:athlete.id,watchOwner:'qa',isOwnAthlete:true})
    })
    await page.waitForFunction(()=>window.plan?.session && window.deliver)
  }
  const frame=()=>page.evaluate(()=>window.plan)
  const send=async actions=>{
    const start=await page.evaluate(actions=>{
      window.inbox.push(...actions)
      window.deliver()
      return window.receipts.length
    },actions)
    await page.waitForFunction(n=>window.receipts.length>=n,start+actions.length)
    return page.evaluate(n=>window.receipts.slice(n),start)
  }
  const command=(snap,index=0)=>({...snap.rows[index],session:snap.session,id:crypto.randomUUID(),fonteEpoch:snap.fonteEpoch,
    kg:142.5,reps:5,rpe:snap.rows[index].needsRPE ? 8:null,at:Date.now()})
  await launch()
  const initial=await frame()
  assert.equal(initial.rows.length,5)
  assert.equal(initial.rows[0].needsRPE,true)
  const tap=page.locator('[data-action="training-quick-rpe"][data-rpe="8"]').first()
  await tap.tap()
  await page.waitForFunction(()=>window.plan.rows[0]?.number===2)
  const active=await frame()
  assert.equal(active.session,initial.session)
  const action=command(active)
  // JS is suspended: the iOS receiver stores the direct and background delivery.
  // Resume from the durable inbox without sending a third action.
  await page.evaluate(a=>localStorage.setItem('qa-native-wc',JSON.stringify([a,a])),action)
  await launch()
  await page.waitForFunction(()=>window.receipts.length===2)
  assert.deepEqual(await page.evaluate(()=>window.receipts),['saved','saved'])
  await page.evaluate(()=>localStorage.removeItem('qa-native-wc'))
  if (process.env.QA_WATCH_SCREENSHOT==='1') {
    const folder=new URL('../../docs/screenshots/watch/',import.meta.url)
    await mkdir(folder,{recursive:true})
    await page.evaluate(async()=>{
      await document.fonts.ready
      document.querySelector('.training-set[data-set-id="s2"]').scrollIntoView({block:'center',behavior:'instant'})
    })
    await page.screenshot({path:fileURLToPath(new URL('phone-after.png',folder)),animations:'disabled'})
  }
  const after=await frame()
  assert.equal(after.rows[0].number,3)
  assert.equal(after.restUntil,action.at+active.rows[0].rest*1000)
  const check=async()=>page.evaluate(()=>{
    const docs=Object.values(localStorage).flatMap(v=>{try{return [JSON.parse(v)]}catch{return []}})
    const log=docs.find(d=>d?.sets?.s2)
    const outbox=docs.find(d=>d && Object.values(d).some(r=>r?.actual_reps===5))
    return {entry:log?.sets.s2,queued:Object.values(outbox||{}).filter(x=>x?.actual_reps===5).length}
  })
  const info=await check()
  if(process.env.VITE_RPG_ENABLED==='true'){
    const queued=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('ga-v2-workout-outbox-v1'))))
    assert.deepEqual(queued.map(q=>q.fonte.source),['s1','s2'])
    assert.ok(queued.every(q=>q.fonte.epoch==='qa-watch-epoch'))
  }
  assert.equal(info.entry.actualReps,5)
  assert.equal(info.entry.rpe,'8')
  assert.equal(info.entry.load,'142.5')
  assert.equal(info.queued,1)
  assert.equal(info.entry.performedAt,new Date(action.at).toISOString())
  assert.match(await page.locator('[data-set-id="s2"].training-set').first().textContent(),/5 reps/)
  await launch()
  assert.deepEqual(await send([action]),['saved'])
  assert.deepEqual(await check(),info)
  // Two watch sets have been stored without a link. The phone meanwhile corrects one.
  const offline=await frame()
  const third=command(offline),fourth=command(offline,1)
  await page.locator('[data-action="load"][data-set-id="s3"]').first().fill('151')
  assert.deepEqual(await send([third,fourth]),['conflict','saved'])
  const revised=await frame()
  assert.equal(revised.rows[0].key,'s3')
  assert.equal(revised.rows[0].kg,151)
  // No elapsed rest should be restarted on a late delivery.
  const delayed={...command(revised),at:Date.now()-(revised.rows[0].rest+15)*1000}
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  // A newer manual timer must survive this old validation.
  const existingDeadline=(await frame()).restUntil
  assert.deepEqual(await send([delayed]),['saved'])
  assert.equal((await frame()).restUntil,existingDeadline)
  const last=await frame()
  assert.equal(last.rows[0].needsRPE,false)
  assert.deepEqual(await send([command(last)]),['saved'])
  assert.equal((await frame()).rows.length,0)
  assert.equal((await frame()).restUntil,0)
  assert.deepEqual(errors,[])
  console.log('Workout · '+browser.browserType().name()+' · real training controller, journal, outbox, deadline, replay, conflict, accessory OK')
} finally { await browser?.close(); await server.close() }
