/** Helpers for pointed Hebrew. A "unit" is a letter as a child meets it: בּ and בֿ are different units. */
const MARK = /[\u0591-\u05C7]/
const DAGESH = '\u05BC', RAFE = '\u05BF'
const FINAL: Record<string, string> = { ם: 'מ', ן: 'נ', ץ: 'צ' }

export const marks = (text: string): string[] => [...text.normalize('NFD')].filter(c => MARK.test(c))
export const strip = (text: string): string => [...text.normalize('NFD')].filter(c => !MARK.test(c)).join('')

/** Teaching units needed to read a pointed word. Dagesh matters only for ב כ פ. */
export function units(text: string): string[] {
  const out: string[] = []
  const chars = [...text.normalize('NFD')]
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    if (MARK.test(c)) continue
    let hard = false
    for (let j = i + 1; j < chars.length && MARK.test(chars[j]); j++) if (chars[j] === DAGESH) hard = true
    if ('בכפ'.includes(c) && !hard) out.push(c + RAFE)
    else out.push(c)
  }
  return out
}
export const baseLetter = (unit: string): string => FINAL[unit] ?? unit

/** A pointed word cut into what she taps: each letter together with its marks. */
export function clusters(text: string): string[] {
  const out: string[] = []
  for (const c of text.normalize('NFD')) if (MARK.test(c) && out.length) out[out.length - 1] += c; else out.push(c)
  return out.map(c => c.normalize('NFC'))
}
export const hasVowel = (cluster: string): boolean => /[\u05B1-\u05BB\u05C7]/.test(cluster.normalize('NFD'))
