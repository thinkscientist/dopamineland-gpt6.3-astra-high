const palette = ['#fff', '#ffe61f', '#ff4697', '#7b46ff', '#1af7cb', '#ff773e']
const canvas = document.getElementById('effects')
const pen = canvas.getContext('2d')
const bits = []
let dirty = false
export function fitEffects(w, h, dpr) {
  canvas.width = w * dpr
  canvas.height = h * dpr
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
  pen.setTransform(dpr, 0, 0, dpr, 0, 0)
}
export function burst(x, y, strength = 1) {
  for (let i = 0; i < 26 * strength; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = (75 + Math.random() * 280) * strength
    bits.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 90 * strength,
      color: palette[i % palette.length],
      life: 0,
      duration: 0.4 + Math.random() * 0.43 * strength,
      size: 3 + Math.random() * 6,
      shape: i % 3,
      angle,
    })
  }
}
export function glitter(x, y) {
  bits.push({
    x,
    y,
    vx: Math.random() * 18 - 9,
    vy: -50,
    color: '#fff',
    life: 0,
    duration: 0.46,
    size: 3 + Math.random() * 7,
    shape: 1,
    angle: 0,
  })
}
export function drawEffects(dt) {
  if (!bits.length && !dirty) return
  pen.clearRect(0, 0, canvas.width, canvas.height)
  dirty = !!bits.length
  for (let i = bits.length - 1; i >= 0; i--) {
    const p = bits[i]
    p.life += dt
    const t = p.life / p.duration
    if (t >= 1) {
      bits.splice(i, 1)
      continue
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 470 * dt
    pen.save()
    pen.translate(p.x, p.y)
    pen.rotate(p.angle + p.life * 6)
    pen.scale(p.size * (1 - t * t), p.size * (1 - t * t))
    pen.fillStyle = p.color
    if (p.shape === 0) pen.fillRect(-0.44, -1, 0.88, 2)
    else {
      pen.beginPath()
      if (p.shape === 1) {
        pen.moveTo(0, -1.4)
        for (let j = 0; j < 4; j++) {
          pen.quadraticCurveTo(0, 0, 1.4, 0)
          pen.rotate(Math.PI / 2)
        }
      } else pen.arc(0, 0, 0.59, 0, Math.PI * 2)
      pen.fill()
    }
    pen.restore()
  }
}
