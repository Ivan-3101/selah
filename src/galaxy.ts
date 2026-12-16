import * as THREE from 'three'
import { makeSphere } from './sphere'
import { Response, type Energy } from './spectrum'
import space from './space.frag?raw'
import stars from './stars.vert?raw'

export const scenes = ['Sphere', 'Genesis', 'Halo', 'Tides']
export const palettes = [
  ['#637cff', '#bb79ff', '#ffc6af'],
  ['#297774', '#47e4dc', '#f2ffbc'],
  ['#bb3741', '#ff7834', '#ffe3a4'],
]
export type Options = {
  scene: number
  palette: number
  response: number
  speed: number
  density: number
}

const common = `
uniform float time, aspect, zoom, tilt, scale, mode, pixel;
uniform vec3 sound, cold, mid, hot;
uniform float hit, waveRadius, wavePower, sensitivity;
uniform float spectrum[32];
float note(float t){
  float slot=clamp(t,0.,1.)*31.;
  int i=int(slot);
  return mix(spectrum[i],spectrum[min(31,i+1)],fract(slot))*sensitivity;
}
float haloRadius(float a, float band){
  return .56+.216*band+.14*hit*cos(a*6.+time)+.036*sin(a*8.+time);
}
float front(float r){
  float d = (r-waveRadius)*10.;
  return wavePower*exp(-d*d);
}
float twist(float r){
  return (.48*hit+.32*sound.y)*exp(-r*.9)+.17*front(r);
}
mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 tint(float hue) {
  return mix(mix(cold,mid,smoothstep(.0,.65,hue)),hot,smoothstep(.65,1.,hue));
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
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  const scene = new THREE.Scene()
  const response = new Response()
  const u = {
    hit: { value: 0 },
    waveRadius: { value: 0 },
    wavePower: { value: 0 },
    spectrum: { value: response.spectrum },
    sensitivity: { value: 1 },
    time: { value: 0 },
    aspect: { value: 1 },
    zoom: { value: 1 },
    scale: { value: 1 },
    mode: { value: 0 },
    tilt: { value: 0.34 },
    pixel: { value: 1 },
    sound: { value: new THREE.Vector3() },
    cold: { value: new THREE.Color() },
    mid: { value: new THREE.Color() },
    hot: { value: new THREE.Color() },
  }
  const sphere = makeSphere(common, u)
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      vertexShader:
        'varying vec2 coord; void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
      fragmentShader: common + space.trim(),
    }),
  )
  scene.add(sky)
  // Stable random coordinates act as seeds. The GPU computes each star's orbit.
  const geometry = new THREE.BufferGeometry()
  const data = new Float32Array(150000 * 3)
  let seed = 39
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed / 4294967296
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(data, 3))
  const field = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: common + stars.trim(),
      fragmentShader: `
      varying vec3 color;
      varying float flare;
      void main(){
        vec2 p = abs(gl_PointCoord - .5)*2.;
        float d = length(p);
        float glow = exp(-d*d*14.) + .18*exp(-d*3.);
        float glint = exp(-min(p.x,p.y)*44.)*max(0.,1.-d);
        gl_FragColor = vec4(color, mix(glow,exp(-d*13.) + .65*glint,flare));
      }`,
    }),
  )
  field.frustumCulled = false
  scene.add(field)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(2900000 / (w * h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    u.pixel.value = ratio
    u.aspect.value = w / h
    u.zoom.value = Math.min(1, 0.45 + (0.38 * w) / h)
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
      const colors = palettes[lastPalette]
      ;[u.cold, u.mid, u.hot].forEach((key, i) =>
        key.value.set(colors[i]).convertLinearToSRGB(),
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
    u.tilt.value = 0.34 + angle + 0.035 * Math.sin(u.time.value * 0.11)
    u.scale.value = u.zoom.value * (1 + 0.135 * bass * gain + 0.16 * hit)
    if (options.scene === 0) {
      sphere.draw(
        renderer,
        angle,
        u.time.value,
        options.density,
        canvas.dataset.immersive === 'true',
      )
      return
    }
    u.mode.value = options.scene - 1
    geometry.setDrawRange(0, Math.round(options.density * 150000))
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(draw)
  return () => {
    window.removeEventListener('resize', resize)
    canvas.onpointerdown = canvas.onpointermove = null
    renderer.setAnimationLoop(null)
    sphere.dispose()
    for (const mesh of [sky, field]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    renderer.dispose()
  }
}
