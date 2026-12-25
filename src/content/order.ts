/** Class order. ז ט ס and then ץ come after everything else and open only then. */
export const ORDER = [...'באלחהנקשרמתיכדגעפוצזטסץ']
const LATE = 'זטסץ'
/** Can she enter this letter's place yet? */
export const isOpen = (letter: string, done: string[]): boolean =>
  !LATE.includes(letter) || ORDER.slice(0, ORDER.indexOf('ז')).every(x => done.includes(x))
