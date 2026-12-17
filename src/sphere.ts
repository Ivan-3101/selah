import { makeLighting } from './lighting'
import type { Options } from './options'
import * as THREE from 'three'
import vertex from './sphere.vert?raw'
import fragment from './sphere.frag?raw'

import deform from './deform.glsl?raw'
import arcsVertex from './arcs.vert?raw'
import arcsFragment from './arcs.frag?raw'
import skyFragment from './sky.frag?raw'

// A small, repeatable source of four independent noise channels. The GPU
// interpolates between texels as the atmosphere drifts.
function makeNoise() {
  const data = new Uint8Array(256 * 256 * 4)
  let seed = 53
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const map = new THREE.DataTexture(data, 256, 256)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

function ribbons() {
  const vertices: number[] = []
  const indices: number[] = []
  for (let arc = 0; arc < 66; arc++) {
    for (let j = 0; j <= 96; j++) {
      const i = vertices.length / 3
      vertices.push(j / 96, -1, arc, j / 96, 1, arc)
      if (j > 0) indices.push(i - 2, i - 1, i, i - 1, i + 1, i)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices, 3),
  )
  geometry.setIndex(indices)
  return geometry
}
export function makeSphere(
  common: string,
  shared: Record<string, THREE.IUniform>,
) {
  const lighting = makeLighting()
  let previousStyle = '',
    framing = 0
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 12)
  camera.position.z = 4.4
  const center = { value: 0.18 }
  const size = { value: 0.52 }
  const density = { value: 0.75 }
  const sky = {
    noiseMap: { value: makeNoise() },
    atmosphere: { value: 0 },
    skyTime: { value: 0 },
    brightness: { value: 1 },
    swell: { value: 0 },
  }
  const surfaceGeometry: THREE.BufferGeometry = new THREE.SphereGeometry(
    1,
    224,
    144,
  )
  const wireGeometry = new THREE.IcosahedronGeometry(1, 15)
  const vertexCommon = common + deform + '\n'
  const sphere = new THREE.Mesh(
    surfaceGeometry,
    new THREE.ShaderMaterial({
      uniforms: shared,
      vertexShader: vertexCommon + vertex.trim(),
      fragmentShader: common + fragment.trim(),
    }),
  )
  const arcs = new THREE.Mesh(
    ribbons(),
    new THREE.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      vertexShader: vertexCommon + arcsVertex,
      fragmentShader: common + arcsFragment,
    }),
  )
  arcs.frustumCulled = false
  const background = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, center, size, density, ...sky },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 coord; void main(){coord=position.xy;gl_Position=vec4(coord,0.,1.);}',
      fragmentShader: common + skyFragment,
    }),
  )
  background.frustumCulled = false
  background.renderOrder = -1
  scene.add(background, sphere, arcs)
  return {
    draw(
      style: string,
      renderer: THREE.WebGLRenderer,
      view: { yaw: number; pitch: number; zoom: number },
      options: Options,
      dt: number,
      hidden: boolean,
    ) {
      const canvas = renderer.domElement
      const h = canvas.clientHeight
      camera.aspect = canvas.clientWidth / h
      // Reserve room for the player, then recenter and enlarge in immersive mode.
      const controls = h <= 530 ? 120 : canvas.clientWidth <= 760 ? 230 : 210
      const target = hidden ? 0 : Math.min(0.31, (controls - 32) / h)
      center.value = previousStyle
        ? THREE.MathUtils.damp(center.value, target, 8, dt)
        : target
      const available = hidden
        ? 1
        : Math.min(1 - target, 1 + target - (2 * controls) / h)
      const frame =
        options.size *
        Math.max(
          0.13,
          Math.min(hidden ? 0.68 : 0.55, available * 0.7, camera.aspect * 0.68),
        )
      framing = previousStyle
        ? THREE.MathUtils.damp(framing, frame, 8, dt)
        : frame
      size.value = framing * view.zoom
      const distance = 4.4
      camera.position.setFromSphericalCoords(
        distance,
        Math.PI / 2 - view.pitch,
        view.yaw,
      )
      camera.lookAt(0, 0, 0)
      camera.zoom =
        size.value * Math.tan(Math.PI / 8) * Math.sqrt(distance ** 2 - 1)
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[9] = -center.value
      sphere.rotation.set(0.28, 0, -0.26)
      sphere.geometry = style === 'Wireframe' ? wireGeometry : surfaceGeometry
      arcs.visible = style === 'Energy'
      arcs.quaternion.copy(sphere.quaternion)
      density.value = options.density
      const changedSky = sky.atmosphere.value !== options.atmosphere
      sky.atmosphere.value = options.atmosphere
      sky.brightness.value = options.skyBrightness
      sky.skyTime.value += dt * options.speed * options.skySpeed
      // Leave individual hits to the sphere. The sky follows longer swells.
      const targetSwell = shared.drive.value * options.skyResponse
      sky.swell.value = THREE.MathUtils.damp(
        sky.swell.value,
        targetSwell,
        targetSwell > sky.swell.value ? 2 : 0.85,
        dt,
      )
      lighting.draw(
        renderer,
        scene,
        camera,
        options.glow,
        options.trails,
        dt,
        previousStyle !== style || changedSky,
      )
      previousStyle = style
    },
    dispose() {
      lighting.dispose()
      sky.noiseMap.value.dispose()
      surfaceGeometry.dispose()
      wireGeometry.dispose()
      sphere.material.dispose()
      for (const obj of [arcs, background]) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
    },
  }
}
