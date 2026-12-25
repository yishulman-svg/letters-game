// Letter outlines from Rubik Bold (SIL OFL) for the 3D letters.
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'
const b = readFileSync('node_modules/@fontsource/rubik/files/rubik-hebrew-700-normal.woff')
const font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
const out = {}
for (const c of 'אבגדהוזחטיכלמנסעפצקרשתםןץףך') {
  const p = font.charToGlyph(c).getPath(0, 0, 100)
  out[c] = p.commands.map(k => [k.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter(a => a in k).map(a => Math.round((a[0] === 'y' ? -k[a] : k[a]) * 10) / 10)])
}
writeFileSync('src/content/glyphs.json', JSON.stringify(out))
console.log(Object.keys(out).length, JSON.stringify(out['ל']).slice(0, 200))
