import { layout } from './worlds'

// Same scene coordinates and controls, using the pre-rendered models
// from scripts/atlas.mjs for devices with no WebGL 2 context.
export function spriteRenderer(canvas, refresh) {
  const ctx = canvas.getContext('2d')
  const atlas = new Image()
  atlas.onload = refresh
  atlas.src = import.meta.env.BASE_URL + 'fallback.webp'
  let ratio = 1
  function draw(obj, index, width) {
    ctx.save()
    ctx.translate(obj.position.x, -obj.position.y)
    ctx.rotate(-obj.rotation.z)
    ctx.scale(obj.scale.x, obj.scale.y)
    ctx.drawImage(
      atlas,
      (index % 10) * 256,
      Math.floor(index / 10) * 256,
      256,
      256,
      -width / 2,
      -width / 2,
      width,
      width,
    )
    ctx.restore()
  }
  return {
    setPixelRatio(value) {
      ratio = value
    },
    setSize(w, h) {
      canvas.width = w * ratio
      canvas.height = h * ratio
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
    },
    draw(title, props, world) {
      if (!atlas.naturalWidth) return
      ctx.setTransform(ratio, 0, 0, ratio, canvas.width / 2, canvas.height / 2)
      ctx.clearRect(-canvas.width, -canvas.height, canvas.width * 2, canvas.height * 2)
      const group = title.group
      if (group.visible) {
        ctx.save()
        ctx.translate(group.position.x, -group.position.y)
        ctx.scale(group.scale.x, group.scale.y)
        title.letters.forEach((obj, i) => draw(obj, i, 186))
        ctx.restore()
      }
      for (const obj of props) {
        if (obj.visible) draw(obj, title.letters.length + layout.length * world + obj.userData.slot, 2.7)
      }
    },
  }
}
