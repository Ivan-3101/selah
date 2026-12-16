import * as THREE from 'three'
import { makeSphere } from './sphere'
import { Response, type Energy } from './spectrum'

export const styles = [
  'Original',
  'Liquid Metal',
  'Particles',
  'Wireframe',
  'Energy',
] as const
export const palettes = [
  ['#637cff', '#bb79ff', '#ffc6af'],
  ['#297774', '#47e4dc', '#f2ffbc'],
  ['#bb3741', '#ff7834', '#ffe3a4'],
]
export type Options = {
  style: number
  dynamic: boolean
  explosions: boolean
  palette: number
  response: number
  speed: number
  density: number
}

const common = `
uniform float time, aspect, mode, pixel, burst, scatter;
uniform vec3 sound, cold, mid, hot;
uniform float hit, waveRadius, wavePower, sensitivity;
uniform float spectrum[32];
float note(float t){
  float slot=clamp(t,0.,1.)*31.;
  int i=int(slot);
  return mix(spectrum[i],spectrum[min(31,i+1)],fract(slot))*sensitivity;
}
`

export function mount(
  canvas: HTMLCanvasElement,
  read: () => Energy,
  detail: Float32Array,
  options: Options,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
  })
  const response = new Response()
  const u = {
    hit: { value: 0 },
    waveRadius: { value: 0 },
    wavePower: { value: 0 },
    spectrum: { value: response.spectrum },
    sensitivity: { value: 1 },
    time: { value: 0 },
    aspect: { value: 1 },
    burst: { value: 0 },
    scatter: { value: 0 },
    mode: { value: 0 },
    pixel: { value: 1 },
    sound: { value: new THREE.Vector3() },
    cold: { value: new THREE.Color() },
    mid: { value: new THREE.Color() },
    hot: { value: new THREE.Color() },
  }
  const sphere = makeSphere(common, u)
  const base = [new THREE.Color(), new THREE.Color(), new THREE.Color()]
  const colors = [u.cold, u.mid, u.hot]
  let phase = 0,
    hue = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(2900000 / (w * h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    u.pixel.value = ratio
    u.aspect.value = w / h
  }
  resize()
  window.addEventListener('resize', resize)
  let previous = performance.now(),
    lastPalette = -1,
    drag = 0,
    angle = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = e.clientX
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    angle += (e.clientX - drag) * 0.005
    drag = e.clientX
  }

  function draw(now: number) {
    const dt = Math.min(0.08, (now - previous) / 1000)
    previous = now
    if (lastPalette !== options.palette) {
      lastPalette = options.palette
      base.forEach((color, i) =>
        color.set(palettes[lastPalette][i]).convertLinearToSRGB(),
      )
    }
    const { bass, mids, highs } = response.update(read(), detail, dt)
    const gain = options.response
    u.sensitivity.value = gain
    u.sound.value.set(bass, mids, highs).multiplyScalar(gain)
    const hit = (u.hit.value = response.impact * gain)
    u.waveRadius.value = 0.08 + response.age * 2.65
    u.wavePower.value =
      gain * response.strength * Math.max(0, 1 - response.age / 0.72)
    u.time.value +=
      dt * options.speed * (1 + gain * (mids * 1.65 + highs) + hit * 4)
    // Advance colour only with music. Spectral balance shifts the hue
    // around that slow drift without flashing a new palette on every hit.
    if (options.dynamic) {
      phase += dt * gain * (0.055 * bass + 0.035 * mids + 0.045 * highs)
      hue += (gain * (highs - bass) * 0.14 - hue) * (1 - Math.exp(-dt * 3))
    } else {
      phase = hue = 0
    }
    colors.forEach((entry, i) => {
      entry.value.copy(base[i])
      if (options.dynamic && gain > 0)
        entry.value.offsetHSL((phase + hue) % 1, 0, 0)
    })
    u.mode.value = options.style
    u.burst.value = options.explosions
      ? response.explosion * Math.min(1, gain * 1.5)
      : 0
    u.scatter.value = Math.min(1.4, response.scatter * gain)
    sphere.draw(
      renderer,
      angle,
      u.time.value,
      options.density,
      canvas.dataset.immersive === 'true',
    )
  }
  renderer.setAnimationLoop(draw)
  return () => {
    window.removeEventListener('resize', resize)
    canvas.onpointerdown = canvas.onpointermove = null
    renderer.setAnimationLoop(null)
    sphere.dispose()
    renderer.dispose()
  }
}
