import { describe, it, expect } from 'vitest'
import { PLACES, KOTEL, nextPlace, placeAt } from '../src/world/map'
import { blocked, nearestFree, route, slide, cameraLift } from '../src/world/walk'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const clear = (pts: [number, number][]) => {
  for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.05) {
    const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t
    if (blocked(x, z)) return false
  }
  return true
}

describe('walking', () => {
  it.each([...PLACES.map(p => [p.id, p.stand] as const), ['kotel', KOTEL.stand] as const])('reaches %s from the square without crossing walls', (_n, to) => {
    const r = route([0, 0], to)
    expect(r.at(-1)).toEqual(to); expect(clear([[0, 0], ...r])).toBe(true)
  })
  it('reaches every place from every other place', () => {
    for (const a of PLACES) for (const b of PLACES) if (a !== b) expect(clear([a.stand, ...route(a.stand, b.stand)]), a.id + b.id).toBe(true)
  }, 60000) // about 500 routes: slow on a busy computer
  it('turns a tap anywhere, even on a roof or far away, into a safe walk', () => {
    const rnd = seeded(5)
    for (let i = 0; i < 150; i++) {
      const to: [number, number] = [(rnd() - 0.5) * 120, (rnd() - 0.5) * 120], r = route([0, 0], to)
      expect(r.length).toBeGreaterThan(0); expect(clear([[0, 0], ...r]), String(to)).toBe(true)
    }
  })
  it('stops beside the school when the school itself is tapped', () => {
    const [x, z] = nearestFree(12, 6.8)
    expect(blocked(x, z)).toBe(false); expect(Math.hypot(x - 12, z - 6.8)).toBeLessThan(1.5)
  })
  it('slides along walls with the keyboard and never enters one', () => {
    const rnd = seeded(9); let p: [number, number] = [0, 0]
    for (let i = 0; i < 6000; i++) { const a = Math.floor(i / 60 + rnd() * 0.2) * 2.4; p = slide(p, Math.cos(a) * 0.12, Math.sin(a) * 0.12); expect(blocked(...p)).toBe(false) }
    expect(slide([-3, -10.4], 0.1, -0.1)[0]).toBeGreaterThan(-3)
  })
  it('survives a start point inside a wall', () => expect(clear(route([12, 5], [0, 0]))).toBe(true))
})
describe('camera', () => {
  it('rises when a building would hide her, and stays low in the open', () => {
    expect(cameraLift(12, 2)).toBeGreaterThan(0.9); expect(cameraLift(0, 0)).toBe(0); expect(cameraLift(12, 9.4)).toBe(0)
  })
})
describe('guide', () => {
  it('follows the class order and skips places that have colour', () => {
    expect(nextPlace([])?.id).toBe('ב'); expect(nextPlace(['ב', 'ל'])?.id).toBe('א'); expect(nextPlace(PLACES.map(p => p.id))).toBeUndefined()
  })
  it('knows when she has arrived', () => {
    for (const p of PLACES) expect(placeAt(...p.stand)?.id).toBe(p.id)
    expect(placeAt(0, 0)).toBeUndefined(); expect(placeAt(...KOTEL.stand)).toBeUndefined()
  })
})
