// Letter outlines from Rubik Bold (SIL OFL) for the 3D letters and digits.
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
const out = {}
for (const [part, letters] of [['hebrew', 'אבגדהוזחטיכלמנסעפצקרשתםןץףך'], ['latin', '0123456789+−=']]) for (const c of letters) {
  const b = readFileSync(`node_modules/@fontsource/rubik/files/rubik-${part}-700-normal.woff`), font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
  const p = font.charToGlyph(c).getPath(0, 0, 100)
  out[c] = p.commands.map(k => [k.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter(a => a in k).map(a => Math.round((a[0] === 'y' ? -k[a] : k[a]) * 10) / 10)])
}
writeFileSync('src/content/glyphs.json', JSON.stringify(out))
console.log(Object.keys(out).length, JSON.stringify(out['ל']).slice(0, 200))
