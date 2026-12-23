import type { Landmark } from "@/ports"
import type { Palette } from "@/world/palette"
import { fbm, hash, mix, type RGB } from "@/world/pixels"
import { sketch, type Brush } from "@/world/props"

/** Light that is animated on top of the static sprite, in sprite pixels. */
export type Beacon = {
  x: number
  y: number
  kind: "beam" | "blink" | "rotor"
  size?: number
}

/**
 * A port's landmark seen from above. Across it runs along the route, and its
 * bottom edge is the shore: `x` and `y` are the point that stands on it.
 */
export type LandmarkSprite = {
  image: HTMLCanvasElement
  x: number
  y: number
  beacons: Beacon[]
}

type Plan = {
  w: number
  h: number
  beacons?: Beacon[]
  draw?: (b: Brush) => void
}

const SUN: RGB = [255, 250, 235]
const SHADE: RGB = [0, 0, 0]
const STEEL = ["#4f73a8", "#a34c3d", "#4d7d62", "#c4923f", "#8ea6b5"]

/** Ground for a landmark to stand on, ragged where it meets the coast. */
function ground({ rect, p, paint }: Brush, w: number, h: number, hex = "#6f7a6c") {
  const c = mix(p.mid, paint(hex), 0.55)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const edge = h - 3 - fbm(x * 0.08, 7) * 6
      if (y > edge) continue
      rect(x, y, 1, 1, hash(x >> 2, y >> 2) > 0.5 ? c : mix(c, SHADE, 0.08))
    }
  }
}

