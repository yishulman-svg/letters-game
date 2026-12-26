import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { Kit } from '../src/world/kit'
import { nearestNode, searchNode } from '../src/world/walk'
import { PLACES } from '../src/world/map'
import { Quality } from '../src/world/quality'
import { craft, type World } from '../src/activities/craft'
import { fuse } from '../src/world/fuse'
import { MADE, makeThing } from '../src/world/things'

describe('shared shapes', () => {
  it('keeps one ball and one rod for each exact size', () => {
    const k = new Kit(), a = k.ball('red', 0.3, [0, 0, 0]), b = k.ball('blue', 0.3, [1, 0, 0]), c = k.ball('red', 0.31, [0, 0, 0])
    expect(b.geometry).toBe(a.geometry); expect(c.geometry).not.toBe(a.geometry); expect(b.material).not.toBe(a.material)
    const r = k.cyl('red', 0.1, 0.2, 1, [0, 0, 0]); expect(k.cyl('red', 0.1, 0.2, 1, [0, 0, 0]).geometry).toBe(r.geometry)
    for (const o of [k.cyl('red', 0.2, 0.1, 1, [0, 0, 0]), k.cyl('red', 0.1, 0.2, 1.1, [0, 0, 0]), k.cyl('red', 0.1, 0.2, 1, [0, 0, 0], [0, 0, 0], 6)]) expect(o.geometry).not.toBe(r.geometry)
  })
})

describe('shapes that are put together', () => {
  it('look the same: the same size, the same number of triangles, one piece for each colour', () => {
    const k = new Kit(); k.ball('red', 0.3, [1, 0, 0]); k.box('red', [1, 2, 0.5], [0, 1, 0], [0, 0, 0.4]); k.cyl('blue', 0.1, 0.2, 1, [0, 0, 2]).scale.x = -1; k.g.position.set(5, 0, 0)
    const n = (o: THREE.Object3D) => { let s = 0; o.traverse(m => { const g = (m as THREE.Mesh).geometry; if (g) s += (g.index ?? g.getAttribute('position')).count / 3 }); return s }, f = fuse(k.g)
    f.position.copy(k.g.position); const a = new THREE.Box3().setFromObject(k.g, true), b = new THREE.Box3().setFromObject(f, true)
    expect(f.children.length).toBe(2); expect(n(f)).toBe(n(k.g)); expect(a.min.distanceTo(b.min) + a.max.distanceTo(b.max)).toBeLessThan(1e-5)
  })
  it('works for every object of the game', () => { for (const id of MADE) { const o = makeThing(id); expect(o.children[0].children.length, id).toBeGreaterThan(0); expect(o.children[0].children.length, id).toBeLessThan(16) } })
})

describe('finding the nearest point', () => {
  it('gives exactly what a full search gives, also beside walls, between points and outside the park', () => {
    let n = 41; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 900; i++) {
      let p: [number, number] = [(rnd() - 0.5) * 60, -32 + rnd() * 116]; if (i % 3 === 0) p = [Math.round(p[0] * 4) / 4, Math.round(p[1] * 4) / 4]
      if (i % 3 === 1) { const s = PLACES[i % PLACES.length].stand; p = [s[0] + rnd() * 6 - 3, s[1] + rnd() * 6 - 3] }
      for (const visible of [true, false]) expect(nearestNode(p, visible), String(p)).toBe(searchNode(p, visible))
    }
  })
})

