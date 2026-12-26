import { DrawingAnalyzer } from '@edumedia/handwriting-number-recognition'
import { judge, type Look } from './penmanship'
import type { Pt } from './strokes'

/** Compares a drawing with 1372 real ones. Getting them ready takes a moment, so it is done here, beside the game and not in it. */
const reader = new DrawingAnalyzer({ minConfidence: 0 })
export const look = (strokes: Pt[][]): Look | null => {
  const d = reader.analyze({ id: '', strokes, strokeWidth: 9, width: 100, height: 100 }, 1).digits[0]
  return d ? { digit: Number(d.character), confidence: d.confidence, near: d.topMatches.map(m => ({ digit: Number(m.character), distance: m.distance })) } : null
}
export interface Ask { id: number; pages: Pt[][][]; expected: number[] }
self.onmessage = (e: MessageEvent<Ask>) => { const { id, pages, expected } = e.data; self.postMessage({ id, read: pages.map((p, i) => judge(p, expected[i], look)) }) }
