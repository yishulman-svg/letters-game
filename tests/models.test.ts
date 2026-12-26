import { readdirSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { fetchModel, readModel } from '../src/world/models'

const file = (dir: string, f: string) => { const b = readFileSync(`public/${dir}/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer }
const names = readdirSync('public/models'), few = <T,>(all: T[]) => [...new Set(all)].sort()

describe('the small copies of the models', () => {
  it('there is one for every model', () => { expect(readdirSync('public/packed')).toEqual(names) })
  it.each(names)('%s holds the same parts, paints, places and movements, and is much smaller', async f => {
    expect(statSync(`public/packed/${f}`).size).toBeLessThan(statSync(`public/models/${f}`).size / 3)
    const [a, b] = await Promise.all([readModel(file('models', f)), readModel(file('packed', f))])
    const look = (g: typeof a) => {
      const named: string[] = [], paints: string[] = [], bones: string[] = [], box = { min: [9e9, 9e9, 9e9], max: [-9e9, -9e9, -9e9] }; let faces = 0; g.scene.updateMatrixWorld(true)
      g.scene.traverse(o => {
        const m = o as unknown as { isMesh?: boolean; isBone?: boolean; material: { name: string; color: { getHexString(): string } }; geometry: { index: { count: number }; computeBoundingBox(): void; boundingBox: { min: { toArray(): number[] }; max: { toArray(): number[] } } } }
        if (m.isBone) bones.push(o.name); if (!m.isMesh) return
        paints.push(`${m.material.name} ${m.material.color.getHexString()}`); faces += m.geometry.index.count / 3; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox
        q.min.toArray().forEach((v, i) => { box.min[i] = Math.min(box.min[i], v) }); q.max.toArray().forEach((v, i) => { box.max[i] = Math.max(box.max[i], v) })
      })
      for (const o of g.scene.children) named.push(o.name)
      return { named: named.sort(), paints: few(paints), bones: bones.sort(), box, faces, moves: g.animations.map(c => c.name).sort(), long: Object.fromEntries(g.animations.map(c => [c.name, c.duration])) }
    }
    const x = look(a), y = look(b)
    expect(y.named).toEqual(x.named); expect(y.paints).toEqual(x.paints); expect(y.bones).toEqual(x.bones); expect(y.moves).toEqual(x.moves)
    for (const m of x.moves) expect(y.long[m]).toBeCloseTo(x.long[m], 3)
    expect(Math.abs(y.faces - x.faces) / x.faces).toBeLessThan(0.001)
    for (const e of ['min', 'max'] as const) x.box[e].forEach((v, i) => expect(Math.abs(y.box[e][i] - v)).toBeLessThan(0.003))
  })
  it('can be opened here', () => { expect(MeshoptDecoder.supported).toBe(true) })
})
describe('choosing which copy to load', () => {
  const small = new ArrayBuffer(1), full = new ArrayBuffer(2), got: string[] = [], get = async (p: string) => { got.push(p); return p.startsWith('packed') ? small : full }
  it('takes the small one, and the full one only where the small one cannot be opened', async () => {
    const read = vi.fn(async (d: ArrayBuffer) => ({ size: d.byteLength }) as never)
    expect(await fetchModel('girl', get, read, true)).toEqual({ size: 1 }); expect(got).toEqual(['packed/girl.glb'])
    got.length = 0; expect(await fetchModel('girl', get, read, false)).toEqual({ size: 2 }); expect(got).toEqual(['models/girl.glb'])
    got.length = 0; const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {}); expect(await fetchModel('girl', get, async d => { if (d === small) throw new Error('no'); return { size: d.byteLength } as never }, true)).toEqual({ size: 2 }); expect(got).toEqual(['packed/girl.glb', 'models/girl.glb']); quiet.mockRestore()
  })
  it('a connection that fails is not answered with a file three times as large', async () => {
    const asked: string[] = []; await expect(fetchModel('girl', async p => { asked.push(p); throw new Error('503') }, async () => ({}) as never, true)).rejects.toThrow('503'); expect(asked).toEqual(['packed/girl.glb'])
  })
})
