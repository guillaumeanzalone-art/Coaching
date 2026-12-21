import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const server = await createServer({
  server: { host: '127.0.0.1', port: 5198, strictPort: true, watch: null },
  plugins: [{
    name: 'cinematic-athlete-qa',
    configureServer(vite) {
      vite.middlewares.use('/__cinematic-athlete-qa', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="app"></div><script type="module" src="/scripts/cinematic-athlete-browser-fixture.js"></script></html>')
      })
    }
  }]
})
await server.listen()
let browser
const folder = resolve('../docs/screenshots/athlete-cinematic')
await mkdir(folder, { recursive: true })
try {
  browser = await chromium.launch({ channel: process.env.GA_CALENDAR_BROWSER || 'msedge', headless: true })
  for (const [width, height] of [[390, 844], [1280, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500, reducedMotion: 'reduce' })
    await context.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }))
    await context.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:5198/') ? route.continue() : route.abort())
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    for (const slug of ['carl', 'marvin', 'camille']) {
      await page.goto(`http://127.0.0.1:5198/__cinematic-athlete-qa?athlete=${slug}&role=${width === 390 ? 'athlete' : 'coach'}`)
      const banner = page.locator('.athlete-cinematic-banner')
      await banner.waitFor()
      assert.equal(await page.locator('.training-page').getAttribute('data-athlete-theme'), slug)
      const art = page.locator('.athlete-cinematic-art')
      await art.evaluate(img => img.decode())
      assert.equal(await art.evaluate(img => img.naturalWidth), 792)
      assert.equal(await art.evaluate(img => img.naturalHeight), 336)
      assert.equal(await art.evaluate(img => getComputedStyle(img).imageRendering), 'pixelated')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), slug + ' overflows')
      assert.equal(await banner.locator('.athlete-cinematic-sprite').count(), slug === 'carl' ? 1 : 0)
      if (slug === 'carl') {
        const sprite = banner.locator('.athlete-cinematic-sprite')
        await sprite.evaluate(img => img.decode())
        assert.match(await sprite.evaluate(img => getComputedStyle(img).content), /carl-still\.png/)
      }
      await page.screenshot({path:resolve(folder, `${slug}-${width}.png`), animations:'disabled'})
      await page.locator('[data-action="training-focus-toggle"]').click()
      assert.equal(await banner.count(), 0)
      await page.locator('[data-action="training-focus-toggle"]').click()
      await banner.waitFor()
    }
    await page.goto('http://127.0.0.1:5198/__cinematic-athlete-qa?athlete=carl&empty=1')
    await page.locator('.athlete-cinematic-art').evaluate(img => img.decode())
    assert.match(await page.locator('.cinematic-profile-empty').innerText(), /Aucune programmation/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.screenshot({path:resolve(folder, `carl-profil-${width}.png`), animations:'disabled'})
    assert.deepEqual(errors, [])
    await context.close()
  }
  console.log('Carl, Marvin, Camille : véritables écrans de séance et mode concentré vérifiés sur mobile et ordinateur, données fictives et réseau distant bloqué.')
} finally {
  await browser?.close()
  await server.close()
}
