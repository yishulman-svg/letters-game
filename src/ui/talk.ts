import type { Pt } from '../activities/strokes'
import { ALEFBET } from '../content/order'
import { more, svg, type Screen } from './screen'

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.append(e); return e }
const button = (cls: string, label: string, html: string, parent: HTMLElement) => { const b = el('button', cls, parent, html); b.type = 'button'; b.setAttribute('aria-label', label); return b }
const until = <T>(signal: AbortSignal, run: (done: (x: T) => void) => void) => new Promise<T>((ok, no) => { if (signal.aborted) return no(new Error('left')); signal.addEventListener('abort', () => no(new Error('left')), { once: true }); run(ok) })
export interface Tile { id: string; label: string; /** a picture (data address) or a colour */ picture?: string; tint?: string; /** the word under it, or in its place */ text?: string }

/** Every answer is right: she presses the one she likes. */
export const pick = (screen: Screen, signal: AbortSignal, tiles: Tile[], cls = '') => until<string>(signal, done => {
  const card = screen.open(`talk ${cls}`); let over = false
  for (const t of tiles) {
    const b = button('tile', t.label, `${t.picture ? `<img src="${t.picture}" alt="">` : t.tint ? `<i style="background:${t.tint}"></i>` : ''}${t.text ? `<b>${t.text}</b>` : ''}`, card)
    b.onclick = () => { if (over) return; over = true; b.classList.add('yes'); setTimeout(() => done(t.id), 450) }
  }
})

const draw = (letter: Pt[][]) => `<svg viewBox="0 0 100 100" aria-hidden="true">${letter.map(s => `<path d="M${s.map(p => p.map(n => Math.round(n)).join(' ')).join('L')}"/>`).join('')}</svg>`
/** A page for one letter at a time, from right to left. What she has written stands above it. `words`: examples to look at, if she asks. */
export const spell = (screen: Screen, signal: AbortSignal, max: number, least: number, words?: string[]) => until<Pt[][][]>(signal, done => {
  const card = screen.open('spell'), row = el('div', 'written', card), desk = el('div', 'desk', card), cv = el('canvas', '', desk), keys = el('div', 'keys', card), c = cv.getContext('2d')!
  const undo = button('wipe', 'למחוק', svg('turn'), keys), gap = button('gap', 'רווח בין שתי מילים', '<b>רֶוַח</b>', keys), next = button('play more', 'לאות הבאה', `<b>עוֹד אוֹת</b>${svg('next')}`, keys), ok = button('ok', 'סיימתי', svg('ok'), keys)
  row.setAttribute('role', 'status'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'דף לכתיבת אות אחת עם האצבע')
  const letters: Pt[][][] = []; let now: Pt[][] = [], line: Pt[] | null = null
  const real = () => now.some(l => l.length > 2), count = () => letters.length + (real() ? 1 : 0)
  const show = () => {
    row.innerHTML = letters.map(l => `<span class="${l.length ? '' : 'space'}">${draw(l)}</span>`).join('') + (letters.length < max ? '<span class="now"></span>' : '')
    row.setAttribute('aria-label', `${letters.length} אותיות`); paint()
  }
  const paint = () => {
    undo.disabled = !now.length && !letters.length; next.disabled = !real() || letters.length + 1 >= max; next.hidden = max < 2; row.hidden = max < 2; ok.disabled = !!line || count() < least; gap.hidden = max < 2; gap.disabled = !!line || count() < 1 || (!real() && !letters.at(-1)?.length) || count() + 1 >= max // it keeps its place, so the page never moves under her finger
    const h = Math.round(cv.clientHeight * Math.min(devicePixelRatio, 2)); if (!h) return; if (cv.height !== h) cv.width = cv.height = h
    c.setTransform(h / 100, 0, 0, h / 100, 0, 0); c.clearRect(0, 0, 100, 100); c.lineCap = c.lineJoin = 'round'
    c.fillStyle = '#fff'; c.strokeStyle = '#cbbfe0'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(2, 2, 96, 96, 12); c.fill(); c.stroke()
    c.setLineDash([3, 4]); for (const y of [20, 80]) { c.beginPath(); c.moveTo(9, y); c.lineTo(91, y); c.stroke() } c.setLineDash([]) // where a letter begins and where it stands
    c.strokeStyle = '#7c4dff'; c.lineWidth = 8; for (const l of now) { c.beginPath(); l.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); if (l.length === 1) c.lineTo(l[0][0] + 0.01, l[0][1]); c.stroke() }
  }
  const keep = () => { if (!real()) return; letters.push(now); now = []; line = null; show() }
  const at = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100] }
  cv.onpointerdown = e => { if (!e.isPrimary || letters.length >= max) return; try { cv.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } line = [at(e)]; now.push(line); paint() }
  cv.onpointermove = e => { if (!line || !e.isPrimary) return; const all = e.getCoalescedEvents?.() ?? []; for (const x of all.length ? all : [e]) line.push(at(x)); paint() }
  cv.onpointerup = e => { if (e.isPrimary && line) { line = null; paint() } }
  cv.onpointercancel = e => { if (!e.isPrimary || !line) return; now.splice(now.indexOf(line), 1); line = null; paint() }
  undo.onclick = () => { line = null; if (now.length) now = []; else letters.pop(); show() }
  gap.onclick = () => { keep(); letters.push([]); show() }
  next.onclick = keep
  ok.onclick = () => { keep(); while (letters.length && !letters.at(-1)!.length) letters.pop(); if (letters.length >= least) { watch.disconnect(); done(letters) } }
  if (words) { const b = button('gap', 'לראות דוגמאות', `${svg('help')}<b>דֻּגְמָאוֹת</b>`, keys); b.onclick = () => { b.remove(); el('p', 'examples', card).textContent = words.join(' · '); row.after(card.lastElementChild!) ; paint() } }
  const watch = new ResizeObserver(paint); watch.observe(cv); signal.addEventListener('abort', () => watch.disconnect(), { once: true }); show()
})

