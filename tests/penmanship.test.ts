import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
vi.stubGlobal('self', {})
const { look } = await import('../src/activities/reader.worker')
import { backwards, judge, mirrored, readLetter } from '../src/activities/penmanship'
import { SCRIPT } from '../src/activities/script'
import { smooth, STROKES, strokesOf, type Pt } from '../src/activities/strokes'

/** Real drawings, eight of each digit, from the samples of @edumedia/handwriting-number-recognition (MIT). They are inside the reader as well, so they are bent a little here. */
const real: Record<string, Pt[][][]> = JSON.parse(readFileSync('tests/drawings.json', 'utf8'))
const bend = (lines: Pt[][], k: number) => lines.map(l => l.map(([x, y], i): Pt => [x * (0.9 + 0.03 * k) + y * (k - 2) * 0.03 + Math.sin(i * 2.1 + k) * 0.8, y * 0.92 + Math.cos(i * 1.7 + k) * 0.8 + 3]))
const every = (f: (d: number, lines: Pt[][]) => void) => { for (const d in real) real[d].forEach((l, i) => f(+d, bend(l, i % 5))) }
const share = (f: (d: number, lines: Pt[][]) => boolean) => { let yes = 0, n = 0; every((d, l) => { n++; if (f(d, l)) yes++ }); return yes / n }

describe('reading real handwriting', () => {
  it('reads what was written', () => expect(share((d, l) => { const r = judge(l, d, look); return !!r?.sure && r.digit === d })).toBeGreaterThan(0.95))
  it('does not take another digit for the right one', () => expect(share((d, l) => { const e = (d + 3) % 10, r = judge(l, e, look); return !!r?.sure && r.digit === e })).toBeLessThan(0.04))
  it('seldom finds fault with ordinary writing', () => expect(share((d, l) => !!judge(l, d, look)?.note)).toBeLessThan(0.15))
  it('a digit that faces the other way is right, with a note', () => { let n = 0, seen = 0; every((d, l) => { if (d === 0 || d === 8 || d === 1) return; n++; const r = judge(mirrored(l), d, look); if (r?.sure && r.digit === d && r.note === 'turn') seen++ }); expect(seen / n).toBeGreaterThan(0.75) })
  it('notices lines that go from the end to the start', () => {
    let n = 0, seen = 0; every((d, l) => { if (d === 0 || d === 8) return; n++; if (backwards(l.map(s => [...s].reverse()), `d${d}`)) seen++ }); expect(seen / n).toBeGreaterThan(0.9)
    expect(share((d, l) => backwards(l, `d${d}`))).toBeLessThan(0.04)
  })
  it('a dot and an empty page are nothing', () => { expect(judge([], 3, look)).toBeNull(); expect(judge([[[50, 50], [51, 50]]], 1, look)).toBeNull() })
})

describe('letters written freely over the grey one', () => {
  const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
  const ids = [...Object.keys(STROKES), ...Object.keys(SCRIPT).map(l => `k${l}`)]
  /** A little off, wider or narrower, slanted and wobbly. */
  const hand = (id: string, seed: number, rough = 1) => {
    const r = seeded(seed * 71 + id.charCodeAt(0)), sx = 0.9 + r() * 0.2, sy = 0.92 + r() * 0.16, dx = (r() - 0.5) * 8, dy = (r() - 0.5) * 8, lean = (r() - 0.5) * 0.16, a = r() * 6
    return strokesOf(id).map(s => smooth(s).map(([x, y], i): Pt => [50 + (x - 50) * sx - (y - 50) * lean + dx + Math.sin(i * 0.35 + a) * 2.4 * rough, 50 + (y - 50) * sy + dy + Math.cos(i * 0.31 + a) * 2.4 * rough]))
  }
  it('accepts them in any order of lines, without fault', () => { let ok = 0, fault = 0, n = 0; for (const id of ids) for (let s = 1; s < 5; s++) { n++; const r = readLetter(id, s % 2 ? hand(id, s) : hand(id, s).reverse()); if (r) ok++; if (r && r.note) fault++ } expect(ok / n).toBeGreaterThan(0.96); expect(fault / n).toBeLessThan(0.02) })
  it('sees when lines went from the end to the start', () => { let seen = 0, n = 0; for (const id of ids) { if (['ס', 'ם', 'kס'].includes(id)) continue; n++; const r = readLetter(id, hand(id, 3).map(l => [...l].reverse())); if (r && r.note === 'way') seen++ } expect(seen / n).toBeGreaterThan(0.85) })
  it('says more often that a very unsteady letter can be clearer', () => { const count = (rough: number) => { let k = 0, n = 0; for (const id of ids) for (let s = 1; s < 5; s++) { const r = readLetter(id, hand(id, s, rough)); if (r) { n++; if (r.note === 'shape') k++ } } return k / n }; expect(count(1)).toBeLessThan(0.03); expect(count(3)).toBeGreaterThan(0.6) })
  it('another letter in its place is not accepted', () => { const wrong: string[] = []; let n = 0; for (const id of ids) for (const x of ids) if (x !== id && (x[0] === 'k') === (id[0] === 'k')) { n++; if (readLetter(id, hand(x, 2))) wrong.push(`${x} for ${id}`) } expect(wrong.length / n, wrong.join(', ')).toBeLessThan(0.015) })
  it('a scribble over the letter is not a letter', () => { const r = seeded(9); for (const id of ['י', 'ש', 'kא']) expect(readLetter(id, [Array.from({ length: 60 }, () => [20 + r() * 60, 20 + r() * 60] as Pt)])).toBe(false) })
})
