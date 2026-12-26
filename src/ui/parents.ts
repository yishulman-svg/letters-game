import { BOOKS, bookKey, titleOf } from '../content/books'
import { journeys } from '../learning/journey'
import { LETTERS } from '../content/letters'
import { SIGNS, wear } from '../content/vowels'
import { plainWord } from '../activities/games'
import { LEVELS, starsOf } from '../learning/levels'
import { isMastered } from '../learning/mastery'
import { strip } from '../learning/hebrew'
import { isWord, type About } from '../learning/about'
import { meaning, plainAnswer, TOPIC_NAMES } from '../content/talks'
import { LEVEL_NAMES, OPEN, STALLS } from '../numbers/content'
import { sorted } from '../numbers/rounds'
import { starsAt, taskOf, written } from '../numbers/plan'
import type { Progress } from '../learning/store'
import type { Settings } from '../audio/voice'

const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', parent?: Node, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; parent?.appendChild(e); return e }
const letterName = (id: string) => id === 'ץ' ? 'צדי סופית' : id
/** What a stored item is called, for a grown-up. */
export function itemName(id: string): string {
  const task = id.startsWith('n_') ? taskOf(id) : null
  if (task) return task.kind === 'count' ? `המספר ${task.a}` : task.kind === 'order' ? `המספר ש${task.b > 0 ? 'אחרי' : 'לפני'} ${task.a}` : task.kind === 'compare' ? task.ask === 'sign' ? `הסימן בין \u2066${task.a}\u2069 ל־\u2066${task.b}\u2069` : `מה ${task.ask ? 'פחות' : 'יותר'}, \u2066${task.a}\u2069 או \u2066${task.b}\u2069` : `\u2066${written(task)}\u2069`
  if (id.startsWith('word_')) return plainWord(id.slice(5))
  if (id.startsWith('book_')) { const b = BOOKS.find(b => b.id === id.slice(5)); return b ? `הספר ״${titleOf(b)}״` : id }
  if (id.startsWith('script_')) return `${plainWord(id.slice(7))} (בכתב)`
  if (id.startsWith('pair_')) return `${[...id.slice(5)].join(' מול ')}`
  if (id.startsWith('game_')) return `${letterName(id.slice(5))} (במשחקים)`
  if (id.startsWith('m_')) return SIGNS.find(m => m.id === id.slice(2))?.plain ?? (id === 'm_chataf' ? 'חטפים (שלושתם יחד)' : id)
  if (/^k.$/.test(id)) return `${letterName(id[1])} (בכתב)`
  return `האות ${letterName(id)}`
}
export function summary(p: Progress) {
  const items = Object.values(p.items), words = items.filter(i => i.id.startsWith('word_'))
  return { mastered: items.filter(isMastered), practise: items.filter(i => i.days === 0), growing: items.filter(i => i.days === 1), wordsMastered: words.filter(isMastered).length, words: words.length }
}

/** Two or three things to do together, without a screen, made of what she is practising now. */
export function atHome(p: Progress): string[] {
  const ids = summary(p).practise.map(i => i.id), few = (keep: (id: string) => boolean, n: number) => ids.filter(keep).slice(0, n), out: string[] = []
  const words = few(id => id.startsWith('word_'), 3).map(id => plainWord(id.slice(5))), letters = [...new Set(few(id => /^(game_)?[א-ת]$/.test(id), 4).map(id => letterName(id.at(-1)!)))].slice(0, 2), sums = few(id => id.startsWith('n_') && ['add', 'sub'].includes(taskOf(id)?.kind ?? ''), 2)
  if (letters.length) out.push(`אותיות: חפשו יחד את ${letters.map(l => `האות ${l}`).join(' ואת ')} על שלטים, על אריזות ובספרים.`)
  if (words.length) out.push(`מילים: כתבו על פתקים ${words.map(w => `״${w}״`).join(', ')}, החביאו בבית, ובקשו ממנה לקרוא כל פתק שהיא מוצאת.`)
  if (sums.length) out.push(`חשבון: פתרו עם כפיות או כפתורים ${sums.map(id => `\u2066${written(taskOf(id)!)}\u2069`).join(' ואת ')}. קודם מסדרים, אחר כך סופרים.`)
  if (out.length < 2) { const read = BOOKS.filter(b => p.more.includes(bookKey(b.id))).at(-1); out.push(read ? `קריאה: בקשו ממנה לספר לכם מה קרה בספר ״${titleOf(read)}״, ואז לקרוא לכם אותו.` : 'קריאה: קראו לה סיפור קצר, ועצרו במילה קצרה שהיא יכולה לקרוא לבד.') }
  if (out.length < 2) out.push('כתיבה: כתבו יחד את השם שלה באצבע על קמח או חול.')
  return out
}

