import type { Palette } from "@/world/palette"
import { css, dither, hash, makeCanvas, mix, rgb, type RGB } from "@/world/pixels"

/** Things on the shore and the water, seen from straight above. */
export type PropKind =
  | "pine"
  | "bush"
  | "rock"
  | "house"
  | "shed"
  | "stack"
  | "crane"
  | "block"
  | "tower"
  | "lamp"
  | "tug"
  | "sail"
  | "islet"
  | "barrel"
  | "buoyRed"
  | "buoyGreen"

/**
 * A sprite in screen pixels. Across it runs along the route, and down it runs
 * out to sea, so it turns with the map. `x` and `y` are where it is placed,
 * `tall` how long a shadow it throws, and the lamps light up at night.
 */
export type Prop = {
  image: HTMLCanvasElement
  shadow: HTMLCanvasElement
  x: number
  y: number
  tall: number
  lamps: { x: number; y: number }[]
  floats: boolean
}

export type Brush = {
  p: Palette
  seed: number
  rect: (x: number, y: number, w: number, h: number, c: RGB) => void
  disc: (cx: number, cy: number, r: number, c: RGB) => void
  /** A real color in the light of the scene. */
  paint: (hex: string) => RGB
}
type Drawing = {
  w: number
  h: number
  tall: number
  floats?: boolean
  lamps?: [number, number][]
  draw: (b: Brush) => void
}

const STEEL = ["#4f73a8", "#a34c3d", "#4d7d62", "#c4923f", "#8ea6b5"]
const LEAF = "#5d7a63"
const ROOF = ["#8a5a4a", "#6f7f8c", "#7d6a55", "#5f6f66"]

/** Light falls from the upper left: a lighter edge there, a darker one opposite. */
function lit(c: RGB, x: number, y: number, size: number) {
  const t = (x + y) / (size * 2)
  return t < 0.35 ? mix(c, [255, 250, 235], 0.16) : t > 0.75 ? mix(c, [0, 0, 0], 0.22) : c
}

/** A ragged round crown of leaves. */
function crown({ rect, paint, seed }: Brush, cx: number, cy: number, r: number) {
  const leaf = paint(LEAF)
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) + (hash(x + 9, y + seed * 7) - 0.5) * 1.6
      if (d > r) continue
      rect(cx + x, cy + y, 1, 1, lit(leaf, x + r, y + r, r * 2 + dither(x, y) * 3))
    }
  }
}

/** A pitched roof: two slopes meeting at a ridge along its length. */
function roof({ rect, paint }: Brush, x: number, y: number, w: number, h: number, hex: string) {
  const c = paint(hex)
  const half = Math.floor(h / 2)
  rect(x, y, w, half, mix(c, [255, 250, 235], 0.14))
  rect(x, y + half, w, h - half, mix(c, [0, 0, 0], 0.2))
  rect(x, y + half, w, 1, mix(c, [0, 0, 0], 0.4))
}

/** A boat's deck: pointed towards the bow, which faces along the route. */
function deck({ rect, paint }: Brush, w: number, h: number, hex: string) {
  const c = paint(hex)
  for (let x = 0; x < w; x++) {
    const nose = Math.max(0, x - w * 0.62) / (w * 0.38)
    const half = Math.round((h / 2) * Math.sqrt(1 - nose ** 1.6))
    rect(x, h / 2 - half, 1, half * 2, x === 0 || x === w - 1 ? mix(c, [0, 0, 0], 0.3) : c)
  }
}

