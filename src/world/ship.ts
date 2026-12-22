import type { Accent } from "@/data"
import {
  css,
  curve,
  dither,
  fbm,
  insidePolygon,
  makeCanvas,
  mix,
  paint,
  rgb,
  type RGB,
} from "@/world/pixels"

export const SHIP_W = 186
export const SHIP_H = 82
/** Sprite row that sits on the water. */
export const SHIP_WATERLINE = 54
/** Where the blowhole is, relative to the sprite. */
export const BLOWHOLE = { x: 167, y: 44 }

const LEFT = 22
const LENGTH = 160

/** Weathered paint, matching the site's accents. */
const PAINT: Record<Accent, RGB> = {
  blue: rgb("#3f658c"),
  red: rgb("#9a4a3c"),
  green: rgb("#4d7660"),
  yellow: rgb("#bd8d3e"),
}

const BOX_W = 27
const BOX_H = 12

export type Crate = { x: number; y: number; w: number; h: number }

/** Three below, two on top, in the same order as the projects. */
export const CRATES: Crate[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0.5, 1],
  [1.5, 1],
].map(([col, row]) => ({
  x: 74 + col * (BOX_W + 1),
  y: SHIP_WATERLINE - 27 - row * BOX_H,
  w: BOX_W,
  h: BOX_H,
}))

const BACK: [number, number][] = [
  [0, -15], [0.04, -12], [0.1, -7], [0.17, -5], [0.26, -7], [0.38, -11],
  [0.6, -13], [0.78, -13], [0.89, -10], [0.96, -5], [1, 2],
]
const BELLY: [number, number][] = [
  [0, -12], [0.04, -8], [0.1, 0], [0.18, 6], [0.32, 14], [0.55, 21],
  [0.75, 21], [0.88, 16], [0.96, 9], [1, 3],
]
const FLUKES: [number, number][][] = [
  [[6, -11], [-3, -17], [-12, -26], [-20, -28], [-17, -20], [-9, -12], [2, -8]],
  [[1, -13], [6, -21], [16, -28], [25, -29], [19, -21], [11, -13], [6, -9]],
]
const DORSAL: [number, number][] = [[33, -5], [38, -13], [40, -12], [44, -7]]
const FIN: [number, number][] = [[112, 9], [98, 26], [90, 27], [100, 10]]

export function buildShip(accents: Accent[], light: RGB): HTMLCanvasElement {
  const lit = (c: RGB): RGB => [
    c[0] * light[0],
    c[1] * light[1],
    c[2] * light[2],
  ]
  const skin = ["#1c2f42", "#2c4559", "#41607a", "#5f7f97", "#8ba6b6"].map((c) =>
    lit(rgb(c)),
  )

  const body = paint(SHIP_W, SHIP_H, (px, py) => {
    const x = px - LEFT
    const y = py - SHIP_WATERLINE
    const t = x / LENGTH
    const speckle = fbm(px * 0.22, py * 0.3)
    const pick = (v: number) =>
      skin[Math.max(0, Math.min(4, Math.round(v + dither(px, py) * 0.9)))]

    if (insidePolygon(FIN, x, y)) return pick(0.6)
    if (t >= 0 && t <= 1) {
      const top = curve(BACK, t)
      const bottom = curve(BELLY, t)
      if (y >= top && y <= bottom) {
        const v = (y - top) / (bottom - top)
        // long, straight jawline: anatomy, not a smile
        if (t > 0.78 && Math.abs(y - (1 + (1 - t) * 9)) < 0.6) return skin[0]
        if (t > 0.5 && v > 0.62 && (py + ((t * 9) | 0)) % 3 === 0) return skin[1]
        const shade =
          v < 0.1 ? 3.7 : v < 0.45 ? 3 - v * 3.2 : v < 0.7 ? 1.3 : 1.9
        return pick(shade + (speckle - 0.5) * 2)
      }
    }
    if (insidePolygon(DORSAL, x, y)) return pick(1.6)
    if (insidePolygon(FLUKES[0], x, y)) return pick(1.2 + speckle)
    if (insidePolygon(FLUKES[1], x, y)) return pick(1.9 + speckle)
    return null
  })

  const [canvas, ctx] = makeCanvas(SHIP_W, SHIP_H)
  ctx.drawImage(body, 0, 0)
  const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
    ctx.fillStyle = css(c)
    ctx.fillRect(x, y, w, h)
  }

  // steel cradle strapped across the back
  const deckY = CRATES[0].y + BOX_H
  const steel = lit(rgb("#2a333c"))
  rect(71, deckY, 90, 2, steel)
  rect(71, deckY, 90, 1, lit(rgb("#6a7681")))
  for (const x of [76, 97, 118, 139, 154]) rect(x, deckY + 2, 2, 3, steel)

  CRATES.forEach((c, i) => {
    const base = PAINT[accents[i % accents.length]]
    const dark = lit(mix(base, [10, 16, 24], 0.5))
    rect(c.x, c.y, c.w, c.h, lit(mix(base, [10, 16, 24], 0.65)))
    rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, lit(base))
    rect(c.x + 1, c.y + 1, c.w - 2, 1, lit(mix(base, [255, 244, 220], 0.4)))
    for (let x = 3; x < c.w - 8; x += 2) {
      rect(c.x + x, c.y + 3, 1, c.h - 5, lit(mix(base, [10, 16, 24], 0.25)))
    }
    // door end with locking bars
    rect(c.x + c.w - 7, c.y + 2, 1, c.h - 3, dark)
    rect(c.x + c.w - 5, c.y + 3, 1, c.h - 5, lit(mix(base, [255, 244, 220], 0.35)))
    rect(c.x + c.w - 3, c.y + 3, 1, c.h - 5, lit(mix(base, [255, 244, 220], 0.35)))
    // rust and grime
    for (let k = 0; k < 9; k++) {
      const gx = 2 + ((k * 7 + i * 5) % (c.w - 4))
      if (fbm(gx + i * 9, k) > 0.5) {
        rect(c.x + gx, c.y + c.h - 3, 1, 2, lit(mix(base, rgb("#5a3a28"), 0.6)))
      }
    }
  })
  return canvas
}
