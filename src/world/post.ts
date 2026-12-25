import * as THREE from 'three'

const VERTEX = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })

/** A soft glow around bright things, a little more colour, and darker corners. Drawn after the world; letters and cards are not touched by it.
 *  Without it the world is drawn straight to the screen. */
export class Post {
  /** false on a device that cannot do this */ readonly able: boolean
  on = true; glow = 0.2; /** black bars above and below while a scene is played, 0 to 1 */ dark = 0.2
  private full: THREE.WebGLRenderTarget | null = null
  private small: THREE.WebGLRenderTarget[] = []
  private quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)))
  private stage = new THREE.Scene()
  private eye = new THREE.Camera()
  private bright = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float cut;
    void main(){ vec3 c=vec3(0.); for(int y=0;y<2;y++) for(int x=0;x<2;x++) c+=min(texture2D(t,vUv+(vec2(x,y)*2.-1.)*px).rgb,vec3(3.)); c*=.25;
      float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(cut,cut+.35,l),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0.8 } })
  private blur = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
    void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+px*1.385).rgb+texture2D(t,vUv-px*1.385).rgb)*.3162; c+=(texture2D(t,vUv+px*3.231).rgb+texture2D(t,vUv-px*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } })
  private last = pass(`varying vec2 vUv; uniform sampler2D t, a, b; uniform float glow, dark, seed;
    void main(){ vec3 c=texture2D(t,vUv).rgb; vec3 g=texture2D(a,vUv).rgb*.55+texture2D(b,vUv).rgb*.75; c=1.-(1.-min(c,1.))*(1.-min(g*glow,1.));
      float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,1.07),0.); c=mix(c,c*c*(3.-2.*c),.12);
      vec2 q=vUv-.5; c*=1.-dark*smoothstep(.32,.95,dot(q,q)*2.2);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+seed)*43758.5453)-.5)/255.; }`, { t: { value: null }, a: { value: null }, b: { value: null }, glow: { value: 0 }, dark: { value: 0 }, seed: { value: 0 } })
  constructor(private r: THREE.WebGLRenderer) {
    this.able = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); this.quad.frustumCulled = false; this.stage.add(this.quad)
  }
  private size = new THREE.Vector2()
  private ready() {
    const { x, y } = this.r.getDrawingBufferSize(this.size); if (this.full?.width === x && this.full.height === y) return
    this.free(); const o = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
    this.full = new THREE.WebGLRenderTarget(x, y, { ...o, samples: 4 })
    // The colours are finished while the world is drawn, exactly as on the screen, so signs and lights keep their colour.
    ;(this.full as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; this.full.texture.colorSpace = THREE.LinearSRGBColorSpace
    this.small = [4, 4, 12, 12].map(n => new THREE.WebGLRenderTarget(Math.max(1, Math.round(x / n)), Math.max(1, Math.round(y / n)), { ...o, depthBuffer: false }))
  }
  free() { this.full?.dispose(); this.full = null; for (const s of this.small) s.dispose(); this.small = [] }
  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.stage, this.eye) }
  /** Makes the materials ready for whatever is drawn next, so that nothing stops while she walks. What is far away or hidden is included. */
  prepare(scene: THREE.Scene, camera: THREE.Camera): Promise<unknown> {
    const { r } = this, was = r.getRenderTarget(); if (this.on && this.able) { this.ready(); r.setRenderTarget(this.full) }
    try { return r.compileAsync(scene, camera).catch(() => {}) } finally { r.setRenderTarget(was) }
  }
  render(scene: THREE.Scene, camera: THREE.Camera) {
    const { r } = this
    if (!this.on || !this.able) { if (this.full) this.free(); r.setRenderTarget(null); r.render(scene, camera); return }
    this.ready(); const full = this.full!, [a, b, c, d] = this.small, shadows = r.shadowMap.needsUpdate
    r.setRenderTarget(full); r.shadowMap.needsUpdate = shadows; r.render(scene, camera)
    const soft = (from: THREE.WebGLRenderTarget, mid: THREE.WebGLRenderTarget) => { const u = this.blur.uniforms; u.t.value = from.texture; u.px.value.set(1 / from.width, 0); this.draw(this.blur, mid); u.t.value = mid.texture; u.px.value.set(0, 1 / from.height); this.draw(this.blur, from) }
    this.bright.uniforms.t.value = full.texture; this.bright.uniforms.px.value.set(1 / full.width, 1 / full.height); this.bright.uniforms.cut.value = 0.86 - 0.25 * Math.min(1, this.glow); this.draw(this.bright, a); soft(a, b)
    this.bright.uniforms.t.value = a.texture; this.bright.uniforms.px.value.set(1 / a.width, 1 / a.height); this.bright.uniforms.cut.value = 0; this.draw(this.bright, c); soft(c, d)
    const u = this.last.uniforms; u.t.value = full.texture; u.a.value = a.texture; u.b.value = c.texture; u.glow.value = this.glow; u.dark.value = this.dark; u.seed.value = (u.seed.value + 0.37) % 10; this.draw(this.last, null)
  }
}
