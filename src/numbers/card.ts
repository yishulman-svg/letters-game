import type { Note, Reading } from '../activities/penmanship'
import { read } from '../activities/reader'
import { smooth, strokesOf, type Pt } from '../activities/strokes'
import { svg, type Screen } from '../ui/screen'
import { answerOf, written } from './plan'
import type { Task } from './content'

/** The card at the bottom of an exercise: what is asked, a picture when wanted, and answers to press or a page to write on. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent?.append(e); return e }
const button = (cls: string, label: string, html: string, parent: HTMLElement) => { const b = el('button', cls, parent, html); b.type = 'button'; b.setAttribute('aria-label', label); return b }
const DOT = ['#e8403f', '#3f7df5']

/** Two rows of five: ten can be seen at a glance. Numbers above ten get a second frame. */
export function frame(t: Task): string {
  const all = t.kind === 'add' ? t.a + t.b : t.a, frames = Math.max(1, Math.ceil(all / 10)), S = 30
  let out = ''
  for (let f = 0; f < frames; f++) for (let i = 0; i < 10; i++) {
    const n = f * 10 + i, x = 4 + f * (5 * S + 14) + (i % 5) * S, y = 4 + Math.floor(i / 5) * S
    out += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#fff" stroke="#cbbfe0" stroke-width="2"/>`
    if (n < all) out += `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="10.500" fill="${t.kind === 'add' && n >= t.a ? DOT[1] : DOT[0]}"${t.kind === 'sub' && n >= t.a - t.b ? ' opacity=".28"' : ''}/>`
    if (t.kind === 'sub' && n < all && n >= t.a - t.b) out += `<path d="M${x + 6} ${y + S - 6}L${x + S - 6} ${y + 6}" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>`
  }
  return `<svg viewBox="0 0 ${8 + frames * 5 * S + (frames - 1) * 14} ${8 + 2 * S}" role="img" aria-label="ציור של התרגיל">${out}</svg>`
}
/** A number line with one jump for every step. The place where the jumps end is marked, not named. */
export function line(t: Task): string {
  const top = Math.max(t.a, answerOf(t)) > 10 ? 20 : 10, from = top === 20 && Math.min(t.a, answerOf(t)) >= 5 ? 5 : 0, W = 300 / (top - from), X = (n: number) => 12 + (n - from) * W, end = answerOf(t)
  let out = `<path d="M6 52H318" stroke="#7d6ba3" stroke-width="2.500" stroke-linecap="round"/>`
  for (let n = from; n <= top; n++) out += `<path d="M${X(n)} 47v10" stroke="#7d6ba3" stroke-width="2"/>${n === end ? `<circle cx="${X(n)}" cy="66" r="8" fill="#fff1cf" stroke="#ffb52e" stroke-width="2"/>` : `<text x="${X(n)}" y="71" font-size="13" font-weight="700" text-anchor="middle" fill="${n === t.a ? DOT[0] : '#4a3b70'}">${n}</text>`}`
  const s = t.kind === 'sub' ? -1 : 1
  for (let i = 0; i < t.b; i++) { const p = X(t.a + s * i), q = X(t.a + s * (i + 1)); out += `<path d="M${p} 44Q${(p + q) / 2} 8 ${q} 44" fill="none" stroke="${DOT[1]}" stroke-width="3" stroke-linecap="round"/>` }
  return `<svg viewBox="0 0 324 80" role="img" aria-label="ישר מספרים">${out}<circle cx="${X(t.a)}" cy="52" r="6" fill="${DOT[0]}"/></svg>`
}

