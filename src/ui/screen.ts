import { smooth, STROKES, Tracer, type Pt } from '../activities/strokes'

const ICON: Record<string, string> = {
  play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  map: '<path d="M9 5L4 7.2v12L9 17l6 2.2 5-2.2V5l-5 2.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 5v12M15 7.2v12" stroke="currentColor" stroke-width="2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor"/><path d="M8 11V8.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  story: '<path d="M12 7c-2-1.6-4.6-2-8-2v12.5c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V5c-3.4 0-6 .4-8 2zM12 7v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  trace: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  hunt: '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  build: '<rect x="3.5" y="8" width="7.5" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="8" width="7.5" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>',
}
const svg = (n: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`
export type Step = 'story' | 'trace' | 'hunt' | 'build'
const STEPS: [Step, string][] = [['story', 'סיפור'], ['trace', 'כתיבה'], ['hunt', 'ציד צלילים'], ['build', 'קוראות']]
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent?.append(e); return e }
const button = (cls: string, label: string, html: string, parent?: HTMLElement) => { const b = el('button', cls, parent, html); b.type = 'button'; b.setAttribute('aria-label', label); return b }

export interface Stop { id: string; tint: string; state: 'done' | 'next' | 'open' | 'closed' }

export class Screen {
  private root = document.querySelector<HTMLElement>('#ui')!
  private note = document.querySelector<HTMLElement>('#note')!
  private bar = el('div', 'bar', this.root)
  private ear = button('round', 'לשמוע שוב', svg('ear'), this.bar)
  private steps = el('div', 'steps', this.bar)
  private map = button('round', 'לבחור אות', svg('map'), this.bar)
  private close = button('round', 'לצאת לטייל', svg('close'), this.bar)
  private card = el('section', 'card', this.root)
  private again = button('again', 'לשחק באות', '', this.root)
  onAgain = () => {}
  onExit = () => {}
  onRepeat = () => {}
  onMap = () => {}
  constructor() {
    this.bar.hidden = this.card.hidden = this.again.hidden = true
    this.ear.onclick = () => this.onRepeat(); this.close.onclick = () => this.onExit(); this.again.onclick = () => this.onAgain(); this.map.onclick = () => this.onMap()
    for (const [, name] of STEPS) { const d = el('span', 'step', this.steps); d.title = name }
  }
  say(text: string) { this.note.textContent = text }
  tint(c: string) { this.root.style.setProperty('--tint', c) }

  /** The first tap also lets the browser play sound. */
  start(): Promise<void> {
    const b = button('start', 'בואי נשחק', svg('play'), this.root)
    b.focus()
    return new Promise(done => { b.onclick = () => { b.remove(); this.bar.hidden = false; this.activity(null); done() } })
  }
  activity(step: Step | null) {
    const at = STEPS.findIndex(s => s[0] === step)
    this.steps.hidden = this.close.hidden = !step; this.map.hidden = !!step
    ;[...this.steps.children].forEach((d, i) => { d.innerHTML = svg(STEPS[i][0]); d.className = 'step' + (i < at ? ' past' : i === at ? ' now' : '') })
    if (!step) this.clear()
  }
  /** All letters in class order. Closed ones open later. */
  letters(stops: Stop[], pick: (id: string) => void) {
    const card = this.open('map'), grid = el('div', 'stops', card)
    this.map.innerHTML = svg('close'); this.map.setAttribute('aria-label', 'לסגור')
    for (const s of stops) {
      const b = button(`stop ${s.state}`, `האות ${s.id}`, s.state === 'closed' ? svg('lock') : s.id, grid)
      b.style.setProperty('--c', s.tint); b.disabled = s.state === 'closed'; b.onclick = () => pick(s.id)
    }
  }
  /** A soft curtain while she is carried to a far place. */
  async curtain(change: () => void) {
    const v = el('div', 'veil', this.root); void v.offsetWidth; v.classList.add('on')
    await new Promise(r => setTimeout(r, 380)); change(); await new Promise(r => setTimeout(r, 260)); v.classList.remove('on'); setTimeout(() => v.remove(), 420)
  }
  offer(letter: string | null) { this.again.hidden = !letter; if (letter && this.again.dataset.l !== letter) { this.again.dataset.l = letter; this.again.innerHTML = `${svg('play')}<b>${letter}</b>` } }
  clear() { this.map.innerHTML = svg('map'); this.map.setAttribute('aria-label', 'לבחור אות'); this.card.hidden = true; this.card.className = 'card'; this.card.replaceChildren() }
  private open(cls: string) { this.clear(); this.card.className = `card ${cls}`; this.card.hidden = false; return this.card }

  /** Write the letter with a finger. `guided` shows arrows and a moving light. */
  trace(letter: string, guided: boolean, signal: AbortSignal, onStroke: (n: number) => void, onStuck: () => void): Promise<void> {
    const card = this.open('trace'), cv = el('canvas', '', card), c = cv.getContext('2d')!, t = new Tracer(letter)
    cv.setAttribute('aria-label', `כתיבת האות ${letter} עם האצבע`); cv.setAttribute('role', 'img')
    const tint = getComputedStyle(this.root).getPropertyValue('--tint') || '#7c4dff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const plain = STROKES[letter].map(smooth)
    let raf = 0, idle = performance.now(), told = false, finger = false
    const line = (pts: Pt[], w: number, col: string, dash: number[] = []) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash); c.stroke() }
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const size = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2))
      if (size && cv.width !== size) cv.width = cv.height = size
      c.setTransform(size / 112, 0, 0, size / 112, size * 6 / 112, size * 6 / 112); c.clearRect(-6, -6, 112, 112); c.lineCap = c.lineJoin = 'round'
      for (const s of plain) line(s, 17, '#e9e2f3')
      if (guided) for (const s of plain) line(s, 1.1, '#b9adcf', [1.5, 4])
      plain.forEach((s, i) => { if (i < t.stroke) line(s, 16, tint) })
      if (!t.done) {
        const s = plain[t.stroke], from = s[t.reached]
        if (t.reached) line(s.slice(0, t.reached + 1), 16, tint)
        if (guided) {
          for (const f of [0.35, 0.7]) { const i = Math.round((s.length - 1) * f); if (i > t.reached + 3) arrow(s[i], s[Math.min(i + 2, s.length - 1)]) }
          if (!finger && !calm) { const k = ((now - idle) / 1700) % 1.25, i = Math.min(s.length - 1, Math.round(t.reached + (s.length - 1 - t.reached) * Math.min(1, k))); dot(s[i], 5, '#ffffffcc'); dot(s[i], 3.4, '#ffc93c') }
        }
        dot(from, 6.4, '#fff'); dot(from, 4.8, '#19b56b')
        if (plain.length > 1 && !t.reached) { c.fillStyle = '#fff'; c.font = '700 7px Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(t.stroke + 1), from[0], from[1] + 0.5) }
        if (now - idle > 11000 && !told) { told = true; onStuck() }
      }
    }
    const dot = (p: Pt, r: number, col: string) => { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = col; c.fill() }
    const arrow = (p: Pt, q: Pt) => { c.save(); c.translate(...p); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.beginPath(); c.moveTo(-2.5, -3.6); c.lineTo(3, 0); c.lineTo(-2.5, 3.6); c.setLineDash([]); c.lineWidth = 2.3; c.strokeStyle = '#7d6ba3'; c.stroke(); c.restore() }
    return new Promise(done => {
      const finish = () => { cancelAnimationFrame(raf); signal.removeEventListener('abort', finish); done() }
      const at = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 112 - 6, (e.clientY - r.top) / r.height * 112 - 6] }
      const go = (e: PointerEvent) => {
        if (t.done) return
        const was = t.reached
        for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (!t.done && t.move(at(x))) onStroke(t.stroke)
        if (t.reached !== was) { idle = performance.now(); told = false }
        if (t.done) { cv.classList.add('won'); setTimeout(finish, 900) }
      }
      cv.onpointerdown = e => { if (!e.isPrimary) return; try { cv.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } finger = true; t.lift(); go(e) }
      cv.onpointermove = e => { if (finger && e.isPrimary) go(e) }
      cv.onpointerup = cv.onpointercancel = () => { finger = false; t.lift(); idle = performance.now() }
      signal.addEventListener('abort', finish); raf = requestAnimationFrame(draw)
    })
  }

  /** Put the pieces in order, from right to left. `slots` may hold ready pieces. */
  build(pieces: string[], tiles: string[], signal: AbortSignal, cb: { right(i: number): void; wrong(tile: string, i: number): void }): Promise<void> {
    const card = this.open('build'), row = el('div', 'slots', card), tray = el('div', 'tiles', card)
    const slots = pieces.map(() => el('span', 'slot', row)); let i = 0
    slots[0].classList.add('next')
    return new Promise(done => {
      signal.addEventListener('abort', () => done(), { once: true })
      for (const text of tiles) {
        const b = button('tile', text, text, tray)
        b.onclick = () => {
          if (i >= pieces.length) return
          if (text !== pieces[i]) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); slots[i].dataset.hint = pieces[i]; cb.wrong(text, i); return }
          slots[i].textContent = text; slots[i].classList.add('full'); slots[i].classList.remove('next'); b.disabled = true; b.classList.add('used'); cb.right(i); i++
          slots[i]?.classList.add('next'); if (i === pieces.length) setTimeout(done, 700)
        }
      }
    })
  }
  /** Choose the letter that makes the sound; it then joins its vowel. */
  syllable(letters: string[], target: string, joined: string, signal: AbortSignal, cb: { right(): void; wrong(letter: string): void }): Promise<void> {
    const card = this.open('build'), row = el('div', 'slots', card), slot = el('span', 'slot big next', row), tray = el('div', 'tiles', card)
    slot.innerHTML = `<i>${'\u25CC' + '\u05B8'}</i>`
    return new Promise(done => {
      signal.addEventListener('abort', () => done(), { once: true })
      let over = false
      for (const x of letters) {
        const b = button('tile', x, x, tray)
        b.onclick = () => {
          if (over) return
          if (x !== target) { b.classList.add('no'); b.disabled = true; setTimeout(() => b.classList.add('used'), 500); cb.wrong(x); return }
          over = true; b.classList.add('used'); slot.textContent = joined; slot.classList.add('full'); slot.classList.remove('next'); cb.right(); setTimeout(done, 1500)
        }
      }
    })
  }
  light(i: number) { [...this.card.querySelectorAll('.slot')].forEach((s, n) => s.classList.toggle('lit', n === i || i < 0)) }
  word(text: string) { const c = this.open('word'); el('strong', '', c).textContent = text }
}
