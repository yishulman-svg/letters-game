import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'
import type { SkyParts } from './daylight'
import { AIR, air, FADED, herAt, lamps, pools, SEE_THROUGH } from './colour'

/** Painted surfaces, computed on the graphics card so they stay sharp at every resolution. */
const KIND: Record<string, number> = {
  stone: 1, stone2: 1, stone3: 1, grass: 2, path: 3, wood: 4, red: 5, leaf: 6, cypress: 6, olive: 6,
  hairbrown: 7, hairblack: 7, hairred: 7, hairblond: 7, skin: 8, skin2: 8, water: 11,
}
const CLOTH = 9, PLAIN = 0, BIG_STONE = 10

const GLSL = /* glsl */`
varying vec3 vP; varying vec3 vN;
uniform vec3 uAxis;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0., w=.5; for(int i=0;i<4;i++){ a+=w*n2(p); p=p*2.03+17.1; w*=.5; } return a; }
vec2 cell(vec2 p){ vec2 i=floor(p); float d=9., id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 q=c+vec2(h2(c),h2(c+7.7)); float e=distance(p,q); if(e<d){ d=e; id=h2(c+3.3); } }
  return vec2(d,id); }
float gH;
vec3 painted(vec3 col){
  vec3 A=abs(vN); vec2 uv = A.y>.72 ? vP.xz : (A.x>A.z ? vP.zy : vP.xy);
  if(uAxis.z>0. && A.y<.8) uv=vec2(atan(vP.x-uAxis.x,vP.z-uAxis.y)*1.45,vP.y);
  float px=max(fwidth(uv.x),fwidth(uv.y)); float near=1.-smoothstep(.012,.05,px);
  float wash=fbm(uv*.55+3.1); gH=0.;
#if KIND==1
  float rh=.44, row=floor(uv.y/rh), bw=mix(.62,1.05,h1(row+2.)); float u=uv.x/bw+h1(row)*7.; vec2 id=vec2(floor(u),row);
  vec2 f=vec2(fract(u)*bw,fract(uv.y/rh)*rh); float wob=.012*(n2(uv*9.)-.5);
  float d=min(min(f.x,bw-f.x),min(f.y,rh-f.y))+wob; float joint=smoothstep(.008,.034+px,d);
  float t=h2(id); vec3 warm=mix(vec3(1.05,.93,.84),vec3(.95,1.,.97),h2(id+5.));
  float chisel=fbm(uv*vec2(11.,16.)+t*30.);
  col*=mix(vec3(1.),warm*(.86+.24*t),.85); col*=.9+.2*mix(.5,chisel,near);
  col=mix(col*vec3(.66,.58,.52),col,mix(.9,joint,1.-smoothstep(.05,.16,px)));
  gH=(joint*.03+chisel*.016)*near;
#elif KIND==10
  float c=fbm(uv*vec2(6.,9.)); col*=.84+.32*c; col*=mix(vec3(1.05,.95,.86),vec3(.96,1.,.98),wash); gH=c*.03*near;
#elif KIND==2
  float s=fbm(uv*vec2(5.,13.)+wash*4.), big=fbm(uv*.16);
  col=mix(col*vec3(.72,.86,.72),col*vec3(1.16,1.1,.78),smoothstep(.25,.72,big*.75+wash*.35)); col*=.86+.28*s;
  vec2 k=cell(uv*1.5); float dotR=smoothstep(.085,.06,k.x)*step(.82,k.y)*near; col=mix(col,mix(vec3(1.),vec3(1.,.72,.3),step(.92,k.y)),dotR);
#elif KIND==3
  vec2 k=cell(uv*2.6+.25*vec2(n2(uv*5.),n2(uv*5.+9.))); float e=smoothstep(.62,.38,k.x); col*=mix(vec3(.8,.73,.66),vec3(.93+.14*k.y),mix(.75,e,near)); col*=.9+.2*wash; gH=e*.025*near;
#elif KIND==4
  float g=fbm(vec2(uv.x*2.2,uv.y*22.)); col*=.72+.5*mix(.5,g,near); gH=g*.01*near;
#elif KIND==5
  float rr=.3, r0=floor(uv.y/rr); vec2 f=vec2(fract(uv.x/.34+.5*mod(r0,2.)),fract(uv.y/rr)); float sc=length(vec2(f.x-.5,f.y*.62));
  float e=smoothstep(.5,.38,sc); col*=mix(vec3(.62,.52,.55),vec3(.94+.16*h2(vec2(floor(uv.x/.34+.5*mod(r0,2.)),r0))),mix(.8,e,near)); col*=vec3(1.,.9,.82)*(.92+.16*wash); gH=e*.03*near;
#elif KIND==6
  vec2 k=cell(uv*6.5); col*=.68+.5*k.y*near+.25*(1.-near); col=mix(col,col*vec3(1.35,1.25,.7),smoothstep(-.2,1.,vN.y)*.55); gH=(1.-k.x)*.05*near;
#elif KIND==7
  float st=n2(vec2(atan(vP.x,vP.z)*26.,vP.y*2.)); col*=.74+.5*st; gH=st*.008;
#elif KIND==11
  { vec2 q=uv*1.5; float T=uAir.x; vec2 w=vec2(n2(q+vec2(T*.35,T*.2)),n2(q*1.3-vec2(T*.25,T*.3)+7.)); float e=abs(n2(q*2.2+w*1.6+T*.3)-.5), line=1.-smoothstep(.02,.16,e), glint=smoothstep(.79,.86,n2(q*7.+w*5.+T*.9))*near;
    if(A.y<.6){ float fall=fbm(vec2(uv.x*9.,uv.y*2.6+T*4.2)); line=smoothstep(.5,.8,fall); glint*=.4; }
    col=mix(col*vec3(.52,.82,.95),col*vec3(1.12,1.14,1.1),.35+.5*wash); col=mix(col,vec3(.93,1.,1.),line*.5+glint*.75); gH=(w.x+line*.3)*.05*near; }
#elif KIND==8
  col*=.97+.06*wash;
#elif KIND==9
  float a=sin(uv.x*170.)*sin(uv.y*170.); float fine=1.-smoothstep(.003,.012,px); col*=.94+.05*a*fine+.12*(wash-.5);
  float fold=ANIMATED==1 && vP.y<.74 ? sin(atan(vP.x,vP.z)*14.)*.5+.5 : .5; col*=.88+.22*fold;
  #ifdef FLOWERS
  if(vP.y<.7){ vec2 q=vec2(atan(vP.x,vP.z)*2.55,vP.y*6.4); vec2 g=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5; float an=atan(g.y,g.x);
    float petal=smoothstep(.03,.0,length(g)-.17-.07*cos(an*5.)); col=mix(col,vec3(1.,.93,.97),petal*.92); col=mix(col,vec3(1.,.72,.2),smoothstep(.075,.06,length(g))); }
  #endif
#else
  col*=.92+.16*fbm(uv*3.);
#endif
  return col;
}`

