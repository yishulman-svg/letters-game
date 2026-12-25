import { describe, expect, it } from 'vitest'
import { OPEN } from '../src/numbers/content'
import { answerOf, tasks } from '../src/numbers/plan'
import { GATE } from '../src/world/map'
import { HOME_GATE, STALL_PLACES, stoneAt, stoneNear, STREET } from '../src/world/street'
import { makeWalk, villageWalk } from '../src/world/walk'

describe('the street of a hundred', () => {
  const walk = makeWalk(STREET)
  it('runs from left to right, one stone after another', () => {
    for (let n = 1; n <= 100; n++) { expect(stoneNear(...stoneAt(n))).toBe(n); if (n > 1) expect(stoneAt(n)[0]).toBeGreaterThan(stoneAt(n - 1)[0]) }
    expect(stoneNear(0, 3.4)).toBeNull(); expect(stoneNear(37, 1.4)).toBeNull()
  })
  it('leads to every stall, every stone and back home', () => {
    for (const to of [...STALL_PLACES.map(p => p.stand), HOME_GATE.stand, stoneAt(1), stoneAt(100)]) { const way = walk.route(STREET.start, to); expect(way.length).toBeGreaterThan(0); const end = way[way.length - 1]; expect(Math.hypot(end[0] - to[0], end[1] - to[1])).toBeLessThan(0.6) }
  })
  it('no stall is near enough to another for both to begin', () => { const all = [...STALL_PLACES, HOME_GATE]; for (const a of all) for (const b of all) if (a !== b) expect(Math.hypot(a.stand[0] - b.stand[0], a.stand[1] - b.stand[1])).toBeGreaterThan(3) })
  it('the gate can be reached from the square', () => { const way = villageWalk.route([0, 5], GATE.stand), end = way[way.length - 1]; expect(Math.hypot(end[0] - GATE.stand[0], end[1] - GATE.stand[1])).toBeLessThan(0.6) })
})
describe('a lesson asks something', () => {
  it.each(['baskets', 'doves', 'flowers', 'icecream'])('%s: at most one exercise with nothing to work out', id => {
    for (let i = 0; i < 300; i++) for (const level of [1, 2, 3]) expect(tasks(id, level, 4, { items: {} }, '2026-01-01').filter(t => !t.a || !t.b || !answerOf(t)).length).toBeLessThan(2)
  })
  it('what is open stands in the street', () => { for (const id of OPEN) expect(STALL_PLACES.some(p => p.id === id)).toBe(true) })
})
