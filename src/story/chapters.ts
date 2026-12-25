import type { Progress } from '../learning/store'

/** The parts of the story. `need`: how many places must have their colour back. Seen parts are kept in `more`. */
export const CHAPTERS = [
  { id: 's_start', world: 'letters', need: 0, title: 'הָרוּחַ הַקְּטַנָּה' },
  { id: 's_lanterns', world: 'letters', need: 3, title: 'הַפָּנָסִים' },
  { id: 's_sorry', world: 'letters', need: 7, title: 'סוּפוֹנִית' },
  { id: 's_kites', world: 'letters', need: 12, title: 'הָעֲפִיפוֹנִים' },
  { id: 's_thanks', world: 'letters', need: 18, title: 'הַשְּׁכֵנִים' },
  { id: 's_party', world: 'letters', need: 23, title: 'מְסִבַּת הַפָּנָסִים' },
  { id: 's_market', world: 'numbers', need: 10, title: 'הַשּׁוּק' },
] as const
export type Chapter = typeof CHAPTERS[number]['id']
export const seen = (p: Pick<Progress, 'more'>, id: Chapter): boolean => p.more.includes(id)
/** The part that is waiting to be shown now, if any. Always the earliest one, so the story never jumps. */
export const waiting = (p: Pick<Progress, 'more'>, world: 'letters' | 'numbers', coloured: number): Chapter | undefined =>
  CHAPTERS.find(c => c.world === world && !seen(p, c.id) && coloured >= c.need)?.id
