/** How each printed letter is written: strokes in order, each from its start to its end, in a 100 by 100 box (y down). */
import { SCRIPT } from './script'
export type Pt = [number, number]
export const STROKES: Record<string, Pt[][]> = {
  ב: [[[22, 20], [60, 20], [72, 32], [72, 80]], [[16, 80], [84, 80]]],
  א: [[[24, 18], [77, 82]], [[74, 18], [73, 38], [58, 54]], [[40, 41], [27, 56], [26, 82]]],
  ל: [[[30, 6], [30, 34], [72, 34], [72, 50], [46, 92]]],
  ח: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 20], [29, 84]]],
  נ: [[[42, 20], [65, 20], [65, 80], [34, 80]]],
  ן: [[[42, 12], [57, 12], [57, 96]]],
  ק: [[[20, 14], [62, 14], [75, 28], [54, 66]], [[29, 38], [29, 96]]],
  ש: [[[18, 20], [28, 80], [62, 80], [82, 54], [84, 20]], [[51, 20], [47, 46], [27, 56]]],
  ר: [[[24, 20], [60, 20], [73, 34], [73, 84]]],
  מ: [[[24, 82], [35, 46], [52, 20], [66, 20], [79, 36], [79, 80], [50, 80]], [[24, 20], [35, 46]]],
  ם: [[[20, 20], [64, 20], [77, 33], [77, 80], [29, 80], [29, 22]]],
  ת: [[[20, 20], [62, 20], [76, 33], [76, 84]], [[36, 20], [36, 80], [18, 80]]],
  י: [[[42, 20], [59, 20], [59, 54]]],
  כ: [[[26, 20], [54, 20], [75, 38], [75, 62], [54, 80], [26, 80]]],
  ך: [[[24, 12], [60, 12], [72, 26], [72, 96]]],
  ד: [[[18, 20], [84, 20]], [[68, 20], [68, 84]]],
  ג: [[[40, 20], [57, 20], [59, 48], [71, 84]], [[62, 58], [36, 66], [30, 84]]],
  ע: [[[78, 20], [74, 50], [54, 76], [20, 88]], [[28, 20], [50, 74]]],
  פ: [[[27, 20], [56, 20], [76, 36], [76, 62], [56, 80], [24, 80]], [[27, 20], [27, 50], [48, 50]]],
  ף: [[[27, 12], [58, 12], [73, 28], [73, 96]], [[27, 12], [27, 46], [48, 46]]],
  ו: [[[42, 20], [57, 20], [57, 84]]],
  צ: [[[26, 20], [74, 78], [76, 80], [22, 80]], [[76, 20], [74, 40], [56, 54]]],
  ץ: [[[26, 12], [32, 34], [52, 46], [52, 96]], [[78, 12], [74, 32], [52, 46]]],
  ז: [[[32, 20], [70, 20]], [[54, 20], [49, 50], [52, 84]]],
  ט: [[[50, 28], [66, 20], [79, 34], [79, 62], [62, 80], [40, 80], [24, 60], [24, 20]]],
  ס: [[[20, 20], [62, 20], [79, 38], [77, 60], [54, 82], [32, 64], [29, 24]]],
  ה: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 48], [29, 84]]],
}
/** Other ways that are also taught. They count when she writes on her own, each as a whole: ways are never mixed. */
export const ALSO: Record<string, Pt[][][]> = {
  ב: [[[[22, 20], [60, 20], [72, 32], [72, 80]], [[84, 80], [16, 80]]]],
  ש: [[[[84, 20], [82, 54], [62, 80], [28, 80], [18, 20]], [[51, 20], [47, 46], [27, 56]]]],
  מ: [[[[24, 20], [35, 46], [24, 82]], [[35, 46], [52, 20], [66, 20], [79, 36], [79, 80], [50, 80]]]],
  פ: [[[[48, 50], [27, 50], [27, 20], [56, 20], [76, 36], [76, 62], [56, 80], [24, 80]]]],
  ף: [[[[48, 46], [27, 46], [27, 12], [58, 12], [73, 28], [73, 96]]]],
  צ: [[[[26, 20], [74, 78]], [[76, 20], [74, 40], [56, 54]], [[76, 80], [22, 80]]]],
  ץ: [[[[26, 12], [32, 34], [52, 46]], [[78, 12], [74, 32], [52, 46], [52, 96]]]],
  ט: [[[[24, 20], [24, 60], [40, 80], [62, 80], [79, 62], [79, 34], [66, 20], [50, 28]]]],
}
/** Print letters by name; handwritten ones with a k in front, as in 'kא'. */
export const strokesOf = (id: string): Pt[][] => id[0] === 'k' ? SCRIPT[id[1]] : STROKES[id]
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