const DRAWINGS: Record<PropKind, Drawing> = {
  pine: { w: 15, h: 15, tall: 7, draw: (b) => crown(b, 7, 7, 5 + (b.seed % 3)) },

  bush: { w: 9, h: 7, tall: 2, draw: (b) => crown(b, 4, 3, 3) },

  rock: {
    w: 10,
    h: 8,
    tall: 2,
    draw({ rect, p, seed }) {
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 10; x++) {
          if (Math.hypot((x - 4.5) / 5, (y - 3.5) / 4) + hash(x, y + seed) * 0.25 > 1) continue
          rect(x, y, 1, 1, lit(mix(p.mid, p.light, 0.4), x, y, 9))
        }
      }
    },
  },

  house: {
    w: 15,
    h: 11,
    tall: 4,
    lamps: [[13, 10]],
    draw(b) {
      roof(b, 0, 0, 14, 10, ROOF[b.seed % ROOF.length])
      b.rect(10, 1, 2, 2, b.p.near)
    },
  },

  shed: {
    w: 24,
    h: 15,
    tall: 4,
    lamps: [[12, 14]],
    draw({ rect, paint, seed }) {
      const c = paint(seed % 2 ? "#6f7f8c" : "#7a6f62")
      rect(0, 0, 24, 14, c)
      for (let x = 1; x < 24; x += 3) rect(x, 0, 1, 14, mix(c, [0, 0, 0], 0.18))
      rect(0, 0, 24, 1, mix(c, [255, 250, 235], 0.2))
    },
  },

  stack: {
    w: 23,
    h: 14,
    tall: 5,
    draw({ rect, paint, seed }) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          const c = paint(STEEL[Math.floor(hash(row + col * 3, seed) * STEEL.length)])
          rect(col * 12, row * 5, 11, 4, c)
          rect(col * 12, row * 5, 11, 1, mix(c, [255, 250, 235], 0.25))
          for (let x = 2; x < 11; x += 3) rect(col * 12 + x, row * 5 + 1, 1, 3, mix(c, [0, 0, 0], 0.2))
        }
      }
    },
  },

  crane: {
    w: 26,
    h: 32,
    tall: 9,
    lamps: [[13, 31]],
    draw({ rect, p, paint }) {
      const steel = paint("#c4923f")
      // rails, legs, and the boom reaching out over the water
      rect(0, 0, 26, 1, p.near)
      rect(0, 13, 26, 1, p.near)
      rect(2, 0, 3, 14, steel)
      rect(21, 0, 3, 14, steel)
      rect(2, 5, 22, 4, mix(steel, [0, 0, 0], 0.15))
      rect(11, 2, 4, 30, steel)
      rect(11, 2, 1, 30, mix(steel, [255, 250, 235], 0.3))
      rect(9, 4, 8, 6, mix(steel, [0, 0, 0], 0.3))
    },
  },

  block: {
    w: 22,
    h: 17,
    tall: 9,
    lamps: [[4, 4], [15, 11]],
    draw({ rect, paint, seed }) {
      const c = paint(seed % 2 ? "#7c8790" : "#8a8276")
      rect(0, 0, 22, 16, c)
      rect(0, 0, 22, 1, mix(c, [255, 250, 235], 0.25))
      rect(0, 15, 22, 1, mix(c, [0, 0, 0], 0.35))
      // rooftop plant
      rect(3, 3, 5, 4, mix(c, [0, 0, 0], 0.25))
      rect(14, 9, 4, 4, mix(c, [0, 0, 0], 0.2))
    },
  },

  tower: {
    w: 19,
    h: 19,
    tall: 18,
    lamps: [[9, 9]],
    draw({ rect, paint }) {
      const c = paint("#6f7c88")
      rect(0, 0, 18, 18, c)
      rect(0, 0, 18, 1, mix(c, [255, 250, 235], 0.3))
      rect(0, 0, 1, 18, mix(c, [255, 250, 235], 0.2))
      rect(3, 3, 12, 12, mix(c, [0, 0, 0], 0.18))
      rect(8, 8, 2, 2, mix(c, [0, 0, 0], 0.5))
    },
  },

  lamp: {
    w: 3,
    h: 3,
    tall: 6,
    lamps: [[1, 1]],
    draw({ rect, p }) {
      rect(0, 0, 3, 3, p.near)
    },
  },

  tug: {
    w: 24,
    h: 10,
    tall: 3,
    floats: true,
    lamps: [[22, 5]],
    draw(b) {
      deck(b, 24, 10, b.seed % 2 ? "#a34c3d" : "#4d7d62")
      const cabin = b.paint("#d8d6c8")
      b.rect(7, 2, 9, 6, cabin)
      b.rect(7, 2, 9, 1, mix(cabin, [255, 250, 235], 0.3))
      b.rect(17, 4, 3, 2, b.paint("#c4923f"))
    },
  },

  sail: {
    w: 20,
    h: 14,
    tall: 8,
    floats: true,
    draw(b) {
      deck(b, 18, 6, "#8a6a4a")
      const cloth = b.paint("#e4e2d4")
      // the sail swung out to one side, filled by the wind
      for (let x = 0; x < 11; x++) {
        const out = Math.round(Math.sin((x / 11) * Math.PI) * 3)
        b.rect(4 + x, 3 + x * 0.7, 1, 1 + out, x < 2 ? mix(cloth, [0, 0, 0], 0.2) : cloth)
      }
      b.rect(9, 2, 1, 2, b.p.near)
    },
  },

  islet: {
    w: 44,
    h: 28,
    tall: 3,
    draw(b) {
      const { rect, p, paint, seed } = b
      const sand = paint("#c9b994")
      for (let y = 0; y < 28; y++) {
        for (let x = 0; x < 44; x++) {
          const d = Math.hypot((x - 22) / 21, (y - 14) / 13) + (hash(x >> 2, (y >> 2) + seed) - 0.5) * 0.3
          if (d > 1) continue
          rect(x, y, 1, 1, d > 0.82 ? sand : lit(mix(p.mid, paint(LEAF), 0.5), x, y, 40))
        }
      }
      for (const [x, y] of [[16, 11], [25, 14], [21, 8]]) {
        if (hash(x, seed) > 0.25) crown(b, x, y, 4)
      }
    },
  },

  barrel: {
    w: 7,
    h: 7,
    tall: 1,
    floats: true,
    draw({ disc, paint, seed }) {
      const c = paint(seed % 2 ? "#3f658c" : "#4f73a8")
      disc(3, 3, 3, mix(c, [255, 250, 235], 0.3))
      disc(3, 3, 2, c)
    },
  },

  buoyRed: { w: 7, h: 7, tall: 4, floats: true, lamps: [[3, 3]], draw: (b) => buoy(b, "#a34c3d") },
  buoyGreen: { w: 7, h: 7, tall: 4, floats: true, lamps: [[3, 3]], draw: (b) => buoy(b, "#4d7d62") },
}

