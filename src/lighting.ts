import * as THREE from 'three'

// Extract bright details at reduced resolution. Two history textures let us
// sample the previous frame without ever reading the active render target.
export function makeLighting() {
  const full = new THREE.WebGLRenderTarget(1, 1)
  const small = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const horizontal = small()
  let history = small(),
    next = small(),
    valid = false
  const uniforms = {
    source: { value: full.texture },
    last: { value: history.texture },
    pixel: { value: new THREE.Vector2() },
    gain: { value: 0 },
    persistence: { value: 0 },
  }
  const plane = new THREE.PlaneGeometry(2, 2)
  const camera = new THREE.Camera()
  const pass = (body: string) =>
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;
    uniform sampler2D source,last;
    uniform float persistence,gain;
    uniform vec2 pixel;
    vec3 blur(sampler2D img,vec2 d){
      vec3 c=texture2D(img,v).rgb*.227;
      c+=(texture2D(img,v-d*1.385).rgb+texture2D(img,v+d*1.385).rgb)*.316;
      return c+(texture2D(img,v-d*3.23).rgb+texture2D(img,v+d*3.23).rgb)*.0705;
    }
    void main(){${body}}`,
    })
  const extract = pass(`
    vec3 c=blur(source,vec2(pixel.x,0.));
    float light=max(c.r,max(c.g,c.b));
    gl_FragColor=vec4(c*smoothstep(.28,.86,light),1.);
  `)
  const accumulate = pass(`
    vec3 c=blur(source,vec2(0.,pixel.y));
    // Subtract one quantization step so an 8-bit trail cannot linger forever.
    vec3 tail=max(vec3(0.),texture2D(last,v).rgb*persistence-1./255.);
    gl_FragColor=vec4(max(c,tail),1.);
  `)
  const mix = pass(`
    vec3 c=texture2D(source,v).rgb;
    vec3 nearGlow=texture2D(last,v).rgb;
    vec3 farGlow=blur(last,pixel*vec2(1.8,1.8))+blur(last,pixel*vec2(1.8,-1.8));
    vec3 glow=gain*(nearGlow*.58+farGlow*.29);
    gl_FragColor=vec4(c+(1.-c)*(1.-exp(-glow)),1.);
  `)
  const quad = new THREE.Mesh(plane, extract)
  quad.frustumCulled = false
  return {
    draw(
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      view: THREE.Camera,
      glow: number,
      trails: number,
      dt: number,
      reset: boolean,
    ) {
      if (glow === 0 && trails === 0) {
        valid = false
        renderer.render(scene, view)
        return
      }
      const { width, height } = renderer.domElement
      if (full.width !== width || full.height !== height) {
        full.setSize(width, height)
        for (const rt of [horizontal, history, next])
          rt.setSize(Math.ceil(width / 3), Math.ceil(height / 3))
        uniforms.pixel.value.set(1 / horizontal.width, 1 / horizontal.height)
        valid = false
      }
      uniforms.persistence.value =
        valid && !reset && trails > 0 ? Math.exp(-dt / (0.44 * trails)) : 0
      uniforms.gain.value = glow + 0.28 * trails
      renderer.setRenderTarget(full)
      renderer.render(scene, view)
      function paint(
        material: THREE.ShaderMaterial,
        target: THREE.WebGLRenderTarget | null,
        source: THREE.Texture,
        last: THREE.Texture,
      ) {
        quad.material = material
        uniforms.source.value = source
        uniforms.last.value = last
        renderer.setRenderTarget(target)
        renderer.render(quad, camera)
      }
      paint(extract, horizontal, full.texture, history.texture)
      paint(accumulate, next, horizontal.texture, history.texture)
      paint(mix, null, full.texture, next.texture)
      ;[history, next] = [next, history]
      valid = true
    },
    dispose() {
      for (const r of [
        plane,
        extract,
        accumulate,
        mix,
        full,
        horizontal,
        history,
        next,
      ])
        r.dispose()
    },
  }
}
