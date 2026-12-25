import * as THREE from 'three'
import { CORNER, PLACES, type Place } from './map'

/** Colour returns as a growing pool of paint around each place. One set of values is shared by every surface. */
const FULL = 9, ALL = 70, SPEED = 3.4
type Spot = Pick<Place, 'id' | 'centre'>
const village: Spot[] = PLACES, HOME_POOLS: [number, number, number][] = [[0, 0, 4.2], [...CORNER.centre, 4.4]]
export const pools = { value: [...village.map(p => new THREE.Vector3(p.centre[0], p.centre[1], 0)), ...HOME_POOLS.map(p => new THREE.Vector3(...p))] }
const goal = pools.value.map(p => p.z)
let spots = village

/** The same pools serve whichever land she is in. `always`: spots that never lost their colour. */
export function colourLand(places: Spot[] = village, always: [number, number, number][] = HOME_POOLS): void {
  if (places.length + always.length > pools.value.length) throw new Error('too many coloured places')
  spots = places
  pools.value.forEach((v, i) => { const p = places[i], a = always[i - places.length]; if (p) v.set(p.centre[0], p.centre[1], 0); else if (a) v.set(...a); else v.set(0, 0, 0); goal[i] = v.z })
}
export function returnColour(done: string[], instantly = false): void {
  const all = spots.every(p => done.includes(p.id))
  spots.forEach((p, i) => { goal[i] = done.includes(p.id) ? (all ? ALL : FULL) : 0; if (instantly) pools.value[i].z = goal[i] })
}
/** For the story: 1 = the whole land is painted, 0 = as it really is. While it is set, nothing grows by itself. */
let whole = 0
export function paintAll(k: number): void { whole = k; pools.value.forEach((p, i) => { p.z = goal[i] + Math.max(0, 62 - goal[i]) * k * k }) }
/** Says whether colour is still spreading. */
export function growColour(dt: number): boolean {
  if (whole > 0) return true
  pools.value.forEach((p, i) => { p.z = Math.min(goal[i], p.z + dt * SPEED * (goal[i] > FULL ? 4 : 1)) })
  return pools.value.some((p, i) => p.z < goal[i])
}

/** Where she is, so that leaves in front of her can melt away; w is how wide. */
export const herAt = { value: new THREE.Vector4(0, 0, 0, 0.75) }
export const SEE_THROUGH = /* glsl */`
uniform vec4 uHer;
void seeThrough(vec3 p){
  vec3 a=cameraPosition, d=uHer.xyz-a; float L=length(d); d/=L; float t=dot(p-a,d); if(t>L-.75) return;
  float off=distance(p,a+d*t), hide=1.-smoothstep(uHer.w,uHer.w+.6,off);
  if(hide>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
}`

/** The air: x = time, y = how dark it is (0 day, 1 evening), z = how strong the shadows of the clouds are. */
export const air = { value: new THREE.Vector4(0, 0, 1, 0) }
/** Lamps and lanterns near her: a place and how bright. They are painted into the surfaces, so that many cost no more than one. */
export const LAMPS = 10
export const lamps = { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0)) }
/** GLSL: `airy(light, paint, worldPosition)` adds cloud shadows by day and lamplight in the evening. */
export const AIR = /* glsl */`
uniform vec4 uAir; uniform vec4 uLamps[${LAMPS}];
float an(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
vec3 airy(vec3 light, vec3 paint, vec3 p){
  float c=an(p.xz*.075+vec2(uAir.x*.045,uAir.x*.02))*.7+an(p.xz*.19+vec2(uAir.x*.07,3.))*.3; light*=1.-.2*smoothstep(.48,.72,c)*uAir.z*(1.-uAir.y);
  if(uAir.y>.01){ float k=0.; for(int i=0;i<${LAMPS};i++){ vec3 d=p-uLamps[i].xyz; k+=uLamps[i].w/(1.+dot(d,d)*.55); } light+=(paint*.85+.02)*vec3(1.,.66,.3)*min(k,1.7)*uAir.y; }
  return light;
}`
/** GLSL: `faded(colour, worldPosition)` gives the pencil-and-paper look wherever paint has not arrived. */
export const FADED = /* glsl */`
uniform vec3 uPools[${pools.value.length}];
float fh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float fn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }
vec3 faded(vec3 c, vec3 p){
  float edge=(fn(p.xz*1.1+p.y*.6)-.5)*1.7+(fn(p.xz*4.+p.y*2.)-.5)*.5, k=0., rim=0.;
  for(int i=0;i<${pools.value.length};i++){ float r=uPools[i].z; if(r<=0.) continue; if(k>=1.) break; float d=distance(p.xz,uPools[i].xy)+edge-r;
    k=max(k,1.-smoothstep(-.35,.15,d)); rim=max(rim,smoothstep(-1.1,-.25,d)*(1.-smoothstep(-.25,.1,d))); }
  float l=dot(c,vec3(.3,.59,.11)); vec3 paper=mix(vec3(.36,.35,.43),vec3(.83,.81,.84),smoothstep(0.,.62,l));
  return mix(paper,c*(1.-.16*rim),k);
}`