describe('quality', () => {
  const run = (q: Quality, ms: number, n: number) => { for (let i = 0; i < n; i++) q.frame(ms, true) }
  it('stays full on a good device, also with hitches, pauses and time in another tab', () => {
    const q = new Quality(false, () => {}); run(q, 16.7, 100); for (let i = 0; i < 20; i++) { q.frame(700, true); run(q, 16.7, 30); q.frame(60000, true); q.frame(400, false) }
    expect(q.level).toBe(0); expect(q.now.ratio(1280, 720, 2)).toBe(2); expect(q.now.plants).toBe(1); expect(q.now.shadow).toBe(2048)
  })
  it.each([40, 200, 1500])('goes down step by step when every picture takes %i ms', ms => {
    let asked = 0; const q = new Quality(false, () => { asked++ }); let last = 0; for (let i = 0; i < 1200 && q.level < 5; i++) { q.frame(ms, true); expect(q.level - last).toBeLessThan(2); last = q.level }
    expect(q.level).toBe(5); expect(asked).toBe(5)
  })
  it('goes back up once after a long good stretch, and stays down if that was too much', () => {
    const q = new Quality(false, () => {}); run(q, 40, 90); expect(q.level).toBe(1)
    run(q, 16, 45 * 41); expect(q.level).toBe(0); run(q, 40, 90); expect(q.level).toBe(1); run(q, 16, 45 * 200); expect(q.level).toBe(1)
  })
  it('gives the full picture back when lowering did not help at all', () => {
    const q = new Quality(false, () => {}); run(q, 33.3, 45 * 6); expect(q.level).toBe(5); run(q, 33.3, 45); expect(q.level).toBe(0); run(q, 33.3, 2000); expect(q.level).toBe(0)
  })
  it('stays at the lowest step when the full picture, tried once in the same place, is really slower', () => {
    const q = new Quality(false, () => {}); let up = 0, was = 0
    for (let i = 0; i < 4000; i++) { q.frame(q.level === 5 ? 34 : 60, true); if (!q.level && was === 5) up++; was = q.level }
    expect(q.level).toBe(5); expect(up).toBe(1)
  })
  it('tries again when a device on which nothing helped becomes much slower', () => {
    const q = new Quality(false, () => {}); run(q, 33.3, 2000); expect(q.level).toBe(0); run(q, 60, 45 * 4); expect(q.level).toBeGreaterThan(0)
  })
  it('a few long hitches one after another are not enough to lower the picture', () => {
    const q = new Quality(false, () => {}); for (let n = 0; n < 6; n++) { for (let i = 0; i < 6; i++) q.frame(900, true); run(q, 16.7, 60) }
    expect(q.level).toBe(0)
  })
  it('draws the light mode within its limits, and never sharper than asked', () => {
    const q = new Quality(true, () => {}).now, pixels = (w: number, h: number, s: number) => w * h * q.ratio(w, h, s) ** 2
    expect(pixels(1920, 1080, 1)).toBeCloseTo(1280 * 720, 0); expect(pixels(1024, 1366, 2)).toBeCloseTo(1280 * 720, 0); expect(q.ratio(800, 600, 1)).toBe(1)
    expect(q.shadow).toBe(1024); expect(q.plants).toBeLessThan(0.5)
  })
})

it('moves a person who comes twice in one lesson only once, and not at all afterwards', async () => {
  let updates = 0; const object = new THREE.Group(), acts: string[] = [], actor = { object, act: (n: string) => { acts.push(n) }, update: () => { updates++ } }
  const world = { scene: new THREE.Scene(), ticks: new Set(), load: async () => actor, pose() {}, gabiAt() {}, camera: null } as unknown as World
  const signal = new AbortController().signal, c = craft({ world, voice: {}, screen: {}, progress: {}, save() {}, signal, at: [0, 0] } as unknown as Parameters<typeof craft>[0])
  const frame = (dt: number) => { updates = 0; for (const f of [...world.ticks]) f(dt, 0) }
  await c.person('chanan', 1.75, 0.3, 2.4); frame(0.1); expect(updates).toBe(1)
  await c.person('chanan', -1, 0.3); frame(0.1); expect(updates).toBe(1); expect(object.position.x).toBe(-1)
  for (let i = 0; i < 40; i++) frame(0.1); await Promise.resolve(); expect(object.position.x).toBe(-1); expect(acts.at(-1)).toBe('idle')
  c.strike(); frame(0.1); expect(updates).toBe(0); expect(world.ticks.size).toBe(0)
})
