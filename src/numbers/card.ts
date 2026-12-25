import { readDigit } from '../activities/digits'
import type { Pt } from '../activities/strokes'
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
  const top = Math.max(t.a, answerOf(t)) > 10 ? 20 : 10, from = top === 20 ? 5 : 0, W = 300 / (top - from), X = (n: number) => 12 + (n - from) * W, end = answerOf(t)
  let out = `<path d="M6 52H318" stroke="#7d6ba3" stroke-width="2.500" stroke-linecap="round"/>`
  for (let n = from; n <= top; n++) out += `<path d="M${X(n)} 47v10" stroke="#7d6ba3" stroke-width="2"/>${n === end ? `<circle cx="${X(n)}" cy="66" r="8" fill="#fff1cf" stroke="#ffb52e" stroke-width="2"/>` : `<text x="${X(n)}" y="71" font-size="13" font-weight="700" text-anchor="middle" fill="${n === t.a ? DOT[0] : '#4a3b70'}">${n}</text>`}`
  const s = t.kind === 'sub' ? -1 : 1
  for (let i = 0; i < t.b; i++) { const p = X(t.a + s * i), q = X(t.a + s * (i + 1)); out += `<path d="M${p} 44Q${(p + q) / 2} 8 ${q} 44" fill="none" stroke="${DOT[1]}" stroke-width="3" stroke-linecap="round"/>` }
  return `<svg viewBox="0 0 324 80" role="img" aria-label="ישר מספרים">${out}<circle cx="${X(t.a)}" cy="52" r="6" fill="${DOT[0]}"/></svg>`
}

