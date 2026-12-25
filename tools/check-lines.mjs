// Which recording every spoken line of the game uses, from the game's own list. --ids prints the line names only (for check-voice.py).
import { readdirSync } from 'node:fs'
import { createServer } from 'vite'
import recorded from '../src/content/recorded.json' with { type: 'json' }
import same from '../src/content/same-sound.json' with { type: 'json' }
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { LINES } = await vite.ssrLoadModule('/src/content/lines.ts'), { fileFor } = await vite.ssrLoadModule('/src/audio/voice.ts')
await vite.close()
const ids = LINES.map(l => l.id)
if (process.argv.includes('--ids')) console.log(JSON.stringify(ids))
else {
  const onDisk = readdirSync('public/audio').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)), show = (t, l) => console.log(`${t}: ${l.length}`, l.join(' '))
  const silent = ids.filter(i => !fileFor(i)), lost = recorded.filter(i => !onDisk.includes(i)), stray = onDisk.filter(i => !recorded.includes(i)), unknown = [...recorded, ...Object.keys(same)].filter(i => !ids.includes(i))
  console.log(`${ids.length} lines, ${onDisk.length} files, ${ids.filter(i => fileFor(i) && fileFor(i) !== i).length} lines use another line's file`)
  show('lines without a recording', silent); show('listed but not on disk', lost); show('on disk but not listed', stray); show('recordings of unknown lines', unknown)
  if (silent.length || lost.length || stray.length || unknown.length) process.exitCode = 1
}
