import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
vi.stubGlobal('self', {})
const { look } = await import('../src/activities/reader.worker')
import { backwards, judge, mirrored } from '../src/activities/penmanship'
import type { Pt } from '../src/activities/strokes'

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
    let n = 0, seen = 0; every((d, l) => { if (d === 0 || d === 8) return; n++; if (backwards(l.map(s => [...s].reverse()), d)) seen++ }); expect(seen / n).toBeGreaterThan(0.9)
    expect(share((d, l) => backwards(l, d))).toBeLessThan(0.04)
  })
  it('a dot and an empty page are nothing', () => { expect(judge([], 3, look)).toBeNull(); expect(judge([[[50, 50], [51, 50]]], 1, look)).toBeNull() })
})
