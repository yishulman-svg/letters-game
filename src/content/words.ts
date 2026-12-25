import { units } from '../learning/hebrew'
import { unlockedUnits } from './letters'

export interface Word { id: string; text: string }
const W = (id: string, text: string): Word => ({ id, text })

/** Only kamatz, patach and shva. Each word is offered once all its letters are taught. */
export const WORDS: Word[] = [
  W('aba', 'אַבָּא'), W('ba', 'בָּא'), W('baa', 'בָּאָה'), W('ach', 'אָח'), W('lach', 'לַח'), W('chala', 'חַלָּה'),
  W('chana', 'חַנָּה'), W('banana', 'בָּנָנָה'), W('nachal', 'נַחַל'), W('kana', 'קָנָה'), W('nachash', 'נָחָשׁ'), W('har', 'הַר'), W('lama', 'לָמָּה'), W('chaya', 'חַיָּה'),
  W('kama', 'כַּמָּה'), W('lach_f', 'לָךְ'), W('rach', 'רַךְ'), W('ala', 'עָלָה'), W('daf', 'דַּף'), W('kav', 'קַו'), W('matza', 'מַצָּה'),
  W('zaz', 'זָז'), W('zahav', 'זָהָב'), W('tal', 'טַל'), W('katan', 'קָטָן'), W('sal', 'סַל'), W('saba', 'סַבָּא'), W('ratz', 'רָץ'), W('kafatz', 'קָפַץ'),
  W('kal', 'קַל'), W('bakar', 'בָּקָר'), W('shana', 'שָׁנָה'),
  W('kar', 'קַר'), W('barak', 'בָּרָק'), W('nahar', 'נָהָר'),
  W('marak', 'מָרָק'), W('cham', 'חַם'), W('tamar', 'תָּמָר'), W('shabat', 'שַׁבָּת'),
  W('chalav', 'חָלָב'), W('lavan', 'לָבָן'), W('arnav', 'אַרְנָב'), W('yam', 'יָם'),
  W('malka', 'מַלְכָּה'), W('kad', 'כַּד'), W('dvash', 'דְּבַשׁ'), W('yad', 'יָד'),
  W('dag', 'דָּג'), W('gan', 'גַּן'), W('anan', 'עָנָן'), W('para', 'פָּרָה'), W('kaf', 'כַּף'),
  W('vav', 'וָו'), W('tzav', 'צָב'),
]

export function wordsFor(taught: string[]): Word[] {
  const ok = unlockedUnits(taught)
  return WORDS.filter(w => units(w.text).every(u => ok.has(u)))
}
