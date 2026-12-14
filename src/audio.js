// Pentatonic chimes over a slow, gently changing bed of chords.
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
const bass = [130.81, 146.83, 110, 164.81]
let ctx,
  master,
  timer,
  step = 0,
  world = 0,
  on = false
function voice(hz, time, duration, volume, type = 'sine', sweep = 1) {
  const osc = ctx.createOscillator(),
    envelope = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(hz * sweep, time)
  osc.frequency.exponentialRampToValueAtTime(hz, time + 0.06)
  envelope.gain.setValueAtTime(0.0001, time)
  envelope.gain.exponentialRampToValueAtTime(volume, time + Math.min(0.025 * duration, 0.2))
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  osc.connect(envelope).connect(master)
  osc.start(time)
  osc.stop(time + duration)
}
function pad() {
  if (!on || document.hidden) return
  const t = ctx.currentTime
  const root = bass[world] * 2 ** ([0, -3, -5, -7][step++ % 4] / 12)
  for (const interval of [1, 1.5, 2, 3]) {
    voice(root * interval, t, 8, 0.055)
    voice(root * interval * 1.003, t, 8, 0.037)
  }
  voice(root * 4, t + 1, 2.5, 0.021)
}
export function setSound(enabled) {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend()
      else if (on) ctx.resume()
    })
  }
  on = enabled
  clearInterval(timer)
  master.gain.setTargetAtTime(on ? 0.52 : 0, ctx.currentTime, 0.04)
  if (on) {
    ctx.resume()
    pad()
    timer = setInterval(pad, 3500)
    chime()
  }
}
export function key(index) {
  world = index
  step = 0
  if (on) chime()
}
export function note(i, delay = 0) {
  if (!on) return
  const frequency = bass[world] * 2 * 2 ** (scale[i % scale.length] / 12)
  const t = ctx.currentTime + delay
  voice(frequency, t, 1.4, 0.21, 'sine', 0.89)
  voice(frequency * 2.005, t, 0.4, 0.044)
  voice(frequency * 0.49, t, 0.14, 0.14, 'sine', 0.48)
}
export function chime(win = false) {
  const notes = win ? [0, 2, 4, 5, 7, 8, 10] : [2, 4, 7]
  notes.forEach((n, i) => note(n, i * 0.092))
}
