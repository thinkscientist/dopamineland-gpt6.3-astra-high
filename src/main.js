import './style.css'
import { spriteRenderer } from './fallback'
import { worlds, layout, portrait, design } from './worlds'
import * as audio from './audio'
import { fitEffects, burst, glitter, drawEffects } from './effects'

import * as T from 'three'
import { toy, lettering } from './toys'

const $ = (id) => document.getElementById(id)
const canvas = $('scene')
const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
const renderer = context
  ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  : spriteRenderer(canvas, () => {
      dirty = true
    })
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000)
camera.position.z = 2500
const scene = new T.Scene()
const title = lettering()
scene.add(title.group)

const $body = document.body
const panel = $('panel')
let w,
  h,
  unit,
  tall,
  world = 0,
  play = false,
  motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
let sound = false,
  props = [],
  pointerX = 0,
  pointerY = 0,
  driftX = 0,
  driftY = 0
let time = 0,
  entrance = 1,
  last = performance.now(),
  over = null,
  drag = false
let dirty = true
const popped = worlds.map(() => new Set())
const total = 12
const cleared = () => popped[world].size === total
const buttons = worlds.map(({ name, sky }, i) => {
  const btn = document.createElement('button')
  btn.innerHTML = '<span>0' + (i + 1) + '</span>' + name
  btn.style.backgroundImage = sky
  if (i === 2) btn.style.color = 'white'
  btn.onclick = () => {
    panel.close()
    select(i)
  }
  $('worlds').append(btn)
  return btn
})
function stars() {
  const places = [
    [6, 36, 35],
    [20, 16, 21],
    [23, 23, 38],
    [39, 19, 19],
    [48, 10, 32],
    [59, 18, 25],
    [78, 17, 40],
    [93, 37, 32],
    [80, 49, 24],
    [65, 63, 40],
    [35, 62, 24],
    [12, 58, 23],
    [28, 73, 37],
    [78, 78, 22],
    [56, 82, 22],
    [73, 39, 19],
    [50, 91, 26],
  ]
  for (let i = 0; i < 80; i++) places.push([Math.random() * 100, Math.random() * 94, Math.random() * 3 + 1])
  for (const [x, y, s] of places) {
    const el = document.createElement('i')
    if (s < 6) el.className = 'dot'
    el.style.cssText =
      'left:' + x + '%;top:' + y + '%;width:' + s / 9 + 'vmin;animation-delay:-' + Math.random() * 5 + 's'
    $('stars').appendChild(el)
  }
}
function updateScore() {
  $('score').textContent = popped[world].size + ' / ' + total
  $('meter').style.setProperty('--progress', (popped[world].size / total) * 100 + '%')
  const win = play && cleared()
  $body.classList.toggle('won', win)
  $('win').hidden = !win
  if (win) {
    const all = popped.every((set) => set.size === total)
    $('win').querySelector('h2').textContent = all ? 'You popped them all!' : 'World complete!'
    $('continue').textContent = all ? 'Back home' : 'Next world →'
  }
}
function select(index) {
  world = (index + worlds.length) % worlds.length
  audio.key(world)
  $body.dataset.world = world
  const sky = $('sky')
  if (motion && props.length) {
    const old = sky.cloneNode()
    old.removeAttribute('id')
    old.style.cssText += ';position:absolute;inset:0;'
    sky.after(old)
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () =>
      old.remove()
  }
  sky.style.background = worlds[world].sky
  $('world').firstElementChild.textContent = 'World 0' + (world + 1) + ' / 04'
  $('world').lastElementChild.textContent = worlds[world].name
  buttons.forEach((btn, i) => btn.setAttribute('aria-current', i === world))
  buildScene()
}
function buildScene() {
  $body.classList.toggle('playing', play)
  props.forEach((p) => scene.remove(p))
  over = null
  canvas.style.cursor = 'default'
  title.group.visible = !play
  props = []
  const order = [0, 5, 1, 4, 8, 3, 6, 2, 9, 7, 0, 1]
  const count = play ? total : layout.length
  for (let i = 0; i < count; i++) {
    const slot = play ? order[i] : i
    const [type, color] = design(world, slot)
    const obj = toy(type, color)
    obj.userData = { type, slot, popped: play && popped[world].has(i), hover: 0 }
    scene.add(obj)
    props.push(obj)
  }
  entrance = motion ? 0 : 1
  updateScore()
  if (play && !cleared()) canvas.focus({ preventScroll: true })
  render(0)
}

