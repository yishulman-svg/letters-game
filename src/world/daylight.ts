import * as THREE from 'three'
import { air } from './colour'

/** The time of day in the little city: 0 morning, 1 afternoon, 2 sunset, 3 evening. Everything between two of them is a mixture. */
export const TIMES = ['בוקר', 'אחר הצהריים', 'שקיעה', 'ערב'] as const
interface Look {
  /** where the light comes from, seen from her */ from: [number, number, number]; light: string; strength: number; sky: string; ground: string; fill: number
  fog: string; low: string; mid: string; high: string; lit: string; shade: string; hills: string; hazy: number; exposure: number; night: number; glow: number
}
const LOOKS: Look[] = [
  { from: [-19, 21, 17], light: '#ffecd0', strength: 3.7, sky: '#d6e6ff', ground: '#e6d0ac', fill: 1.8, fog: '#ecdcc9', low: '#ffecd4', mid: '#dcf0fd', high: '#95c8f6', lit: '#fffcf6', shade: '#efe7f6', hills: '#ffffff', hazy: 0, exposure: 0.92, night: 0, glow: 0.2 },
  { from: [-24, 18, 13], light: '#ffe0ac', strength: 3.9, sky: '#dde4ff', ground: '#efcf9c', fill: 1.7, fog: '#f3dcb8', low: '#ffe3b8', mid: '#e4ecf6', high: '#86baf0', lit: '#fff8ea', shade: '#f0dfe6', hills: '#ffe9c8', hazy: 0.2, exposure: 0.93, night: 0, glow: 0.26 },
  { from: [-27, 10, 9], light: '#ffb880', strength: 3.7, sky: '#ffd3cd', ground: '#b9929c', fill: 1.75, fog: '#f6b48e', low: '#ffbf7d', mid: '#fbc0b2', high: '#9a9ede', lit: '#ffe3bd', shade: '#e79aa5', hills: '#e79c8f', hazy: 0.55, exposure: 0.95, night: 0.3, glow: 0.5 },
  { from: [13, 20, 13], light: '#a9bcff', strength: 1.35, sky: '#7f8ff0', ground: '#5a4d86', fill: 1.5, fog: '#4a4f92', low: '#a184c4', mid: '#5f6cbc', high: '#28326f', lit: '#8f9be0', shade: '#5a62ab', hills: '#454a86', hazy: 0.9, exposure: 1.0, night: 1, glow: 0.85 },
]
const a = new THREE.Color(), b = new THREE.Color()

export interface SkyParts { uniforms: Record<string, THREE.IUniform>; hills: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] }
/** Turns the light, the sky and the air towards the wanted time of day. */
export class Daylight {
  /** where it is going */ goal = 0
  at = 0
  readonly from = new THREE.Vector3(...LOOKS[0].from)
  /** strength of the soft glow around bright things */ glow = LOOKS[0].glow
  private set = -1
  private tones: THREE.Color[]
  constructor(private sun: THREE.DirectionalLight, private fill: THREE.HemisphereLight, private fog: THREE.Fog, private sky: SkyParts, private renderer: { toneMappingExposure: number }) { this.tones = sky.hills.map(h => h.material.color.clone()) }
  get night() { return air.value.y }
  /** The next part of the day. Evening stays evening until she asks for a new morning. */
  later() { this.goal = Math.min(3, Math.floor(this.goal) + 1) }
  /** Says whether anything changed, so that shadows are drawn again. */
  move(dt: number, instantly = false): boolean {
    const d = this.goal - this.at; this.at = instantly || Math.abs(d) < 0.002 ? this.goal : this.at + Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(0.1, Math.min(0.9, Math.abs(d) * 0.8)))
    if (this.at === this.set) return false
    this.set = this.at; const i = Math.min(2, Math.floor(this.at)), k = this.at - i, p = LOOKS[i], q = LOOKS[i + 1], n = (f: 'strength' | 'fill' | 'hazy' | 'exposure' | 'night' | 'glow') => p[f] + (q[f] - p[f]) * k
    const c = (f: 'light' | 'sky' | 'ground' | 'fog' | 'low' | 'mid' | 'high' | 'lit' | 'shade' | 'hills') => a.set(p[f]).lerp(b.set(q[f]), k)
    // The light never swings through the ground: from the west it goes up and over to the moon's side, dimmed on its way.
    const swing = i === 2 ? k : 0; this.from.set(...p.from).lerp(new THREE.Vector3(...q.from), k); this.from.y += Math.sin(swing * Math.PI) * 5
    this.sun.color.copy(c('light')); this.sun.intensity = n('strength') * (1 - 0.35 * Math.sin(swing * Math.PI)); this.fill.color.copy(c('sky')); this.fill.groundColor.copy(c('ground')); this.fill.intensity = n('fill'); this.fog.color.copy(c('fog'))
    const u = this.sky.uniforms; for (const [name, f] of [['uLow', 'low'], ['uMid', 'mid'], ['uHigh', 'high'], ['uLit', 'lit'], ['uShade', 'shade']] as const) (u[name].value as THREE.Color).copy(c(f))
    u.uAt.value = this.at; air.value.y = n('night'); this.glow = n('glow'); this.renderer.toneMappingExposure = n('exposure')
    const hazy = n('hazy'); c('hills'); this.sky.hills.forEach((h, x) => h.material.color.copy(this.tones[x]).lerp(a, hazy))
    return true
  }
}
