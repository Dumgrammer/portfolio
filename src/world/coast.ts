import { PORTS, type Shore } from "@/ports"
import { BERTHS } from "@/story/course"
import type { Palette } from "@/world/palette"
import { css, fbm, hash, mix, rgb, smooth, type Ctx, type RGB } from "@/world/pixels"
import type { PropKind } from "@/world/props"
import type { WaterView } from "@/world/view"

/** Something with a place on the water or the shore, relative to the ship. */
export type Placed = { kind: PropKind; seed: number; along: number; side: number; size: number }

/** Length of coast that is laid out in one go. */
const PLOT = 90
/** How far to either side of the ship things are laid out. */
const ASTERN = 1300
const AHEAD = 2600
/** Shoreline this far out means open sea. */
const NONE = 6000

type Plot = {
  shore: Shore
  /** Distance from the course to the water's edge. */
  edge: number
  things: Placed[]
}

/** Which buildings and trees line each kind of shore, and how close it lies. */
const SHORES: Record<Shore, { edge: number; quay: boolean; line: PropKind[]; back: PropKind[] }> = {
  open: { edge: NONE, quay: false, line: [], back: [] },
  village: {
    edge: 330,
    quay: false,
    line: ["bush", "house", "rock", "pine", "bush", "lamp"],
    back: ["pine", "house", "pine", "pine"],
  },
  city: {
    edge: 330,
    quay: true,
    line: ["lamp", "block", "lamp", "shed", "block"],
    back: ["tower", "block", "tower", "block"],
  },
  harbor: {
    edge: 300,
    quay: true,
    line: ["stack", "crane", "stack", "lamp", "stack", "crane"],
    back: ["shed", "stack", "shed"],
  },
  forest: {
    edge: 340,
    quay: false,
    line: ["pine", "rock", "bush", "pine", "pine"],
    back: ["pine", "pine", "pine"],
  },
}

/** What the coast is like at a distance along the route. */
function shoreAt(sailed: number): Shore {
  // each port's coast begins halfway through the leg that leads to it
  const port = BERTHS.findLastIndex(({ from }) => sailed >= from - 420)
  return PORTS[Math.max(0, port)].shore
}

/**
 * The coast to port and the traffic around the ship, laid out ahead of it as it
 * sails. Plots keep what was put on them until they are far behind.
 */
export class Coast {
  private plots = new Map<number, Plot>()
  private edges = new Float32Array(Math.ceil((ASTERN + AHEAD) / 15) + 1)

  /** Forgets the coast, to lay out another one. */
  clear() {
    this.plots.clear()
  }

  /**
   * `course` is how far the ship has gone through the water; `sailed` how far
   * along the route it is.
   */
  update(course: number, sailed: number) {
    const first = Math.floor((course - ASTERN) / PLOT)
    const last = Math.ceil((course + AHEAD) / PLOT) + 1
    for (const index of this.plots.keys()) {
      if (index < first - 2 || index > last + 2) this.plots.delete(index)
    }
    for (let i = first; i <= last; i++) {
      if (!this.plots.has(i)) this.plots.set(i, layOut(i, shoreAt(sailed + i * PLOT - course)))
    }
    for (let n = 0; n < this.edges.length; n++) {
      const at = course - ASTERN + n * 15
      const i = Math.floor(at / PLOT)
      const [a, b] = [this.plots.get(i), this.plots.get(i + 1)]
      if (!a || !b) continue
      const quay = SHORES[a.shore].quay && SHORES[b.shore].quay
      const rough = quay ? 0 : (fbm(at * 0.021, 3) - 0.5) * 110
      this.edges[n] = a.edge + (b.edge - a.edge) * smooth(0, 1, at / PLOT - i) + rough
    }
  }

  *things(course: number): Generator<Placed> {
    for (const [index, plot] of this.plots) {
      const base = index * PLOT - course
      for (const thing of plot.things) yield { ...thing, along: thing.along + base }
    }
  }

  /** Distance from the course to the water's edge, at a point along it. */
  edgeAt(along: number): number {
    const n = Math.round((along + ASTERN) / 15)
    return this.edges[Math.max(0, Math.min(this.edges.length - 1, n))]
  }