export type Answer = number | 'help' | 'unclear'
export class SumCard {
  private card: HTMLElement
  private eq: HTMLElement
  private box: HTMLElement | null = null
  private picture: HTMLElement
  private tray: HTMLElement
  private help: HTMLButtonElement | null = null
  private wait: ((a: Answer) => void) | null = null
  constructor(screen: Screen, private signal: AbortSignal) {
    this.card = screen.open('sums'); this.eq = el('div', 'eq', this.card); this.eq.dir = 'ltr'; this.picture = el('div', 'picture', this.card); this.tray = el('div', 'tiles', this.card)
    this.eq.hidden = this.picture.hidden = this.tray.hidden = true
  }
  /** The upper edge of the card on the screen. */
  get top() { return this.card.isConnected && !this.card.hidden && this.card.classList.contains('sums') ? this.card.getBoundingClientRect().top : innerHeight - 110 }
  /** The exercise in digits, with a frame for the answer. A bare number has no frame. */
  exercise(t: Task | null, frame = true) {
    this.eq.hidden = !t; if (!t) return
    this.eq.textContent = written(t); this.box = null
    if (frame && t.kind !== 'count') { this.eq.append(' = '); this.box = el('span', 'answer', this.eq, '?') }
  }
  draw(html: string | null) { this.picture.hidden = !html; this.picture.innerHTML = html ?? '' }
  /** Answers to press, smallest first, as on the number line. */
  choices(options: number[]) {
    this.tray.hidden = false; this.tray.className = 'tiles'; this.tray.dir = 'ltr'; this.tray.replaceChildren()
    for (const n of [...options].sort((a, b) => a - b)) { const b = button('tile', String(n), String(n), this.tray); b.dataset.n = String(n); b.onclick = () => this.answer(n) }
  }
  offerHelp() { this.help ??= button('hint', 'לראות עם חפצים', svg('do'), this.card); this.help.hidden = false; this.help.onclick = () => this.answer('help') }
  noHelp() { if (this.help) this.help.hidden = true }
  /** The green button: "I have finished". */
  ready() { this.tray.hidden = false; this.tray.className = 'tiles'; const b = button('ok', 'סיימתי', svg('ok'), this.tray); this.tray.replaceChildren(b); b.onclick = () => this.answer(0) }
  private answer(a: Answer) { const f = this.wait; this.wait = null; f?.(a) }
  /** The next thing she presses or writes. */
  next(): Promise<Answer> { return new Promise((ok, no) => { if (this.signal.aborted) return no(new Error('left')); this.signal.addEventListener('abort', () => no(new Error('left')), { once: true }); this.wait = ok }) }
  wrong(n: number) { const b = this.tray.querySelector<HTMLButtonElement>(`[data-n="${n}"]`); if (b) { b.classList.add('no'); b.disabled = true; setTimeout(() => b.classList.add('used'), 500) } }
  right(n: number) { if (this.box) { this.box.textContent = String(n); this.box.classList.add('full') } for (const b of this.tray.querySelectorAll<HTMLButtonElement>('.tile')) { b.disabled = true; if (b.dataset.n === String(n)) b.classList.add('yes'); else b.classList.add('used') } this.noHelp() }
  /** An empty page with one square for each digit. It is read when every square has something in it and the finger has rested. */
  page(digits: number) {
    this.tray.hidden = false; this.tray.className = 'tiles pad'; this.tray.dir = 'ltr'; this.tray.replaceChildren()
    const cv = el('canvas', '', this.tray), again = button('wipe', 'למחוק ולכתוב שוב', svg('turn'), this.tray), c = cv.getContext('2d')!; cv.style.aspectRatio = String(digits); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'דף לכתיבת התשובה עם האצבע')
    const lines: Pt[][][] = Array.from({ length: digits }, () => []), tint = '#7c4dff'; let now: Pt[] | null = null, at = 0, timer = 0
    const draw = () => {
      const h = Math.round(cv.clientHeight * Math.min(devicePixelRatio, 2)); if (!h) return; if (cv.height !== h) { cv.height = h; cv.width = h * digits }
      c.setTransform(h / 100, 0, 0, h / 100, 0, 0); c.clearRect(0, 0, 100 * digits, 100); c.lineCap = c.lineJoin = 'round'
      for (let i = 0; i < digits; i++) { c.fillStyle = '#fff'; c.strokeStyle = '#cbbfe0'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.roundRect(i * 100 + 4, 4, 92, 92, 14); c.fill(); c.stroke(); c.setLineDash([]); c.strokeStyle = tint; c.lineWidth = 9; for (const l of lines[i]) { c.beginPath(); l.forEach(([x, y], n) => n ? c.lineTo(x + i * 100, y) : c.moveTo(x + i * 100, y)); if (l.length === 1) c.lineTo(l[0][0] + i * 100 + 0.1, l[0][1]); c.stroke() } }
    }
    const spot = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100 * digits, (e.clientY - r.top) / r.height * 100] }
    const read = () => { if (!cv.isConnected) return; const all = lines.map(readDigit); if (all.some(d => !d || !d.sure)) return this.answer('unclear'); this.answer(all.reduce((s, d) => s * 10 + d!.digit, 0)) }
    cv.onpointerdown = e => { if (!e.isPrimary || !this.wait) return; clearTimeout(timer); try { cv.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } const p = spot(e); at = Math.min(digits - 1, Math.max(0, Math.floor(p[0] / 100))); now = [[p[0] - at * 100, p[1]]]; lines[at].push(now); draw() }
    cv.onpointermove = e => { if (!now || !e.isPrimary) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(x); now.push([p[0] - at * 100, p[1]]) } draw() }
    cv.onpointerup = cv.onpointercancel = e => { if (!now || !e.isPrimary) return; now = null; clearTimeout(timer); if (lines.every(l => l.length)) timer = window.setTimeout(read, 1100) }
    const wipe = () => { clearTimeout(timer); now = null; for (const l of lines) l.length = 0; draw() }
    again.onclick = wipe; requestAnimationFrame(draw); const watch = new ResizeObserver(draw); watch.observe(cv); this.signal.addEventListener('abort', () => { clearTimeout(timer); watch.disconnect() }, { once: true })
    return { wipe }
  }
}
