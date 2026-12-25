import { strip } from '../learning/hebrew'
import { smooth, strokesOf, Tracer, type Pt } from '../activities/strokes'

const ICON: Record<string, string> = {
  play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  map: '<path d="M9 5L4 7.2v12L9 17l6 2.2 5-2.2V5l-5 2.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 5v12M15 7.2v12" stroke="currentColor" stroke-width="2"/>',
  top: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
  walk: '<circle cx="12" cy="6" r="3" fill="currentColor"/><path d="M12 10c-3 0-4 3-4.5 9h9C16 13 15 10 12 10z" fill="currentColor"/>',
  turn: '<path d="M19 12a7 7 0 1 1-2.3-5.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M17.8 2.8v4.8H13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  compass: '<path d="M12 2.5l4 9.5H8z" fill="#e8403f"/><path d="M12 21.5L8 12h8z" fill="#b3a5cb"/>',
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

export interface Stop { id: string; /** what is written on it */ face: string; label: string; tint: string; state: 'done' | 'next' | 'open' }
export type Tab = 'letters' | 'vowels' | 'script'
const TABS: [Tab, string, string][] = [['letters', 'א', 'אותיות'], ['vowels', 'אָ', 'ניקוד'], ['script', 'א', 'אותיות כתב']]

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
  private nav = el('div', 'nav', this.root)
  private high = button('round', 'מבט מלמעלה', svg('top'), this.nav)
  private spin = button('round', 'לסובב', svg('turn'), this.nav)
  private north = button('round', 'לחזור למבט הרגיל', svg('compass'), this.nav)
  onTop = () => {}
  onTurn = () => {}
  onStraight = () => {}
  onAgain = () => {}
  onExit = () => {}
  onRepeat = () => {}
  onMap = () => {}
  constructor() {
    this.high.onclick = () => this.onTop(); this.spin.onclick = () => this.onTurn(); this.north.onclick = () => this.onStraight(); this.nav.hidden = true
    this.bar.hidden = this.card.hidden = this.again.hidden = true
    this.ear.onclick = () => this.onRepeat(); this.close.onclick = () => this.onExit(); this.again.onclick = () => this.onAgain(); this.map.onclick = () => this.onMap()
  }
  /** The buttons for looking around. The needle always shows where north is. */
  looking(show: boolean, top: boolean, turned: boolean, yaw: number) {
    this.nav.hidden = !show; if (!show) return
    if (this.high.dataset.on !== String(top)) { this.high.dataset.on = String(top); this.high.innerHTML = svg(top ? 'walk' : 'top'); this.high.setAttribute('aria-label', top ? 'לחזור ללכת' : 'מבט מלמעלה') }
    this.north.hidden = !turned; (this.north.firstElementChild as SVGElement).style.transform = `rotate(${yaw}rad)`
  }
  say(text: string) { this.note.textContent = text }
  tint(c: string) { this.root.style.setProperty('--tint', c) }

  /** The first tap also lets the browser play sound. */
  start(): Promise<void> {
    const b = button('start', 'בואי נשחק', svg('play'), this.root)
    b.focus()
    return new Promise(done => { b.onclick = () => { b.remove(); this.bar.hidden = false; this.activity(null); done() } })
  }
  /** `plan` = the steps of this lesson, when it does not have all four. */
  activity(step: Step | null, plan: Step[] = STEPS.map(s => s[0])) {
    const list = STEPS.filter(s => plan.includes(s[0])), at = list.findIndex(s => s[0] === step)
    this.steps.hidden = this.close.hidden = !step; this.map.hidden = !!step
    this.steps.replaceChildren(...list.map(([, name]) => { const d = el('span', 'step'); d.title = name; return d }))
    ;[...this.steps.children].forEach((d, i) => { d.innerHTML = svg(list[i][0]); d.className = 'step' + (i < at ? ' past' : i === at ? ' now' : '') })
    if (!step) this.clear()
  }
  /** The chooser: print letters, vowel marks and handwriting, each on its own tab. */
  letters(tab: Tab, stops: Stop[], pick: (id: string) => void, turn: (tab: Tab) => void) {
    const card = this.open('map'), tabs = el('div', 'tabs', card), grid = el('div', `stops ${tab}`, card)
    this.map.innerHTML = svg('close'); this.map.setAttribute('aria-label', 'לסגור')
    for (const [id, face, label] of TABS) { const b = button(`tab ${id}`, label, `<b>${face}</b><span>${label}</span>`, tabs); b.setAttribute('aria-pressed', String(id === tab)); b.onclick = () => turn(id) }
    for (const s of stops) {
      const b = button(`stop ${s.state}`, s.label, s.face, grid)
      b.style.setProperty('--c', s.tint); b.onclick = () => pick(s.id)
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
    cv.setAttribute('aria-label', `כתיבת האות ${letter.at(-1)} עם האצבע`); cv.setAttribute('role', 'img')
    const tint = getComputedStyle(this.root).getPropertyValue('--tint') || '#7c4dff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const plain = strokesOf(letter).map(smooth), thick = letter[0] === 'k' ? 11 : 17, ink = thick - 1
    let raf = 0, idle = performance.now(), told = false, finger = false
    const line = (pts: Pt[], w: number, col: string, dash: number[] = []) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash); c.stroke() }
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const size = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2))
      if (size && cv.width !== size) cv.width = cv.height = size
      c.setTransform(size / 112, 0, 0, size / 112, size * 6 / 112, size * 6 / 112); c.clearRect(-6, -6, 112, 112); c.lineCap = c.lineJoin = 'round'
      for (const s of plain) line(s, thick, '#e9e2f3')
      if (guided) for (const s of plain) line(s, 1.1, '#b9adcf', [1.5, 4])
      plain.forEach((s, i) => { if (i < t.stroke) line(s, ink, tint) })
      if (!t.done) {
        const s = plain[t.stroke], from = s[t.reached]
        if (t.reached) line(s.slice(0, t.reached + 1), ink, tint)
        if (guided) {
          for (const f of [0.35, 0.7]) { const i = Math.round((s.length - 1) * f); if (i > t.reached + 3) arrow(s[i], s[Math.min(i + 2, s.length - 1)]) }
          if (!finger && !calm) { const k = (Math.max(0, now - idle) / 1700) % 1.25, i = Math.min(s.length - 1, Math.round(t.reached + (s.length - 1 - t.reached) * Math.min(1, k))); dot(s[i], 5, '#ffffffcc'); dot(s[i], 3.4, '#ffc93c') }
        }
        dot(from, thick * 0.38, '#fff'); dot(from, thick * 0.28, '#19b56b')
        if (plain.length > 1 && !t.reached) { c.fillStyle = '#fff'; c.font = `700 ${thick * 0.41}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(t.stroke + 1), from[0], from[1] + 0.5) }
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
  build(pieces: string[], tiles: string[], signal: AbortSignal, cb: { right(i: number): void; wrong(tile: string, i: number): void }, model?: string): Promise<void> {
    const card = this.open(model ? 'build ktav' : 'build')
    if (model) el('p', 'model', card).textContent = model // the printed word she copies into handwriting
    const row = el('div', 'slots', card), tray = el('div', 'tiles', card)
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
  /** Choose the piece that fits; it then fills the frame. `start` is what the frame shows before. */
  choose(options: string[], target: string, joined: string, signal: AbortSignal, cb: { right(): void; wrong(option: string): void }, look: { start?: string; frame?: string; tiles?: string } = {}): Promise<void> {
    const card = this.open('build'), row = el('div', 'slots', card), slot = el('span', `slot big next ${look.frame ?? ''}`, row), tray = el('div', `tiles ${look.tiles ?? ''}`, card)
    slot.innerHTML = look.start ?? `<i>${'\u25CC' + '\u05B8'}</i>`
    return new Promise(done => {
      signal.addEventListener('abort', () => done(), { once: true })
      let over = false
      for (const x of options) {
        const b = button('tile', x, x, tray)
        b.onclick = () => {
          if (over) return
          if (x !== target) { b.classList.add('no'); b.disabled = true; setTimeout(() => b.classList.add('used'), 500); cb.wrong(x); return }
          over = true; b.classList.add('used'); if (joined) { slot.className = `slot big full ${look.tiles ?? ''}`; slot.textContent = joined } else slot.classList.add('full'); slot.classList.remove('next'); cb.right(); setTimeout(done, 1500)
        }
      }
    })
  }
  /** Meet something new: big figures side by side. With `bare`, only what was added to the letter is coloured. */
  meet(figures: { text: string; bare?: string; cls?: string }[]) {
    const card = this.open('meet')
    for (const f of figures) { const d = el('div', `figure ${f.cls ?? ''}`, card); el('b', '', d).textContent = f.text; if (f.bare) el('b', 'bare', d).textContent = f.bare }
  }
  light(i: number) { [...this.card.querySelectorAll('.slot')].forEach((s, n) => s.classList.toggle('lit', n === i || i < 0)) }
  word(text: string, script = false) { const c = this.open('word'); el('strong', '', c).textContent = text; if (script) el('strong', 'ktav', c).textContent = strip(text) }
}
