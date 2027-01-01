// Test the production Pages entry in a clean browser. No real login or requests outside this test.
import {chromium,webkit} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {fonteFixture} from './fonte-fixture.mjs'

const root=resolve(process.argv[2])
const browser=process.env.QA_WEBKIT?await webkit.launch():await chromium.launch({channel:'msedge'})
let close
try {
  const {db,a,login,one}=await fonteFixture({after:f=>close=f})
  await db.exec("update fonte.settings set enabled=true;update app_users set display_name='Profil A' where athlete_slug='a'")
  await login(a)
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  await page.exposeFunction('rpc',async(name,args)=>{
    if(name==='fonte_mode')return {data:(await one('fonte_mode($1) as v',[args.p_enabled])).v}
    if(name==='fonte_board')return {data:(await one('fonte_board($1) as v',[args.p_period])).v}
    return {data:['qa']}
  })
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url())
    if(url.hostname==='cdn.jsdelivr.net')return r.fulfill({contentType:'text/javascript',body:`
      window.supabase={createClient:()=>({rpc:window.rpc,auth:{
        onAuthStateChange(fn){this.changed=fn},getSession:async()=>({data:{session:null}}),
        signInWithPassword:async()=>({data:{session:{user:{id:'qa'}}}}),signOut:async()=>({})
      }})}
    `})
    if(url.origin!=='https://localhost'||!url.pathname.startsWith('/Coaching/'))return r.abort()
    const path=url.pathname.slice('/Coaching/'.length)||'index.html'
    if(!['index.html','supabase-config.js'].includes(path)&&!path.startsWith('fonte/'))return r.abort()
    await r.fulfill({body:await readFile(resolve(root,path)),contentType:({
      js:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',png:'image/png'
    })[path.split('.').pop()]})
  })
  await page.goto('https://localhost/Coaching/#royaume')
  await page.locator('.fonte-login summary').tap()
  await page.locator('.fonte-login input[type=email]').fill('qa@example.org')
  await page.locator('.fonte-login input[type=password]').fill('offline')
  await page.locator('.fonte-login button').tap()
  await page.getByRole('switch').tap()
  await page.locator('[data-kingdom]').tap()
  await page.getByText('Aucune série classée sur cette période.').waitFor()
  assert.ok(await page.locator('#rankList').isHidden())
  await page.locator('[data-period=season]').tap()
  await page.locator('.fonte-me').waitFor()
  assert.match(await page.locator('.fonte-me').innerText(),/Profil A · Moi/)
  await page.locator('.fonte-session button').tap()
  await page.locator('.fonte-login').waitFor()
  assert.equal(await page.locator('.fonte-me').count(),0)
  assert.deepEqual(errors,[])
  console.log('OK Pages',browser.browserType().name())
} finally {
  await close?.()
  await browser.close()
}