  /**
   * The land seen from above: fields and woods inland, then a beach, a line of
   * surf that comes and goes, and paler water over the shallows.
   */
  drawLand(ctx: Ctx, view: WaterView, p: Palette, w: number, h: number, course: number, t: number) {
    // the coast is never closer than this, so most screens skip it at once
    const corners = [view.under(0, 0), view.under(w, 0), view.under(0, h), view.under(w, h)]
    if (Math.max(...corners.map((c) => -c.side)) < 200) return

    const light = (hex: string): RGB => {
      const c = rgb(hex)
      return [c[0] * p.shipLight[0], c[1] * p.shipLight[1], c[2] * p.shipLight[2]]
    }
    const field = mix(p.mid, light("#6f8a6a"), 0.55)
    const tones = [
      css(mix(light("#c9b994"), p.mid, p.night ? 0.4 : 0.1)),
      css(field),
      css(mix(field, [0, 0, 0], 0.05)),
      css(mix(field, light("#8a8a62"), 0.14)),
      css(mix(p.sea[1][1], p.foam, 0.25), 0.5),
      css(p.foam, 0.75),
    ]
    const step = 2
    for (let y = 0; y < h; y++) {
      const left = view.under(0, y)
      const right = view.under(w, y)
      const [da, ds] = [(right.along - left.along) / w, (right.side - left.side) / w]
      let run = 0
      let tone = -1
      for (let x = 0; x <= w; x += step) {
        const along = left.along + da * x
        const side = left.side + ds * x
        const inland = -side - this.edgeAt(along)
        let next = -1
        if (x < w && inland > -26) {
          if (inland < 0) {
            // surf rolls in along the beach and drains away again
            const surf = -inland < 3 + 2.5 * Math.sin(t * 0.9 + (along + course) * 0.05)
            next = surf ? 5 : 4
          } else if (inland < 7) {
            next = 0
          } else {
            const plot = hash(Math.floor((along + course) / 40), Math.floor(inland / 32))
            next = plot > 0.66 ? 3 : plot > 0.33 ? 2 : 1
          }
        }
        if (next === tone) continue
        if (tone >= 0) {
          ctx.fillStyle = tones[tone]
          ctx.fillRect(run, y, x - run, 1)
        }
        run = x
        tone = next
      }
      if (tone >= 0) {
        ctx.fillStyle = tones[tone]
        ctx.fillRect(run, y, w - run, 1)
      }
    }
  }
}

function layOut(index: number, shore: Shore): Plot {
  const { edge, line, back } = SHORES[shore]
  const things: Placed[] = []
  const pick = (kinds: PropKind[], n: number) => kinds[Math.floor(hash(index, n) * kinds.length)]
  const put = (kind: PropKind, along: number, side: number, size = 1) =>
    things.push({ kind, seed: Math.floor(hash(index, side) * 97), along, side, size })

  if (line.length) {
    const kind = pick(line, 1)
    // small things fill the gaps between large ones
    put(kind, hash(index, 2) * 30, -edge - 26 - hash(index, 3) * 14)
    if (kind !== "crane" && kind !== "shed") put(pick(line.slice(0, 1), 4), 52, -edge - 22)
    put(pick(back, 5), 10 + hash(index, 6) * 40, -edge - 150 - hash(index, 7) * 60, 1.15)
    put(pick(back, 8), 60, -edge - 330 - hash(index, 9) * 120, 1.4)
  }
  // marked channel: red to port, green to starboard
  if (index % 3 === 0) {
    put("buoyRed", 0, -96)
    put("buoyGreen", 0, 96)
  }
  // traffic, and islands out at sea
  const chance = hash(index, 20)
  if (chance < 0.07) put("tug", 40, -190 - hash(index, 21) * 60)
  else if (chance < 0.14) put("sail", 30, -200 - hash(index, 21) * 60)
  else if (chance < 0.2) put("sail", 30, 210 + hash(index, 21) * 160)
  // small and close, so it slides by below the ship
  else if (chance < 0.36) put("barrel", 30, 128, 0.34)
  if (hash(index, 22) < 0.3) put("islet", 20, 330 + hash(index, 23) * 420, 1.4)
  if (!line.length && hash(index, 24) < 0.16) put("islet", 60, -420 - hash(index, 25) * 500, 1.5)
  return { shore, edge: Math.min(edge + (hash(index, 30) - 0.5) * (shore === "open" ? 0 : 24), NONE), things }
}