/** Channel marker: a round float with its cage and lamp in the middle. */
function buoy({ disc, rect, paint }: Brush, hex: string) {
  const c = paint(hex)
  disc(3, 3, 3, c)
  disc(3, 3, 2, mix(c, [0, 0, 0], 0.3))
  rect(3, 3, 1, 1, mix(c, [255, 250, 235], 0.5))
}

/** Draws pixels into a new canvas with the tools every drawing uses. */
export function sketch(
  w: number,
  h: number,
  palette: Palette,
  seed: number,
  draw: (b: Brush) => void,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h)
  const { shipLight: light } = palette
  const rect: Brush["rect"] = (x, y, width, height, c) => {
    ctx.fillStyle = css(c)
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  draw({
    p: palette,
    seed,
    rect,
    disc(cx, cy, r, c) {
      for (let y = -r; y <= r; y++) {
        const half = Math.round(Math.sqrt(r * r - y * y + r * 0.6))
        rect(cx - half, cy + y, half * 2 + 1, 1, c)
      }
    },
    paint(hex) {
      const c = rgb(hex)
      return [c[0] * light[0], c[1] * light[1], c[2] * light[2]]
    },
  })
  return canvas
}

/** The same shape in one flat color, for its shadow. */
export function silhouette(image: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(image.width, image.height)
  ctx.drawImage(image, 0, 0)
  ctx.globalCompositeOperation = "source-in"
  ctx.fillStyle = color
  ctx.fillRect(0, 0, image.width, image.height)
  return canvas
}

/** Draws each prop once, when it is first needed. */
export class PropBox {
  private made = new Map<string, Prop>()

  constructor(private palette: Palette) {}

  get(kind: PropKind, seed: number): Prop {
    const variant = Math.abs(seed) % 6
    const key = `${kind}${variant}`
    const ready = this.made.get(key)
    if (ready) return ready
    const { w, h, tall, floats = false, lamps = [], draw } = DRAWINGS[kind]
    const image = sketch(w, h, this.palette, variant, draw)
    const prop: Prop = {
      image,
      shadow: silhouette(image, "#000"),
      x: Math.floor(w / 2),
      y: Math.floor(h / 2),
      tall,
      lamps: lamps.map(([x, y]) => ({ x, y })),
      floats,
    }
    this.made.set(key, prop)
    return prop
  }
}