function resize() {
  w = innerWidth
  h = innerHeight
  tall = w / h < 1.16
  unit = tall ? Math.min(w, h * 0.76) : Math.min(w / 1.64, h)
  const ratio = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(4200000 / (w * h))))
  renderer.setPixelRatio(ratio)
  renderer.setSize(w, h)
  fitEffects(w, h, ratio)
  Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
  camera.updateProjectionMatrix()
  $('play').style.top = (tall ? 64 : h < 561 ? 73 : Math.min(71, 60 + (7 * w) / h)) + '%'
  if (props.length) render(0)
}
function appear(x) {
  const t = Math.max(0, Math.min(1, x)) - 1
  return 1 + 2.45 * t * t * t + 1.45 * t * t
}
function render(dt) {
  if (motion && !panel.open) time += dt
  entrance = motion ? Math.min(1, entrance + dt * 1.65) : 1
  driftX += (pointerX - driftX) * Math.min(1, dt * 3.8)
  driftY += (pointerY - driftY) * Math.min(1, dt * 3.8)
  const mx = motion ? driftX : 0,
    my = motion ? driftY : 0
  if (!play) {
    const size = tall ? Math.min((w * 0.91) / 750, h * 0.00103) : Math.min((w * 0.598) / 750, h * 0.00138)
    const lift = motion ? Math.sin(time * 1.05) * unit * 0.005 : 0
    title.group.position.set(mx * unit * 0.009, h * (tall ? 0.077 : 0.084) + lift - my * unit * 0.007, 0)
    title.group.rotation.set(my * 0.045, mx * 0.07, 0)
    title.group.scale.set(size, size * (tall ? Math.min(1.24, Math.max(1, (h / w) * 0.69)) : 1), size)
    title.letters.forEach((obj, i) => {
      const bounce = pulse(obj)
      obj.scale
        .copy(obj.userData.baseScale)
        .multiplyScalar((1 + 0.12 * bounce) * (0.84 + 0.16 * appear(entrance * 1.4 - i * 0.032)))
      obj.rotation.x = 0.15 * bounce
    })
  }
  props.forEach((obj, i) => {
    const data = obj.userData
    obj.visible = !data.popped
    if (!obj.visible) return
    const [, , x, y, r, a = 0, b = 0, c = 0] = layout[data.slot]
    let [tx, ty, tr] = tall ? portrait[data.slot] : [x, y, r]
    let radius = unit * tr
    const phase = time * (0.72 + (i % 3) * 0.15) * (play ? 1.42 : 1) + i * 4.1
    let float = unit * 0.01
    if (play) {
      const cols = tall ? 3 : 4,
        rows = total / cols
      const top = w <= 880 && h > 560 ? 133 : h <= 560 ? 58 : 105
      const bottom = h <= 560 ? 63 : 95
      const dy = (h - top - bottom) / rows,
        dx = w / (cols + 0.4)
      tx = 0.5 + (((i % cols) - (cols - 1) / 2) * dx) / w
      ty = (top + (Math.floor(i / cols) + 0.5) * dy) / h
      radius = Math.min(dx, dy) * (0.33 + 0.04 * Math.cos(i * 9)) * (data.type === 'spring' ? 0.85 : 1)
      float = Math.min(dx, dy) * 0.13
    }
    const parallax = (play ? 0.014 : 0.024 + 0.012 * Math.sin(i * 2)) * unit
    let waveX = Math.sin(phase * 0.89) * 0.85,
      waveY = Math.cos(phase * 1.21)
    if (play) {
      if (world === 1) waveY = 2 * Math.abs(Math.sin(phase)) - 1
      if (world === 2) {
        waveX = Math.sin(phase)
        waveY = Math.cos(phase)
      }
      if (world === 3) {
        waveX = Math.sin(phase * 0.6)
        waveY = Math.sin(time * 1.9 + i * 0.9)
      }
    }
    const dx = motion ? waveX * float + mx * parallax : 0
    const dy = motion ? waveY * float - my * parallax : 0
    obj.position.set((tx - 0.5) * w + dx, (0.5 - ty) * h + dy, 0)
    const t = motion ? Math.sin(phase) : 0
    const bounce = pulse(obj)
    const intro = appear(entrance * 1.4 - (i % 7) * 0.06)
    data.radius = radius
    obj.scale.setScalar(Math.max(0.001, radius * (1 + data.hover * 0.09 + bounce * 0.2) * intro))
    obj.rotation.set(
      a + 0.11 * t + my * 0.1,
      b + 0.15 * t + mx * 0.17,
      c + t * (play ? 0.29 : 0.14) + bounce * 0.45 + (intro - 1) * 0.65,
    )
    if (data.type === 'smile') obj.rotation.y = 0.12 * t + mx * 0.23
    if (data.type === 'spring') obj.rotation.x += motion ? time * 0.55 : 0
  })
  if (context) renderer.render(scene, camera)
  else renderer.draw(title, props, world)
  drawEffects(motion ? dt : 10)
}
function pulse(obj) {
  const d = obj.userData
  if (d.hover != null) d.hover = motion ? d.hover + (Number(obj === over) - d.hover) * 0.16 : 0
  if (!motion || !d.hit) return 0
  const t = time - d.hit
  return t < 1.1 ? Math.sin(t * 15) * Math.exp(-t * 4) : 0
}
function loop(now) {
  const dt = Math.min(0.055, (now - last) / 1000)
  last = now
  if ((motion && !panel.open) || dirty) {
    render(dt)
    dirty = false
  }
  requestAnimationFrame(loop)
}
function hit(x, y) {
  const px = x - w / 2,
    py = h / 2 - y
  for (const obj of props) {
    if (
      !obj.userData.popped &&
      Math.hypot(px - obj.position.x, py - obj.position.y) <
        Math.max(20, obj.userData.radius * (play ? 1.15 : 1))
    )
      return obj
  }
  if (play) return null
  const local = title.group.worldToLocal(new T.Vector3(px, py, 0))
  let nearest = null,
    distance = 67
  for (const obj of title.letters) {
    const len = Math.hypot(local.x - obj.position.x, local.y - obj.position.y)
    if (len < distance) {
      nearest = obj
      distance = len
    }
  }
  return nearest
}
function interact(obj, x, y) {
  if (!obj || obj.userData.popped) return
  dirty = true
  if (play) {
    obj.userData.popped = true
    audio.note([0, 2, 3, 5, 4, 3, 2, 4, 5, 7, 8, 10][popped[world].size])
    popped[world].add(props.indexOf(obj))
    updateScore()
    if (cleared()) {
      audio.chime(true)
      if (motion) {
        burst(w * 0.19, h * 0.49, 2.4)
        burst(w * 0.81, h * 0.49, 2.4)
      }
    }
  } else {
    obj.userData.hit = time
    audio.note(Math.max(0, props.includes(obj) ? props.indexOf(obj) : title.letters.indexOf(obj)))
  }
  if (motion) burst(x, y, play ? 1.14 : 0.74)
}
let lastTrail = 0
canvas.addEventListener('pointermove', (e) => {
  const { clientX: x, clientY: y } = e
  pointerX = (x / w) * 2 - 1
  pointerY = (y / h) * 2 - 1
  over = hit(x, y)
  canvas.style.cursor = over ? 'pointer' : 'default'
  if (drag && e.buttons) {
    const length = Math.hypot(x - drag.x, y - drag.y)
    const samples = Math.max(1, Math.ceil(length / 16))
    for (let i = 1; i <= samples; i++) {
      const px = drag.x + ((x - drag.x) * i) / samples,
        py = drag.y + ((y - drag.y) * i) / samples
      const obj = hit(px, py)
      if (obj && obj !== drag.last) interact(obj, px, py)
      drag.last = obj
    }
    drag.x = x
    drag.y = y
  }
  if (motion && time - lastTrail > 0.032) {
    glitter(x, y)
    lastTrail = time
  }
})
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  const { clientX: x, clientY: y } = e
  const obj = hit(x, y)
  drag = { x, y, last: obj }
  if (obj) interact(obj, x, y)
  else if (motion) burst(x, y, 0.5)
})
canvas.addEventListener('lostpointercapture', () => (drag = false))
canvas.addEventListener('pointerleave', () => {
  pointerX = pointerY = 0
  over = null
})
function home() {
  play = false
  buildScene()
}
function start() {
  play = true
  if (cleared()) popped[world].clear()
  audio.chime()
  buildScene()
}
$('back').onclick = home
$('home').onclick = () => select(0)
$('play').onclick = start
$('again').onclick = start
$('continue').onclick = () => {
  for (let i = 1; i < worlds.length; i++) {
    const next = (world + i) % worlds.length
    if (popped[next].size !== total) return select(next)
  }
  popped.forEach((set) => set.clear())
  home()
}
$('next').onclick = () => select(world + 1)
$('prev').onclick = () => select(world - 1)
$('menu').onclick = () => panel.showModal()
$('close').onclick = () => panel.close()
panel.onclick = (e) => {
  const r = panel.getBoundingClientRect()
  if (
    e.target === panel &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    panel.close()
}
$('sound').onclick = () => {
  sound = !sound
  audio.setSound(sound)
  $('sound').setAttribute('aria-pressed', sound)
  $('soundLabel').textContent = sound ? 'Sound on' : 'Sound off'
}
function setMotion(on) {
  dirty = true
  motion = on
  $('motion').setAttribute('aria-checked', motion)
  $body.classList.toggle('still', !motion)
}
$('motion').onclick = () => setMotion(!motion)
const full = $('full')
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange', () => {
  const expanded = !!document.fullscreenElement
  full.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen')
  full
    .querySelector('path')
    .setAttribute(
      'd',
      expanded
        ? 'M4 9H9V4 M20 9H15V4 M4 15H9V20 M20 15H15V20'
        : 'M9 4H4V9 M15 4H20V9 M4 15V20H9 M20 15V20H15',
    )
})
window.addEventListener('keydown', (e) => {
  if (panel.open || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
  if (e.key === 'Escape' && play) home()
  if (e.key === 'ArrowLeft') select(world - 1)
  if (e.key === 'ArrowRight') select(world + 1)
  if (e.code === 'Space' && play && !cleared() && !e.target.closest('button')) {
    e.preventDefault()
    const obj = props.find((p) => !p.userData.popped)
    interact(obj, w / 2 + obj.position.x, h / 2 - obj.position.y)
  }
})
window.addEventListener('resize', resize)
stars()
setMotion(motion)
resize()
select(0)
requestAnimationFrame(loop)
