/** How each printed letter is written: strokes in order, each from its start to its end, in a 100 by 100 box (y down). */
export type Pt = [number, number]
export const STROKES: Record<string, Pt[][]> = {
  ב: [[[22, 20], [60, 20], [72, 32], [72, 80]], [[84, 80], [16, 80]]],
  א: [[[24, 18], [77, 82]], [[74, 18], [73, 38], [58, 54]], [[40, 41], [27, 56], [26, 82]]],
  ל: [[[30, 6], [30, 34], [72, 34], [72, 50], [46, 92]]],
  ח: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 20], [29, 84]]],
  ה: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 48], [29, 84]]],
}
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Soften the corners, then place points evenly, about 2 units apart. */
export function smooth(stroke: Pt[]): Pt[] {
  let p = stroke
  for (let n = 0; n < 3; n++) {
    const q: Pt[] = [p[0]]
    for (let i = 0; i < p.length - 1; i++) { const r = Math.min(0.25, 5 / (dist(p[i], p[i + 1]) || 1)); if (i) q.push(mix(p[i], p[i + 1], r)); if (i < p.length - 2) q.push(mix(p[i], p[i + 1], 1 - r)) }
    q.push(p[p.length - 1]); p = q
  }
  const total = p.slice(1).reduce((s, x, i) => s + dist(p[i], x), 0), n = Math.max(2, Math.round(total / 2)), out: Pt[] = []
  let seg = 0, before = 0
  for (let i = 0; i <= n; i++) {
    const want = total * i / n
    while (seg < p.length - 2 && before + dist(p[seg], p[seg + 1]) < want) before += dist(p[seg], p[seg + 1]), seg++
    out.push(mix(p[seg], p[seg + 1], Math.min(1, (want - before) / (dist(p[seg], p[seg + 1]) || 1))))
  }
  return out
}

/** Follows a finger along the strokes: only forward, only near the line, and lifting the finger loses nothing. */
export class Tracer {
  readonly strokes: Pt[][]
  stroke = 0
  reached = 0
  private last: Pt | null = null
  constructor(letter: string, private near = 13) { this.strokes = STROKES[letter].map(smooth) }
  get done() { return this.stroke >= this.strokes.length }
  lift() { this.last = null }
  /** Returns how many strokes were completed by this movement. */
  move(to: Pt): number {
    const from = this.last ?? to, n = Math.max(1, Math.ceil(dist(from, to) / 2)), was = this.stroke
    this.last = to
    for (let k = 1; k <= n && !this.done && this.stroke === was; k++) this.point(mix(from, to, k / n))
    if (this.stroke !== was) this.last = null
    return this.stroke - was
  }
  private point(p: Pt) {
    const line = this.strokes[this.stroke]
    let best = -1, bd = this.near
    for (let i = this.reached; i <= Math.min(this.reached + 6, line.length - 1); i++) { const d = dist(p, line[i]); if (d < bd) { bd = d; best = i } }
    if (best > this.reached) this.reached = best
    if (this.reached >= line.length - 4) { this.stroke++; this.reached = 0 }
  }
}
