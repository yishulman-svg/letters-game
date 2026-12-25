import type { Rng } from '../learning/journey'
import { VOWEL_WORDS } from './vowels'
import { WORDS } from './words'

/** The little books. Every sentence is made of words that are recorded one by one, so each word can be tapped and heard. */
export type Backdrop = 'room' | 'field' | 'river' | 'sea' | 'market' | 'rain' | 'night'
export interface Page { words: string[]; /** what makes this sentence different from others: the picture is recognised by it. A page without it is only read. */ key?: string }
export interface Book { id: string; /** words of the title */ title: string[]; tint: string; place: Backdrop; /** on the cover */ cover: string; pages: Page[] }
const P = (text: string, key?: string): Page => ({ words: text.split(' '), key })

export const BOOKS: Book[] = [
  { id: 'arnav', title: ['arnav'], tint: '#3fa35a', place: 'field', cover: 'arnav', pages: [P('arnav lavan', 'arnav'), P('arnav katan', 'arnav'), P('arnav ratz', 'arnav'), P('arnav kafatz', 'arnav'), P('arnav rach', 'arnav')] },
  { id: 'shabat', title: ['shabat'], tint: '#7c4dff', place: 'night', cover: 'chala', pages: [P('aba ba', 'aba'), P('saba ba', 'saba'), P('chana baa', 'chana'), P('chala marak dag'), P('shabat')] },
  { id: 'sal', title: ['sal'], tint: '#ff8a1f', place: 'market', cover: 'sal', pages: [P('saba kana sal', 'sal'), P('saba kana dag', 'dag'), P('saba kana chalav', 'chalav'), P('saba kana banana', 'banana')] },
  { id: 'tzav', title: ['tzav'], tint: '#12a594', place: 'river', cover: 'tzav', pages: [P('tzav katan', 'tzav'), P('tzav zaz', 'tzav'), P('tzav ala', 'tzav'), P('tzav ba', 'tzav')] },
  { id: 'kar', title: ['kar', 'cham'], tint: '#19a3dd', place: 'river', cover: 'marak', pages: [P('nachal kar', 'nachal'), P('chalav kar', 'chalav'), P('marak cham', 'marak'), P('lechem cham', 'lechem')] },
  { id: 'dubi', title: ['dubi'], tint: '#c9812f', place: 'room', cover: 'dubi', pages: [P('dubi katan', 'dubi'), P('dubi rach', 'dubi'), P('buba baa', 'buba'), P('dubi kafatz', 'dubi')] },
  { id: 'geshem', title: ['geshem'], tint: '#3f7df5', place: 'rain', cover: 'geshem', pages: [P('geshem kar', 'geshem'), P('kelev ratz', 'kelev'), P('yeled ratz', 'yeled'), P('kelev kafatz', 'kelev'), P('yeled kafatz', 'yeled')] },
  { id: 'sus', title: ['sus'], tint: '#8a5230', place: 'field', cover: 'sus', pages: [P('sus ratz', 'sus'), P('chamor ba', 'chamor'), P('pil ba', 'pil'), P('achbar katan', 'achbar'), P('sus kafatz', 'sus')] },
  { id: 'shuk', title: ['shuk'], tint: '#e8407f', place: 'market', cover: 'tut', pages: [P('aba kana tut', 'tut'), P('aba kana lechem', 'lechem'), P('aba kana dvash', 'dvash'), P('aba kana glida', 'glida')] },
  { id: 'yam', title: ['yam'], tint: '#31629a', place: 'sea', cover: 'oniya', pages: [P('oniya baa', 'oniya'), P('dag katan', 'dag'), P('dag kafatz', 'dag'), P('chana baa', 'chana')] },
]
const TEXT = new Map([...WORDS, ...VOWEL_WORDS].map(w => [w.id, w.text]))
export const wordText = (id: string): string => TEXT.get(id) ?? id
export const sentence = (p: Page): string => p.words.map(wordText).join(' ')
export const titleOf = (b: Book): string => b.title.map(wordText).join(', ')
export const bookKey = (id: string): string => `b_${id}`
/** Words that say what someone does or what something is like. All the others can be seen. */
export const ACTS = ['ba', 'baa', 'ratz', 'kafatz', 'kana', 'zaz', 'ala', 'lavan', 'katan', 'rach', 'kar', 'cham']
export const seenIn = (p: Page): string[] => p.words.filter(w => !ACTS.includes(w) && w !== 'shabat')

export interface Question { page: Page; options: Page[] }
const mix = <T>(xs: T[], rng: Rng): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
/** Two pages come back as pictures. She finds the sentence that belongs. The two wrong sentences always speak of something that is not in the picture. */
export function questions(book: Book, rng: Rng = Math.random, count = 2): Question[] {
  const mine = book.pages.filter(p => p.key), all = BOOKS.flatMap(b => b.pages).filter(p => p.key), asked: Page[] = []
  for (const p of mix(mine, rng)) if (asked.length < count && !asked.some(a => a.key === p.key)) asked.push(p)
  for (const p of mix(mine, rng)) if (asked.length < count && !asked.includes(p)) asked.push(p)
  return asked.map(page => {
    const wrong: Page[] = [], there = seenIn(page)
    // Sentences of this book come first, then those of the same length from other books.
    for (const p of [...mix(mine, rng), ...mix(all, rng).sort((a, b) => Math.abs(a.words.length - page.words.length) - Math.abs(b.words.length - page.words.length))])
      if (wrong.length < 2 && !there.includes(p.key!) && wrong.every(w => w.key !== p.key && sentence(w) !== sentence(p))) wrong.push(p)
    return { page, options: mix([page, ...wrong], rng) }
  })
}
