import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { AIR, air, lamps, pools } from './colour'

/** Small living things. Nearly all of their movement happens on the graphics card, so many cost hardly more than one. */
type Time = { value: number }
/** GLSL: how much paint has arrived at a point of the ground, 0 to 1. */
const PAINTED = `uniform vec3 uPools[${pools.value.length}]; float arrived(vec2 p, float soft){ float k=0.; for(int i=0;i<${pools.value.length};i++) if(uPools[i].z>0.) k=max(k,(uPools[i].z-distance(p,uPools[i].xy))/soft); return clamp(k,0.,1.); }`
const tinted = (g: THREE.BufferGeometry, hex: string) => { const c = new THREE.Color(hex), n = g.getAttribute('position').count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g }
const shape = (pts: number[], index: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(index); return g }

/** Wild flowers that open where the colour arrives. */
export function makeFlowers(count: number, free: (x: number, z: number) => boolean, time: Time, [x0, x1, z0, z1]: [number, number, number, number]): THREE.InstancedMesh {
  const parts: THREE.BufferGeometry[] = [tinted(shape([-0.012, 0, 0, 0.012, 0, 0, 0.008, 0.3, 0, -0.008, 0.3, 0], [0, 1, 2, 0, 2, 3]), '#4f9a45')]
  for (let i = 0; i < 5; i++) { const g = shape([0, 0.3, 0, 0.055, 0.335, 0.06, 0, 0.35, 0.135, -0.055, 0.335, 0.06], [0, 1, 2, 0, 2, 3]).rotateY(i * Math.PI * 0.4); parts.push(tinted(g, '#ffffff')) }
  parts.push(tinted(new THREE.ConeGeometry(0.036, 0.034, 5).translate(0, 0.33, 0).toNonIndexed(), '#ffc93c'))
  const flat = parts.map(p => { const g = p.index ? p.toNonIndexed() : p; g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g }), geo = mergeGeometries(flat)
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: geo.getAttribute('position').count }, () => [0, 1, 0]).flat(), 3))
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, vertexColors: true })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: time, uPools: pools, uAir: air, uLamps: lamps })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; varying vec3 vAt; ${PAINTED}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vAt=at+vec3(0.,.3,0.); float k=arrived(at.xz,1.6); k=k*k*(3.-2.*k); transformed*=k*(1.+.35*sin(k*3.1416)); transformed.x+=position.y*.22*sin(uT*1.6+at.x*.7+at.z*.5); }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${AIR}`)
      .replace('#include <opaque_fragment>', 'outgoingLight=airy(outgoingLight,diffuseColor.rgb,vAt);\n#include <opaque_fragment>')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
  }
  const mesh = new THREE.InstancedMesh(geo, m, count), o = new THREE.Object3D(), c = new THREE.Color(), tints = ['#ff5fa2', '#ffffff', '#ffc93c', '#9b6bff', '#ff8a5c', '#7db4ff']
  let n = 0
  // They grow in small groups of one colour, as in a real meadow.
  for (let tries = 0; n < count && tries < count * 4; tries++) {
    const cx = x0 + Math.random() * (x1 - x0), cz = z0 + Math.random() * (z1 - z0), tint = tints[Math.floor(Math.random() * tints.length)]
    for (let i = 0; i < 7 && n < count; i++) {
      const a = Math.random() * 6.283, r = Math.random() * 1.1, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (z < z0 || z > z1 || !free(x, z)) continue
      o.position.set(x, 0, z); o.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * 6.283, (Math.random() - 0.5) * 0.3); o.scale.setScalar(0.8 + Math.random() * 0.75); o.updateMatrix()
      mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, c.set(tint).offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.06)); n++
    }
  }
  mesh.count = n; mesh.computeBoundingSphere(); mesh.name = 'flowers'; return mesh
}

const LIT = `uniform vec4 uAir; vec3 lit(vec3 c){ return c*mix(vec3(1.),vec3(.42,.46,.8),uAir.y); }`
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
/** Birds high up, or butterflies near her: two wings and a body that flap by themselves. */
function flyers(count: number, time: Time, move: string, uniforms: Record<string, THREE.IUniform>, tints: string[]): THREE.InstancedMesh {
  const wing = (s: number) => [0, 0, 0.24, 0, 0, -0.2, s, 0, -0.1, s * 0.7, 0, 0.24], geo = shape([...wing(1), ...wing(-1), -0.07, 0.01, 0, 0.07, 0.01, 0, 0, 0.01, 0.42, 0, 0.01, -0.42], [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 8, 9, 10, 8, 11, 9])
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uT: time, uAir: air, uPools: pools, ...uniforms },
    vertexShader: `uniform float uT; uniform vec3 uAt; uniform vec4 uAir; ${PAINTED} attribute vec4 seed; varying vec3 vC; varying float vS;
      ${move}
      void main(){ vec3 p, dir; float size, beat; fly(seed,p,dir,size,beat); dir=normalize(dir); vec3 side=normalize(cross(vec3(0.,1.,0.),dir)), up=cross(dir,side);
        float a=sin(beat)*.95+.15; vec3 q=position; float w=abs(q.x); q.y+=w*sin(a); q.x*=mix(1.,cos(a),.75);
        vC=instanceColor; vS=.78+.22*sin(a+w*2.); gl_Position=projectionMatrix*viewMatrix*vec4(p+(side*q.x+up*q.y+dir*q.z)*size,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vS; ${LIT} void main(){ gl_FragColor=vec4(lit(vC*vS),1.);\n${END}\n}`,
  })
  const m = new THREE.InstancedMesh(geo, mat, count), c = new THREE.Color(), seeds = new Float32Array(count * 4).map(() => Math.random())
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); for (let i = 0; i < count; i++) m.setColorAt(i, c.set(tints[i % tints.length])); m.frustumCulled = false; return m
}
/** Points that shine: petals on the wind, fireflies, and the sparkles of a returning colour. */
const points = (count: number, uniforms: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, add: boolean) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4))
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); o.frustumCulled = false; o.renderOrder = 3; return o
}
const WRAP = `vec3 near(vec3 q, vec3 size){ return mod(q-uAt+size*.5,size)-size*.5+uAt; }`

export interface Life { object: THREE.Group; /** `at`: where she is. `amount`: 0 nothing, 1 everything */ step(at: THREE.Vector3, amount: number, calm: boolean): void; /** sparkles rise from here */ burst(x: number, y: number, z: number, tint: string, wide?: number): void; kites(show: boolean): void; /** the kite of סוּפוֹנִית, in the colour she likes */ kiteColour(c?: string): void; /** lanterns that rise into the evening sky, 0 to 1 */ rise: { value: number }; /** a strong wind, 0 to 1 */ gust: { value: number } }
export function makeLife(time: Time, tall: () => number): Life {
  const g = new THREE.Group(), uAt = { value: new THREE.Vector3() }, uPx = { value: 700 }, uGust = { value: 0 }, uRise = { value: 0 }, base = { uT: time, uAir: air, uAt, uPx, uGust, uPools: pools }
  const birds = flyers(11, time, `void fly(vec4 s, out vec3 p, out vec3 d, out float size, out float beat){ float r=17.+s.x*3., a=-uT*.17-s.y*.55, y=11.5+s.z*2.2+sin(uT*.5+s.w*6.)*.5; vec2 c=vec2(sin(uT*.021)*8.,uAt.z*.6-6.+cos(uT*.017)*6.);
    p=vec3(c.x+cos(a)*r*1.25,y,c.y+sin(a)*r); d=vec3(sin(a)*1.25,.06*cos(uT*.5+s.w*6.),-cos(a)); size=.52*(1.-uAir.y); float glide=smoothstep(.1,.6,sin(uT*.6+s.w*9.)); beat=mix(uT*9.+s.x*9.,.35,glide); }`, { uAt }, ['#ffffff', '#fffaf0', '#f1ecf7'])
  const butterflies = flyers(14, time, `${WRAP} void fly(vec4 s, out vec3 p, out vec3 d, out float size, out float beat){ float t=uT*(.32+s.w*.2)+s.x*40.; vec3 q=vec3(s.x*26.+sin(t)*1.6+sin(t*2.3)*.5,0.,s.y*26.+cos(t*.9)*1.6+cos(t*1.9)*.5); p=near(q,vec3(26.,1.,26.)); p.y=.75+s.z*.8+sin(uT*2.1+s.w*20.)*.18;
    d=vec3(cos(t)*1.6+cos(t*2.3)*1.15,.1,-sin(t*.9)*1.44-sin(t*1.9)*.95); size=.13*arrived(p.xz,2.)*(1.-smoothstep(.2,.6,uAir.y))*smoothstep(13.,10.,distance(p.xz,uAt.xz)); beat=uT*17.+s.w*30.; }`, { uAt }, ['#ff8a1f', '#7c4dff', '#ff5fa2', '#3f9df5', '#ffc93c'])
  const petals = points(110, base, `uniform float uT, uPx, uGust; uniform vec3 uAt; uniform vec4 uAir; attribute vec4 seed; varying float vR, vK; varying vec3 vC; ${PAINTED} ${WRAP}
    void main(){ float t=uT*(.5+seed.w*.4)+uGust*0.; vec3 q=vec3(seed.x*30.+t*1.1,seed.y*7.-t*.42,seed.z*30.+t*.5+sin(t*1.3+seed.w*9.)*.8); q.x+=sin(t*1.7+seed.x*20.)*.6; vec3 p=near(q,vec3(30.,7.,30.)); p.y=mod(q.y,7.);
      vC=mix(vec3(1.,.72,.84),mix(vec3(1.,.95,.86),vec3(1.,.8,.42),step(.8,seed.z)),step(.5,seed.x)); vR=t*2.+seed.w*30.; vK=arrived(p.xz,3.)*smoothstep(0.,.5,p.y)*smoothstep(7.,5.5,p.y)*(1.-uAir.y*.85);
      vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(26.,(.12+.06*seed.w)*uPx/-v.z); vK*=smoothstep(1.5,4.,-v.z); }`,
  `varying float vR, vK; varying vec3 vC; ${LIT} void main(){ vec2 q=gl_PointCoord-.5; float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q; q.y*=1.5+.9*sin(vR*1.3); float a=smoothstep(.42,.34,length(q)+.18*q.x); if(a*vK<.02) discard; gl_FragColor=vec4(lit(vC),a*vK); 
#include <colorspace_fragment>
}`, false)
  const flies = points(80, base, `uniform float uT, uPx; uniform vec3 uAt; uniform vec4 uAir; attribute vec4 seed; varying float vK; ${PAINTED} ${WRAP}
    void main(){ float t=uT*(.18+seed.w*.16); vec3 q=vec3(seed.x*28.+sin(t*2.+seed.y*30.)*1.4,0.,seed.z*28.+cos(t*1.7+seed.x*30.)*1.4); vec3 p=near(q,vec3(28.,1.,28.)); p.y=.35+seed.y*2.2+sin(t*3.+seed.w*20.)*.3;
      vK=arrived(p.xz,2.)*uAir.y*pow(.5+.5*sin(uT*(1.1+seed.w)+seed.x*50.),2.)*smoothstep(14.,11.,distance(p.xz,uAt.xz)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(60.,.42*uPx/-v.z); }`,
  `varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.2)*.55+smoothstep(.2,.08,d); gl_FragColor=vec4(vec3(1.,.86,.36)*a*vK*1.3,1.); 
#include <colorspace_fragment>
}`, true)
  const uFrom = { value: new THREE.Vector3(0, -50, 0) }, uStart = { value: -99 }, uTint = { value: new THREE.Color('#ffc93c') }, uWide = { value: 1 }
  const sparks = points(190, { ...base, uFrom, uStart, uTint, uWide }, `uniform float uT, uPx, uStart, uWide; uniform vec3 uFrom, uTint; attribute vec4 seed; varying float vK; varying vec3 vC;
    void main(){ float k=(uT-uStart)/(2.2+seed.w*1.5), a=seed.x*6.2832, e=1.-pow(1.-clamp(k,0.,1.),3.), r=(.4+seed.y*3.6)*uWide; vec3 p=uFrom+vec3(cos(a+e*1.4)*r*e,(.4+seed.z*4.2)*e*uWide-1.3*k*k,sin(a+e*1.4)*r*e);
      vC=seed.w<.4?uTint:seed.w<.7?vec3(1.,.83,.35):vec3(1.); vK=k<0.||k>1.?0.:(1.-k*k)*(.55+.45*sin(uT*14.+seed.x*60.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; vK*=smoothstep(1.5,5.,-v.z); gl_PointSize=vK<=0.?0.:min(uPx*.045,(.16+.24*seed.y)*uPx/-v.z); }`,
  `varying float vK; varying vec3 vC; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float star=max(0.,1.-(q.x*q.y*16.+max(q.x,q.y))); float a=star*star+pow(max(0.,1.-length(q)),3.)*.8; gl_FragColor=vec4(vC*a*vK*1.4,1.); 
#include <colorspace_fragment>
}`, true)
  // lanterns rising into the sky
  const box = new THREE.CylinderGeometry(0.3, 0.2, 0.62, 10, 1, false), paper = new THREE.ShaderMaterial({ uniforms: { ...base, uRise }, vertexShader: `uniform float uT, uRise; uniform vec3 uAt; attribute vec4 seed; varying float vY, vK; void main(){ float k=fract(seed.w+uT*(.012+.008*seed.y)); vec3 p=vec3((seed.x-.5)*58.+sin(uT*.3+seed.y*20.)*1.2,2.+k*30.,uAt.z-9.-seed.z*34.); vK=step(seed.y,uRise)*smoothstep(0.,.08,k)*smoothstep(1.,.8,k); vY=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(p+position*vK*(1.+seed.z*.5),1.); }`,
    fragmentShader: `varying float vY, vK; void main(){ gl_FragColor=vec4(mix(vec3(1.7,1.15,.5),vec3(1.1,.45,.18),smoothstep(-.3,.34,vY)),1.); 
#include <colorspace_fragment>
}`, toneMapped: false }), sky = new THREE.InstancedMesh(box, paper, 60)
  box.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(240).map(() => Math.random()), 4)); sky.frustumCulled = false
  // kites over the city
  const KITES = ['#ff5fa2', '#ffc93c', '#19b5a5', '#7c4dff', '#ff8a1f', '#3f7df5'], kite = (() => {
    const p = [tinted(shape([0, 0.9, 0, 0.62, 0.2, 0, 0, 0.2, 0.12, -0.62, 0.2, 0, 0, -0.9, 0], [0, 2, 1, 0, 3, 2, 3, 4, 2, 2, 4, 1]).toNonIndexed(), '#ffffff')]
    for (let i = 0; i < 4; i++) p.push(tinted(shape([0, -1.15 - i * 0.42, 0, 0.17, -1.05 - i * 0.42, 0, 0.17, -1.25 - i * 0.42, 0, -0.17, -1.05 - i * 0.42, 0, -0.17, -1.25 - i * 0.42, 0], [0, 1, 2, 0, 4, 3]).toNonIndexed(), i % 2 ? '#ffe08a' : '#ff9fc4'))
    const m = new THREE.InstancedMesh(mergeGeometries(p), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, fog: false }), KITES.length), c = new THREE.Color(); KITES.forEach((k, i) => m.setColorAt(i, c.set(k))); m.frustumCulled = false; m.visible = false; return m
  })(), o = new THREE.Object3D()
  g.add(birds, butterflies, petals, flies, sparks, sky, kite); g.name = 'life'
  return {
    object: g, rise: uRise, gust: uGust,
    burst(x, y, z, tint, wide = 1) { uFrom.value.set(x, y, z); uStart.value = time.value; uTint.value.set(tint); uWide.value = wide },
    kites(show) { kite.visible = show },
    kiteColour(c) { kite.setColorAt(2, new THREE.Color(c ?? KITES[2])); kite.instanceColor!.needsUpdate = true },
    step(at, amount, calm) {
      const t = time.value, dark = air.value.y; uAt.value.copy(at); uPx.value = tall()
      const move = !calm; birds.visible = move && amount > 0.2 && dark < 0.95; butterflies.visible = move && amount > 0.4 && dark < 0.6; petals.visible = move && amount > 0.6; flies.visible = move && amount > 0.4 && dark > 0.05; sparks.visible = move && t - uStart.value < 4; sky.visible = uRise.value > 0.01
      if (kite.visible) { KITES.forEach((_, i) => { const a = t * 0.23 + i * 1.9, x = -24 + i * 9.5 + Math.sin(a) * 2.4, y = 13.5 + (i % 3) * 2.2 + Math.sin(a * 1.7) * 0.9; o.position.set(x, y, at.z - 24 - (i % 2) * 6); o.rotation.set(-0.35, 0.3 * Math.sin(a * 1.3), 0.35 * Math.sin(a * 2.1)); o.scale.setScalar(1.25); o.updateMatrix(); kite.setMatrixAt(i, o.matrix) }); kite.instanceMatrix.needsUpdate = true; (kite.material as THREE.MeshBasicMaterial).color.setScalar(1 - 0.55 * dark) }
    },
  }
}