/** What she told the people of the village: a parent sees it, can put it right and can erase it. */
function knows(box: HTMLElement, about: About, save: () => void) {
  type Topic = keyof typeof TOPIC_NAMES
  /** The answer that was erased last. Until something else is done here, it can come back exactly as it was. */
  let gone: { topic: Topic; value: unknown; ink: About['ink'] } | null = null
  const draw = () => {
    box.replaceChildren(); node('h3', 'מה הדמויות יודעות', box)
    const topics = (Object.keys(TOPIC_NAMES) as Topic[]).filter(t => about[t] !== undefined)
    node('p', topics.length ? 'הדמויות שואלות שאלות קצרות וזוכרות את התשובות. אפשר לתקן או למחוק כל תשובה. מה שלומה היום לא נשמר.' : 'הדמויות שואלות שאלות קצרות, למשל ״איך קוראים לך?״. התשובות יופיעו כאן. עוד אין תשובות.', box, 'small')
    if (gone) {
      const was = gone, bar = node('div', '', box, 'undo'), text = node('span', `נמחק: ${TOPIC_NAMES[was.topic]}`, bar), undo = node('button', 'ביטול המחיקה', bar, 'plain'); text.setAttribute('role', 'status'); undo.type = 'button'
      undo.onclick = () => { Object.assign(about, { [was.topic]: was.value }, was.ink ? { ink: was.ink } : {}); gone = null; save(); draw(); box.querySelector<HTMLElement>(`[data-topic=${was.topic}]`)?.focus() }
    }
    for (const t of topics) {
      const row = node('div', '', box, 'known-row'), label = node('label', TOPIC_NAMES[t], row), input = node('input', '', label), number = t === 'age' || t === 'apples', drop = node('button', 'למחוק', row, 'plain'); drop.type = 'button'; drop.setAttribute('aria-label', `למחוק: ${TOPIC_NAMES[t]}`)
      const value = () => t === 'name' || t === 'letter' || number ? String(about[t]) : plainAnswer(t, about[t]!)
      const say = node('p', '', row, 'saved'); say.id = `about-${t}`; say.setAttribute('role', 'status'); input.dataset.topic = t; input.setAttribute('aria-describedby', say.id)
      input.type = 'text'; input.autocomplete = 'off'; input.value = value(); if (number) input.inputMode = 'numeric'
      input.onchange = () => {
        const x = strip(input.value).trim().replace(/\s+/g, ' '), n = Number(x), ok = number ? /^\d$/.test(x) && n >= (t === 'age' ? 3 : 1) : t === 'letter' ? /^[א-ת]$/.test(x) : isWord(x)
        input.setAttribute('aria-invalid', String(!ok)); say.className = ok ? 'saved' : 'warn'; say.textContent = ok ? '' : `לא נשמר. ${number ? `צריך ספרה אחת, מ־${t === 'age' ? 3 : 1} עד 9.` : t === 'letter' ? 'צריך אות אחת.' : 'צריך עד 12 אותיות בעברית.'}`
        if (!ok || x === value()) return
        if (t === 'age' || t === 'apples') about[t] = n; else if (t === 'name') { about.name = x; delete about.ink } else if (t === 'letter') about.letter = x; else about[t] = meaning(t, x)
        save(); say.textContent = 'נשמר.'
      }
      drop.onclick = () => { gone = { topic: t, value: about[t], ink: t === 'name' ? about.ink : undefined }; delete about[t]; if (t === 'name') delete about.ink; save(); draw(); box.querySelector<HTMLElement>('.undo button')?.focus() }
    }
    if (!topics.length) return
    node('p', 'ילדה אחרת משחקת במכשיר הזה? אפשר למחוק את השם והתשובות. ההתקדמות משותפת לכל מי שמשחקת בדפדפן הזה, והיא תישאר.', box, 'small')
    const other = node('button', 'למחוק רק את השם והתשובות', box, 'plain other'); other.type = 'button'
    other.onclick = () => { // asked once more, because it cannot be brought back
      other.remove(); node('p', 'השם וכל התשובות יימחקו מהמכשיר, ואי אפשר יהיה לשחזר אותם. ההתקדמות תישאר. למחוק?', box)
      const no = node('button', 'לא, לשמור', box, 'plain main'), yes = node('button', 'כן, למחוק', box, 'plain'); no.type = yes.type = 'button'; no.onclick = () => { draw(); box.querySelector<HTMLElement>('.other')?.focus() }; no.focus()
      yes.onclick = () => { for (const k of Object.keys(about)) delete about[k as keyof About]; gone = null; save(); draw(); box.tabIndex = -1; box.focus() }
    }
  }
  draw()
}