export interface Read { text: string; /** for each sign that stayed: which of her drawings it is; -1 when she chose another letter than the one she drew */ from: number[] }
/** What was read, letter by letter. She may change a letter; null: she wants to write it again. */
export const confirm = (screen: Screen, signal: AbortSignal, ideas: string[][], signs = [...ALEFBET, 'ך', 'ם', 'ן', 'ף']) => until<Read | null>(signal, done => {
  const card = screen.open('spelled'), row = el('div', 'letters', card), tray = el('div', 'choose', card), keys = el('div', 'keys', card), word = ideas.map(i => i[0] ?? signs[0]), kind = signs[0] === ALEFBET[0] ? 'האות' : 'הספרה'; let at = -1, from = ideas.map((_, i) => i)
  const show = () => {
    row.replaceChildren(); word.forEach((l, i) => { if (l === ' ') { el('span', 'space', row); return } const b = button(`letter${i === at ? ' on' : ''}`, `${kind} ${l}, לשנות`, l, row); b.onclick = () => { at = at === i ? -1 : i; show() } })
    tray.replaceChildren(); tray.hidden = at < 0; keys.hidden = at >= 0; if (at < 0) return
    const first = ideas[at].filter(l => l !== word[at]), set = (l: string | null) => {
      if (l) { word[at] = l; from[at] = -1 } else {
        const drop = (i: number) => { word.splice(i, 1); from.splice(i, 1); ideas = ideas.filter((_, n) => n !== i) }; drop(at)
        for (let i = word.length - 1; i >= 0; i--) if (word[i] === ' ' && (!i || i === word.length - 1 || word[i - 1] === ' ')) drop(i) // no space at the edges, and never two
      }
      at = -1; show()
    }
    for (const l of [...first, ...signs.filter(l => !first.includes(l) && l !== word[at])]) button(first.includes(l) ? 'first' : '', `${kind} ${l}`, l, tray).onclick = () => set(l)
    if (word.filter(l => l !== ' ').length > 1) button('drop', 'בלי האות הזאת', svg('close'), tray).onclick = () => set(null)
    more(tray)
  }
  button('play more', 'לכתוב שוב', `${svg('trace')}<b>לִכְתֹּב שׁוּב</b>`, keys).onclick = () => done(null)
  button('ok', 'כן', svg('ok'), keys).onclick = () => done({ text: word.join(''), from }); show()
})