const PLANS: Record<Landmark, Plan> = {
  sea: { w: 1, h: 1 },

  lighthouse: {
    w: 60,
    h: 46,
    beacons: [{ x: 32, y: 22, kind: "beam" }],
    draw(b) {
      const { rect, disc, p, paint } = b
      // a rocky point, with the tower at its tip
      for (let y = 0; y < 46; y++) {
        for (let x = 0; x < 60; x++) {
          const d = Math.hypot((x - 30) / 29, (y - 20) / 24) + (fbm(x * 0.15, y * 0.15) - 0.5) * 0.35
          if (d > 1) continue
          const rock = mix(p.mid, p.light, 0.35)
          rect(x, y, 1, 1, (x + y) / 106 + hash(x, y) * 0.15 < 0.5 ? mix(rock, SUN, 0.15) : rock)
        }
      }
      disc(32, 22, 8, paint("#e4e2d4"))
      disc(32, 22, 6, paint("#a34c3d"))
      disc(32, 22, 4, paint("#e4e2d4"))
      disc(32, 22, 2, p.night ? p.window : mix(p.near, SUN, 0.2))
      rect(26, 14, 3, 3, mix(paint("#e4e2d4"), SUN, 0.3))
    },
  },

  city: {
    w: 150,
    h: 84,
    beacons: [
      { x: 52, y: 26, kind: "blink" },
      { x: 108, y: 40, kind: "blink" },
    ],
    draw(b) {
      const { rect, p, paint } = b
      rect(0, 0, 150, 82, mix(p.mid, p.near, 0.4))
      // a grid of roofs between streets, taller towards the middle
      for (let gy = 0; gy < 5; gy++) {
        for (let gx = 0; gx < 9; gx++) {
          const x = 3 + gx * 16
          const y = 3 + gy * 16
          const tall = hash(gx, gy) * (1 - Math.abs(gx - 4) / 6)
          const c = paint(tall > 0.45 ? "#6f7c88" : hash(gx, gy + 9) > 0.5 ? "#8a8276" : "#7c8790")
          rect(x, y, 13, 13, c)
          rect(x, y, 13, 1, mix(c, SUN, 0.25))
          rect(x, y, 1, 13, mix(c, SUN, 0.15))
          rect(x + 12, y, 1, 13, mix(c, SHADE, 0.3))
          if (tall > 0.45) rect(x + 3, y + 3, 7, 7, mix(c, SHADE, 0.18))
          if (p.night) {
            for (let i = 0; i < 4; i++) {
              if (hash(gx * 4 + i, gy) > 0.55) rect(x + 2 + i * 3, y + 6 + (i % 2) * 3, 1, 1, p.window)
            }
          }
        }
      }
    },
  },

  terminal: {
    w: 160,
    h: 64,
    beacons: [
      { x: 40, y: 8, kind: "blink" },
      { x: 120, y: 8, kind: "blink" },
    ],
    draw(b) {
      const { rect, p, paint } = b
      rect(0, 0, 160, 62, mix(p.light, p.mid, 0.4))
      rect(0, 59, 160, 3, p.near)
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 12; col++) {
          const c = paint(STEEL[Math.floor(hash(row, col) * STEEL.length)])
          const x = 6 + col * 12.5
          const y = 6 + row * 11
          rect(x, y, 11, 8, c)
          rect(x, y, 11, 1, mix(c, SUN, 0.25))
          rect(x, y + 7, 11, 1, mix(c, SHADE, 0.3))
        }
      }
      // gantry cranes straddling the rows, booms out over the berth
      for (const x of [36, 116]) {
        const steel = paint("#c4923f")
        rect(x, 2, 9, 62, mix(steel, SHADE, 0.1))
        rect(x + 3, 2, 3, 62, steel)
        rect(x - 4, 50, 17, 5, mix(steel, SHADE, 0.25))
      }
    },
  },

  turbines: {
    w: 160,
    h: 50,
    beacons: [20, 60, 100, 140].map((x, i) => ({ x, y: 16 + (i % 2) * 14, kind: "rotor" as const, size: 13 })),
    draw(b) {
      ground(b, 160, 50, "#7a8a6a")
      for (const [i, x] of [20, 60, 100, 140].entries()) {
        const y = 16 + (i % 2) * 14
        b.disc(x, y, 2, mix(b.p.light, SUN, 0.3))
      }
    },
  },

  mountain: {
    w: 170,
    h: 110,
    draw(b) {
      const { rect, p, paint } = b
      const rock = mix(p.mid, paint("#6f7a6c"), 0.4)
      const snow = p.night ? p.far : paint("#e8ecec")
      for (let y = 0; y < 110; y++) {
        for (let x = 0; x < 170; x++) {
          const d = Math.hypot((x - 85) / 84, (y - 50) / 58) + (fbm(x * 0.05, y * 0.05) - 0.5) * 0.45
          if (d > 1 || y > 107 - fbm(x * 0.08, 3) * 8) continue
          // stepped like contour lines, lit from the upper left
          const level = Math.floor((1 - d) * 6) / 6
          const light = (x - 85 + (y - 50)) / 140
          let c = mix(rock, p.light, level * 0.6)
          c = light < 0 ? mix(c, SUN, 0.12) : mix(c, SHADE, 0.12 + light * 0.2)
          rect(x, y, 1, 1, level > 0.8 ? snow : c)
        }
      }
    },
  },

  bridge: {
    w: 170,
    h: 60,
    beacons: [
      { x: 55, y: 30, kind: "blink" },
      { x: 115, y: 30, kind: "blink" },
    ],
    draw(b) {
      const { rect, p, paint } = b
      // two banks of a river mouth, and the bridge across it
      ground(b, 46, 60)
      for (let y = 0; y < 60; y++) {
        for (let x = 124; x < 170; x++) {
          if (y < 57 - fbm(x * 0.08, 5) * 6) rect(x, y, 1, 1, mix(p.mid, paint("#6f7a6c"), 0.55))
        }
      }
      for (let y = 0; y < 58; y++) rect(46, y, 78, 1, mix(p.sea[2][1], p.sea[1][1], 0.3 + (y / 58) * 0.3))
      const deck = mix(p.light, p.mid, 0.3)
      rect(30, 26, 110, 9, deck)
      rect(30, 26, 110, 1, mix(deck, SUN, 0.3))
      rect(30, 34, 110, 1, mix(deck, SHADE, 0.4))
      for (let x = 32; x < 138; x += 4) rect(x, 30, 2, 1, p.night ? p.window : mix(deck, SUN, 0.4))
      for (const x of [55, 115]) rect(x - 3, 23, 7, 15, paint("#a34c3d"))
    },
  },

  mast: {
    w: 70,
    h: 50,
    beacons: [{ x: 35, y: 22, kind: "blink" }],
    draw(b) {
      const { rect, p } = b
      ground(b, 70, 50, "#6f7a6c")
      // guy wires out to three anchors
      for (const [x, y] of [[8, 8], [62, 12], [36, 44]]) {
        const n = Math.max(Math.abs(x - 35), Math.abs(y - 22))
        for (let i = 0; i <= n; i++) rect(35 + ((x - 35) * i) / n, 22 + ((y - 22) * i) / n, 1, 1, p.near)
        rect(x - 1, y - 1, 3, 3, mix(p.light, SUN, 0.2))
      }
      rect(32, 19, 6, 6, mix(p.light, SUN, 0.25))
      rect(34, 21, 2, 2, p.near)
    },
  },
}

/** Where on its sprite each landmark stands on the shore. */
export function buildLandmark(kind: Landmark, palette: Palette): LandmarkSprite {
  const { w, h, beacons = [], draw } = PLANS[kind]
  return {
    image: sketch(w, h, palette, 0, draw ?? (() => {})),
    x: Math.floor(w / 2),
    y: h,
    beacons,
  }
}
