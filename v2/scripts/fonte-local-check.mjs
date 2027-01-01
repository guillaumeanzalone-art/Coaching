// Use the running, unconfigured npm run dev. Only substitute authentication in this browser.
import {chromium, webkit} from 'playwright-core'
import assert from 'node:assert/strict'

const origin = 'http://localhost:5173'
const browser = process.env.QA_WEBKIT ? await webkit.launch() : await chromium.launch({channel:'msedge'})
try {
  for (const role of ['coach', 'athlete']) {
    const page = await browser.newPage({viewport:{width:393,height:852}, isMobile:true, hasTouch:true})
    page.setDefaultTimeout(12000)
    const errors = [], calls = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/rpc/fonte_')) calls.push(url.pathname)
      if (url.origin !== origin) return route.abort()
      if (url.pathname !== '/src/main.js') return route.continue()
      const res = await route.fetch()
      const src = await res.text()
      const body = src.replace(/^boot\(\);?\s*$/m, `
        currentUser = {id:'local-qa'}
        currentMember = {user_id:currentUser.id, role:'${role}', display_name:'Test', athlete_slug:'qa'}
        startFonte(currentMember)
        renderHome()
      `)
      assert.notEqual(body === src, true, 'Missing boot()')
      await route.fulfill({response:res,body})
    })
    await page.goto(origin)
    await page.locator('[data-action=leaderboard]').tap()
    const classic = page.locator('[data-action=leaderboard-mode]')
    const kingdom = page.locator('[data-kingdom]')
    await kingdom.waitFor()
    assert.ok(await classic.first().isVisible())
    assert.deepEqual(await classic.evaluateAll(bs=>bs.map(b=>b.dataset.mode)),['gl','steps','difficulty'])
    if (process.env.QA_CAPTURE && role==='coach') {
      await page.screenshot({path:'../docs/screenshots/fonte/localhost.png',animations:'disabled'})
    }
    await kingdom.tap()
    await page.locator('.fonte-list').waitFor()
    assert.ok(await classic.first().isHidden())
    assert.match(await page.locator('.fonte-demo').innerText(),/Scores fictifs/)
    assert.match(await page.locator('.fonte-list .fonte-me').innerText(),/56 XP/)
    await page.locator('[data-period=season]').tap()
    assert.match(await page.locator('.fonte-list li').first().innerText(),/Nova.*82 XP/s)
    await page.getByRole('button',{name:'Classement',exact:true}).tap()
    assert.ok(await classic.first().isVisible())
    await page.getByRole('switch').tap()
    assert.equal(await kingdom.count(),0)
    await page.getByRole('switch').tap()
    await kingdom.tap()
    await page.locator('[data-action=home]').tap()
    await page.locator('[data-action=leaderboard]').tap()
    await kingdom.waitFor()
    assert.ok(await classic.first().isVisible())
    assert.deepEqual(calls,[])
    assert.deepEqual(errors,[])
    console.log('OK', origin, browser.browserType().name(), role)
    await page.close()
  }
} finally {
  await browser.close()
}
