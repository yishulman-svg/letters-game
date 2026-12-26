import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { entrance } from '../src/activities/craft'
import { LINES } from '../src/content/lines'
import { greeter, HELLOS } from '../src/content/talks'
import { Residents, type Mode } from '../src/world/residents'

describe('what the quality report found', () => {
  it('numbers on the wheel and the names of the stalls can be read', async () => {
    const { contrast, inkOn } = await import('../src/ui/tone'), { DOING } = await import('../src/numbers/content')
    for (const c of ['#d0286a', '#ff8a1f', '#f2b705', '#19b56b', '#19a3dd', '#7c4dff']) expect(contrast(inkOn(c), c), c).toBeGreaterThan(4)
    expect(contrast(DOING.count, '#ffffff')).toBeGreaterThan(4.5); expect(contrast('#665a7d', '#f1ecf8')).toBeGreaterThan(4.5); expect(contrast('#4a1fc0', '#fffdf7')).toBeGreaterThan(3)
  })
  it('the button that plays again is called by the words on it', async () => {
    const { againLabel } = await import('../src/ui/screen')
    expect(againLabel('ב')).toBe('לשחק באות ב'); for (const s of ['לִסְפֹּר עַד 5', '123']) expect(againLabel(s)).toContain(s)
  })
  it('only the first lines of the next letter are fetched ahead', async () => {
    const { linesOf } = await import('../src/activities/plan'); const l = linesOf('ב')
    expect(l).toContain('story_bet'); expect(l.filter(x => x.startsWith('story_'))).toHaveLength(1); expect(l.length).toBeLessThan(10); expect(linesOf()).toEqual([])
  })
  it('a computer without a graphics card is recognised, and gets the simplest picture', async () => {
    const { isSoftware, Quality } = await import('../src/world/quality')
    for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'Mesa llvmpipe (LLVM 19.1.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)']) expect(isSoftware(n)).toBe(true)
    for (const n of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', 'Apple GPU', 'Mali-G52', 'Adreno (TM) 610', 'ANGLE (Intel, Intel(R) UHD Graphics)']) expect(isSoftware(n)).toBe(false)
    const q = new Quality(false, () => {}, true).now; expect(q.glow).toBe(false); expect(q.plants).toBeLessThan(0.1); expect(q.ratio(1366, 768, 2)).toBeLessThan(0.6)
  })
})
describe('people of the village', () => {
  const walk = { nearestFree: (x: number, z: number): [number, number] => [x, z], route: (_: [number, number], b: [number, number]) => [b] }
  const figure = () => { const object = new THREE.Object3D(); return { object, act: () => {}, update: () => {} } }
  const place = { id: 'ב', stand: [0, -5], centre: [0, -8] } as unknown as import('../src/world/map').Place
  /** She stands at the middle and looks north: whatever is north and not far to the side is seen. */
  const seen = (x: number, z: number) => z < 1 && Math.abs(x) < 6 - z * 0.6
  const run = async (r: Residents, s: number, mode: Mode, each: () => void) => { for (let i = 0; i < s * 30; i++) { r.step(1 / 30, [0, 0], [place], ['ב'], walk, 3, mode, false); each(); if (i % 15 === 0) await Promise.resolve() } }
  it('come and go on foot from where she does not look, always in full size', async () => {
    const world = new Set<THREE.Object3D>(), a = figure(), r = new Residents(async () => a, o => { root.add(o); world.add(o) }, seen), root = new THREE.Group(); let there = false, x = 0, z = 0
    const watch = () => { const now = a.object.parent === root, p = a.object.position; if (now !== there && seen(...(now ? [p.x, p.z] : [x, z]) as [number, number])) throw new Error(now ? 'appeared before her eyes' : 'vanished before her eyes'); if (now && there) expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.2); there = now; x = p.x; z = p.z; expect(a.object.scale.x).toBe(1) }
    await run(r, 15, 'live', watch); expect(there).toBe(true); expect(r.all).toHaveLength(1); expect(seen(x, z)).toBe(true)
    await run(r, 15, 'clear', watch); expect(there).toBe(false)
  })
  it('stay where they are during a film, and leave at once behind a curtain', async () => {
    const root = new THREE.Group(), a = figure(), r = new Residents(async () => a, o => { root.add(o) }, seen); await run(r, 15, 'live', () => {})
    const p = a.object.position.clone(); await run(r, 5, 'hold', () => {}); expect(a.object.position.distanceTo(p)).toBeLessThan(0.01); r.behind(); expect(a.object.parent).toBeNull()
  })
  it('of a lesson walk away when it is over, and come back from where they are', async () => {
    const root = new THREE.Group(), a = figure(), r = new Residents(async () => a, () => {}, seen); root.add(a.object); a.object.position.set(1.7, 0, -1)
    expect(r.farewell(a)).toBe(true); r.step(1 / 30, [0, 0], [], [], walk, 0, 'live', false); expect(a.object.parent).toBe(root); expect(r.recall(a)).toBe(true); expect(r.farewell(a)).toBe(true)
    for (let i = 0; i < 500; i++) r.step(1 / 30, [0, 0], [], [], walk, 0, 'live', false); expect(a.object.parent).toBeNull()
    a.object.position.set(30, 0, 20); expect(r.farewell(a)).toBe(false)
  })
  it('enter a lesson from outside the picture', () => { const [x, z] = entrance([1.7, 0.2], 2, { seen, free: () => true }); expect(seen(x, z)).toBe(false); expect(x).toBeGreaterThan(1.7); expect(entrance([1.7, 0.2], 2, {})).toEqual([3.7, 0.2]) })
  it('say something else every time, and everything before anything returns', () => {
    const say = greeter(), all = Array.from({ length: 12 }, () => say('any')); expect(new Set(all).size).toBe(12); let last = ''
    for (let i = 0; i < 200; i++) { const l = say(i % 3 ? 'any' : 'gabi', { evening: i % 2 === 0, knows: ['know_color'] }); expect(l).not.toBe(last); last = l }
    const ids = LINES.map(l => l.id); for (const l of Object.values(HELLOS).flat()) expect(ids).toContain(l)
  })
})
