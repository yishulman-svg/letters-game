/** How finely the world is drawn. `shadowEvery`: frames between shadow updates, while something moves and while all is calm. */
export interface Look { ratio(w: number, h: number, screen: number): number; shadow: number; shadowEvery: [number, number]; plants: number; /** the soft glow over the whole picture */ glow: boolean; /** butterflies, petals, people who stand around: 0 to 1 */ life: number }

/** Whether the picture is made by the computer itself, without a graphics card. */
export function drawnBySoftware(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return isSoftware(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) } catch { return false }
}
export const isSoftware = (name: string) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)

const WINDOW = 45, SLOW = 28, PAUSE = 1000, LOWEST = 5, STEADY = 40
/** Chooses the quality: full, light (a parent asked for it), and lower step by step on a device that cannot keep up. */
export class Quality {
  /** steps taken down because the pictures came too slowly */
  level = 0
  private sum = 0
  private count = 0
  private late = 0
  private slow = 0
  private good = 0
  private long = false
  private raised = false
  private stay = false
  /** time of one picture at the lowest step, while the full picture is tried once more to compare */
  private probe = 0
  private warm = 0
  /** the comparison is over: the lowest step is really quicker */
  private settled = false
  /** time of one picture when it turned out that nothing helps; 0: not so */
  private useless = 0
  /** `bare`: there is no graphics card, the computer draws by itself. Measured: the plants are most of the work, then the sharpness, then the shadows. */
  constructor(public light: boolean, private changed: () => void, readonly bare = false) {}
  get now(): Look {
    if (this.bare) return { ratio: (w, h) => Math.max(0.4, Math.min(1, Math.sqrt(640 * 360 / (w * h)))), shadow: 512, shadowEvery: [1e9, 1e9], plants: 0.03, glow: false, life: 0.1 }
    const { light, level } = this
    return {
      // Sharpness beyond an ordinary screen goes first, then close shadows, then plants, and only at the end sharpness again.
      ratio: (w, h, screen) => {
        const most = Math.min(screen, 2), full = light ? Math.min(most, Math.max(0.5, Math.sqrt(1280 * 720 / (w * h)))) : most
        return Math.max(Math.min(full, 1), full - 0.35 * Math.min(level, 2)) * (level === LOWEST ? 0.75 : 1)
      },
      shadow: light ? 1024 : 2048,
      shadowEvery: light || level > 2 ? [3, 8] : [2, 3],
      plants: (light ? 0.35 : 1) * (level > 3 ? 0.5 : 1),
      // What is only beautiful goes before anything else.
      glow: !light && !level, life: light ? 0.3 : [1, 1, 0.7, 0.5, 0.3, 0.1][level],
    }
  }
  /** In light mode a fast screen (120 pictures a second and more) shows every second one. */
  skip(ms: number): boolean { return this.light && ms < 10.5 }
  forget() { this.sum = this.count = this.late = this.slow = 0 }
  /** Another world, or a window of another size: what was learned about the speed no longer holds. */
  again() { if (this.probe) { this.level = LOWEST; this.changed() } this.stay = this.raised = this.settled = false; this.useless = this.probe = this.warm = this.good = 0; this.forget() }
  /** One picture took `ms`. A single long pause (another tab, a sleeping device) says nothing about speed, and neither does a hitch while something loads. */
  frame(ms: number, visible: boolean) {
    if (this.bare) return
    const pause = !visible || (ms > PAUSE && !this.long); this.long = visible && ms > PAUSE
    if (pause) return this.forget()
    if (this.warm) { this.warm--; return }
    this.sum += ms; if (ms > SLOW) this.late++
    if (++this.count < WINDOW && (this.sum < 5000 || this.count < 12)) return
    const typical = this.sum / this.count, bad = this.late > this.count / 2, slow = this.slow; this.forget()
    if (this.probe) return this.compare(typical)
    if (!bad) { // after a long good stretch one step back up is tried; if that was too much, it is not tried again
      if (this.level && !this.stay && ++this.good >= STEADY) { this.good = 0; this.raised = true; this.level--; this.changed() }
      return
    }
    this.good = 0
    if (!slow && !this.level) { this.slow = 1; return } // the first step needs two slow stretches in a row, the next ones follow quickly
    this.lower(typical)
  }
  private lower(typical: number) {
    if (this.useless) { if (typical < this.useless * 1.3) return; this.useless = 0 } // it became much slower since: worth trying again
    if (this.raised) this.stay = true
    if (this.level < LOWEST) this.level++
    // Perhaps nothing helped, because the device itself limits the speed (saving its battery, for example). Only the same moment and place can tell, so the full picture is shown once.
    else if (!this.settled) { this.probe = typical; this.warm = 6; this.level = 0 } else return
    this.changed()
  }
  private compare(typical: number) {
    const low = this.probe; this.probe = 0
    if (typical <= low * 1.12) { this.useless = typical; return }
    this.settled = true; this.level = LOWEST; this.changed()
  }
}
