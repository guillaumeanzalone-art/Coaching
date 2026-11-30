import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('valebrume-test-results',{recursive:true})
try{
 for(const [width,height] of [[1200,900],[390,844]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=loc=>mobile?loc.tap():loc.click()
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?equipment-test')
  await page.waitForFunction(()=>worldTest.state()?.audio)
  const stage=page.locator('.ga-world-stage'),toggle=page.locator('[data-vb-audio-toggle]'),panel=page.locator('[data-vb-audio-panel]'),enable=page.locator('[data-vb-audio-enable]')
  await stage.scrollIntoViewIfNeeded()
  assert.equal(await page.evaluate(()=>worldTest.state().audio.context),'inactive')
  const rect=await page.locator('[data-world-canvas]').boundingBox()
  await tap(toggle);await panel.waitFor({state:'visible'})
  await tap(enable);await page.waitForFunction(()=>worldTest.state().audio.enabled&&worldTest.state().audio.context==='running')
  assert.equal(await enable.getAttribute('aria-pressed'),'true')
  await page.waitForFunction(()=>worldTest.state().audio.voices>0)
  await panel.locator('[data-vb-audio-volume="music"]').evaluate(el=>{el.value='20';el.dispatchEvent(new Event('input',{bubbles:true}))})
  assert.equal(await panel.locator('[data-vb-audio-value="music"]').textContent(),'20 %')
  await stage.screenshot({path:'valebrume-test-results/audio-'+width+'.png'})
  await tap(enable);await page.waitForFunction(()=>!worldTest.state().audio.enabled&&worldTest.state().audio.voices===0)
  await tap(panel.locator('[data-vb-audio-close]'));await panel.waitFor({state:'hidden'})
  assert.deepEqual(await page.locator('[data-world-canvas]').boundingBox(),rect)
  await page.goto('http://127.0.0.1:4173/tests/valebrume-browser.html?retain')
  await page.waitForFunction(()=>worldTest.state()?.audio)
  assert.equal(await page.evaluate(()=>worldTest.state().audio.context),'inactive')
  await tap(toggle);assert.equal(await panel.locator('[data-vb-audio-volume="music"]').inputValue(),'20')
  await tap(enable);await page.waitForFunction(()=>worldTest.state().audio.enabled)
  await page.evaluate(()=>window.disposeWorld())
  assert.deepEqual(errors,[]);await page.close();console.log('AUDIO PASS',width)
 }
}finally{await browser.close()}
