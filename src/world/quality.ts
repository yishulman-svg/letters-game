/** How finely the world is drawn. `shadowEvery`: frames between shadow updates, while something moves and while all is calm. */
export interface Look { ratio(w: number, h: number, screen: number): number; shadow: number; shadowEvery: [number, number]; plants: number; /** the soft glow over the whole picture */ glow: boolean; /** butterflies, petals, people who stand around: 0 to 1 */ life: number }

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
  private first = 0
  private raised = false
  private stay = false
  private useless = false
  constructor(public light: boolean, private changed: () => void) {}
  get now(): Look {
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
  again() { this.stay = this.useless = this.raised = false; this.good = 0; this.forget() }
  /** One picture took `ms`. A single long pause (another tab, a sleeping device) says nothing about speed, and neither does a hitch while something loads. */
  frame(ms: number, visible: boolean) {
    const pause = !visible || (ms > PAUSE && !this.long); this.long = visible && ms > PAUSE
    if (pause) return this.forget()
    this.sum += ms; if (ms > SLOW) this.late++
    if (++this.count < WINDOW && this.sum < 5000) return
    const typical = this.sum / this.count, bad = this.late > this.count / 2, slow = this.slow; this.forget()
    if (!bad) { // after a long good stretch one step back up is tried; if that was too much, it is not tried again
      if (this.level && !this.stay && ++this.good >= STEADY) { this.good = 0; this.raised = true; this.level--; this.changed() }
      return
    }
    this.good = 0
    if (!slow && !this.level) { this.slow = 1; return } // the first step needs two slow stretches in a row, the next ones follow quickly
    this.lower(typical)
  }
  private lower(typical: number) {
    if (this.useless) return
    if (this.raised) this.stay = true
    if (!this.level) this.first = typical
    if (this.level < LOWEST) this.level++
    // Nothing helped: the device itself limits the speed (saving its battery, for example), so the full picture may as well come back.
    else if (typical > this.first * 0.92) { this.useless = true; this.level = 0 } else return
    this.changed()
  }
}
