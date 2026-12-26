import { strip } from '../learning/hebrew'
import { deep } from './tone'
import type { Note } from '../activities/penmanship'
import { covers, Tracer, type Pt } from '../activities/strokes'

const ICON: Record<string, string> = {
  play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  map: '<path d="M9 5L4 7.2v12L9 17l6 2.2 5-2.2V5l-5 2.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 5v12M15 7.2v12" stroke="currentColor" stroke-width="2"/>',
  top: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
  walk: '<circle cx="12" cy="6" r="3" fill="currentColor"/><path d="M12 10c-3 0-4 3-4.5 9h9C16 13 15 10 12 10z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4.600" fill="#ffb01f"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100" stroke="#ffb01f" stroke-width="2.200" stroke-linecap="round"/>',
  moon: '<path d="M19.500 14.800A8.300 8.300 0 1 1 10 4.200a6.800 6.800 0 0 0 9.500 10.600z" fill="#5b6bd6"/><path d="M17 3.500l.9 2.100 2.100.9-2.100.9L17 9.500l-.9-2.100-2.100-.9 2.100-.9z" fill="#ffc93c"/>',
  turn: '<path d="M19 12a7 7 0 1 1-2.3-5.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M17.8 2.8v4.8H13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  compass: '<path d="M12 2.5l4 9.5H8z" fill="#e8403f"/><path d="M12 21.5L8 12h8z" fill="#b3a5cb"/>',
  game: '<rect x="3" y="3" width="8" height="8" rx="2.5" fill="#e8407f"/><circle cx="17" cy="7" r="4.2" fill="#19b5a5"/><path d="M7 13l4.5 8h-9z" fill="#ff8a1f"/><rect x="13" y="13" width="8" height="8" rx="2.5" fill="#7c4dff"/>',
  envelopes: '<rect x="2" y="5" width="20" height="14" rx="2.5" fill="#d9c9ff"/><path d="M3 6.500l9 7 9-7" fill="none" stroke="#7c4dff" stroke-width="2" stroke-linejoin="round"/><path d="M12 12.500c-4-3-2-6 0-4 2-2 4 1 0 4z" fill="#e8407f"/>',
  bingo: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${2.5 + (i % 3) * 6.6}" y="${2.5 + Math.floor(i / 3) * 6.6}" width="5.6" height="5.6" rx="1.5" fill="${[2, 4, 6].includes(i) ? '#ff8a1f' : '#c9bde0'}"/>`).join(''),
  bridge: '<path d="M2 17h20" stroke="#8a5230" stroke-width="2.6" stroke-linecap="round"/><path d="M2 8q10 9 20 0M6 11v6M10 13v4M14 13v4M18 11v6" fill="none" stroke="#19b5a5" stroke-width="1.8"/>',
  candles: '<path d="M3 17h18M12 17v4M8 21h8" stroke="#d9a520" stroke-width="2.2" stroke-linecap="round"/><path d="M5 17v-6M8.5 17v-6M12 17V8M15.5 17v-6M19 17v-6" stroke="#3f7df5" stroke-width="2"/><g fill="#ffb52e"><circle cx="5" cy="8.5" r="1.5"/><circle cx="8.5" cy="8.5" r="1.5"/><circle cx="12" cy="5.5" r="1.7"/><circle cx="15.5" cy="8.5" r="1.5"/><circle cx="19" cy="8.5" r="1.5"/></g>',
  track: '<rect x="1.500" y="14" width="5.800" height="6" rx="1.500" fill="#ff8a1f"/><rect x="9.100" y="14" width="5.800" height="6" rx="1.500" fill="#f2b705"/><rect x="16.700" y="14" width="5.800" height="6" rx="1.500" fill="#19b56b"/><path d="M19.600 14V3" stroke="#8a5230" stroke-width="1.800" stroke-linecap="round"/><path d="M19.600 3L12 5.600l7.600 2.600z" fill="#e8407f"/>',
  nbingo: [0, 1, 2, 3].map(i => `<rect x="${2 + (i % 2) * 10.4}" y="${2 + (i >> 1) * 10.4}" width="9.600" height="9.600" rx="2.400" fill="${['#7c4dff', '#19b5a5', '#ff8a1f', '#e8407f'][i]}"/>`).join('') + '<path d="M6.800 4.300v5M4.300 6.800h5M14.700 6.800h5M4.600 17.200h4.400M6.800 15v4.400M15 16h4.400M15 18.600h4.400" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>',
  nenvelopes: '<rect x="2" y="5" width="20" height="14" rx="2.500" fill="#ffe0b0"/><path d="M3 6.500l9 7 9-7" fill="none" stroke="#ff8a1f" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.500" r="5" fill="#ff8a1f"/><path d="M12 11v5M9.500 13.500h5" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>',
  corner: '<rect x="3" y="10" width="18" height="11" rx="2" fill="#ff7fb0"/><rect x="2" y="7" width="20" height="5" rx="1.5" fill="#e8407f"/><path d="M12 7v14" stroke="#ffc93c" stroke-width="3"/><path d="M12 7C6 7 6 1.5 9 2.2 11 2.7 12 7 12 7s1-4.3 3-4.800C18 1.5 18 7 12 7z" fill="#ffc93c"/>',
  help: '<path d="M8.2 9a3.8 3.8 0 1 1 5.600 3.300c-1.200.7-1.800 1.300-1.800 2.700" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="18.800" r="1.600" fill="currentColor"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  talk: '<path d="M5 4.500h14a2.500 2.500 0 0 1 2.500 2.500v7a2.500 2.500 0 0 1-2.500 2.500h-7L7 20.500v-4H5A2.500 2.500 0 0 1 2.500 14V7A2.500 2.500 0 0 1 5 4.500z" fill="currentColor"/><path d="M8 10.500h.01M12 10.500h.01M16 10.500h.01" stroke="#fffdf7" stroke-width="2.600" stroke-linecap="round"/>',
  heart: '<path d="M12 20.500C3 14 2.500 8.500 5.500 6c2.500-2 5.300-.8 6.500 1.700C13.200 5.200 16 4 18.500 6c3 2.500 2.500 8-6.500 14.500z" fill="#e8407f"/>',
  flag: '<path d="M6 21.500V3" stroke="#8a5230" stroke-width="2.200" stroke-linecap="round"/><path d="M6 3.500c4-2 7 2 13 .3-1.600 2.700-1.600 5 0 7.700-6 1.700-9-2.300-13-.3z" fill="#e8407f"/>',
  books: '<path d="M3 5.500c3.500-.8 6.500-.3 9 1.600v13c-2.500-1.900-5.500-2.400-9-1.600z" fill="#19b5a5"/><path d="M21 5.500c-3.500-.8-6.500-.3-9 1.600v13c2.500-1.900 5.500-2.400 9-1.600z" fill="#ff8a1f"/>',
  film: '<rect x="2.500" y="4.500" width="19" height="15" rx="3.500" fill="#5b6bd6"/><path d="M10 8.500v7l6-3.500z" fill="#fff"/>',
  next: '<path d="M14.500 5.500L8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>',
  skip: '<path d="M19 6v12L10.500 12zM11 6v12L2.500 12z" fill="currentColor"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  story: '<path d="M12 7c-2-1.6-4.6-2-8-2v12.5c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V5c-3.4 0-6 .4-8 2zM12 7v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  do: '<circle cx="6" cy="8" r="3.4" fill="currentColor"/><circle cx="15" cy="8" r="3.4" fill="currentColor"/><path d="M4 15h16l-2 5.500H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  solve: '<path d="M7.500 5v8M3.500 9h8M14 9h7M14 16.500h7M14 20.500h7M4 20l6-5.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  ok: '<path d="M5 12.500l5 5L19.500 7" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>',
  trace: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  hunt: '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  build: '<rect x="3.5" y="8" width="7.5" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="8" width="7.5" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>',
}
export const svg = (n: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`
/** A list that goes on below its edge fades out there, so she sees that there is more. */
export function more(list: HTMLElement) {
  const look = () => list.classList.toggle('more-below', list.scrollHeight - list.clientHeight - list.scrollTop > 12)
  list.addEventListener('scroll', look, { passive: true }); requestAnimationFrame(look)
  // Turning the device or a picture that arrives changes what fits.
  const watch = new ResizeObserver(() => { if (list.isConnected) look(); else watch.disconnect() }); watch.observe(list); for (const c of list.children) watch.observe(c)
}
export type Step = 'story' | 'do' | 'solve' | 'trace' | 'hunt' | 'build'
const STEPS: [Step, string][] = [['story', 'סיפור'], ['do', 'מזיזות וסופרות'], ['solve', 'פותרות'], ['trace', 'כתיבה'], ['hunt', 'ציד צלילים'], ['build', 'קוראות']]
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent?.append(e); return e }
const button = (cls: string, label: string, html: string, parent?: HTMLElement) => { const b = el('button', cls, parent, html); b.type = 'button'; b.setAttribute('aria-label', label); return b }

/** What flies out of a right answer: stars, hearts, flowers, paper dots, drops of light. */
const JOYS = [
  '<path fill="currentColor" d="M12 2l3 6.600 7 .8-5.200 4.900 1.400 7.100L12 17.900l-6.200 3.500 1.400-7.100L2 9.400l7-.8z"/>',
  '<path fill="currentColor" d="M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0 1 12 6.300a5 5 0 0 1 9.500 2.200C21.500 12 19 15.500 12 21z"/>',
  '<g fill="currentColor"><circle cx="12" cy="5.500" r="4"/><circle cx="18.200" cy="10" r="4"/><circle cx="15.800" cy="17.300" r="4"/><circle cx="8.200" cy="17.300" r="4"/><circle cx="5.800" cy="10" r="4"/></g><circle cx="12" cy="12" r="3.500" fill="#fffdf7"/>',
  '<rect x="6" y="3" width="11" height="17" rx="3" fill="currentColor"/>',
  '<path fill="currentColor" d="M12 1l2.600 8.400L23 12l-8.400 2.600L12 23l-2.600-8.400L1 12l8.400-2.600z"/>',
]
export interface Stop { id: string; /** what is written on it */ face: string; label: string; tint: string; /** done: in the level that is chosen now; part: only in other levels */ state: 'done' | 'next' | 'part' | 'open'; /** finished levels, shown as small dots */ stars?: number[]; /** a small picture of it */ picture?: string; /** the same, drawn here */ drawing?: string }
export type Tab = 'letters' | 'vowels' | 'script' | 'numbers' | 'books' | 'games'
const TABS: [Tab, string, string][] = [['letters', 'א', 'אוֹתִיוֹת'], ['vowels', 'אָ', 'נִקּוּד'], ['script', 'א', 'כְּתָב'], ['numbers', '12', 'מִסְפָּרִים'], ['books', svg('books'), 'סְפָרִים'], ['games', svg('game'), 'מִשְׂחָקִים']]

/** What a place on the list is called when it is read aloud: also what is finished there, and in which level. */
export const told = (s: Pick<Stop, 'label' | 'state' | 'stars'>, level?: number): string => s.state === 'next' ? `${s.label}, מומלץ להמשיך כאן` : s.state === 'done' ? `${s.label}, ${level && s.stars ? `רמה ${level} הושלמה` : 'הושלם'}` : s.stars?.length ? `${s.label}, ${s.stars.length > 1 ? 'הושלמו רמות' : 'הושלמה רמה'} ${s.stars.join(', ')}` : s.label
/** Finished means finished in the chosen level. What was done in another level stays visible, but only as its dots. */
export const stateOf = (stars: number[], level: number, next: boolean): Stop['state'] => stars.includes(level) ? 'done' : next ? 'next' : stars.length ? 'part' : 'open'
/** The words of the button that plays the place once more: always the words that are seen on it. */
export const againLabel = (on: string) => on.length === 1 ? `לשחק באות ${on}` : `לשחק: ${on}`
const MAP = 'מפה ובחירת פעילות', PARENTS = 'להורים: ללחוץ 3 שניות'
export class Screen {
  private root = document.querySelector<HTMLElement>('#ui')!
  private note = document.querySelector<HTMLElement>('#note')!
  private bar = el('div', 'bar', this.root)
  private ear = button('round', 'לשמוע שוב', svg('ear'), this.bar)
  private steps = el('div', 'steps', this.bar)
  private map = button('round', MAP, svg('map'), this.bar)
  private close = button('round', 'לצאת לטייל', svg('close'), this.bar)
  private card = el('section', 'card', this.root)
  private again = button('again', 'לשחק באות', '', this.root)
  private nav = el('div', 'nav', this.root)
  private high = button('round', 'מבט מלמעלה', svg('top'), this.nav)
  private spin = button('round', 'לסובב', svg('turn'), this.nav)
  private day = button('round', 'לעבור לערב', svg('moon'), this.nav)
  private ask = button('round', 'איך משחקים?', svg('help'), this.nav)
  // these two come and go, so they stand last and move nothing
  private trip = button('round', 'המסע של היום', svg('flag'), this.nav)
  private north = button('round', 'לחזור למבט הרגיל', svg('compass'), this.nav)
  onHelp = () => {}
  onTop = () => {}
  onDay = () => {}
  onTrip = () => {}
  onTurn = () => {}
  onStraight = () => {}
  onAgain = () => {}
  onExit = () => {}
  onRepeat = () => {}
  onMap = () => {}
  constructor() {
    this.high.onclick = () => this.onTop(); this.spin.onclick = () => this.onTurn(); this.day.onclick = () => this.onDay(); this.trip.onclick = () => this.onTrip(); this.north.onclick = () => this.onStraight(); this.nav.hidden = true
    this.bar.hidden = this.card.hidden = this.again.hidden = true
    // A key that is held down presses only once.
    this.root.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault() })
    this.ear.onclick = () => this.onRepeat(); this.close.onclick = () => this.onExit(); this.again.onclick = () => this.onAgain(); this.map.onclick = () => this.onMap(); this.ask.onclick = () => this.onHelp()
  }
  /** The buttons for looking around. The needle always shows where north is. */
  looking(show: boolean, top: boolean, turned: boolean, yaw: number, evening = false, trip = false) {
    this.nav.hidden = !show; if (!show) return
    this.trip.hidden = !trip
    if (this.day.dataset.now !== String(evening)) { this.day.dataset.now = String(evening); this.day.innerHTML = svg(evening ? 'sun' : 'moon'); this.day.setAttribute('aria-label', evening ? 'לעבור לבוקר' : 'לעבור לערב') }
    if (this.high.dataset.on !== String(top)) { this.high.dataset.on = String(top); this.high.innerHTML = svg(top ? 'walk' : 'top'); this.high.setAttribute('aria-label', top ? 'לחזור ללכת' : 'מבט מלמעלה') }
    this.north.hidden = !turned; (this.north.firstElementChild as SVGElement).style.transform = `rotate(${yaw}rad)`
  }
  say(text: string) { this.note.textContent = text }
  /** A scene of the story: dark edges above and below, and one button to go on without it. */
  film(on: boolean) {
    document.body.classList.toggle('film', on); this.close.innerHTML = svg(on ? 'skip' : 'close'); this.close.setAttribute('aria-label', on ? 'לדלג' : 'לצאת לטייל')
    this.steps.hidden = true; this.close.hidden = !on; this.map.hidden = on; if (on) this.clear()
  }
  tint(c: string) { this.root.style.setProperty('--tint', deep(c)) }

  /** The first tap also lets the browser play sound. */
  start(): Promise<'play' | 'help' | 'parents'> {
    this.bar.hidden = true; const box = el('div', 'begin', this.root), b = button('start', 'בואי נשחק', svg('play'), box), how = button('how', 'איך משחקים?', `${svg('help')}<span>אֵיךְ מְשַׂחֲקִים?</span>`, box), grown = this.grownups(box)
    b.focus()
    return new Promise(done => { const go = (x: 'play' | 'help' | 'parents') => { box.remove(); this.bar.hidden = false; this.activity(null); done(x) }; b.onclick = () => go('play'); how.onclick = () => go('help'); this.hold(grown, 3000, () => go('parents')) })
  }
  /** `plan` = the steps of this lesson, when it does not have all four. */
  activity(step: Step | null, plan: Step[] = ['story', 'trace', 'hunt', 'build']) {
    const list = STEPS.filter(s => plan.includes(s[0])), at = list.findIndex(s => s[0] === step)
    this.steps.hidden = !step || !list.length; this.close.hidden = !step; this.map.hidden = !!step
    this.steps.replaceChildren(...list.map(([, name]) => { const d = el('span', 'step'); d.title = name; return d }))
    ;[...this.steps.children].forEach((d, i) => { d.innerHTML = svg(list[i][0]); d.className = 'step' + (i < at ? ' past' : i === at ? ' now' : '') })
    if (!step) this.clear()
  }
  /** The chooser: print letters, vowel marks and handwriting, each on its own tab. */
  letters(tab: Tab, stops: Stop[], pick: (id: string) => void, turn: (tab: Tab) => void, o: { levels: readonly string[]; level: number; hint: number | null; setLevel(n: number): void; parents(): void }) {
    const level = !!document.activeElement?.classList.contains('level'), card = this.open('map'), tabs = el('div', 'tabs', card)
    this.map.innerHTML = svg('close'); this.map.setAttribute('aria-label', 'לסגור')
    for (const [id, face, label] of TABS) { const b = button(`tab ${id}`, label, `<b>${face}</b><span>${label}</span>`, tabs); b.setAttribute('aria-pressed', String(id === tab)); b.onclick = () => turn(id) }
    if (tab === 'letters' || tab === 'numbers') {
      const levels = el('div', 'levels', card); levels.setAttribute('role', 'group'); levels.setAttribute('aria-label', 'רמה')
      levels.style.setProperty('--n', String(o.levels.length))
      for (const l of o.levels.map((name, i) => ({ id: i + 1, name }))) { const b = button(`level${l.id === o.hint ? ' hint' : ''}`, `רמה ${l.id}: ${l.name}${l.id === o.hint ? ', מומלץ לנסות' : ''}`, `<i>${'★'.repeat(l.id)}</i><span>${l.name}</span>`, levels); b.setAttribute('aria-pressed', String(l.id === o.level)); b.onclick = () => o.setLevel(l.id) }
    }
    const grid = el('div', `stops ${tab}`, card), tick = (s: Stop) => s.state === 'done' ? `<i class="tick">${svg('check')}</i>` : ''
    for (const s of stops) {
      if (tab === 'games') { const b = button('play', s.label, `${svg(s.face)}<b>${s.label}</b>`, grid); b.onclick = () => pick(s.id); continue }
      if (tab === 'books') { const b = button(`book ${s.state}`, told(s), `${s.picture ? `<img src="${s.picture}" alt="">` : svg(s.face)}<b>${s.label}</b>${tick(s)}`, grid); b.style.setProperty('--c', deep(s.tint)); b.onclick = () => pick(s.id); continue }
      const b = button(`stop ${s.state}`, told(s, o.level), tick(s) + (tab === 'numbers' ? `<span class="what">${s.drawing}</span><small>${s.label}</small>` : s.face) + (s.stars?.length ? `<i class="dots">${o.levels.map((_, i) => `<u class="${s.stars!.includes(i + 1) ? 'on' : ''}"></u>`).join('')}</i>` : ''), grid)
      b.style.setProperty('--c', deep(s.tint)); b.onclick = () => pick(s.id)
    }
    more(grid); if (level) card.querySelector<HTMLElement>('.level[aria-pressed=true]')?.focus({ preventScroll: true })
    if (tab === 'games') this.hold(this.grownups(card), 3000, o.parents)
  }
  /** The way to the parents' page: it opens only after a long press. */
  grownups(parent: HTMLElement) { return button('grownups', PARENTS, `<span>${PARENTS}</span>`, parent) }
  /** Runs only after pressing for `ms`, so a small child does not open it by accident. */
  hold(b: HTMLButtonElement, ms: number, then: () => void) {
    let t = 0
    const start = () => { if (t) return; b.style.setProperty('--ms', `${ms}ms`); b.classList.add('held'); t = window.setTimeout(() => { t = 0; stop(); then() }, ms) }
    const stop = () => { if (t) this.say('להורים: ללחוץ ולהחזיק 3 שניות'); clearTimeout(t); t = 0; b.classList.remove('held') }
    b.onpointerdown = start; b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = stop
    b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start() } }; b.onkeyup = stop; b.oncontextmenu = e => e.preventDefault()
  }
  /** A place that is still on its way. The answer shows either that it is coming, or that it can be tried again. */
  waiting(again: () => void): (coming: boolean) => void {
    const c = this.page('wait'), say = el('p', '', c), turn = el('span', 'coming', c), b = button('play', 'לנסות שוב', '<b>לְנַסּוֹת שׁוּב</b>', c)
    say.setAttribute('role', 'status'); b.onclick = again
    return coming => { say.textContent = coming ? 'הַמָּקוֹם הַזֶּה כְּבָר מַגִּיעַ. עוֹד רֶגַע…' : 'הַמָּקוֹם לֹא הִגִּיעַ. אוּלַי אֵין אִינְטֶרְנֶט?'; turn.hidden = !coming; b.hidden = coming }
  }
  /** An empty page inside the chooser's frame. */
  page(cls: string): HTMLElement { const c = this.open(cls); this.map.innerHTML = svg('close'); this.map.setAttribute('aria-label', 'לסגור'); return c }
  /** Nine squares; the middle one is a gift and already marked. */
  board(cells: string[], signal: AbortSignal, /** the question, above the squares */ head?: HTMLElement) {
    const card = this.open(head ? 'bingo headed' : 'bingo'); if (head) card.append(head)
    const all = cells.map((c, i) => { const b = button('cell', c || 'מתנה', c || svg('corner'), card); b.onclick = () => { const f = waiting; waiting = null; f?.(i) }; if (!c) { b.classList.add('on'); b.disabled = true } return b })
    let waiting: ((i: number) => void) | null = null
    signal.addEventListener('abort', () => waiting?.(-1), { once: true })
    return {
      tap: () => new Promise<number>(r => { if (signal.aborted) r(-1); else waiting = r }),
      mark: (i: number) => { all[i].classList.add('on'); all[i].disabled = true },
      shake: (i: number) => { const b = all[i]; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no') },
      win: (line: number[]) => line.forEach((i, n) => setTimeout(() => all[i].classList.add('won'), n * 180)),
    }
  }
  /** A soft curtain while she is carried to a far place. */
  async curtain(change: () => void) {
    const v = el('div', 'veil', this.root); void v.offsetWidth; v.classList.add('on')
    await new Promise(r => setTimeout(r, 380)); change(); await new Promise(r => setTimeout(r, 260)); v.classList.remove('on'); setTimeout(() => v.remove(), 420)
  }
  offer(letter: string | null) { this.again.hidden = !letter; if (letter && this.again.dataset.l !== letter) { this.again.dataset.l = letter; this.again.innerHTML = `${svg('play')}<b>${letter}</b>`; this.again.setAttribute('aria-label', againLabel(letter)); this.again.classList.toggle('words', letter.length > 3) } }
  clear() {
    // The keyboard goes back to the button that opened this, or to the map.
    const now = document.activeElement, from = this.from; this.from = null
    if (this.card.contains(now) || (from && now === this.map)) { queueMicrotask(() => { if (document.activeElement === document.body && !this.map.hidden) this.map.focus({ preventScroll: true }) }); if (from) setTimeout(() => { if (this.card.hidden && document.activeElement === this.map) from.focus({ preventScroll: true }) }, 80) }
    this.map.innerHTML = svg('map'); this.map.setAttribute('aria-label', MAP); this.card.hidden = true; this.card.className = 'card'; this.card.replaceChildren()
  }
  /** An empty card for a lesson. */
  open(cls: string) {
    const on = document.activeElement as HTMLElement | null, from = this.card.hidden ? this.nav.contains(on) ? on : null : this.from; this.clear(); this.from = from; this.card.className = `card ${cls}`; this.card.hidden = false; if (this.pass) this.card.append(this.pass)
    // Whoever plays with a keyboard goes on inside the card.
    queueMicrotask(() => { const now = document.activeElement; if (!this.card.hidden && (!now || now === document.body || now === this.map)) (this.card.querySelector<HTMLElement>('.tab[aria-pressed=true]') ?? this.card.querySelector<HTMLElement>('button:not(:disabled, .pass-on)'))?.focus({ preventScroll: true }) })
    return this.card
  }
  private joys = 0
  /** A right answer: a green check mark beside it, and something small that flies out of it. Every time something else. */
  hooray() {
    const at = this.card.querySelector('.answer.full, .tile.yes') ?? this.card; if (this.card.hidden) return
    const r = at.getBoundingClientRect(), kind = JOYS[this.joys++ % JOYS.length], h = el('div', 'hooray', this.root, `<i class="right">${svg('check')}</i>` + Array.from({ length: 12 }, (_, i) => `<u style="--a:${i * 30 + (i % 2) * 9}deg;--far:${64 + (i * 37) % 44}px;--c:${['#ffb52e', '#e8407f', '#19a3dd', '#7c4dff'][i % 4]}"><svg viewBox="0 0 24 24" aria-hidden="true">${kind}</svg></u>`).join(''))
    h.style.left = `${r.left + r.width / 2}px`; h.style.top = `${at === this.card ? r.top : r.top + r.height / 2}px`; setTimeout(() => h.remove(), 1500)
  }
  private pass: HTMLButtonElement | null = null
  private from: HTMLElement | null = null
  private bubble: HTMLButtonElement | null = null
  /** Somebody would like to say something. It floats over their head and never stands in the way; `null` takes it away. */
  wonder(kind: 'ask' | 'know' | 'hi' | null, who = '', then = () => {}) {
    this.bubble?.remove(); this.bubble = null; if (!kind) return
    const b = this.bubble = button(`bubble ${kind}`, kind === 'ask' ? `${who} רוצה לשאול אותך משהו` : kind === 'hi' ? 'לומר שלום' : `${who} רוצה לספר לך משהו`, kind === 'ask' ? '<b>?</b>' : svg(kind === 'hi' ? 'talk' : 'heart'), this.root); b.onclick = then
  }
  /** Where the bubble floats, in points of the screen. It keeps clear of the buttons above and the words below. */
  float(x: number, y: number) { if (this.bubble) this.bubble.style.transform = `translate(${Math.round(Math.max(86, Math.min(innerWidth - 86, x)))}px, ${Math.round(Math.max(150, Math.min(innerHeight - 130, y)))}px) translate(-50%, -100%)` }
  /** For a moment nothing on the card can be pressed, so a second tap of the same finger does not answer what comes next. */
  private still() { this.root.classList.add('still'); clearTimeout(this.held); this.held = window.setTimeout(() => this.root.classList.remove('still'), 400) }
  private held: number | undefined
  /** During an explanation: a button on the card to go on without it. It stays there when the card changes. */
  skip(then: (() => void) | null, label = 'לדלג על ההסבר') {
    const alone = this.card.classList.contains('pass'); this.pass?.remove(); this.pass = null
    if (!then) { if (alone) this.clear(); return }
    const b = this.pass = button('pass-on', label, `<b>לְדַלֵּג</b>${svg('skip')}`); b.onclick = () => { then(); this.still() }
    if (this.card.hidden) this.open('sums pass'); else this.card.append(b)
  }

  /** Write the letter with a finger. `guided` shows arrows and a moving light. `arrows`: she began on her own, and after a few tries they came back to help. */
  trace(letter: string, guided: boolean, signal: AbortSignal, onStroke: (n: number) => void, onStuck: () => void, read?: (lines: Pt[][]) => Promise<false | { note: Note | null }>): Promise<{ arrows: boolean; /** it was read: written in her own way, or along the lines with something that can be better */ free?: { lines: Pt[][]; note: Note | null } }> {
    const card = this.open('trace'), cv = el('canvas', '', card), c = cv.getContext('2d')!, t = new Tracer(letter, !guided)
    cv.setAttribute('aria-label', `כתיבת ${letter[0] === 'd' ? 'הספרה' : 'האות'} ${letter.at(-1)} עם האצבע`); cv.setAttribute('role', 'img')
    const tint = getComputedStyle(this.root).getPropertyValue('--tint') || '#7c4dff', calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const thick = letter[0] === 'k' ? 9 : 17, ink = thick - 1
    // What she draws is shown as it is. It turns into the neat letter only when a stroke is right.
    let raf = 0, idle = performance.now(), told = false, finger = false, help = guided, drawn: Pt[] = [], parts: Pt[][] = [], gone: { lines: Pt[][]; at: number } | null = null, misses = 0, end = 0, changed = true
    // For reading: everything on the page, the lines that did not follow the model, and what was read in the end.
    let sheet: Pt[][] = [], odd: Pt[][] = [], turn = 0, free: { lines: Pt[][]; note: Note | null } | undefined
    const line = (pts: Pt[], w: number, col: string, dash: number[] = []) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); if (pts.length === 1) c.lineTo(pts[0][0] + 0.01, pts[0][1]); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash); c.stroke() }
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const size = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2)), plain = t.strokes
      if (size && cv.width !== size) { cv.width = cv.height = size; changed = true }
      if (now - idle > 11000 && !told && !t.done) { told = true; onStuck() }
      // A still page is not drawn again: only new ink, the moving light and a fading mistake need it.
      if (!changed && !gone && !(help && !finger && !calm && !t.done)) return
      changed = false
      c.setTransform(size / 112, 0, 0, size / 112, size * 6 / 112, size * 6 / 112); c.clearRect(-6, -6, 112, 112); c.lineCap = c.lineJoin = 'round'
      for (const s of plain) line(s, thick, '#e9e2f3')
      if (help) for (const s of plain) line(s, 1.1, '#b9adcf', [1.5, 4])
      plain.forEach((s, i) => { if (i < t.stroke || free) line(s, ink, tint) })
      if (!t.done && !free) {
        const s = plain[t.stroke], from = s[t.reached]
        if (help) {
          for (const f of [0.35, 0.7]) { const i = Math.round((s.length - 1) * f); if (i > t.reached + 3) arrow(s[i], s[Math.min(i + 2, s.length - 1)]) }
          if (!finger && !calm) { const k = (Math.max(0, now - idle) / 1700) % 1.25, i = Math.min(s.length - 1, Math.round(t.reached + (s.length - 1 - t.reached) * Math.min(1, k))); dot(s[i], 5, '#ffffffcc'); dot(s[i], 3.4, '#ffc93c') }
        }
        for (const p of parts) line(p, ink * 0.62, tint)
        for (const p of odd) line(p, ink * 0.62, tint)
        if (!finger) {
          const big = gone && !calm ? 1 + 0.5 * Math.abs(Math.sin((now - gone.at) / 160)) : 1 // here is the place to try again
          dot(from, thick * 0.38 * big, '#fff'); dot(from, thick * 0.28 * big, '#19b56b')
          if (plain.length > 1 && !t.reached) { c.fillStyle = '#fff'; c.font = `700 ${thick * 0.41}px Rubik, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(t.stroke + 1), from[0], from[1] + 0.5) }
        }
      }
      if (gone) { const k = 1 - (now - gone.at) / 900; if (k <= 0) { gone = null; changed = true; t.forget() } else { c.globalAlpha = k * 0.7; for (const p of gone.lines) line(p, ink * 0.62, '#b9adcf'); c.globalAlpha = 1 } }
      if (drawn.length) line(drawn, ink * 0.62, tint)
    }
    const dot = (p: Pt, r: number, col: string) => { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = col; c.fill() }
    const arrow = (p: Pt, q: Pt) => { c.save(); c.translate(...p); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.beginPath(); c.moveTo(-2.5, -3.6); c.lineTo(3, 0); c.lineTo(-2.5, 3.6); c.setLineDash([]); c.lineWidth = 2.3; c.strokeStyle = '#7d6ba3'; c.stroke(); c.restore() }
    return new Promise(done => {
      const finish = () => { cancelAnimationFrame(raf); clearTimeout(end); signal.removeEventListener('abort', finish); done({ arrows: help && !guided, free }) }
      const at = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 112 - 6, (e.clientY - r.top) / r.height * 112 - 6] }
      const praise = () => { cv.classList.add('won'); onStroke(t.strokes.length); end = window.setTimeout(finish, 600) }
      const go = (e: PointerEvent) => { const all = e.getCoalescedEvents?.() ?? []; changed = true; for (const x of all.length ? all : [e]) { const p = at(x); t.move(p); drawn.push(p) } idle = performance.now(); told = false }
      const missed = (lines: Pt[][]) => { gone = { lines: t.reached ? lines : [...parts, ...lines], at: performance.now() }; odd = []; sheet = []; changed = true; if (!t.reached) parts = []; if (++misses % 2 === 0) onStuck(); if (misses > 2) help = true } // the arrows come back
      /** She wrote in her own way. When it lies on the model and can be read, it is right; with arrows, only when it also began where it should. */
      const readIt = () => {
        const mine = ++turn, lines = sheet; end = window.setTimeout(() => { if (mine === turn && !free) { turn++; missed(odd) } }, 1500)
        void read!(lines).then(r => {
          if (mine !== turn || finger || t.done || !r || (help && r.note) || !covers(lines.flat(), t.strokes.flat())) return
          clearTimeout(end); end = window.setTimeout(() => { if (mine === turn) { free = { lines, note: r.note }; changed = true; praise() } }, 650) // she may still add a line
        })
      }
      /** Written along the model without arrows: right in any case, and a note only if it can be clearer. */
      const note = () => { const lines = sheet; if (read && !help) void read(lines).then(r => { if (r && r.note) free ??= { lines, note: r.note } }) }
      const up = (cancel: boolean) => {
        if (!finger) return
        finger = false; changed = true; idle = performance.now(); const r = t.lift(cancel), mine = drawn; drawn = []; if (!cancel) sheet = [...sheet, mine]
        if (read && !t.done && (odd.length || r === 'miss')) { if (r === 'miss') odd = [...odd, mine]; else if (r === 'part') parts.push(mine); if (odd.length) readIt(); return }
        if (r === 'part') parts.push(mine)
        else if (r === 'done') { parts = []; misses = 0; if (!t.done) onStroke(t.stroke) }
        else if (r === 'miss') missed([mine])
        if (t.done) end = window.setTimeout(() => { praise(); note() }, 700) // time to add a line, if she thinks one is missing; only then is it right
      }
      cv.onpointerdown = e => { if (!e.isPrimary || cv.classList.contains('won')) return; try { cv.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ } clearTimeout(end); turn++; finger = true; drawn = []; go(e) }
      cv.onpointermove = e => { if (finger && e.isPrimary) go(e) }
      cv.onpointerup = e => { if (e.isPrimary) up(false) }; cv.onpointercancel = e => { if (e.isPrimary) up(true) }
      cv.addEventListener('contextrestored', () => { changed = true }); void document.fonts.load('700 10px Rubik', '1').then(() => { changed = true }, () => {})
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
  choose(options: string[], target: string, joined: string, signal: AbortSignal, cb: { /** may return its feedback: the next question waits for it */ right(tile: HTMLElement): unknown; wrong(option: string): void }, look: { start?: string; frame?: string; tiles?: string; /** a picture instead of the frame */ scene?: HTMLElement } = {}): Promise<void> {
    const card = this.open(look.scene ? 'build game' : 'build'), row = el('div', 'slots', card), slot = el('span', `slot big next ${look.frame ?? ''}`, row), tray = el('div', `tiles ${look.tiles ?? ''}`, card)
    if (look.scene) row.replaceWith(look.scene)
    slot.innerHTML = look.start ?? `<i>${'\u25CC' + '\u05B8'}</i>`
    return new Promise(done => {
      signal.addEventListener('abort', () => done(), { once: true })
      let over = false
      for (const x of options) {
        const b = button('tile', x, x, tray)
        b.onclick = () => {
          if (over) return
          if (x !== target) { b.classList.add('no'); b.disabled = true; setTimeout(() => b.classList.add('used'), 500); cb.wrong(x); return }
          over = true; b.classList.add('used'); if (joined) { slot.className = `slot big full ${look.tiles ?? ''}`; slot.textContent = joined } else slot.classList.add('full'); slot.classList.remove('next'); const said = cb.right(b); void Promise.all([said, new Promise(r => setTimeout(r, look.scene ? 1300 : 1500))]).then(() => done(), () => done())
        }
      }
    })
  }
  /** Meet something new: big figures side by side. With `bare`, only what was added to the letter is coloured. */
  meet(figures: { text: string; bare?: string; cls?: string }[]) {
    const card = this.open(figures.length > 2 ? 'meet trio' : 'meet')
    for (const f of figures) { const d = el('div', `figure ${f.cls ?? ''}`, card); el('b', '', d).textContent = f.text; if (f.bare) el('b', 'bare', d).textContent = f.bare }
  }
  /** A whole word with one of its letters in colour. */
  inside(pieces: string[], i: number) { const c = this.open('word inside'), s = el('strong', '', c); pieces.forEach((p, n) => { el('span', n === i ? 'here' : '', s).textContent = p }) }
  /** One sentence of a book. Each word can be tapped to hear it. `ready`: she has read it. `next`: she wants the next page. */
  read(words: string[], [at, all]: [number, number], signal: AbortSignal, hear: (i: number) => void) {
    const card = this.open('read'), row = el('div', 'line', card), foot = el('div', 'foot', card), dots = el('span', 'pages', foot, Array.from({ length: all }, (_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')), go = button('play go', 'קראתי', `${svg('ok')}<b>קָרָאתִי</b>`, foot)
    dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `עמוד ${at + 1} מתוך ${all}`)
    const parts = words.map((w, i) => { const b = button('say', w, w, row); b.onclick = () => hear(i); return b })
    const press = () => new Promise<void>(done => { signal.addEventListener('abort', () => done(), { once: true }); go.onclick = () => { go.onclick = null; done() } })
    return {
      ready: press(),
      light: (i: number) => { go.style.visibility = 'hidden'; parts.forEach((b, n) => b.classList.toggle('lit', n === i)) },
      next: () => { go.innerHTML = `${svg('next')}<b>הָלְאָה</b>`; go.setAttribute('aria-label', 'לעמוד הבא'); go.style.visibility = ''; return press() },
    }
  }
  /** How much of the screen is free above the open card, 0 to 1. */
  top(): number { return this.card.hidden ? 0.78 : this.card.getBoundingClientRect().top / innerHeight }
  /** Which sentence belongs to what she sees? */
  sentences(options: string[], target: string, signal: AbortSignal, cb: { right(): Promise<void>; wrong(x: string): void }): Promise<void> {
    const card = this.open('read which')
    return new Promise(done => {
      signal.addEventListener('abort', () => done(), { once: true }); let over = false
      for (const x of options) { const b = button('say', x, x, card); b.onclick = () => { if (over) return; if (x !== target) { b.classList.add('no'); b.disabled = true; cb.wrong(x); return } over = true; b.classList.add('yes'); void cb.right().then(() => setTimeout(done, 500)) } }
    })
  }
  /** The journey of the day: three stops on a path. The bright one is next. */
  trail(stops: { icon: string; label: string; tint: string }[], at: number, go: () => void, name?: string) {
    const c = this.page('trail'); el('h2', '', c).textContent = name ? `הַמַּסָּע שֶׁל ${name}` : 'הַמַּסָּע שֶׁל הַיּוֹם'
    const way = el('div', 'way3', c); stops.forEach((s, i) => { const d = el('div', `stage ${i < at ? 'past' : i === at ? 'now' : ''}`, way, `<em>${i + 1}</em><span>${i < at ? svg('ok') : s.icon}</span><small>${s.label}</small>`); d.style.setProperty('--c', deep(s.tint)) })
    const b = button('play go', 'בואי נתחיל', `${svg('next')}<b>בּוֹאִי נַתְחִיל!</b>`, c); b.onclick = go; b.focus({ preventScroll: true })
  }
  /** What somebody remembers about her: a picture, a colour, or a word. */
  known({ text, picture, tint }: { text?: string; picture?: string; tint?: string }) {
    const c = this.open('known'); el('span', 'heart', c, svg('heart'))
    if (picture) (el('img', '', c) as HTMLImageElement).src = picture; else if (tint) el('i', '', c).style.background = tint; else el('strong', '', c).textContent = text ?? ''
  }
  light(i: number) { [...this.card.querySelectorAll('.slot')].forEach((s, n) => s.classList.toggle('lit', n === i || i < 0)) }
  word(text: string, script = false) { const c = this.open('word'); el('strong', '', c).textContent = text; if (script) el('strong', 'ktav', c).textContent = strip(text) }
}
