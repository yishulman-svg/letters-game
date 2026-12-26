import { execFile } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Lets tools/record.html save a recording on this computer. It exists only in the development server and is never published. */
const recorder = (): Plugin => ({
  name: 'voice-recorder', apply: 'serve',
  configureServer(server) {
    const reply = (res: import('node:http').ServerResponse, code: number, text: string) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(text)) }
    server.middlewares.use('/record-voice/', (req, res) => {
      const id = (req.url ?? '').replace(/^\//, '')
      const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? ''), same = req.headers.origin === `http://${req.headers.host}`
      if (req.method !== 'POST' || !local || !same || !/^[a-z0-9_]{2,40}$/.test(id)) return reply(res, 403, 'no')
      const parts: Buffer[] = []; let size = 0
      req.on('data', (b: Buffer) => { size += b.length; if (size < 20e6) parts.push(b) })
      req.on('end', () => {
        if (size >= 20e6 || size < 200) return reply(res, 400, 'size')
        const dir = 'recordings/mine'; mkdirSync(dir, { recursive: true }); const raw = `${dir}/${id}.audio`; writeFileSync(raw, Buffer.concat(parts))
        // Trim silence, even out the loudness, and store it like the other voice files.
        execFile('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-ac', '1', '-ar', '24000', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-19:TP=-1.5', '-b:a', '64k', `public/audio/${id}.mp3`], e => {
          if (e) return reply(res, 500, 'ffmpeg')
          writeFileSync('src/content/recorded.json', JSON.stringify(readdirSync('public/audio').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort()))
          reply(res, 200, 'ok')
        })
      })
    })
  },
})
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 }, plugins: [recorder()],
  test: { testTimeout: 30_000 } }) // some tests try hundreds of cases, and a busy or slow computer needs more than the usual five seconds
