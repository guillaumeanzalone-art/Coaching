import {createServer} from 'vite'
import {chromium,webkit} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fonteFixture} from './fonte-fixture.mjs'

let close
const {db,a,login,one}=await fonteFixture({after:f=>close=f})
const enabled=process.env.QA_FONTE!=='off'
const server=await createServer({
  define:{'import.meta.env.VITE_RPG_ENABLED':JSON.stringify(String(enabled))},
  server:{host:'127.0.0.1',port:5262,strictPort:true,hmr:false,watch:null},
  plugins:[{name:'fonte-test',enforce:'pre',transform(src,id){
    if (!id.endsWith('/src/main.js')) return
    return src.replace(/\nboot\(\)\s*$/,`
      currentMember={user_id:'${a}',athlete_slug:'a',role:'athlete'}
      startFonte(currentMember)
      window.leaders=renderSbdLeaderboardScreen
      window.training=mountTraining
    `)
  }}]
})
const origin='http://127.0.0.1:5262'
let browser
try {
  await db.exec("update fonte.settings set enabled=true; update app_users set display_name='Profil A' where athlete_slug='a'")
  await login(a)
  await server.listen()
  browser=process.env.QA_WEBKIT?await webkit.launch():await chromium.launch({channel:'msedge'})
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  await page.exposeFunction('rpc',async(name,args)=>{
    const calls={fonte_mode:['fonte_mode($1)',[args.p_enabled]],fonte_board:['fonte_board($1)',[args.p_period]],
      fonte_save:['fonte_save($1,$2)',[JSON.stringify(args.p_set),JSON.stringify(args.p_context)]]}
    if (!calls[name]) return {data:null,error:null}
    const [sql,params]=calls[name]
    return {data:(await one(sql+' as result',params)).result,error:null}
  })
  await page.goto(origin)
  await page.waitForFunction(()=>window.leaders)
  await page.evaluate(async()=>{
    const {supabase}=await import('/src/supabase.js')
    supabase.rpc=window.rpc
    supabase.auth.getSession=async()=>({data:{session:null}})
    await window.leaders()
  })
  const classic=page.locator('[data-action="leaderboard-mode"]')
  assert.deepEqual(await classic.evaluateAll(bs=>bs.map(b=>b.dataset.mode)),['gl','steps','difficulty'])
  const toggle=page.getByRole('switch')
  const kingdom=page.locator('[data-kingdom]')
  if(enabled){
    await toggle.waitFor()
    assert.equal(await kingdom.count(),0)
    await toggle.tap()
    await kingdom.waitFor()
    assert.ok(await classic.first().isVisible())
    await kingdom.tap()
    await page.getByText('Aucune série classée',{exact:false}).waitFor()
    await page.getByRole('button',{name:'Classement',exact:true}).tap()
  } else assert.equal(await toggle.count(),0)
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'onLine',{value:false,configurable:true})
    const athlete={id:'a',slug:'a',name:'Profil A'}
    const exercises=[{id:'bench',name:'Bench',type:'BN',sets:[{id:'s',reps:'5',intensity:'@7,5',load:'125'},{id:'next',reps:'4',load:'120'}]}]
    const plan={id:'block1',athlete,cloudVersion:1,blocks:[{id:'block1',sourceKey:'block1',weeks:[{id:'w1',label:'Semaine 1',days:[{id:'d1',name:'Séance QA',exercises}]}]}]}
    window.training(document.querySelector('#app'),()=>{},plan,{canEdit:true,cloudAthleteSlug:'a',isOwnAthlete:true})
  })
  await page.locator('[data-action="training-quick-rpe"][data-rpe="8"]').first().tap()
  const pending=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('ga-v2-workout-outbox-v1')))[0])
  assert.equal(pending.rpe,8)
  assert.equal(pending.completed,true)
  assert.equal(!!pending.fonte,enabled)
  assert.ok(await page.locator('body').innerText().then(s=>/0?2:5\d|0?3:00/.test(s)))
  if(enabled){
    assert.ok(pending.fonte.epoch)
    await page.getByText('XP en attente',{exact:true}).waitFor()
    await page.evaluate(async()=>{
      Object.defineProperty(navigator,'onLine',{value:true,configurable:true})
      const {flushWorkoutOutbox}=await import('/src/workout-sync.js')
      await flushWorkoutOutbox()
    })
    await page.getByText('+36 XP',{exact:true}).waitFor()
    await db.exec(`reset role;
      insert into auth.users(id) select gen_random_uuid() from generate_series(1,3);
      insert into app_users select id,'athlete',slug,pseudo from
        (select id,row_number() over() as n from auth.users where id not in(select user_id from app_users)) q
        join (values (1,'lou','Profil B'),(2,'benoit','Profil C'),(3,'serena','Profil D')) f(n,slug,pseudo) using(n);
      insert into fonte.preferences(uid,epoch) select user_id,gen_random_uuid() from app_users where athlete_slug in ('lou','benoit','serena');
      insert into fonte.events(slug,block,w,d,i,version,region,base,points,day_size,week_size)
        values('lou','demo',0,0,0,1,'deadlift',30,30,4,8),('benoit','demo',0,0,0,1,'squat',30,30,4,8),('serena','demo',0,0,0,1,'camp',10,10,4,8);`)
    await login(a)
    await page.evaluate(()=>window.leaders())
    await kingdom.tap()
    await page.locator('.fonte-podium').waitFor()
    assert.deepEqual(await page.locator('.fonte-podium .fonte-rank').allTextContents(),['#1','#2','#2'])
    await page.getByText('Saison',{exact:true}).tap()
    await page.locator('.fonte-podium').waitFor()
    await page.waitForFunction(()=>[...document.images].every(i=>i.complete && i.naturalWidth))
    await page.waitForTimeout(350)
    if(process.env.QA_CAPTURE){
      await page.locator('.fonte-toast').waitFor({state:'detached'})
      await mkdir('../docs/screenshots/fonte',{recursive:true})
      await page.screenshot({path:'../docs/screenshots/fonte/classement.png',fullPage:true})
    }
    await page.setViewportSize({width:320,height:690})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=320))
    await toggle.tap()
    await kingdom.waitFor({state:'detached'})
    await page.route('**/assets/rpg/**',r=>r.abort())
    await toggle.tap()
    await kingdom.tap()
    await page.locator('.fonte-list .fonte-me').waitFor()
    assert.match(await page.locator('.fonte-list .fonte-me').innerText(),/36 XP/)
    await page.getByRole('button',{name:'Classement',exact:true}).tap()
    assert.ok(await classic.first().isVisible())
  } else assert.equal(await page.locator('.fonte-toast').count(),0)
  assert.deepEqual(errors,[])
  console.log('OK',browser.browserType().name(),{enabled})
} finally { await browser?.close(); await server.close();await close() }
