export interface Letter {
  id: string
  final?: string
  name: string
  /** Letters that can make the same sound: never offered against each other in a sound question. */
  soundsLike: string[]
  /** Letters that are easy to confuse by shape: contrasted only once both are solid. */
  looksLike: string[]
  place: string
}

const L = (id: string, name: string, place: string, soundsLike = '', looksLike = '', final?: string): Letter =>
  ({ id, name, place, soundsLike: [...soundsLike], looksLike: [...looksLike], ...(final ? { final } : {}) })

/** In the order the class met them; the last three were not yet taught. */
export const LETTERS: Letter[] = [
  L('ב', 'בֵּית', 'גַּן הַפַּעֲמוֹן', 'ו', 'כ'),
  L('א', 'אָלֶף', 'בֵּית הַסֵּפֶר', 'הע'),
  L('ל', 'לָמֶד', 'בִּימַת בְּרֵכַת הַשֻּׂלְטָן'),
  L('ח', 'חֵית', 'שַׁעַר יָפוֹ', 'כ', 'הת'),
  L('ה', 'הֵא', 'נַחְלָאוֹת', 'אע', 'חת'),
  L('נ', 'נוּן', 'גֶּשֶׁר הַמֵּיתָרִים', '', 'ג', 'ן'),
  L('ק', 'קוֹף', 'מִזְרֶקֶת טֶדִי', 'כ'),
  L('ש', 'שִׁין', 'מִגְדַּל דָּוִד', 'ס'),
  L('ר', 'רֵישׁ', 'הַתַּחֲנָה הָרִאשׁוֹנָה', '', 'ד'),
  L('מ', 'מֵם', 'שׁוּק מַחֲנֵה יְהוּדָה', '', 'טס', 'ם'),
  L('ת', 'תָּו', 'גַּן הַחַיּוֹת', 'ט', 'חה'),
  L('י', 'יוּד', 'יַעַר יְרוּשָׁלַיִם', '', 'ו'),
  L('כ', 'כַּף', 'הַקַּרְדּוֹ', 'חק', 'ב', 'ך'),
  L('ד', 'דָּלֶת', 'הַגַּן הַבּוֹטָנִי', '', 'ר'),
  L('ג', 'גִּימֶל', 'הַטַּיֶּלֶת', '', 'נ'),
  L('ע', 'עַיִן', 'מוּזֵיאוֹן יִשְׂרָאֵל', 'אה', 'צ'),
  L('פ', 'פֵּא', 'טַחֲנַת הָרוּחַ', '', '', 'ף'),
  L('ו', 'וָו', 'גַּן הַוְּרָדִים', 'ב', 'זי'),
  L('צ', 'צָדִי', 'עֵין יָעֵל', '', 'ע', 'ץ'),
  L('ז', 'זַיִן', 'עֵמֶק הַצְּבָאִים', '', 'ו'),
  L('ט', 'טֵית', 'בֵּית טִיכוֹ', 'ת', 'מ'),
  L('ס', 'סָמֶךְ', 'כִּכַּר סַפְרָא', 'ש', 'מ'),
]

const RAFE = '\u05BF'
/** Units a girl can read. ב starts hard only; soft bet was its own lesson, passed as 'בֿ'. כ and פ bring their soft and final forms. */
export function unlockedUnits(taught: string[]): Set<string> {
  const s = new Set<string>()
  for (const t of taught.map(x => x.normalize('NFD'))) {
    s.add(t)
    if (t === 'כ') { s.add('כ' + RAFE); s.add('ך') }
    if (t === 'פ') { s.add('פ' + RAFE); s.add('ף') }
    const f = LETTERS.find(l => l.id === t)?.final
    if (f && f !== 'ץ') s.add(f) // ץ has its own lesson, last of all
  }
  // Soft bet follows once a girl has moved well past the opening letters.
  if (taught.includes('ב') && taught.includes('י')) s.add('ב' + RAFE)
  return s
}
