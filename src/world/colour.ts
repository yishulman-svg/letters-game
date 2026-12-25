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
/** Says whether colour is still spreading. */
export function growColour(dt: number): boolean {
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