/** How far a finger may be from the line, and how far from the ends of a stroke. */
const NEAR = 9.5, ENDS = 11
export type Lifted = 'done' | 'part' | 'miss' | null
/** Follows a finger along one way of writing. A stroke counts only after the finger is lifted: it has to start and end in the
 *  right places, pass along the whole line in order, and stay on it. Lifting in the middle loses nothing. */
class Way {
  stroke = 0
  reached = 0
  private before = 0
  private ink = 0
  private off = 0
  private on = false
  private last: Pt | null = null
  constructor(readonly strokes: Pt[][]) {}
  get done() { return this.stroke >= this.strokes.length }
  get line() { return this.strokes[this.stroke] }
  private get ends() { return Math.min(ENDS, this.line.length * 0.9) } // a short stroke needs a closer start and end
  lift(cancel = false): Lifted {
    const { last, on } = this; this.last = null; this.on = false
    if (this.done || !last) return null
    const drawn = this.ink, off = this.off, ended = this.reached >= this.line.length - 3 && dist(last, this.line[this.line.length - 1]) <= this.ends
    this.ink = this.off = 0
    if (cancel) { this.reached = this.before; return null }
    if (!on) return drawn > 6 ? 'miss' : null
    if (off > 5) { this.reached = this.before; return 'miss' }
    if (!ended) { if (this.reached >= this.line.length - 3) { this.reached = this.before; return 'miss' } return 'part' }
    this.stroke++; this.reached = 0; return 'done'
  }
  move(to: Pt) {
    if (this.done) return
    if (!this.last) {
      this.before = this.reached; this.ink = this.off = 0
      const line = this.line, back = Math.max(0, this.reached - 6)
      this.on = dist(to, line[this.reached]) <= ENDS || (this.reached > 0 && line.slice(back, this.reached + 1).some(q => dist(q, to) <= NEAR))
      if (dist(to, line[0]) <= this.ends && dist(to, line[0]) < dist(to, line[this.reached])) { this.reached = this.before = 0; this.on = true } // she begins this stroke again
      if (!this.reached && dist(to, line[0]) > this.ends) this.on = false
    }
    const from = this.last ?? to, n = Math.max(1, Math.ceil(dist(from, to) / 2)), step = dist(from, to) / n
    this.last = to
    for (let k = 1; k <= n; k++) { this.ink += step; if (this.on) this.point(mix(from, to, k / n), step) }
  }
  private point(p: Pt, step: number) {
    const line = this.line
    while (this.reached < line.length - 1 && dist(p, line[this.reached + 1]) < NEAR) this.reached++
    // Only the part she has reached counts, so a shortcut or a line drawn too far is noticed.
    let near = Infinity
    for (let i = Math.max(0, this.reached - 12); i <= Math.min(line.length - 1, this.reached + 1); i++) near = Math.min(near, dist(p, line[i]))
    if (near > NEAR) this.off += step * (near > NEAR * 1.7 ? 3 : 1)
  }
}
export class Tracer {
  private ways: Way[]
  /** a line drawn after the letter was finished makes it another letter: ר with one more leg is ה */
  private more = 0
  private at: Pt | null = null
  /** `free`: she writes on her own, so other ways that are taught count as well. */
  constructor(letter: string, free = true) { this.ways = [strokesOf(letter), ...(free ? ALSO[letter] ?? [] : [])].map(w => new Way(w.map(smooth))) }
  /** The way she seems to be using. */
  private get best() { return this.ways.reduce((a, b) => b.stroke * 1000 + b.reached > a.stroke * 1000 + a.reached ? b : a) }
  get strokes() { return this.best.strokes }
  get stroke() { return this.best.stroke }
  get reached() { return this.best.reached }
  get done() { return this.more <= 8 && this.ways.some(w => w.done) }
  move(to: Pt) {
    if (this.ways.some(w => w.done)) { if (this.at) this.more += dist(this.at, to); this.at = to } else for (const w of this.ways) w.move(to)
  }
  /** The finger left the screen: was it a whole stroke, a part of one, or something else? */
  lift(cancel = false): Lifted {
    this.at = null
    if (this.more > 8 && !cancel) { this.more = 0; this.ways = this.ways.map(w => new Way(w.strokes)); return 'miss' }
    this.more = 0; const r = this.ways.map(w => w.lift(cancel))
    return r.includes('done') ? 'done' : r.includes('part') ? 'part' : r.includes('miss') ? 'miss' : null
  }
}
