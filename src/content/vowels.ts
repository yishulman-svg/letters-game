import { KEYS } from './keys'
import type { Word } from './words'

/** What a mark sounds like. '' is the quiet שווא. */
export type Sound = 'a' | 'i' | 'e' | 'o' | 'u' | ''
export interface Mark { id: string; name: string; /** the mark itself; the full חולם and שורוק bring a ו */ sign: string; sound: Sound; tint: string; words: Word[] }
const W = (rows: string): Word[] => rows.split(', ').map(r => { const [id, text] = r.split(' '); return { id, text } })

export const MARKS: Mark[] = [
  { id: 'kamatz', name: 'קָמָץ', sign: '\u05B8', sound: 'a', tint: '#e8403f', words: W('dag דָּג, yam יָם, yad יָד, nahar נָהָר, zahav זָהָב, chalav חָלָב, para פָּרָה, nachash נָחָשׁ') },
  { id: 'patach', name: 'פַּתָּח', sign: '\u05B7', sound: 'a', tint: '#ff8a1f', words: W('gan גַּן, kad כַּד, sal סַל, daf דַּף, har הַר, kaf כַּף, tal טַל, nachal נַחַל') },
  { id: 'chirik', name: 'חִירִיק', sign: '\u05B4', sound: 'i', tint: '#3f7df5', words: W('sir סִיר, mits מִיץ, pil פִּיל, shir שִׁיר, ir עִיר, tik תִּיק') },
  { id: 'tsere', name: 'צֵירֵי', sign: '\u05B5', sound: 'e', tint: '#12a594', words: W('ets עֵץ, chets חֵץ, lev לֵב, ner נֵר, shen שֵׁן, zer זֵר') },
  { id: 'segol', name: 'סֶגּוֹל', sign: '\u05B6', sound: 'e', tint: '#3fa35a', words: W('shemesh שֶׁמֶשׁ, keter כֶּתֶר, degel דֶּגֶל, lechem לֶחֶם, geshem גֶּשֶׁם, kelev כֶּלֶב, yeled יֶלֶד') },
  { id: 'cholam', name: 'חוֹלָם', sign: 'וֹ', sound: 'o', tint: '#7c4dff', words: W('kos כּוֹס, or אוֹר, chol חוֹל, chof חוֹף, tof תֹּף, dov דֹּב') },
  { id: 'shuruk', name: 'שׁוּרוּק', sign: 'וּ', sound: 'u', tint: '#e8407f', words: W('sus סוּס, tut תּוּת, chut חוּט, shuk שׁוּק, lul לוּל, gur גּוּר') },
  { id: 'kubutz', name: 'קֻבּוּץ', sign: '\u05BB', sound: 'u', tint: '#19a3dd', words: W('buba בֻּבָּה, suka סֻכָּה, sulam סֻלָּם, dubi דֻּבִּי, chupa חֻפָּה') },
  { id: 'shva', name: 'שְׁוָא', sign: '\u05B0', sound: '', tint: '#5b6bd6', words: W('dvash דְּבַשׁ, malka מַלְכָּה, arnav אַרְנָב, parpar פַּרְפַּר, achbar עַכְבָּר, glida גְּלִידָה, tmuna תְּמוּנָה') },
  { id: 'chataf', name: 'חֲטָפִים', sign: '\u05B2', sound: 'a', tint: '#c9812f', words: W('chamor חֲמוֹר, chalom חֲלוֹם, egoz אֱגוֹז, oniya אֳנִיָּה, agala עֲגָלָה, hadas הֲדַס, anavim עֲנָבִים, emet אֱמֶת, oranim אֳרָנִים') },
]
/** Every mark by itself, as it is asked by name and remembered: the three חטפים each have a name of their own. `twin` is the one it is most easily mixed up with. */
export interface Sign { id: string; /** without its own marks, for a grown-up */ plain: string; name: string; sign: string; sound: Sound; twin?: string }
const PLAIN: Record<string, [string, string?]> = { kamatz: ['קמץ', 'patach'], patach: ['פתח', 'kamatz'], chirik: ['חיריק'], tsere: ['צירי', 'segol'], segol: ['סגול', 'tsere'], cholam: ['חולם'], shuruk: ['שורוק', 'kubutz'], kubutz: ['קובוץ', 'shuruk'], shva: ['שווא'] }
export const SIGNS: Sign[] = [
  ...MARKS.filter(m => PLAIN[m.id]).map(({ id, name, sign, sound }) => ({ id, name, sign, sound, plain: PLAIN[id][0], twin: PLAIN[id][1] })),
  { id: 'chataf_patach', plain: 'חטף פתח', name: 'חֲטַף פַּתָּח', sign: '\u05B2', sound: 'a', twin: 'patach' },
  { id: 'chataf_segol', plain: 'חטף סגול', name: 'חֲטַף סֶגּוֹל', sign: '\u05B1', sound: 'e', twin: 'segol' },
  { id: 'chataf_kamatz', plain: 'חטף קמץ', name: 'חֲטַף קָמָץ', sign: '\u05B3', sound: 'o', twin: 'kamatz' },
]
export const VOWEL_WORDS: Word[] = [...new Map(MARKS.flatMap(m => m.words).map(w => [w.id, w])).values()]

/** Letters that sound the same share one recording. */
const SAME: Record<string, string> = { ayin: 'alef', tet: 'tav', kaf: 'kof', vav: 'vet', chaf: 'chet' }
const FORMS: Record<string, string> = { alef: 'א', bet: 'בּ', vet: 'ב', gimel: 'גּ', dalet: 'דּ', he: 'ה', zayin: 'ז', chet: 'ח', tav: 'תּ', yod: 'י', kof: 'ק', lamed: 'ל', mem: 'מ', nun: 'נ', samech: 'ס', pe: 'פּ', fe: 'פ', tzadi: 'צ', resh: 'ר', shin: 'שׁ' }
const ADD: Record<string, string> = { i: '\u05B4י', e: '\u05B5', o: 'וֹ', u: 'וּ' }
const LATIN: Record<string, string> = { alef: '', bet: 'b', vet: 'v', gimel: 'g', dalet: 'd', he: 'h', zayin: 'z', chet: 'kh', tav: 't', yod: 'y', kof: 'k', lamed: 'l', mem: 'm', nun: 'n', samech: 's', pe: 'p', fe: 'f', tzadi: 'ts', resh: 'r', shin: 'sh' }
const LIKE: Record<string, string> = { i: 'ee', e: 'e', o: 'o', u: 'oo' }
/** The line for a consonant with a vowel. The "a" syllables were recorded first and keep their names. */
export const syllableLine = (key: string, sound: Sound): string =>
  sound === '' ? `end_${key === 'chaf' ? key : SAME[key] ?? key}` : sound === 'a' ? `syl_${key === 'chaf' ? 'chet' : key}` : `syl_${SAME[key] ?? key}_${sound}`
export const SYLLABLES = Object.entries(FORMS).flatMap(([key, c]) => ['i', 'e', 'o', 'u'].map(v => ({ id: `syl_${key}_${v}`, text: (c + ADD[v]).normalize('NFC'), hint: LATIN[key] + LIKE[v] })))

/** A letter wearing a mark, written the way she will meet it: בּ כּ פּ with their dot. */
export function wear(letter: string, sign: string): string {
  const base = 'בכפגדת'.includes(letter) ? letter + '\u05BC' : letter === 'ש' ? letter + '\u05C1' : letter
  return (base + sign).normalize('NFC')
}
export const soundOfWear = (letter: string, sound: Sound): string => syllableLine(KEYS[letter], sound)
