// Run with the Vite development server open to refresh the non-WebGL artwork.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  const atlas = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { lettering, toy } = await import('/src/toys.js')
    const { worlds, layout, design } = await import('/src/worlds.js')
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(0, 10, 0, -10, 0.1, 100)
    camera.position.z = 10
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(2560, 2560)
    function tile(obj, i) {
      obj.position.set((i % 10) + 0.5, -Math.floor(i / 10) - 0.5, 0)
      scene.add(obj)
    }
    lettering().letters.forEach((o, i) => {
      o.scale.setScalar(1 / 186)
      o.rotation.set(0, 0, 0)
      tile(o, i)
    })
    worlds.forEach((_, w) =>
      layout.forEach((entry, i) => {
        const item = toy(...design(w, i))
        const [, , , , , a = 0, b = 0] = entry
        item.rotation.set(a, b, 0)
        item.scale.setScalar(1 / 2.7)
        tile(item, 12 + layout.length * w + i)
      }),
    )
    renderer.render(scene, camera)
    return renderer.domElement.toDataURL('image/webp', 0.95).split(',')[1]
  })
  await writeFile('public/fallback.webp', Buffer.from(atlas, 'base64'))
} finally {
  await browser.close()
}
