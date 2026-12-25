import { VILLAGE, type Box, type Land, type Point, type Round } from './map'

const BODY = 0.42, STEP = 0.5

export type Walk = ReturnType<typeof makeWalk>
/** Walking in one land: what is in the way, how to get there, and where the camera has to rise. */
export function makeWalk(land: Land) {
  const { boxes: BOXES, rounds: ROUNDS } = land, [MIN_X, MIN_Z, N, ROWS] = land.grid

  // Obstacles sorted into tiles, so each check looks only at what is near.
  const TILE = 4, tiles = new Map<number, { boxes: Box[]; rounds: Round[] }>()
  const tile = (x: number, z: number) => Math.floor(x / TILE) * 1000 + Math.floor(z / TILE)
  function put(x0: number, z0: number, x1: number, z1: number, f: (t: { boxes: Box[]; rounds: Round[] }) => void) {
    for (let i = Math.floor((x0 - 0.5) / TILE); i <= Math.floor((x1 + 0.5) / TILE); i++) for (let j = Math.floor((z0 - 0.5) / TILE); j <= Math.floor((z1 + 0.5) / TILE); j++) {
      const k = i * 1000 + j; if (!tiles.has(k)) tiles.set(k, { boxes: [], rounds: [] }); f(tiles.get(k)!)
    }
  }
  for (const b of BOXES) put(b[0], b[1], b[2], b[3], t => t.boxes.push(b))
  for (const r of ROUNDS) put(r[0] - r[2], r[1] - r[2], r[0] + r[2], r[1] + r[2], t => t.rounds.push(r))

  /** `spare` keeps a little extra distance, so that a long straight walk never brushes a corner. */
  function blocked(x: number, z: number, spare = 0): boolean {
    const w = BODY + spare
    if (!land.inside(x, z)) return true
    const near = tiles.get(tile(x, z))
    if (!near) return false
    for (const [a, b, c, d] of near.boxes) if (x > a - w && x < c + w && z > b - w && z < d + w) return true
    for (const [a, b, r] of near.rounds) if (Math.hypot(x - a, z - b) < r + w) return true
    return false
  }
  const at = (i: number): Point => [MIN_X + (i % N) * STEP, MIN_Z + Math.floor(i / N) * STEP]
  const lineClear = (a: Point, b: Point, spare = 0): boolean => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08))
    for (let i = 0; i <= n; i++) if (blocked(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, spare)) return false
    return true
  }

  /** Grid points she can really get to from her first place, so no pocket behind a wall counts as free. */
  const OPEN: Uint8Array = (() => {
    const seen = new Uint8Array(N * ROWS), start = Math.round((land.start[1] - MIN_Z) / STEP) * N + Math.round((land.start[0] - MIN_X) / STEP), queue = [start]
    seen[start] = 1
    for (let i = queue.pop(); i !== undefined; i = queue.pop()) for (const j of [i - 1, i + 1, i - N, i + N]) {
      if (j < 0 || j >= N * ROWS || seen[j] || !lineClear(at(i), at(j))) continue
      seen[j] = 1; queue.push(j)
    }
    return seen
  })()
  /** Steps between neighbouring points that were already checked (1 free, 2 closed). Walls never move. */
  const known = new Uint8Array(N * ROWS * 4)
  const stepClear = (i: number, j: number): boolean => { const k = i * 4 + (j === i - 1 ? 0 : j === i + 1 ? 1 : j < i ? 2 : 3); return (known[k] ||= lineClear(at(i), at(j)) ? 1 : 2) === 1 }
  /** Used again by every search instead of new ones; a search never waits in the middle. */
  const cost = new Float32Array(N * ROWS), prev = new Int32Array(N * ROWS), shut = new Uint8Array(N * ROWS)

  function nearestNode(p: Point, visible: boolean): number {
    // Almost always the grid point beside her is the answer; of two that are equally near, the first in the grid.
    const col = Math.ceil((p[0] - MIN_X) / STEP - 0.5), row = Math.ceil((p[1] - MIN_Z) / STEP - 0.5), near = row * N + col
    if (col >= 0 && col < N && row >= 0 && row < ROWS && OPEN[near] && (!visible || lineClear(p, at(near)))) return near
    return searchNode(p, visible)
  }
  /** The same by looking at every point: beside walls and outside the park. */
  function searchNode(p: Point, visible: boolean): number {
    let best = -1, bd = Infinity
    for (let i = 0; i < N * ROWS; i++) if (OPEN[i]) {
      const q = at(i), d = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (d < bd && (!visible || d > 1.5 || lineClear(p, q))) { bd = d; best = i }
    }
    return best
  }
  const nearestFree = (x: number, z: number): Point => at(nearestNode([x, z], false))

  /** Corner points from `from` to the reachable point closest to `to`. */
  function route(from: Point, to: Point): Point[] {
    const inside = !blocked(...to), end = nearestNode(to, inside)
    const goal: Point = inside && lineClear(at(end), to) ? to : at(end)
    const lead: Point[] = blocked(...from) ? [nearestFree(...from)] : []
    const start = lead[0] ?? from
    if (lineClear(start, goal, 0.03)) return [...lead, goal]
    const s = nearestNode(start, true); cost.fill(Infinity); prev.fill(-1); shut.fill(0)
    const [gx, gz] = at(end), h = (i: number) => { const q = at(i); return Math.hypot(q[0] - gx, q[1] - gz) }
    const heap: [number, number][] = []
    const push = (e: [number, number]) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c } } return top }
    cost[s] = 0; push([h(s), s])
    while (heap.length) {
      const i = pop()[1]
      if (i === end) break
      if (shut[i]) continue
      shut[i] = 1
      for (const j of [i - 1, i + 1, i - N, i + N]) {
        if (!OPEN[j] || shut[j]) continue
        const c = cost[i] + STEP
        if (c < cost[j] && stepClear(i, j)) { cost[j] = c; prev[j] = i; push([c + h(j), j]) }
      }
    }
    const nodes: Point[] = [goal]
    for (let i = end; i !== -1; i = prev[i]) nodes.push(at(i))
    nodes.reverse()
    const out: Point[] = []
    for (let here = start, k = 0; k < nodes.length;) {
      let far = k
      for (let j = nodes.length - 1; j > k; j--) if (lineClear(here, nodes[j], 0.03)) { far = j; break }
      here = nodes[far]; out.push(here); k = far + 1
    }
    return [...lead, ...out]
  }

  /** Keyboard step: keeps moving along a wall instead of sticking to it. */
  function slide([x, z]: Point, dx: number, dz: number): Point {
    if (!blocked(x + dx, z + dz)) return [x + dx, z + dz]
    if (!blocked(x + dx, z)) return [x + dx, z]
    if (!blocked(x, z + dz)) return [x, z + dz]
    return [x, z]
  }

  /** 0 = her usual view; 1 = high view, because something tall stands between her and the camera. The camera stands `dist` away, turned by `yaw`. */
  function cameraLift(x: number, z: number, yaw = 0, pitch = Math.atan2(3.1, 8.6), dist = Math.hypot(3.1, 8.6)): number {
    const back = Math.cos(pitch) * dist, up = Math.sin(pitch) * dist
    for (let t = 0.05; t < 1; t += 0.05) {
      const px = x + Math.sin(yaw) * back * t, pz = z + Math.cos(yaw) * back * t, y = 1.2 + up * t, w = 0.6 * Math.abs(Math.cos(yaw)), d0 = 0.6 * Math.abs(Math.sin(yaw))
      for (const [a, b, c, d, h] of BOXES) if (y < h && px > a - w && px < c + w && pz > b - d0 && pz < d + d0) return 1
      for (const [a, b, r, h] of ROUNDS) if (y < h && Math.hypot(px - a, pz - b) < r + 0.5) return 1
    }
    return 0
  }

  return { blocked, nearestNode, searchNode, nearestFree, route, slide, cameraLift }
}
export const villageWalk = makeWalk(VILLAGE)
export const { blocked, nearestNode, searchNode, nearestFree, route, slide, cameraLift } = villageWalk