export interface PaintOptions { cloth?: boolean; flowers?: string; bigStone?: boolean; /** red parts are roof tiles */ roof?: boolean; axis?: [number, number]; animated?: boolean; /** never lost its colour */ always?: boolean; /** all of it lets her be seen through it */ melts?: boolean; /** somebody who walks about and may come between the eye and her */ through?: boolean }

export function paint(root: THREE.Object3D, o: PaintOptions = {}): void {
  const cache = new Map<string, THREE.MeshStandardMaterial>()
  root.traverse(obj => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const base = mesh.material as THREE.MeshStandardMaterial
    mesh.material = cache.get(base.name) ?? make(base)
    cache.set(base.name, mesh.material as THREE.MeshStandardMaterial)
    mesh.castShadow = mesh.receiveShadow = true
  })
  function make(base: THREE.MeshStandardMaterial) {
    let kind = KIND[base.name] ?? (o.cloth && !['white', 'black', 'blush', 'gold', 'dark'].includes(base.name) ? CLOTH : PLAIN)
    if (base.name === 'red' && !o.roof) kind = o.cloth ? PLAIN : CLOTH
    if (!o.animated && kind === CLOTH && base.name !== 'red') kind = PLAIN
    if (o.cloth && base.name === 'hairred') kind = KIND.hairred
    if (o.bigStone && kind === 1) kind = BIG_STONE
    const flowers = o.flowers === base.name
    const m = new THREE.MeshStandardMaterial({ name: base.name, color: base.color, roughness: kind === 8 ? 0.6 : kind === 11 ? 0.16 : 0.88 })
    /** from which height it shines in the evening: windows and lamps */ const shines = o.animated ? undefined : ({ navy: 0, blue: 1.45, yellow: 2.1 } as Record<string, number>)[base.name]
    if (base.name === 'gold' || base.name === 'metal') { m.metalness = 0.35; m.roughness = 0.38 }
    const melts = !o.animated && (!!o.melts || (!o.always && (!!o.roof || [PLAIN, 4, 6].includes(kind))))
    const fades = !o.animated && !o.always
    m.userData.melts = melts
    m.onBeforeCompile = s => {
      s.uniforms.uPools = pools; s.uniforms.uHer = herAt; s.uniforms.uAir = air; s.uniforms.uLamps = lamps
      s.uniforms.uAxis = { value: new THREE.Vector3(...(o.axis ?? [0, 0]), o.axis ? 1 : 0) }
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN;')
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.animated ? 'vP=position; vN=normal;' : 'vP=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal);'}`)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n#define KIND ${kind}\n#define ANIMATED ${o.animated ? 1 : 0}\n${flowers ? '#define FLOWERS' : ''}\nvarying vec3 vW;\n${AIR}\n${GLSL}\n${fades ? FADED : ''}\n${melts || o.through ? SEE_THROUGH : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${o.through ? 'seeThrough(vW);' : melts ? 'seeThrough(vP);' : ''}
          diffuseColor.rgb = painted(diffuseColor.rgb);
          ${o.animated ? '' : 'diffuseColor.rgb *= mix(vec3(.74,.72,.82), vec3(1.), smoothstep(-.05, 1.1, vP.y + step(.8, vN.y)*2.));'}
          ${fades ? 'diffuseColor.rgb = faded(diffuseColor.rgb, vP);' : ''}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
            vec3 g=sign(det)*(clamp(dFdx(gH),-.02,.02)*r1+clamp(dFdy(gH),-.02,.02)*r2); normal=normalize(abs(det)*normal-g*1.4); }`)
        .replace('#include <opaque_fragment>', `
          { float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); outgoingLight+=rim*diffuseColor.rgb*mix(vec3(1.,.86,.7),vec3(.6,.7,1.),uAir.y)*.38; }
          outgoingLight=airy(outgoingLight,diffuseColor.rgb,vW);
          ${shines === undefined ? '' : `{ float up=smoothstep(${shines.toFixed(2)},${(shines + 0.1).toFixed(2)},vW.y)*uAir.y*uAir.y; ${fades ? 'vec3 q=faded(vec3(1.,0.,0.),vP); up*=smoothstep(.2,.7,q.r-q.g);' : ''} outgoingLight=mix(outgoingLight,vec3(1.5,.98,.42),up); }`}
          #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => `paint${kind}${flowers}${!!o.animated}${fades}${melts}${!!o.through}${shines}`
    return m
  }
}

/** Painted sky with slow clouds, and hazy Judean hills behind the city. */
export function makeSky(): { object: THREE.Group; dome: THREE.Object3D; time: { value: number }; parts: SkyParts } {
  const time = { value: 0 }, uniforms = { uT: time, uAt: { value: 0 }, uLow: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() } }, hills: SkyParts['hills'] = []
  const g = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform float uT, uAt; uniform vec3 uLow, uMid, uHigh, uLit, uShade;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=0.,w=.5; for(int i=0;i<5;i++){ a+=w*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; w*=.5; } return a; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
        vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uHigh,smoothstep(.12,.85,y));
        float night=smoothstep(2.2,3.,uAt), dusk=smoothstep(.8,1.9,uAt)*(1.-smoothstep(2.3,2.9,uAt));
        if(dusk>0.){ vec3 s=normalize(vec3(-.36,.088,-.93)); float a=max(dot(d,s),0.); c+=dusk*(vec3(1.,.5,.2)*pow(a,14.)*.4+vec3(1.,.72,.4)*pow(a,90.)*.5); c=mix(c,vec3(1.9,1.5,.9),dusk*smoothstep(.9978,.9984,a)); }
        if(night>0.){ vec2 g=vec2(atan(d.z,d.x)*34.,asin(clamp(d.y,-1.,1.))*42.), i=floor(g), o=fract(g)-.5; float r=h(i+3.1); vec2 at=(vec2(h(i+9.),h(i+17.))-.5)*.6; float tw=.62+.38*sin(uT*(1.+r*2.)+r*40.);
          c+=night*step(.72,r)*smoothstep(.13+.08*h(i+5.),.0,length(o-at))*tw*vec3(1.25,1.2,1.)*smoothstep(.02,.16,d.y);
          vec3 m=normalize(vec3(.27,.112,-.95)); float a=dot(d,m); vec3 u=normalize(cross(m,vec3(0.,1.,0.))); float cut=dot(d,normalize(m+u*.022));
          c+=night*vec3(.5,.55,.95)*pow(max(a,0.),60.)*.45; c=mix(c,vec3(1.5,1.42,1.15),night*smoothstep(.99915,.9994,a)*(1.-smoothstep(.99915,.9994,cut))); }
        vec2 q=d.xz/(d.y+.22)*1.5+vec2(uT*.006,0.); float f=fb(q+fb(q*1.7)*.55);
        float m=smoothstep(.5,.72,f)*smoothstep(.03,.2,d.y); float lit=smoothstep(.45,.85,fb(q+vec2(.12,-.1))+.18);
        c=mix(c,mix(uShade,uLit,lit),m*(.92-.45*night)); c*=.985+.03*n(d.xy*90.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder = -1
  g.add(dome)
  const tones = ['#b9c9a4', '#c3c6c4', '#cfcadb']
  // The hills stand around the whole long park, not only around the square.
  tones.forEach((t, ring) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + ring * 0.33, r = 58 + ring * 17
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.MeshBasicMaterial({ color: t, fog: false, toneMapped: false }))
      hill.position.set(Math.cos(a) * r, -3, Math.sin(a) * r + (Math.sin(a) > 0.1 ? 62 : Math.abs(Math.sin(a)) <= 0.1 ? 31 : 0))
      hill.scale.set(24 + 5 * Math.sin(i * 2.3), 6 + ring * 3.4 + 2 * Math.sin(i * 1.7 + ring), 12)
      hills.push(hill); hill.lookAt(0, -3, Math.sin(a) > 0.1 ? 62 : Math.abs(Math.sin(a)) <= 0.1 ? 31 : 0)
      g.add(hill)
    }
  })
  return { object: g, dome, time, parts: { uniforms, hills } }
}

/** Real leaves over the simple foliage shapes of a finished model. */
export function growLeaves(root: THREE.Object3D, perUnitArea: number, time: { value: number }, most = 16000): THREE.InstancedMesh[] {
  const leaf = new THREE.BufferGeometry()
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.05, 0.075, 0.02, 0, 0.2, 0, -0.05, 0.075, 0.02], 3))
  leaf.setIndex([0, 1, 2, 0, 2, 3]); leaf.computeVertexNormals()
  const out: THREE.InstancedMesh[] = []
  const foliage: THREE.Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && ['olive', 'cypress', 'leaf'].includes((m.material as THREE.Material).name)) foliage.push(m) })
  for (const src of foliage) {
    const base = src.material as THREE.MeshStandardMaterial
    const geo = src.geometry.clone().applyMatrix4(src.matrixWorld)
    const pos = (geo.index ? geo.toNonIndexed() : geo).getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
    let area = 0
    for (let i = 0; i < pos.count; i += 3) area += b.fromBufferAttribute(pos, i + 1).sub(a.fromBufferAttribute(pos, i)).cross(c.fromBufferAttribute(pos, i + 2).sub(a)).length() / 2
    const count = Math.min(most, Math.round(area * perUnitArea))
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 })
    mat.onBeforeCompile = s => {
      s.uniforms.uT = time; s.uniforms.uPools = pools; s.uniforms.uHer = herAt; s.uniforms.uAir = air; s.uniforms.uLamps = lamps
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec3 aN; varying vec3 vLeafN; varying vec3 vAt;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vLeafN=normalize((viewMatrix*vec4(aN,0.)).xyz); vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vAt=at; transformed.x+=position.y*.3*sin(uT*1.8+at.x*2.+at.y*3.);`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLeafN; varying vec3 vAt;\n${AIR}\n${FADED}\n${SEE_THROUGH}`)
        .replace('#include <opaque_fragment>', 'outgoingLight=airy(outgoingLight,diffuseColor.rgb,vAt);\n#include <opaque_fragment>')
        .replace('#include <color_fragment>', '#include <color_fragment>\nseeThrough(vAt);diffuseColor.rgb=faded(diffuseColor.rgb,vAt);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vLeafN);')
    }
    const mesh = new THREE.InstancedMesh(leaf.clone(), mat, count)
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build()
    const p = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Object3D(), col = new THREE.Color(), normals = new Float32Array(count * 3)
    const slim = base.name === 'cypress'
    for (let i = 0; i < count; i++) {
      sampler.sample(p, n)
      m.position.copy(p).addScaledVector(n, -0.03)
      const dir = n.clone().add(new THREE.Vector3(Math.random() - 0.5, slim ? 1.6 : Math.random() - 0.3, Math.random() - 0.5)).normalize()
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); m.rotateY(Math.random() * 6.283)
      m.scale.setScalar((slim ? 0.75 : 1) * (0.7 + Math.random() * 0.8)); m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix); n.toArray(normals, i * 3)
      col.copy(base.color).offsetHSL((Math.random() - 0.5) * 0.05, 0.08, (Math.random() - 0.4) * 0.12 + n.y * 0.05)
      mesh.setColorAt(i, col)
    }
    mesh.geometry.setAttribute('aN', new THREE.InstancedBufferAttribute(normals, 3))
    mesh.receiveShadow = true; mesh.computeBoundingSphere()
    out.push(mesh)
  }
  return out
}

/** Swaying grass blades over one strip of open ground. `free` says whether a point is meadow. `across`: from west to east; without it, the round shape of the village. */
export function makeGrass(count: number, free: (x: number, z: number) => boolean, time: { value: number }, [z0, z1]: [number, number], across?: [number, number]): THREE.InstancedMesh {
  const blade = new THREE.BufferGeometry()
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.035, 0, 0, 0.035, 0, 0, 0.022, 0.16, 0.01, -0.022, 0.16, 0.01, 0, 0.34, 0.05], 3))
  blade.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3))
  const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 })
  mat.onBeforeCompile = s => {
    s.uniforms.uT = time; s.uniforms.uPools = pools; s.uniforms.uAir = air; s.uniforms.uLamps = lamps
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vTip; varying vec3 vAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTip=position.y/.34; vec2 w=(instanceMatrix*vec4(0.,0.,0.,1.)).xz; vAt=vec3(w.x,0.,w.y); transformed.x+=vTip*vTip*.09*sin(uT*1.6+w.x*.7+w.y*.5);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vTip; varying vec3 vAt;\n${AIR}\n${FADED}`)
      .replace('#include <opaque_fragment>', 'outgoingLight=airy(outgoingLight,diffuseColor.rgb,vAt);\n#include <opaque_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=faded(diffuseColor.rgb*mix(.62,1.22,vTip),vAt);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
  }
  const mesh = new THREE.InstancedMesh(blade, mat, count)
  const m = new THREE.Object3D(), c = new THREE.Color()
  let n = 0
  for (let tries = 0; n < count && tries < count * 6; tries++) {
    const x = across ? across[0] + Math.random() * (across[1] - across[0]) : (Math.random() - 0.5) * 51, z = z0 + Math.random() * (z1 - z0)
    if ((!across && ((z < 0 && Math.hypot(x, z + 1) > 25) || (z > 66 && Math.hypot(x, z - 66) > 25))) || !free(x, z)) continue
    m.position.set(x, 0, z); m.rotation.set(0, Math.random() * 6.283, 0); m.scale.setScalar(0.55 + Math.random() * 0.8); m.updateMatrix()
    mesh.setMatrixAt(n, m.matrix)
    mesh.setColorAt(n++, c.setHSL(0.25 + Math.random() * 0.06, 0.45 + Math.random() * 0.15, 0.42 + Math.random() * 0.12))
  }
  mesh.count = n
  mesh.receiveShadow = true
  return mesh
}
