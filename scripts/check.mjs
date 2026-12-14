import { chromium } from 'playwright'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const page = await b.newPage()
page.on('console', (m) => console.log(m.text()))
page.on('pageerror', (m) => console.log(m))
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
for (const spec of process.argv.slice(2)) {
  const [width, height] = spec.split('x').map(Number)
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(500)
  await page.screenshot({ path: '/tmp/dl' + width + '.png' })
}
await b.close()
