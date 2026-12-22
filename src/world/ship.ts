import { ACCENT_PAINT, CARGO } from "@/world/cargo"
import {
  clamp,
  css,
  dither,
  fbm,
  insidePolygon,
  makeCanvas,
  mix,
  paint,
  rgb,
  type Ctx,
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

const DECK = 50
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

/** Room around the ship for the far side, which peeks out as the view moves. */
export const SHIP_PAD_X = 16
export const SHIP_PAD_Y = 12
/** Slices the whale's body is given thickness with. */
const SLICES = 7

type BoxFace = { front: HTMLCanvasElement; top: string; ridge: string; side: string }

/**
 * The ship, drawn as flat pixels but with thickness: the outline is repeated
 * towards the far side, and every container gets a top and an end.
 */
export class Ship {
  private body: HTMLCanvasElement
  private far: HTMLCanvasElement
  private boxes: BoxFace[]
  readonly image: HTMLCanvasElement
  private ctx: Ctx

  constructor(light: RGB) {
    const lit = (c: RGB): RGB => [c[0] * light[0], c[1] * light[1], c[2] * light[2]]
    const skin = ["#0a2c49", "#0d3a60", "#15558a", "#1f74b4", "#3a95d6", "#8cc6ec"].map(
      (c) => lit(rgb(c)),
    )
    const outline = soften(OUTLINE, 2)
    const inside = (px: number, py: number) =>
      insidePolygon(outline, (px + 0.5 - LEFT) / UNIT, (py + 0.5 - DECK) / UNIT + 11.8)
    const tone = (v: number) => skin[Math.max(0, Math.min(5, Math.round(v)))]

    this.body = paint(SHIP_W, SHIP_H, (px, py) => {
      if (!inside(px, py)) return null
      const x = (px + 0.5 - LEFT) / UNIT
      const y = (py + 0.5 - DECK) / UNIT + 11.8
      const speckle = (fbm(px * 0.16, py * 0.24) - 0.5) * 0.7
      const noise = speckle + dither(px, py) * 0.8
      if (!inside(px, py - 2)) return tone(5 + dither(px, py) * 0.6)
      // the tail blends into the body rather than ending at a seam
      const tail = y < 12.4 ? 2.9 : 3.4 - (y - 11.8) / 9
      if (x < 4) return tone(tail + noise)
      // a round belly: bright shoulder under the deck, turning away below,
      // with a little light coming back up off the water
      const depth = (y - 11.8) / 9
      const shoulder = Math.exp(-(((depth - 0.17) / 0.13) ** 2)) * 1.1
      const bounce = Math.max(0, depth - 0.8) * 2.2
      const bow = Math.max(0, (x - 19.5) / 4.5) ** 2 * 1.7
      const flank = 3.3 + shoulder - depth * 3.1 + bounce - bow
      const t = clamp((x - 4) / 5)
      return tone(tail + (flank - tail) * t + noise)
    })
    this.far = paint(SHIP_W, SHIP_H, (px, py) => {
      if (!inside(px, py)) return null
      const x = (px + 0.5 - LEFT) / UNIT
      return tone((x < 6 ? 2 : 3) + dither(px, py) * 0.9)
    })

    const shadow: RGB = [8, 18, 30]
    const sun: RGB = [255, 246, 226]
    this.boxes = CARGO.map((cargo, i) => {
      const { w, h } = CRATES[i]
      const base = ACCENT_PAINT[cargo.paint]
      const [front, ctx] = makeCanvas(w, h)
      const rect = (x: number, y: number, rw: number, rh: number, c: RGB) => {
        ctx.fillStyle = css(lit(c))
        ctx.fillRect(x, y, rw, rh)
      }
      rect(0, 0, w, h, mix(base, shadow, 0.6))
      rect(1, 1, w - 2, h - 2, base)
      rect(1, 1, w - 2, 1, mix(base, sun, 0.45))
      rect(1, h - 2, w - 2, 1, mix(base, shadow, 0.3))
      for (let x = 3; x < w - 2; x += 3) {
        rect(x, 3, 1, h - 6, mix(base, shadow, 0.3))
        rect(x + 1, 3, 1, h - 6, mix(base, sun, 0.12))
      }
      for (let k = 0; k < 6; k++) {
        if (fbm(k * 3 + i * 9, k) > 0.52) {
          rect(2 + ((k * 5 + i * 3) % (w - 4)), h - 4, 1, 2, mix(base, rgb("#5a3a28"), 0.5))
        }
      }
      return {
        front,
        top: css(lit(mix(base, sun, 0.32))),
        ridge: css(lit(mix(base, sun, 0.16))),
        side: css(lit(mix(base, shadow, 0.58))),
      }
    })
    ;[this.image, this.ctx] = makeCanvas(SHIP_W + SHIP_PAD_X * 2, SHIP_H + SHIP_PAD_Y)
  }

  /**
   * Redraws the ship for a point of view. The far side sits `ex` pixels across
   * and `ey` pixels up from the near side; `raised` lifts containers off the stack.
   */
  draw(ex: number, ey: number, raised: number[]) {
    const { ctx } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, this.image.width, this.image.height)
    ctx.translate(SHIP_PAD_X, SHIP_PAD_Y)

    for (let i = SLICES; i > 0; i--) {
      ctx.drawImage(this.far, Math.round((ex * i) / SLICES), -Math.round((ey * i) / SLICES))
    }
    ctx.drawImage(this.body, 0, 0)

    // containers stand in the middle of the deck, with some of it in front
    const inX = Math.round(ex * 0.2)
    const inY = Math.round(ey * 0.2)
    const deepX = Math.round(ex * 0.7)
    const deepY = Math.max(2, Math.round(ey * 0.7))
    ctx.fillStyle = "rgba(4,14,26,0.55)"
    ctx.fillRect(57 + inX, DECK - 1 - inY, 97, 1)
    ctx.fillRect(57 + inX, DECK - inY, 97, 1)

    // nearest last: against the direction the far side leans
    const order = CRATES.map((_, i) => i)
    if (ex < 0) order.sort((a, b) => CRATES[b].y - CRATES[a].y || CRATES[b].x - CRATES[a].x)
    for (const i of order) {
      const face = this.boxes[i]
      if (!face) continue
      const { w, h } = CRATES[i]
      const x = CRATES[i].x + inX
      const y = CRATES[i].y - inY - Math.round(raised[i] ?? 0)
      for (let r = deepY; r > 0; r--) {
        ctx.fillStyle = r % 2 ? face.top : face.ridge
        ctx.fillRect(x + Math.round((deepX * r) / deepY), y - r, w, 1)
      }
      ctx.fillStyle = face.side
      for (let c = 1; c <= Math.abs(deepX); c++) {
        const up = Math.round((deepY * c) / Math.abs(deepX))
        ctx.fillRect(deepX > 0 ? x + w - 1 + c : x - c, y - up + 1, 1, h - 1)
      }
      ctx.drawImage(face.front, x, y)
    }
  }
}
