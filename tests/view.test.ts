import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { PLACES } from '../src/world/map'
import { blocked, cameraLift } from '../src/world/walk'
import { HOME, touches, View } from '../src/world/view'

const make = (hidden: (from: THREE.Vector3, to: THREE.Vector3) => boolean = () => false) => { const c = new THREE.PerspectiveCamera(42, 1.5); return { c, v: new View(c, hidden) } }
const run = (v: View, at: [number, number], s = 4, lesson = false) => { for (let i = 0; i < s * 30; i++) v.update(1 / 30, at, { far: 1, lesson, aside: 0, snap: false }) }
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.05)

describe('looking around', () => {
  it('starts in the familiar view from the south', () => { const { c, v } = make(); run(v, [2, 3]); near(c.position.x, 2); near(c.position.y, 4.3); near(c.position.z, 11.6) })
  it('goes all the way round her at the same distance', () => {
    for (let q = 0; q < 8; q++) { const { c, v } = make(); v.turn(q * Math.PI / 4); run(v, [0, 0]); near(Math.hypot(c.position.x, c.position.z), 8.6); near(c.position.x, Math.sin(q * Math.PI / 4) * 8.6) }
  })
  it('makes "up" on the keyboard mean "away from the camera"', () => {
    const { v } = make(); v.yaw = Math.PI / 2; const [x, z] = v.toWorld(0, -1); near(x, -1); near(z, 0)
    v.yaw = Math.PI; expect(v.toWorld(0, -1)[1]).toBeCloseTo(1); expect(v.toWorld(1, 0)[0]).toBeCloseTo(-1)
  })
  it('never goes under the ground, too far or too close, however she drags', () => {
    const { c, v } = make(); for (let i = 0; i < 60; i++) { v.drag(0.3, i % 40 < 20 ? 0.5 : -0.5); v.closer(i % 2 ? 3 : 0.2); run(v, [0, 0], 0.4); expect(c.position.y).toBeGreaterThan(1.5); expect(c.position.length()).toBeLessThan(20) }
  })
  it('returns to the familiar view for a lesson, the short way round', () => {
    const { c, v } = make(); v.turn(Math.PI * 1.75); run(v, [0, 0]); run(v, [0, 0], 4, true); near(c.position.x, 0); near(c.position.z, 8.6); near(Math.sin(v.yaw), 0)
  })
  it('one press brings north back up', () => { const { v } = make(); v.turn(5); v.drag(0, 0.3); v.closer(1.5); expect(v.changed).toBe(true); v.home(); expect(v.changed).toBe(false); expect(v.pitch).toBe(HOME.pitch) })
  it('rises over a wall that hides her', () => { const { c, v } = make(() => true); run(v, [0, 0]); expect(c.position.y).toBeGreaterThan(9) })
  it('sees her from above, and keeps the map in reach', () => {
    const { c, v } = make(); v.top = true; run(v, [0, 0]); expect(c.position.y).toBeGreaterThan(35); expect(v.high).toBeGreaterThan(0.95)
    for (let i = 0; i < 50; i++) v.drag(0.4, -0.6); expect(Math.abs(v.focus[0])).toBeLessThanOrEqual(22); expect(v.focus[1]).toBeLessThanOrEqual(74)
  })
  it('checks buildings in the direction she looks', () => { expect(cameraLift(12, 9.4)).toBe(0); expect(cameraLift(12, 9.4, Math.PI)).toBe(1) })
  it('shows her from the usual side at every place (a house stands south of ה, so there it rises)', () => { for (const p of PLACES.filter(p => p.id !== 'ה')) expect(cameraLift(...p.stand), p.id).toBe(0) })
})

describe('tilting up and down', () => {
  const settle = (v: View, at: [number, number]) => { for (let i = 0; i < 2; i++) v.update(1, at, { far: 1, lesson: false, aside: 0, snap: true }) }
  const spots: [number, number][] = []
  for (let x = -20; x <= 20; x += 8) for (let z = -14; z <= 72; z += 9) if (!blocked(x, z)) spots.push([x, z])

  it('always goes the way of the finger, next to every building and in every direction', () => {
    for (const at of spots) for (let q = 0; q < 8; q++) for (const way of [1, -1]) {
      const { c, v } = make(); v.yaw = q * Math.PI / 4; v.pitch = way > 0 ? 0.12 : 1.2; settle(v, at); let was = c.position.y
      for (let i = 0; i < 24; i++) { v.drag(0, way * 0.03); settle(v, at); expect((c.position.y - was) * way, `${at} ${q} ${way} ${i}`).toBeGreaterThan(-0.001); was = c.position.y }
    }
  })
  it('answers at once when the view already rose over a wall', () => {
    const { c, v } = make((_, to) => to.y < 6); settle(v, [0, 0]); const was = c.position.y; expect(was).toBeGreaterThan(6)
    v.drag(0, 0.04); settle(v, [0, 0]); expect(c.position.y).toBeGreaterThan(was + 0.2)
  })
  it('goes back to her own low view when the wall is behind her', () => {
    let wall = true; const { c, v } = make((_, to) => wall && to.y < 6); settle(v, [0, 0]); v.drag(0.2, 0); wall = false; settle(v, [0, 0]); near(c.position.y, 4.3)
  })
  it('rises only as far as it has to', () => { const { c, v } = make((_, to) => to.y < 6); settle(v, [0, 0]); expect(c.position.y).toBeLessThan(9) })

  const finger = (path: [number, number][]) => {
    Object.assign(globalThis, { innerWidth: 1000, innerHeight: 1000 })
    const { v } = make(), el = new EventTarget() as HTMLElement; touches(el, v, { free: () => true, tap() {}, turned() {} })
    path.forEach(([x, y], i) => el.dispatchEvent(Object.assign(new Event(i ? 'pointermove' : 'pointerdown'), { pointerId: 1, pointerType: 'touch', button: 0, clientX: x, clientY: y }))); return v
  }
  it('a sideways finger that shakes a little only turns', () => {
    const v = finger(Array.from({ length: 40 }, (_, i) => [100 + i * 10, 500 + (i % 3) * 4 + i])); expect(v.pitch).toBe(HOME.pitch); expect(Math.abs(v.yaw)).toBeGreaterThan(1)
  })
  it('a finger going down tilts, without a jump', () => {
    const v = finger(Array.from({ length: 20 }, (_, i) => [500, 300 + i * 10])); expect(v.pitch).toBeGreaterThan(HOME.pitch + 0.15); expect(v.pitch).toBeLessThan(HOME.pitch + 0.19 * 1.8)
  })
})