const svgOf = (w: number, h: number, label: string, body: string) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`
/** Tens as rods of ten, ones as single squares. In adding, the second number is blue; in taking away, what goes is crossed out. */
export function blocks(t: Task): string {
  const rod = (x: number, c: string, off: boolean) => { let s = ''; for (let i = 0; i < 10; i++) s += `<rect x="${x}" y="${4 + i * 8}" width="12" height="8" fill="${c}"${off ? ' opacity=".25"' : ''} stroke="#fff" stroke-width="1"/>`; return s + (off ? `<path d="M${x - 1} 82L${x + 13} 6" stroke="#2b2140" stroke-width="2.500" stroke-linecap="round"/>` : '') }
  const one = (x: number, y: number, c: string, off: boolean) => `<rect x="${x}" y="${y}" width="13" height="13" rx="2" fill="${c}"${off ? ' opacity=".25"' : ''}/>${off ? `<path d="M${x} ${y + 13}L${x + 13} ${y}" stroke="#2b2140" stroke-width="2.500" stroke-linecap="round"/>` : ''}`
  let out = '', x = 6
  const put = (n: number, c: string, away = 0) => {
    // Trade one rod for ten squares when the units do not cover the subtraction.
    const borrow = away % 10 > n % 10 ? 1 : 0
    const tens = Math.floor(n / 10) - borrow, ones = n % 10 + borrow * 10
    for (let i = 0; i < tens; i++) { out += rod(x, c, i >= tens - Math.floor(away / 10)); x += i === 4 ? 21 : 16 }
    if (tens) x += 5
    for (let i = 0; i < ones; i++) out += one(x + Math.floor(i / 5) * 17, 4 + (i % 5) * 16, c, i >= ones - away % 10)
    x += Math.ceil(ones / 5) * 17
  }
  if (t.kind === 'sub') put(t.a, DOT[0], t.b); else { put(t.a, DOT[0]); if (t.kind !== 'count') { x += 14; put(t.b, DOT[1]) } }
  return svgOf(Math.max(x + 4, 150), 90, 'עשרות ויחידות', out)
}
/** Jumps on an empty number line: first the tens, then the ones. Only the start and the size of the jumps are written. */
export function jumps(t: Task): string {
  const tens = Math.floor(t.b / 10), ones = t.b % 10, sum = tens * 34 + ones * 15, s = t.kind === 'sub' ? -1 : 1, W = Math.max(200, sum + 80), y = 58; let x = s > 0 ? 40 : W - 40, out = `<path d="M8 ${y}H${W - 8}" stroke="#7d6ba3" stroke-width="2.500" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="${DOT[0]}"/><text x="${x}" y="${y + 20}" font-size="15" font-weight="700" text-anchor="middle" fill="${DOT[0]}">${t.a}</text>`
  for (let i = 0; i < tens + ones; i++) { const w = i < tens ? 34 : 15, to = x + s * w; out += `<path d="M${x} ${y - 5}Q${(x + to) / 2} ${y - (i < tens ? 52 : 28)} ${to} ${y - 5}" fill="none" stroke="${i < tens ? DOT[1] : '#ff8a1f'}" stroke-width="3" stroke-linecap="round"/>`; if (i < tens) out += `<text x="${(x + to) / 2}" y="${y - 34}" font-size="11" font-weight="700" text-anchor="middle" fill="#4a3b70">${s > 0 ? '+' : '−'}10</text>`; x = to }
  return svgOf(W, 84, 'קפיצות על ישר מספרים', out + `<circle cx="${x}" cy="${y + 14}" r="8" fill="#fff1cf" stroke="#ffb52e" stroke-width="2"/>`)
}
/** The number and its neighbours. The one that is asked for is empty. `now`: the one that is being counted. */
export function strip(t: Task, wide = true, now = -1, shown = false): string {
  const hidden = answerOf(t), a = Math.min(t.a, hidden), ns = (wide ? [a - 2, a - 1, a, a + 1, a + 2, a + 3] : [a, a + 1]).filter(n => n >= 0 && n <= 100), S = 50
  const W = Math.max(240, ns.length * S + 8)
  return svgOf(W, 58, 'מספרים לפי הסדר', `<g transform="translate(${(W - ns.length * S - 8) / 2} 0)">` + ns.map((n, i) => { const gap = n === hidden && !shown; return `<rect x="${4 + i * S + 2}" y="5" width="${S - 4}" height="48" rx="10" fill="${gap ? '#fff1cf' : n === now ? '#c9f0dc' : '#fff'}" stroke="${gap ? '#ffb52e' : '#cbbfe0'}" stroke-width="2.500"${gap ? ' stroke-dasharray="6 5"' : ''}/><text x="${4 + i * S + S / 2}" y="37" font-size="22" font-weight="700" text-anchor="middle" fill="${gap ? '#b3a5cb' : n === t.a ? DOT[0] : '#4a3b70'}">${gap ? '?' : n}</text>` }).join('') + '</g>')
}
/** A pin somewhere between 0 and 100. Only the whole tens are marked. */
export function pin(n: number): string {
  const X = (v: number) => 16 + v * 2.9; let out = `<path d="M10 56H312" stroke="#7d6ba3" stroke-width="2.500" stroke-linecap="round"/>`
  for (let v = 0; v <= 100; v += 10) out += `<path d="M${X(v)} ${v % 50 ? 51 : 47}v${v % 50 ? 10 : 18}" stroke="#7d6ba3" stroke-width="2"/>${v % 50 ? '' : `<text x="${X(v)}" y="80" font-size="14" font-weight="700" text-anchor="middle" fill="#4a3b70">${v}</text>`}`
  return svgOf(324, 86, 'ישר מספרים עד מאה', out + `<path d="M${X(n)} 54C${X(n) - 15} 34 ${X(n) - 13} 14 ${X(n)} 14S${X(n) + 15} 34 ${X(n)} 54Z" fill="${DOT[0]}"/><circle cx="${X(n)}" cy="28" r="5" fill="#fff"/>`)
}
/** A picture that fits the size of the numbers. */
export function draw(t: Task, other: boolean): string {
  if (t.kind === 'order') return strip(t)
  const top = Math.max(t.a, t.b, answerOf(t))
  if (t.kind === 'compare') return blocks(t)
  return top <= 20 && t.b < 10 ? (other && t.kind !== 'count' ? line(t) : frame(t)) : other && t.kind !== 'count' ? jumps(t) : blocks(t)
}
export const SIGNS = [['<', -1], ['=', 0], ['>', 1]] as const

export type Answer = number | 'help' | 'unclear'
export class SumCard {
  private card: HTMLElement
  private eq: HTMLElement
  private box: HTMLElement | null = null
  private picture: HTMLElement
  private tray: HTMLElement
  private help: HTMLButtonElement | null = null
  private wait: ((a: Answer) => void) | null = null
  constructor(screen: Screen, private signal: AbortSignal, cls = '') {
    this.card = screen.open(`sums ${cls}`); this.eq = el('div', 'eq', this.card); this.eq.dir = 'ltr'; this.picture = el('div', 'picture', this.card); this.tray = el('div', 'tiles', this.card)
    this.eq.hidden = this.picture.hidden = this.tray.hidden = true
  }
  /** The upper edge of the card on the screen. */
  get top() { return this.card.isConnected && !this.card.hidden && this.card.classList.contains('sums') ? this.card.getBoundingClientRect().top : innerHeight - 110 }
  /** The exercise in digits, with a frame for the answer. A bare number has no frame. `sign`: the frame is between the two numbers. */
  exercise(t: Task | null, frame = true, sign = false) {
    this.eq.hidden = !t; if (!t) return
    this.eq.textContent = sign ? `${t.a} ` : written(t); this.box = null
    if (sign) { this.box = el('span', 'answer', this.eq, '?'); this.eq.append(` ${t.b}`) } else if (frame && t.kind !== 'count') { this.eq.append(' = '); this.box = el('span', 'answer', this.eq, '?') }
    this.eq.classList.toggle('long', this.eq.textContent!.length > 9)
  }
  draw(html: string | null) { this.picture.hidden = !html; this.picture.innerHTML = html ?? '' }
  /** Answers to press, smallest first, as on the number line. `sides`: in the order they lie on the table. `names`: what is written on them. */
  choices(options: number[], sides = false, names?: Map<number, string>) {
    this.tray.hidden = false; this.tray.className = 'tiles'; this.tray.dir = 'ltr'; this.tray.replaceChildren()
    for (const n of sides ? options : [...options].sort((a, b) => a - b)) { const name = names?.get(n) ?? String(n), b = button('tile', { '<': 'קטן מ', '>': 'גדול מ', '=': 'שווה' }[name] ?? name, name.replace('<', '&lt;'), this.tray); b.dataset.n = String(n); b.onclick = () => this.answer(n) }
  }
  offerHelp() { this.help ??= button('hint', 'לראות עם חפצים', svg('do'), this.card); this.help.hidden = false; this.help.onclick = () => this.answer('help') }
  noHelp() { if (this.help) this.help.hidden = true }
  /** The green button: "I have finished". */
  ready() { this.tray.hidden = false; this.tray.className = 'tiles'; const b = button('ok', 'סיימתי', svg('ok'), this.tray); this.tray.replaceChildren(b); b.onclick = () => this.answer(0) }
  private answer(a: Answer) { const f = this.wait; this.wait = null; f?.(a) }
  /** The next thing she presses or writes. */
  next(): Promise<Answer> { return new Promise((ok, no) => { if (this.signal.aborted) return no(new Error('left')); this.signal.addEventListener('abort', () => no(new Error('left')), { once: true }); this.wait = ok }) }
  wrong(n: number) { const b = this.tray.querySelector<HTMLButtonElement>(`[data-n="${n}"]`); if (b) { b.classList.add('no'); b.disabled = true; setTimeout(() => b.classList.add('used'), 500) } }
  right(n: number, name = String(n)) { if (this.box) { this.box.textContent = name; this.box.classList.add('full') } for (const b of this.tray.querySelectorAll<HTMLButtonElement>('.tile')) { b.disabled = true; if (b.dataset.n === String(n)) b.classList.add('yes'); else b.classList.add('used') } this.noHelp() }
  /** How she wrote the last answer: her own lines, and what was read, one for each digit. */
  hand: { lines: Pt[][]; read: Reading }[] = []
  /** An empty page with one square for each digit. Nothing is read until she says that she has finished, so she may stop and think. `right`: what should be there. */
  page(right: number) {
    const digits = String(right).length; this.hand = []
    this.tray.hidden = false; this.tray.className = 'tiles pad'; this.tray.dir = 'ltr'; this.tray.replaceChildren()
    const cv = el('canvas', '', this.tray), again = button('wipe', 'למחוק ולכתוב שוב', svg('turn'), this.tray), end = button('ok', 'סיימתי', svg('ok'), this.tray), c = cv.getContext('2d')!; cv.style.aspectRatio = String(digits); cv.style.setProperty('--d', String(digits)); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'דף לכתיבת התשובה עם האצבע')
    const lines: Pt[][][] = Array.from({ length: digits }, () => []), tint = '#7c4dff'; let now: Pt[] | null = null, at = 0, reading = false
    const draw = () => {
      end.disabled = !!now || reading || lines.some(l => !l.length)
      const h = Math.round(cv.clientHeight * Math.min(devicePixelRatio, 2)); if (!h) return; if (cv.height !== h) { cv.height = h; cv.width = h * digits }
      c.setTransform(h / 100, 0, 0, h / 100, 0, 0); c.clearRect(0, 0, 100 * digits, 100); c.lineCap = c.lineJoin = 'round'
      for (let i = 0; i < digits; i++) { c.fillStyle = '#fff'; c.strokeStyle = '#cbbfe0'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.roundRect(i * 100 + 4, 4, 92, 92, 14); c.fill(); c.stroke(); c.setLineDash([]); c.strokeStyle = tint; c.lineWidth = 9; for (const l of lines[i]) { c.beginPath(); l.forEach(([x, y], n) => n ? c.lineTo(x + i * 100, y) : c.moveTo(x + i * 100, y)); if (l.length === 1) c.lineTo(l[0][0] + i * 100 + 0.1, l[0][1]); c.stroke() } }
    }
    const spot = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100 * digits, (e.clientY - r.top) / r.height * 100] }
    end.onclick = async () => {
      if (reading) return; reading = true; end.disabled = true
      const mine = lines.map(l => l.map(s => [...s])), all = await read(mine, [...String(right)].map(Number)); reading = false; draw()
      if (this.signal.aborted || !cv.isConnected) return
      if (all.some(d => !d?.sure)) return this.answer('unclear')
      this.hand = all.map((r, i) => ({ lines: mine[i], read: r! })); this.answer(all.reduce((s, d) => s * 10 + d!.digit, 0))
    }
    cv.onpointerdown = e => { if (!e.isPrimary || !this.wait || reading) return; try { cv.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } const p = spot(e); at = Math.min(digits - 1, Math.max(0, Math.floor(p[0] / 100))); now = [[p[0] - at * 100, p[1]]]; lines[at].push(now); draw() }
    cv.onpointermove = e => { if (!now || !e.isPrimary) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(x); now.push([p[0] - at * 100, p[1]]) } draw() }
    cv.onpointerup = e => { if (!now || !e.isPrimary) return; now = null; draw() }
    cv.onpointercancel = e => { if (!now || !e.isPrimary) return; lines[at].splice(lines[at].indexOf(now), 1); now = null; draw() } // the device took the finger away: this line was not hers
    const wipe = () => { now = null; for (const l of lines) l.length = 0; draw() }
    again.onclick = wipe; requestAnimationFrame(draw); const watch = new ResizeObserver(draw); watch.observe(cv); this.signal.addEventListener('abort', () => watch.disconnect(), { once: true })
    return { wipe }
  }
}
/** Beside her own digit, the same one is written slowly the way it is taught. She goes on whenever she likes, or tries it herself. True: she wants to try. */
export function showHow(screen: Screen, signal: AbortSignal, digit: number, mine: Pt[][], note: Note): Promise<boolean> {
  const card = screen.open(`hand ${note}`), row = el('div', 'pages', card); row.dir = 'rtl'
  const box = (cls: string, label: string, body: string) => el('div', cls, row, `<svg viewBox="0 0 100 100" role="img" aria-label="${label}">${body}</svg>`)
  const d = (l: Pt[]) => 'M' + (l.length < 2 ? [...l, ...l] : l).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), long = (l: Pt[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0)
  const dot = (p: Pt) => `<circle class="begin" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6.500"/>`
  box('mine', 'הספרה שכתבת', mine.map(l => `<path d="${d(l)}"/>`).join('') + (note === 'way' ? dot(mine[0][0]) : ''))
  el('span', 'to', row, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5.500l-6.500 6.500 6.500 6.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')
  const neat = strokesOf(`d${digit}`).map(smooth); let at = 0.5
  box('neat', `כך כותבים ${digit}`, neat.map(l => `<path class="pale" d="${d(l)}"/>`).join('') + neat.map(l => { const n = long(l), t = n / 62, out = `<path class="pen" d="${d(l)}" style="--n:${n.toFixed(0)};animation-duration:${t.toFixed(2)}s;animation-delay:${at.toFixed(2)}s"/>`; at += t + 0.35; return out }).join('') + dot(neat[0][0]))
  const keys = el('div', 'tiles', card), more = button('tile again-pen', 'לנסות לכתוב', `${svg('trace')}<b>לְנַסּוֹת</b>`, keys), on = button('ok', 'להמשיך', svg('ok'), keys)
  return new Promise((ok, no) => { if (signal.aborted) return no(new Error('left')); signal.addEventListener('abort', () => no(new Error('left')), { once: true }); more.onclick = () => ok(true); on.onclick = () => ok(false) })
}