/** The page for parents: what she learned, what to practise, sound, and starting over. */
export function parentPage(card: HTMLElement, p: Progress, settings: Settings, light: boolean, kept: boolean, on: { change(s: Settings): void; /** a calmer picture for a weak device */ light(on: boolean): void; /** false: it could not be erased */ reset(): boolean }, known?: { about: About; /** something was changed or erased */ save(): void }): void {
  const s = summary(p), all = node('div', '', card, 'parents'); all.tabIndex = 0
  // Reading begins at the top: without this the focus would jump to the last button, far below.
  const head = node('div', '', all, 'top'), top = node('h2', 'להורים', head), parts = node('div', '', head, 'parts'); top.tabIndex = -1; queueMicrotask(() => top.focus({ preventScroll: true }))
  // Three parts, so that the sound is not at the end of a long report.
  const [page, told, setup] = ['התקדמות', 'היכרות', 'הגדרות'].map((name, i) => {
    const part = node('div', '', all, 'part'), b = node('button', name, parts); b.type = 'button'; part.hidden = i > 0; b.setAttribute('aria-pressed', String(!i))
    b.onclick = () => { [...parts.children].forEach((x, n) => x.setAttribute('aria-pressed', String(n === i))); all.querySelectorAll<HTMLElement>('.part').forEach((x, n) => { x.hidden = n !== i }); all.scrollTop = 0 }
    return part
  })
  if (!kept) node('p', 'שימו לב: הדפדפן הזה לא שומר את ההתקדמות. אולי זו גלישה פרטית, או שהזיכרון מלא.', page, 'warn')
  const home = node('section', '', page), tips = (node('h3', 'לתרגל יחד השבוע, בלי מסך', home), node('ul', '', home)); for (const t of atHome(p)) node('li', t, tips)
  const letters = node('section', '', page); node('h3', `אותיות: ${p.done.length} מתוך ${LETTERS.length + 1}`, letters)
  const table = node('div', '', letters, 'letters')
  for (const id of [...LETTERS.map(l => l.id), 'ץ'].sort((a, b) => a.localeCompare(b, 'he'))) {
    const stars = starsOf(p, id), d = node('span', '', table, p.done.includes(id) ? 'yes' : ''); node('b', id, d); node('i', LEVELS.map(l => stars.includes(l.id) ? '●' : '○').join(''), d)
    d.setAttribute('aria-label', `${letterName(id)}: ${stars.length ? `רמות ${stars.join(', ')}` : 'עוד לא התחילה'}`)
  }
  node('p', 'העיגולים מראים אילו רמות הושלמו: צלילים, מילים קצרות, מילים ארוכות, כתב.', letters, 'small')
  const vowels = node('section', '', page), state = (id: string) => { const i = p.items[`m_${id}`]; return !i ? 0 : isMastered(i) ? 3 : i.days ? 2 : 1 }, together = !!p.items.m_chataf
  node('h3', `ניקוד: שולטת ב־${SIGNS.filter(s => state(s.id) === 3).length} מתוך ${SIGNS.length} סימנים`, vowels); const signs = node('div', '', vowels, 'letters signs')
  for (const s of SIGNS) {
    const n = state(s.id), d = node('span', '', signs, n === 3 ? 'yes' : ''), word = !n && together && s.id.startsWith('chataf') ? 'רק בקבוצה' : ['עוד לא תורגל', 'לתרגל', 'בדרך', 'שולטת'][n]; node('b', wear(s.id.startsWith('chataf') ? 'ח' : 'ל', s.sign), d); node('small', s.plain, d); node('small', word, d, 'state')
    d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${s.plain}: ${word}`)
  }
  node('p', 'כל סימן נספר לבד. ״שולטת״ פירושה הצלחה בלי טעויות בשני ימים שונים. הסימנים מתורגלים בשיעורי האותיות ברמה 3 ובלשונית ״ניקוד״.', vowels, 'small')
  if (together && SIGNS.some(s => s.id.startsWith('chataf') && !state(s.id))) node('p', '״רק בקבוצה״: שלושת החטפים תורגלו יחד בלשונית ״ניקוד״, והחטף הזה עוד לא נבדק לבדו.', vowels, 'small')
  const sums = node('section', '', page), stalls = STALLS.filter(s => OPEN.includes(s.id)); node('h3', `מספרים: ${stalls.filter(s => starsAt(p, s.id).length).length} מתוך ${stalls.length} דוכנים`, sums)
  const rows = node('div', '', sums, 'letters stalls'), sheet = sorted(p.items)
  for (const s of stalls) {
    const stars = starsAt(p, s.id), d = node('span', '', rows, stars.length ? 'yes' : ''), name = strip(s.name).replace('לספר', 'לספור').replace('חבור', 'חיבור').replace('חסור', 'חיסור'); node('b', s.face, d).dir = 'ltr'; node('small', name, d); node('i', LEVEL_NAMES.map((_, i) => stars.includes(i + 1) ? '●' : '○').join(''), d)
    d.setAttribute('aria-label', `${name}: ${stars.length ? `רמות ${stars.join(', ')}` : 'עוד לא התחילה'}`)
  }
  node('p', `העיגולים מראים אילו רמות הושלמו: ${LEVEL_NAMES.map(strip).join(', ')}.`, sums, 'small')
  if (sheet.practise + sheet.mastered) node('p', `תרגילי חיבור וחיסור: ${sheet.practise} בתרגול, ${sheet.mastered} בשליטה.`, sums)
  const books = BOOKS.filter(b => p.more.includes(bookKey(b.id))), trips = journeys(p), shelf = node('section', '', page); node('h3', `ספרים: ${books.length} מתוך ${BOOKS.length}`, shelf); node('p', books.length ? books.map(titleOf).join(' · ') : 'עוד לא קראה ספר לבד. הספרים נמצאים במפה, תחת ״ספרים״.', shelf)
  node('p', trips ? `מסעות יומיים שהושלמו: ${trips}. המסע הוא תרגול קצר: חזרה, דבר חדש וספר.` : 'המסע היומי, בכפתור הדגל, הוא תרגול קצר: חזרה, דבר חדש וספר.', shelf, 'small')
  const list = (title: string, ids: string[], none: string) => { const c = node('section', '', page); node('h3', title, c); node('p', ids.length ? ids.slice(0, 24).map(itemName).join(' · ') + (ids.length > 24 ? ` ועוד ${ids.length - 24}` : '') : none, c) }
  list('כדאי לתרגל', s.practise.map(i => i.id), 'אין כרגע. כל מה שתורגל נענה נכון.')
  list('בדרך לשליטה', s.growing.map(i => i.id), 'עוד אין.')
  list(`שולטת (${s.mastered.length})`, s.mastered.map(i => i.id), 'פריט עובר לכאן אחרי הצלחה בלי טעויות בשני ימים שונים.')
  node('p', '״האות ב״ פירושה שיעור שלם של האות, כולל הכתיבה ובניית המילים, בלי טעויות. ״ב (במשחקים)״ פירושה זיהוי האות בבינגו או בגשר, והוא נספר בנפרד.', page.lastElementChild!, 'small')
  if (p.more.length) list('ניקוד וכתב', p.more.filter(x => /^(m_|k)/.test(x)), 'עוד לא התחילה.')

  if (known) knows(node('section', '', told), known.about, known.save); else parts.children[1].remove()

  const sound = node('section', '', setup); node('h3', 'קול', sound)
  const row = (text: string, input: HTMLInputElement) => { const l = node('label', '', sound); l.append(input, document.createTextNode(text)); return input }
  const vol = node('input'); vol.type = 'range'; vol.min = '0'; vol.max = '1'; vol.step = '0.1'; vol.value = String(settings.volume); row('עוצמה', vol)
  const spare = node('input'); spare.type = 'checkbox'; spare.checked = settings.spare; row('להשתמש בקול של המכשיר כשחסרה הקלטה', spare)
  vol.oninput = spare.onchange = () => on.change({ volume: Number(vol.value), spare: spare.checked })

  const view = node('section', '', setup); node('h3', 'תצוגה', view)
  const easy = node('input'), easyLabel = node('label', '', view); easy.type = 'checkbox'; easy.checked = light; easyLabel.append(easy, document.createTextNode('מצב חיסכון: פחות עומס על המכשיר'))
  node('p', 'מתאים למחשב או לטלפון חלש, או כשהמכשיר מתחמם. הכפר מצויר בפחות פרטים. האותיות ודף הכתיבה נשארים חדים.', view, 'small')
  easy.onchange = () => on.light(easy.checked)

  const about = node('section', '', setup); node('h3', 'על המשחק', about)
  node('p', 'ההתקדמות, השם והתשובות לדמויות נשמרים רק במכשיר הזה ולא נשלחים לשום מקום. אין הרשמה, אין פרסומות ואין איסוף מידע.', about)
  node('p', 'תנועות הדמויות: KayKit Adventurers מאת Kay Lousberg (CC0). גופנים: Rubik ו־Gveret Levin (SIL OFL 1.1). מנוע: Three.js (MIT). הקולות נוצרו במחשב.', about, 'small')
  const reset = node('section', '', setup, 'end'), ask = node('button', 'להתחיל מההתחלה', reset, 'plain'); ask.type = 'button'
  ask.onclick = () => {
    ask.remove(); node('p', 'כל ההתקדמות, באותיות ובמספרים, וגם השם והתשובות לדמויות יימחקו ואי אפשר יהיה לשחזר אותם. למחוק?', reset)
    const no = node('button', 'לא, לשמור', reset, 'plain main'), yes = node('button', 'כן, למחוק', reset, 'plain'); no.type = yes.type = 'button'
    no.onclick = () => { reset.replaceChildren(ask); ask.focus() }; yes.onclick = () => { if (!on.reset()) node('p', 'המחיקה לא הצליחה. אפשר לנסות שוב, או למחוק את נתוני האתר בהגדרות הדפדפן.', reset, 'warn') }; no.focus()
  }
}
