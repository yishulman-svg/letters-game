import { LINES } from '../content/lines'
import { more, svg } from './screen'

/** One thing to know: the button or sign as it looks in the game, and a spoken line that explains it. */
interface Row { icon: string; line: string }
export interface Page { title: string; grid?: boolean; rows: Row[] }
const mark = (html: string, cls = '') => `<b class="${cls}">${html}</b>`
/** How to play and what can be chosen. Everything here is also spoken. */
export const PAGES: Page[] = [
  { title: 'אֵיךְ מְטַיְּלִים?', rows: [
    { icon: svg('walk'), line: 'say_walk' },
    { icon: mark('א', 'sign'), line: 'help_sign' },
    { icon: svg('top'), line: 'say_turn' },
  ] },
  { title: 'מָה אֶפְשָׁר לִבְחֹר?', grid: true, rows: [
    { icon: svg('map'), line: 'help_map' },
    { icon: mark('א'), line: 'tab_letters' }, { icon: mark('אָ'), line: 'tab_vowels' },
    { icon: mark('א', 'ktav'), line: 'tab_script' }, { icon: svg('books'), line: 'tab_books' }, { icon: svg('game'), line: 'tab_games' },
  ] },
  { title: 'אֵיזוֹ רָמָה מַתְאִימָה לָךְ?', grid: true, rows: [
    { icon: mark('★', 'star'), line: 'help_level' },
    ...[1, 2, 3, 4].map(n => ({ icon: mark('★'.repeat(n), 'star'), line: `lvl_${n}` })),
  ] },
  { title: 'וּמָה עִם מִסְפָּרִים?', rows: [
    { icon: mark('123', 'sign small'), line: 'say_n_gate' },
    ...[1, 2, 3].map(n => ({ icon: mark('★'.repeat(n), 'star'), line: `nlvl_${n}` })),
    { icon: svg('do'), line: 'help_things' },
  ] },
  { title: 'מָה עוֹד יֵשׁ בַּכְּפָר?', rows: [
    { icon: svg('talk'), line: 'help_talk' },
    { icon: svg('flag'), line: 'help_trip' },
    { icon: svg('moon'), line: 'help_day' },
  ] },
  { title: 'בְּתוֹךְ הַשִּׁעוּר', rows: [
    { icon: svg('ear'), line: 'help_ear' },
    { icon: svg('close'), line: 'help_exit' },
    { icon: svg('help'), line: 'help_again' },
  ] },
]
const TEXT = new Map(LINES.map(l => [l.id, l.text]))
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.append(e); return e }

/** Shows the pages and reads them aloud, one row after another. A tap on a row reads only that row. Returns a way to stop the reading. */
export function guide(card: HTMLElement, voice: { say(lines: string[]): Promise<void>; hush(): void }, close: () => void, hello = false, /** false: this browser forgets everything */ kept = true): () => void {
  let at = 0, turn = 0
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'איך משחקים')
  const read = async (rows: [HTMLElement, string][]) => {
    const mine = ++turn; voice.hush()
    if (hello) { hello = false; await voice.say(['say_hello']); if (mine !== turn) return }
    for (const [b, line] of rows) {
      card.querySelectorAll('.row.now').forEach(x => x.classList.remove('now')); b.classList.add('now')
      await voice.say([line]); if (mine !== turn) return
      await new Promise(r => setTimeout(r, 250)); if (mine !== turn) return
    }
    card.querySelectorAll('.row.now').forEach(x => x.classList.remove('now'))
  }
  const show = () => {
    const p = PAGES[at], last = at === PAGES.length - 1; card.replaceChildren()
    node('h2', '', card, p.title); const list = node('div', `rows${p.grid ? ' grid' : ''}`, card)
    const rows = p.rows.map((r): [HTMLElement, string] => { const b = node('button', 'row', list, `<span class="pic">${r.icon}</span><span>${TEXT.get(r.line)}</span>`); b.type = 'button'; return [b, r.line] })
    for (const r of rows) r[0].onclick = () => void read([r])
    more(list)
    if (last) node('p', 'grown-note', card, 'להורים: ההתקדמות נשמרת רק במכשיר הזה. לדף ההורים: פותחים את המפה, בוחרים ״משחקים״ ולוחצים לחיצה ארוכה על ״להורים״.')
    if (last && !kept) node('p', 'grown-note warn', card, 'שימו לב: הדפדפן הזה לא שומר את ההתקדמות. אולי זו גלישה פרטית, או שהזיכרון מלא.')
    const foot = node('div', 'foot', card), back = node('button', 'plain', foot, 'חֲזָרָה'), dots = node('span', 'pages', foot, PAGES.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')), next = node('button', 'plain main', foot, last ? 'בּוֹאִי נְשַׂחֵק!' : 'הָלְאָה')
    dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `עמוד ${at + 1} מתוך ${PAGES.length}`)
    back.type = next.type = 'button'; back.style.visibility = at ? '' : 'hidden'
    back.onclick = () => { at--; show() }; next.onclick = () => { if (last) close(); else { at++; show() } }
    next.focus({ preventScroll: true }); void read(rows)
  }
  show()
  return () => { turn++; voice.hush(); card.removeAttribute('role'); card.removeAttribute('aria-label') }
}
