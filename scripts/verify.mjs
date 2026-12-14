import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await b.newPage({ viewport: { width: 1050, height: 700 } })
  const errors = []
  page.on('pageerror', (m) => errors.push(m))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(12000)
  await page.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  const click = (s) => page.locator(s).click()
  const snap = async (name) => {
    await page.waitForTimeout(800)
    await page.screenshot({ path: '/tmp/test-' + name + '.png' })
  }
  await click('#sound')
  await click('#menu')
  await snap('menu')
  await click('#motion')
  await click('#close')
  await click('#next')
  await snap('peach')
  await page.keyboard.press('ArrowRight')
  await snap('cosmic')
  await click('#next')
  await snap('mint')
  await click('#next')
  await click('#play')
  await snap('game')
  await page.mouse.move(167, 190)
  await page.mouse.down()
  await page.mouse.move(900, 190, { steps: 12 })
  await page.mouse.up()
  assert.equal(await page.textContent('#score'), '4 / 12')
  for (let n = 0; n < 4; n++) {
    for (let i = n === 0 ? 4 : 0; i < 12; i++) await page.keyboard.press('Space')
    assert.equal(await page.textContent('#score'), '12 / 12')
    if (n === 0) await snap('win')
    await click('#continue')
  }
  assert(await page.isVisible('#play'))
  await click('#sound')
  await click('#full')
  await page.waitForFunction(() => !!document.fullscreenElement)
  await click('#full')
  await page.waitForFunction(() => !document.fullscreenElement)
  const phone = await b.newPage({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  phone.on('pageerror', (m) => errors.push(m))
  await phone.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await phone.tap('#play')
  await phone.waitForTimeout(1200)
  await phone.screenshot({ path: '/tmp/test-mobile.png' })
  await phone.touchscreen.tap(75, 198)
  assert.equal(await phone.textContent('#score'), '1 / 12')
  await phone.tap('#back')
  assert(await phone.isVisible('#play'))
  const fallback = await b.newPage({ viewport: { width: 940, height: 640 }, reducedMotion: 'reduce' })
  fallback.on('pageerror', (m) => errors.push(m))
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...rest)
    }
  })
  await fallback.goto(process.env.URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await fallback.screenshot({ path: '/tmp/test-fallback.png' })
  await fallback.click('#play')
  await fallback.keyboard.press('Space')
  assert.equal(await fallback.textContent('#score'), '1 / 12')
  assert.deepEqual(errors, [])
  console.log(
    'World selection, sound controls, menu, motion, swipe, keyboard, full game, fullscreen and touch passed',
  )
} finally {
  await b.close()
}
