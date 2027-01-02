import {createServer} from 'vite'
import {chromium,webkit} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Real renderers with synthetic, isolated users. Block all external requests.
const host='http://127.0.0.1:5278'
const server=await createServer({
  logLevel:'silent',server:{host:'127.0.0.1',port:5278,strictPort:true,hmr:false,watch:null},
  plugins:[{name:'spider-check',enforce:'pre',transform(src,id){
    if (!id.endsWith('/src/main.js')) return
    return src.replace(/\nboot\(\)\s*$/, `
      currentMember={user_id:'qa',athlete_slug:'marvin',role:'athlete',display_name:'Athlète QA'}
      Object.assign(window,{home:renderHome, leaders:renderSbdLeaderboardScreen, training:mountTraining})
      window.board=(mode,rows)=>{
        leaderboardMode=mode
        const model={gl:sbdLeaderboardState,steps:stepsLeaderboardState,difficulty:difficultyLeaderboardState}[mode]
        Object.assign(model,{loaded:true,rows,totalAthletes:rows.length,syncedCount:rows.length,range:null})
        renderSbdLeaderboardScreen()
      }
    `)
  }}]
})
const dir=process.env.QA_CAPTURE
if (dir) await mkdir(dir,{recursive:true})
let browser
try {
  await server.listen()
  browser=process.env.QA_WEBKIT?await webkit.launch():await chromium.launch(process.platform==='win32'?{channel:'msedge'}:{})
  for (const width of (process.env.QA_WIDTH?[+process.env.QA_WIDTH]:[393,320,844,1280])) {
    const height=width===844?390:852
    const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true})
    const errors=[]
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
    page.setDefaultTimeout(6000)
    await page.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort())
    await page.goto(host)
    await page.waitForFunction(()=>window.leaders)
    const capture=async (name,selector)=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(140)
      const hud = {rest:'.rest-timer-dock',editor:'.rest-timer-modal__card'}[name]
      if(hud){
        const box=await page.locator(hud).boundingBox()
        assert.ok(box && box.y>=-1 && box.y+box.height<=height+1,name+' outside viewport '+JSON.stringify(box))
      }
      if(dir) await page.screenshot({path:dir+'/'+name+'-'+width+'.png',animations:'disabled'})
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      assert.ok(overflow<=1,name+' overflow '+overflow)
      if(selector)assert.ok(await page.locator(selector).first().isVisible(),name)
    }
    await page.evaluate(async()=>{
      const {supabase}=await import('/src/supabase.js')
      const {fonteApi}=await import('/src/fonte-sync.js')
      supabase.auth.getSession=async()=>({data:{session:null}})
      const slugs=['lou','marvin','benoit','carl']
      const data=slugs.map((avatar,i)=>({avatar,pseudo:'Athlète '+(i+1),level:17-i,xp:112-i*8,total:256,me:i===1,rank:i+1,rpg_class:'warrior',favorite:'bench',regions:i===1?[65,120,56,15]:null}))
      fonteApi.mode=async()=>({enabled:true,epoch:'qa'})
      fonteApi.board=async()=>({data})
      window.rows=slugs.map((athlete_slug,i)=>({athlete_slug,athlete_name:'Athlète '+(i+1),ranked:true,lift:'squat',has_pr:true,has_gl_profile:true,bodyweight:90,sex:'M',load_kg:210-i*12.5,reps:1,gl_points:43.12-i*3,steps:9580-i*250,average_steps:9310,tracked_days:1,block_score:75-i,week_score:72-i,week_label:'S1'}))
      window.home()
    })
    await capture('home','[data-action=leaderboard]')
    await page.locator('[data-action=leaderboard]').tap()
    await page.evaluate(()=>scrollTo(0,0))
    await capture('guild','[data-kingdom]')
    await page.locator('[data-kingdom]').tap()
    await capture('fonte','.fonte-player')
    await page.getByRole('button',{name:'Classement',exact:true}).tap()
    for(const mode of ['steps','difficulty','gl']){
      await page.evaluate(mode=>window.board(mode,window.rows),mode)
      await capture(mode,'.sbd-leaderboard__row')
    }
    await page.locator('.sbd-leaderboard__table').scrollIntoViewIfNeeded()
    await capture('ranks','.ps-avatar')
    assert.equal(await page.locator('.sbd-leaderboard__rank .ps-icon').count(),3)
    assert.equal(await page.locator('.sbd-leaderboard__row.is-self').count(),1)
    assert.ok(await page.locator('.ps-avatar').evaluateAll(nodes=>nodes.every(el=>el.naturalWidth && el.width>=64)))
    await page.locator('[data-reps="10"]').tap()
    assert.equal(await page.locator('[data-reps="10"]').getAttribute('aria-selected'),'true')
    await page.locator('[data-lift=deadlift]').tap()
    assert.equal(await page.locator('[data-lift=deadlift]').getAttribute('aria-selected'),'true')
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'onLine',{value:false,configurable:true})
      localStorage.setItem('ga-v2-training-focus:qa','1')
      const athlete={id:'qa',slug:'qa',name:'Athlète QA'}
      const weeks=Array.from({length:4},(_,i)=>({id:'w'+i,label:'Semaine '+(i+1),days:['Force','Technique','Volume'].map((name,j)=>{
        const id='d'+i+j
        return {id,name,exercises:[
          {id:id+'sq',type:'SQ',name:'Squat compétition',sets:[{id:id+'s',reps:'5',intensity:'@7,5',load:'125'},{id:id+'b',reps:'4',intensity:'@8',load:'130'}]},
          {id:id+'bn',type:'BN',name:'Bench pause longue',sets:[{id:id+'p',reps:'3',load:'90'}]},
          {id:id+'rd',type:'AC',name:'Rowing haltères',sets:[{id:id+'a',reps:'8-12'}]}]}
      })}))
      window.training(document.querySelector('#app'),()=>{},{id:'qa',athlete,blocks:[{id:'qa',label:'Bloc de force',weeks}]},{canEdit:true,cloudAthleteSlug:'qa',isOwnAthlete:true})
    })
    await page.evaluate(()=>scrollTo(0,0))
    await capture('missions','.week-tab')
    const tap=sel=>page.locator(sel).first().tap()
    await tap('[data-action=week]:nth-child(2)')
    await tap('[data-action=day]:nth-child(2)')
    await tap('.training-ux-session-details summary')
    const top=sel=>page.locator(sel).first().evaluate(e=>scrollTo(0,scrollY+e.getBoundingClientRect().top-98))
    await top('.training-session-v11')
    await capture('timer','#trainingSessionTimer')
    await top('.training-exercise')
    await capture('sets','.training-set')
    assert.ok(await page.locator('.training-ux-rpe-chip').evaluateAll(nodes=>nodes.every(el=>el.offsetWidth>=44 && el.offsetHeight>=44)))
    assert.equal(await page.locator('.week-tab--active').getAttribute('data-week-id'),'w1')
    assert.equal(await page.locator('.day-tab-v2--active').getAttribute('data-day-id'),'d11')
    await tap('.exercise-rest-control')
    await capture('editor','.rest-timer-modal__card')
    await tap('[data-rest-seconds="120"]')
    await page.locator('.set-load').first().fill('127.5')
    // At the keyboard's lower edge, the reappearing dock must not steal the tap.
    if(width===320) await page.locator('[data-rpe="7.5"]').first().evaluate(el=>scrollBy(0,el.getBoundingClientRect().bottom-innerHeight+10))
    await tap('[data-rpe="7.5"]')
    await page.locator('.rest-timer-dock').waitFor().catch(async err=>{
      await capture('missing-dock')
      console.error(await page.locator('.training-set').first().innerText())
      throw err
    })
    await capture('rest','.training-set--done')
    assert.equal(await page.locator('.training-set--done .set-rpe').inputValue(),'7.5')
    assert.equal(await page.locator('.training-set--done .set-load').inputValue(),'127.5')
    await tap('[data-rest-delta="15"]')
    assert.match(await page.locator('[data-rest-timer-countdown]').innerText(),/2:1\d/)
    await tap('[data-action=rest-timer-skip]')
    await page.locator('.rest-timer-dock').waitFor({state:'detached'})
    await page.locator('.set-rpe').nth(1).selectOption('failed')
    await top('.training-exercise')
    await capture('failure','.training-set--failed')
    assert.equal(await page.locator('.training-set--failed .set-number small').innerText(),'Échec')
    await page.locator('.set-rpe').nth(1).selectOption('')
    assert.equal(await page.locator('.training-set--failed').count(),0)
    await top('.training-set--accessory')
    await page.locator('.training-set--accessory .set-load').fill('42')
    await page.locator('.training-set--accessory .set-load').blur()
    await capture('accessory','.set-skip')
    const kg=await page.locator('.training-set--accessory .ps-kg').boundingBox()
    const input=await page.locator('.training-set--accessory .set-load').boundingBox()
    assert.ok(kg.y>=input.y && kg.y+kg.height<=input.y+input.height,'kg outside field')
    await tap('.set-skip')
    assert.ok(await page.locator('.training-set--accessory.training-set--failed').count())
    await tap('.set-skip')
    assert.equal(await page.locator('.training-set--accessory.training-set--failed').count(),0)
    await tap('.training-ux-focus-toggle')
    await page.evaluate(()=>scrollTo(0,0))
    await capture('profile','.training-page')
    await tap('[data-insight=stats]')
    await top('.athlete-insights-tabs')
    await capture('stats','.pr-stats-panel')
    await tap('[data-insight=wellness]')
    await top('.athlete-insights-tabs')
    await capture('wellness','.recovery-panel-v1')
    await tap('[data-insight=prs]')
    await top('.athlete-insights-tabs')
    await capture('records','.athlete-pr-panel')
    assert.deepEqual(errors,[])
    console.log('OK',browser.browserType().name(),width)
    await page.close()
  }
} finally { await browser?.close(); await server.close() }
