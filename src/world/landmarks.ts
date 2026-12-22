import type { Landmark } from "@/ports"
import type { Palette } from "@/world/palette"
import {
  css,
  curve,
  dither,
  fbm,
  hash,
  makeCanvas,
  mix,
  paint,
  type Ctx,
  type RGB,
} from "@/world/pixels"

export const LM_W = 340
export const LM_H = 130

/** Light that is animated on top of the static sprite. */
export type Beacon = {
  x: number
  y: number
  kind: "beam" | "blink" | "rotor"
  size?: number
}
export type LandmarkSprite = { image: HTMLCanvasElement; beacons: Beacon[] }

type Tools = {
  ctx: Ctx
  p: Palette
  rect: (x: number, y: number, w: number, h: number, c: RGB) => void
  line: (x0: number, y0: number, x1: number, y1: number, c: RGB) => void
}

function tools(ctx: Ctx, p: Palette): Tools {
  const rect: Tools["rect"] = (x, y, w, h, c) => {
    ctx.fillStyle = css(c)
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  return {
    ctx,
    p,
    rect,
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
      for (let i = 0; i <= n; i++) {
        rect(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, 1, c)
      }
    },
  }
}

/** Shaded rock: lit from the right, rougher towards the base. */
function land(
  { ctx, p }: Tools,
  profile: [number, number][],
  seed: number,
  rough: number,
  snowLine = Infinity,
) {
  const first = profile[0][0]
  const last = profile[profile.length - 1][0]
  const height = (x: number) =>
    curve(profile, x) + (fbm(x * 0.09 + seed, seed) - 0.5) * rough
  ctx.drawImage(
    paint(LM_W, LM_H, (x, y) => {
      if (x < first || x > last) return null
      const h = height(x)
      const up = LM_H - y
      if (up > h) return null
      // jitter the sample so gullies wander instead of running straight down
      const sx = x + (fbm(y * 0.1 + seed, x * 0.05) - 0.5) * 34 + up * 0.25
      const slope = height(sx + 3) - height(sx - 3)
      const grain = fbm(x * 0.13 + y * 0.06 + seed, y * 0.15 - x * 0.04)
      const lit = 0.5 - slope * 0.09 + (grain - 0.5) * 1.1 + dither(x, y) * 0.35
      if (up > snowLine + (grain - 0.5) * 26 && lit > 0.35) return p.light
      if (lit > 0.72) return p.far
      if (lit > 0.42) return p.mid
      return p.near
    }),
    0,
    0,
  )
}

type Painter = (t: Tools) => Beacon[]

