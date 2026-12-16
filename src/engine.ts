import * as THREE from 'three'
import { makeSphere } from './sphere'
import { Response, type Energy } from './spectrum'

import { styles, palettes, type Options } from './options'
import type { Music } from './music'

const common = `
uniform float time, aspect, mode, lightning, deformation, softness, drive, glowIntensity;
const float ENERGY = ${styles.indexOf('Energy')}.0;
const float METAL = ${styles.indexOf('Liquid Metal')}.0;
const float WIREFRAME = ${styles.indexOf('Wireframe')}.0;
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
  analysis: () => Music,
  options: Options,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
  })
  const response = new Response()
  const u = {
    lightning: { value: 1 },
    deformation: { value: 1 },
    softness: { value: 0 },
    drive: { value: 0 },
    glowIntensity: { value: 1 },
    hit: { value: 0 },
    waveRadius: { value: 0 },
    wavePower: { value: 0 },
    spectrum: { value: response.spectrum },
    sensitivity: { value: 1 },
    time: { value: 0 },
    aspect: { value: 1 },
    mode: { value: 0 },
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
    u.aspect.value = w / h
  }
  resize()
  window.addEventListener('resize', resize)
  let previous = performance.now(),
    lastPalette: string[] | undefined,
    dragX = 0,
    dragY = 0,
    yaw = 0,
    pitch = 0,
    zoom = 1,
    orbit = 0,
    travel = 0
  const view = { yaw: 0, pitch: 0, zoom: 1 }
  const clamp = THREE.MathUtils.clamp
  function recenter() {
    // Return by the shortest arc even after several full orbits.
    view.yaw = Math.atan2(Math.sin(view.yaw), Math.cos(view.yaw))
    yaw = pitch = orbit = travel = 0
    zoom = 1
  }
  function wheel(e: WheelEvent) {
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-0.001 * e.deltaY), 0.56, 1.75)
  }
  canvas.addEventListener('wheel', wheel, { passive: false })
  canvas.addEventListener('recenter', recenter)
  canvas.ondblclick = recenter
  canvas.onpointerdown = (e) => {
    canvas.dataset.dragged = 'false'
    canvas.setPointerCapture(e.pointerId)
    dragX = e.clientX
    dragY = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    if (
      canvas.dataset.dragged !== 'true' &&
      Math.hypot(e.clientX - dragX, e.clientY - dragY) < 3
    )
      return
    canvas.dataset.dragged = 'true'
    yaw -= (e.clientX - dragX) * 0.006
    pitch = clamp(pitch + (e.clientY - dragY) * 0.006, -1.25, 1.25)
    dragX = e.clientX
    dragY = e.clientY
  }

  function draw(now: number) {
    const dt = Math.min(0.08, (now - previous) / 1000)
    previous = now
    const palette = palettes[options.palette] ?? options.custom
    if (lastPalette !== palette) {
      lastPalette = palette
      base.forEach((color, i) => color.set(palette[i]).convertLinearToSRGB())
    }
    const music = analysis()
    const { bass, mids, highs } = response.update(read(), detail, dt)
    const adaptive = options.adaptive
    const intensity = adaptive
      ? music.energy *
        (0.6 + 0.25 * music.sustain + 0.18 * music.buildup + 0.38 * music.drop)
      : 0.7 * response.impact
    const gain =
      options.response *
      (adaptive ? clamp(0.49 + 0.79 * intensity, 0.49, 1.15) : 1)
    const drive = (u.drive.value = Math.min(1.4, options.response * intensity))
    u.lightning.value = options.lightning
    u.deformation.value = options.deformation
    u.softness.value = options.smoothness
    u.glowIntensity.value = options.glow
    u.sensitivity.value = gain
    u.sound.value.set(bass, mids, highs).multiplyScalar(gain)
    const hit = (u.hit.value = response.impact * gain)
    u.waveRadius.value = 0.08 + response.age * 2.65
    u.wavePower.value =
      gain * response.strength * Math.max(0, 1 - response.age / 0.72)
    const tempo = adaptive && music.bpm ? clamp(music.bpm / 110, 0.7, 1.35) : 1
    u.time.value +=
      dt *
      options.speed *
      ((adaptive ? 0.65 + drive * 0.69 : 1) * tempo +
        gain * (mids + highs * 0.6) +
        hit * 2.3)
    if (options.orbit) {
      orbit += dt * options.speed * (0.082 + drive * 0.045)
      travel = 0.18 * Math.sin(orbit * 0.76)
    }
    view.yaw = THREE.MathUtils.damp(view.yaw, yaw + orbit, 14, dt)
    view.pitch = THREE.MathUtils.damp(view.pitch, pitch + travel, 14, dt)
    const push =
      options.camera * (0.055 * bass * gain + 0.029 * hit + 0.035 * drive)
    view.zoom = THREE.MathUtils.damp(
      view.zoom,
      zoom * (1 + push),
      push > 0.04 ? 6 : 3.4,
      dt,
    )
    // Advance colour only with music. Spectral balance shifts the hue
    // around that slow drift without flashing a new palette on every hit.
    if (options.dynamic) {
      phase +=
        dt *
        options.colourSpeed *
        gain *
        (0.055 * bass + 0.035 * mids + 0.045 * highs)
      hue +=
        (Math.min(1, options.colourSpeed) * gain * (highs - bass) * 0.14 -
          hue) *
        (1 - Math.exp(-dt * 3))
    } else {
      phase = hue = 0
    }
    colors.forEach((entry, i) => {
      entry.value.copy(base[i])
      if (options.dynamic && gain > 0)
        entry.value.offsetHSL((phase + hue) % 1, 0, 0)
    })
    u.mode.value = options.style
    sphere.draw(
      styles[options.style],
      renderer,
      view,
      options,
      dt,
      canvas.dataset.immersive === 'true',
    )
  }
  renderer.setAnimationLoop(draw)
  return () => {
    window.removeEventListener('resize', resize)
    canvas.removeEventListener('wheel', wheel)
    canvas.removeEventListener('recenter', recenter)
    canvas.ondblclick = null
    canvas.onpointerdown = canvas.onpointermove = null
    renderer.setAnimationLoop(null)
    sphere.dispose()
    renderer.dispose()
  }
}
