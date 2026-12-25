import { expect, it, vi } from 'vitest'
import { LINES } from '../src/content/lines'
import { LEVELS } from '../src/learning/levels'
vi.stubGlobal('document', { querySelector: () => null, createElement: () => ({}) })
const { PAGES } = await import('../src/ui/guide'), rows = PAGES.flatMap(p => p.rows)

it('every instruction is a spoken line, and none comes twice', () => { for (const r of rows) expect(LINES.some(l => l.id === r.line), r.line).toBe(true); expect(new Set(rows.map(r => r.line)).size).toBe(rows.length) })
it('covers every choice and every level', () => { for (const id of ['tab_letters', 'tab_vowels', 'tab_script', 'tab_games', ...LEVELS.map(l => `lvl_${l.id}`)]) expect(rows.map(r => r.line)).toContain(id) })
it('every icon exists, and every title is pointed', () => { for (const r of rows) expect(r.icon).not.toContain('undefined'); for (const p of PAGES) expect(p.title).toMatch(/[\u05B0-\u05BC]/) })
