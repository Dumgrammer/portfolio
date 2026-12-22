import { ACCENT_PAINT, CARGO } from "@/world/cargo"
import {
  css,
  dither,
  fbm,
  insidePolygon,
  makeCanvas,
  mix,
  paint,
  rgb,
  type RGB,
} from "@/world/pixels"

export const SHIP_W = 170
export const SHIP_H = 112
/** Sprite row that sits on the water. */
export const SHIP_WATERLINE = 91
/** Everything left of this column is tail, and flexes with the swell. */
export const TAIL_END = 46
/** Where the blowhole is, relative to the sprite. */
export const BLOWHOLE = { x: 157, y: 49 }

export const DECK = 50
const UNIT = 6.4
const LEFT = 8

/**
 * Docker's whale in profile, turned to sail right: flat deck, blunt bow,
 * deep round hull, and a curled two-lobed tail. Units match a 24-wide icon.
 */
const OUTLINE: [number, number][] = [
  [6.6, 11.8], [6.6, 11.8], [23.3, 11.8], [23.9, 12], [24, 12.7],
  [23.9, 14.6], [23.3, 16.7], [22.3, 18.6], [20.9, 19.8], [18.6, 20.6],
  [15.6, 20.9], [12.7, 20.6], [10.6, 20], [8.8, 19.1], [7.3, 18],
  [6.1, 16.8], [5.1, 15.1], [4.3, 13], [3.6, 12.1], [2, 11.9],
  [0.7, 11.2], [-0.4, 9.8], [-0.7, 9], [0.4, 9.1], [1.8, 9.2],
  [3, 9.9], [3.5, 10.3], [3.7, 8.9], [4.4, 7.3], [5.4, 6],
  [5.9, 6.3], [6.1, 7.8], [5.9, 9.4], [5.5, 10.6], [5.8, 11.4],
]

/** Rounds off corners by repeatedly cutting them. */
function soften(points: [number, number][], times: number): [number, number][] {
  let out = points
  for (let n = 0; n < times; n++) {
    out = out.flatMap(([x0, y0], i): [number, number][] => {
      const [x1, y1] = out[(i + 1) % out.length]
      return [
        [x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25],
        [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75],
      ]
    })
  }
  return out
}

export type Crate = { x: number; y: number; w: number; h: number }

/** The 5-3-1 stack. Bottom row first, so projects fill it left to right. */
export const CRATES: Crate[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [4, 0],
  [1, 1],
  [2, 1],
  [3, 1],
  [1, 2],
].map(([col, row]) => ({
  x: 58 + col * 19,
  y: DECK - 15 - row * 15,
  w: 18,
  h: 14,
}))

const HULL = soften(OUTLINE, 2)

/** Icon units for a sprite pixel. */
export const unitX = (px: number) => (px + 0.5 - LEFT) / UNIT
export const unitY = (py: number) => (py + 0.5 - DECK) / UNIT + 11.8
export const insideHull = (px: number, py: number) =>
  insidePolygon(HULL, unitX(px), unitY(py))

export const shine = (c: RGB, light: RGB): RGB => [
  c[0] * light[0],
  c[1] * light[1],
  c[2] * light[2],
]

/** Whale blue for a tone from 0, darkest, to 4, dithered between shades. */
export function skin(light: RGB) {
  const ramp = ["#0d3a60", "#15558a", "#1f74b4", "#3a95d6", "#8cc6ec"].map((c) =>
    shine(rgb(c), light),
  )
  return (tone: number, px: number, py: number) =>
    ramp[Math.max(0, Math.min(4, Math.round(tone + dither(px, py) * 0.8)))]
}

/** Lit from above, turning into shadow under the hull and at the bow. */
export function hullTone(px: number, py: number): number {
  const x = unitX(px)
  const y = unitY(py)
  const lip = !insidePolygon(HULL, x, y - 0.3)
  const depth = (y - 11.8) / 9
  const round = Math.max(0, (x - 20) / 4) * 0.9
  const speckle = (fbm(px * 0.16, py * 0.24) - 0.5) * 0.9
  const base = lip
    ? 4
    : x < 3.4 && y < 12.4
      ? 1.7
      : x < 6
        ? 2.6 - depth
        : 3 - depth * 2.6
  return base - round + speckle
}

/** The ship side-on, as it lies in port. `without` leaves one container's place empty. */
export function buildShip(light: RGB, without = -1): HTMLCanvasElement {
  const blue = skin(light)
  const lit = (c: RGB) => shine(c, light)
  const body = paint(SHIP_W, SHIP_H, (px, py) =>
    insideHull(px, py) ? blue(hullTone(px, py), px, py) : null,
  )

  const [canvas, ctx] = makeCanvas(SHIP_W, SHIP_H)
  ctx.drawImage(body, 0, 0)
  const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
    ctx.fillStyle = css(lit(c))
    ctx.fillRect(x, y, w, h)
  }

  const shadow: RGB = [8, 18, 30]
  const sun: RGB = [255, 246, 226]
  CARGO.forEach((cargo, i) => {
    const c = CRATES[i]
    if (i === without) return rect(c.x, c.y, c.w, c.h, [10, 24, 40])
    const base = ACCENT_PAINT[cargo.paint]
    rect(c.x, c.y, c.w, c.h, mix(base, shadow, 0.6))
    rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, base)
    rect(c.x + 1, c.y + 1, c.w - 2, 1, mix(base, sun, 0.45))
    rect(c.x + 1, c.y + c.h - 2, c.w - 2, 1, mix(base, shadow, 0.3))
    for (let x = 3; x < c.w - 2; x += 3) {
      rect(c.x + x, c.y + 3, 1, c.h - 6, mix(base, shadow, 0.3))
      rect(c.x + x + 1, c.y + 3, 1, c.h - 6, mix(base, sun, 0.12))
    }
    for (let k = 0; k < 6; k++) {
      if (fbm(k * 3 + i * 9, k) > 0.52) {
        rect(c.x + 2 + ((k * 5 + i * 3) % (c.w - 4)), c.y + c.h - 4, 1, 2, mix(base, rgb("#5a3a28"), 0.5))
      }
    }
  })
  // contact shadow where the stack meets the deck
  rect(57, DECK - 1, 97, 1, rgb("#0b2c48"))
  return canvas
}