const PAINTERS: Record<Landmark, Painter> = {
  /** Open water: low islands on the horizon. */
  sea(t) {
    land(t, [[60, 0], [110, 9], [150, 14], [205, 8], [250, 0]], 3, 5)
    return []
  },

  lighthouse(t) {
    const { rect, p } = t
    land(
      t,
      [[30, 0], [80, 10], [140, 26], [190, 36], [235, 30], [268, 12], [285, 0]],
      7,
      9,
    )
    const base = LM_H - 34
    for (let i = 0; i < 52; i++) {
      const half = 3 + (52 - (52 - i)) * 0.045
      const y = base - 52 + i
      rect(196 - half, y, half * 2, 1, p.light)
      rect(196 - half, y, half * 0.9, 1, p.mid)
    }
    for (const y of [12, 27, 41]) rect(195, base - 52 + y, 2, 3, p.near)
    rect(191, base - 54, 11, 2, p.near)
    rect(193, base - 60, 7, 6, p.night ? p.window : p.light)
    rect(196, base - 60, 1, 6, p.near)
    rect(192, base - 62, 9, 2, p.near)
    rect(194, base - 64, 5, 2, p.near)
    // keeper's house
    rect(210, base - 6, 20, 11, p.mid)
    rect(208, base - 9, 24, 3, p.near)
    rect(214, base - 3, 3, 3, p.window)
    rect(222, base - 3, 3, 3, p.window)
    return [{ x: 196, y: base - 57, kind: "beam" }]
  },

  city({ rect, p }) {
    const beacons: Beacon[] = []
    const layer = (seed: number, min: number, max: number, c: RGB, lit: RGB) => {
      let x = 6
      for (let i = 0; x < LM_W - 20; i++) {
        const w = 11 + Math.floor(hash(i, seed) * 14)
        const centre = 1 - Math.abs(x - LM_W / 2) / (LM_W / 2)
        const h =
          min + (max - min) * (0.25 + hash(i, seed + 1) * 0.75) * (0.35 + centre * 0.65)
        const y = LM_H - h
        rect(x, y, w, h, c)
        rect(x + w - 2, y, 2, h, mix(c, p.light, 0.3))
        if (hash(i, seed + 2) > 0.55) rect(x + 3, y - 4, w - 7, 4, c)
        if (hash(i, seed + 3) > 0.72) {
          rect(x + w / 2, y - 14, 1, 14, c)
          if (h > 70) beacons.push({ x: x + w / 2, y: y - 14, kind: "blink" })
        }
        for (let wy = y + 4; wy < LM_H - 4; wy += 4) {
          for (let wx = x + 2; wx < x + w - 3; wx += 3) {
            if (hash(wx, wy + seed) > (p.night ? 0.62 : 0.45)) {
              rect(wx, wy, 1, 2, lit)
            }
          }
        }
        x += w + (hash(i, seed + 4) > 0.7 ? 3 : 0)
      }
    }
    layer(11, 24, 104, p.far, mix(p.far, p.window, p.night ? 0.45 : 0.3))
    layer(23, 16, 72, p.mid, mix(p.mid, p.window, p.night ? 0.8 : 0.4))
    layer(37, 6, 26, p.near, p.window)
    return beacons
  },

  /** Ship-to-shore gantry cranes, seen from well offshore. */
  terminal({ rect, line, p }) {
    const beacons: Beacon[] = []
    rect(10, LM_H - 5, 320, 5, p.near)
    for (let i = 0; i < 26; i++) {
      const tall = 1 + Math.floor(hash(i, 5) * 4)
      for (let k = 0; k < tall; k++) {
        rect(14 + i * 12, LM_H - 10 - k * 5, 11, 4, hash(i, k + 9) > 0.5 ? p.mid : p.far)
      }
    }
    ;[70, 160, 250].forEach((x, i) => {
      const c = i === 1 ? p.near : p.mid
      const y = LM_H - 5
      for (const leg of [-13, 9]) rect(x + leg, y - 62, 3, 62, c)
      rect(x - 13, y - 30, 25, 2, c)
      line(x - 11, y - 30, x + 10, y - 60, c)
      rect(x - 50, y - 64, 88, 3, c)
      line(x, y - 92, x - 46, y - 64, c)
      line(x, y - 92, x + 34, y - 64, c)
      rect(x - 2, y - 92, 3, 30, c)
      rect(x + 14, y - 71, 14, 7, c)
      rect(x - 34, y - 61, 5, 3, c)
      line(x - 32, y - 58, x - 32, y - 38, c)
      rect(x - 38, y - 38, 12, 5, p.far)
      beacons.push({ x: x - 1, y: y - 93, kind: "blink" })
    })
    return beacons
  },

  /** Offshore wind farm; the rotors are animated by the engine. */
  turbines({ rect, p }) {
    const beacons: Beacon[] = []
    for (const [x, h, size, c] of [
      [40, 48, 20, p.far],
      [290, 54, 22, p.far],
      [105, 72, 30, p.mid],
      [235, 78, 33, p.mid],
      [168, 92, 40, p.near],
    ] as [number, number, number, RGB][]) {
      const w = size > 30 ? 3 : 2
      rect(x - w / 2, LM_H - h, w, h, c)
      rect(x - 1, LM_H - h, 1, h, mix(c, p.near, 0.35))
      rect(x - w, LM_H - 5, w * 2, 5, p.near)
      rect(x - 3, LM_H - h - 1, 7, 3, c)
      beacons.push({ x, y: LM_H - h, kind: "rotor", size })
    }
    return beacons
  },

  mountain(t) {
    land(t, [[0, 0], [50, 34], [92, 52], [130, 40], [200, 20], [230, 0]], 19, 18, 44)
    land(
      t,
      [[70, 0], [120, 38], [160, 82], [186, 112], [206, 90], [250, 50], [300, 22], [338, 0]],
      31,
      18,
      74,
    )
    return []
  },

  bridge({ rect, line, p }) {
    const deck = LM_H - 34
    const towers = [98, 242]
    const cable = (x: number, a: number, b: number) => {
      const t = (x - a) / (b - a)
      return deck - 4 - 58 * (2 * t - 1) ** 2
    }
    for (let x = 0; x < LM_W; x += 6) {
      const y =
        x < towers[0]
          ? deck - (x / towers[0]) ** 2 * 60
          : x > towers[1]
            ? deck - ((LM_W - x) / (LM_W - towers[1])) ** 2 * 60
            : cable(x, towers[0], towers[1])
      line(x, y, x, deck, p.far)
    }
    for (let x = 0; x < LM_W; x++) {
      const y =
        x < towers[0]
          ? deck - (x / towers[0]) ** 2 * 60
          : x > towers[1]
            ? deck - ((LM_W - x) / (LM_W - towers[1])) ** 2 * 60
            : cable(x, towers[0], towers[1])
      rect(x, y, 1, 2, p.mid)
    }
    rect(0, deck, LM_W, 4, p.near)
    for (let x = 0; x < LM_W; x += 8) {
      line(x, deck + 4, x + 4, deck + 8, p.near)
      line(x + 4, deck + 8, x + 8, deck + 4, p.near)
      if (p.night) rect(x + 2, deck - 1, 1, 1, p.window)
    }
    for (const x of towers) {
      rect(x - 6, deck - 66, 4, LM_H - deck + 66, p.near)
      rect(x + 3, deck - 66, 4, LM_H - deck + 66, p.near)
      for (const y of [-64, -44, -22, 14]) rect(x - 6, deck + y, 13, 3, p.near)
      rect(x - 11, LM_H - 7, 23, 7, p.mid)
    }
    return towers.map((x) => ({ x, y: deck - 68, kind: "blink" as const }))
  },

  /** Headland with a radio mast. */
  mast(t) {
    const { rect, line, p } = t
    land(t, [[50, 0], [110, 20], [170, 34], [225, 30], [280, 10], [310, 0]], 43, 9)
    const base = LM_H - 32
    const top = base - 84
    for (let y = 0; y < 84; y++) {
      const half = 1 + (y / 84) * 7
      rect(172 - half, top + y, 1, 1, p.near)
      rect(172 + half, top + y, 1, 1, p.near)
      if (y % 9 === 0) rect(172 - half, top + y, half * 2, 1, p.near)
    }
    line(172, top + 14, 120, base + 12, p.mid)
    line(172, top + 14, 226, base + 6, p.mid)
    rect(172, top - 10, 1, 10, p.near)
    rect(176, top + 22, 4, 7, p.light)
    rect(164, top + 34, 5, 7, p.light)
    rect(190, base - 5, 22, 9, p.mid)
    rect(188, base - 7, 26, 2, p.near)
    rect(194, base - 2, 3, 3, p.window)
    return [{ x: 172, y: top - 11, kind: "blink" }]
  },
}

export function buildLandmark(kind: Landmark, p: Palette): LandmarkSprite {
  const [image, ctx] = makeCanvas(LM_W, LM_H)
  const beacons = PAINTERS[kind](tools(ctx, p))
  return { image, beacons }
}
