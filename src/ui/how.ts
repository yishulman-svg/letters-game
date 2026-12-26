import type { Note } from '../activities/penmanship'
import { smooth, strokesOf, type Pt } from '../activities/strokes'
import { svg, type Screen } from './screen'

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.append(e); return e }
const button = (cls: string, label: string, html: string, parent: HTMLElement) => { const b = el('button', cls, parent, html); b.type = 'button'; b.setAttribute('aria-label', label); return b }
/** Beside her own letter or digit, the same one is written slowly the way it is taught. She goes on whenever she likes, or tries it herself. True: she wants to try. */
export function showHow(screen: Screen, signal: AbortSignal, id: string, mine: Pt[][], note: Note): Promise<boolean> {
  const card = screen.open(`hand ${note}`), row = el('div', 'pages', card); row.dir = 'rtl'
  const box = (cls: string, label: string, body: string) => el('div', cls, row, `<svg viewBox="0 0 100 100" role="img" aria-label="${label}">${body}</svg>`)
  const d = (l: Pt[]) => 'M' + (l.length < 2 ? [...l, ...l] : l).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), long = (l: Pt[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0)
  const dot = (p: Pt) => `<circle class="begin" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6.500"/>`
  box('mine', id[0] === 'd' ? 'הספרה שכתבת' : 'האות שכתבת', mine.map(l => `<path d="${d(l)}"/>`).join('') + (note === 'way' ? dot(mine[0][0]) : ''))
  el('span', 'to', row, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5.500l-6.500 6.500 6.500 6.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')
  const neat = strokesOf(id).map(smooth); let at = 0.5
  box('neat', `כך כותבים ${id.at(-1)}`, neat.map(l => `<path class="pale" d="${d(l)}"/>`).join('') + neat.map(l => { const n = long(l), t = n / 62, out = `<path class="pen" d="${d(l)}" style="--n:${n.toFixed(0)};animation-duration:${t.toFixed(2)}s;animation-delay:${at.toFixed(2)}s"/>`; at += t + 0.35; return out }).join('') + dot(neat[0][0]))
  const keys = el('div', 'tiles', card), more = button('tile again-pen', 'לנסות לכתוב', `${svg('trace')}<b>לְנַסּוֹת</b>`, keys), on = button('ok', 'להמשיך', svg('ok'), keys)
  return new Promise((ok, no) => { if (signal.aborted) return no(new Error('left')); signal.addEventListener('abort', () => no(new Error('left')), { once: true }); more.onclick = () => ok(true); on.onclick = () => ok(false) })
}
