// Makes the small copies of the models that the game loads: public/models/*.glb -> public/packed/*.glb
// Run it again after changing a model:  node tools/pack-models.mjs   (gets gltfpack 1.3.0, MIT, through npx)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, statSync } from 'node:fs'

const PACKER = process.env.GLTFPACK ? ['node', [process.env.GLTFPACK]] : ['npx', ['--yes', 'gltfpack@1.3.0']]
mkdirSync('public/packed', { recursive: true })
for (const f of readdirSync('public/models').filter(f => f.endsWith('.glb'))) {
  const land = ['world.glb', 'south.glb'].includes(f)
  // Names stay, because the game looks for parts and paints by them. Places stay in real units, because the paint reads them.
  // Directions get 12 bits, not 8, so the light on round things stays smooth. Movements are kept exactly as they were timed.
  const how = ['-kn', '-km', '-ke', '-cc', '-ce', 'ext', '-vpf', '-vp', '16', '-vn', '12', ...(land ? [] : ['-af', '0', '-ar', '16', '-at', '20'])]
  execFileSync(PACKER[0], [...PACKER[1], '-i', `public/models/${f}`, '-o', `public/packed/${f}`, ...how], { stdio: ['ignore', 'ignore', 'inherit'], shell: PACKER[0] === 'npx' && process.platform === 'win32' })
  console.log(f, statSync(`public/models/${f}`).size, '->', statSync(`public/packed/${f}`).size)
}
