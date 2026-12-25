import { it, expect } from 'vitest'
import { LINES } from '../src/content/lines'
import { wordsFor } from '../src/content/words'
it('has unique file-safe ids', () => {
  expect(new Set(LINES.map(l => l.id)).size).toBe(LINES.length)
  for (const l of LINES) expect(l.id).toMatch(/^[a-z0-9_]+$/)
})
it('speaks every word offered with the first five letters', () => {
  for (const w of wordsFor(['ב', 'א', 'ל', 'ח', 'ה'])) expect(LINES.find(l => l.id === `word_${w.id}`)?.text).toBe(w.text)
})
