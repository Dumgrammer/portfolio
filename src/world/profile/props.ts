import type { Palette } from "@/world/palette"
import {
  css,
  dither,
  hash,
  makeCanvas,
  mix,
  rgb,
  type RGB,
} from "@/world/pixels"

/** Things on the shore and the water, drawn at the scale of the ship. */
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

/** A sprite in three strengths: clear, hazy, and nearly lost in the haze. */
export type Prop = { w: number; h: number; tones: HTMLCanvasElement[]; lamp?: { x: number; y: number } }

type Brush = {
  p: Palette
  seed: number
  rect: (x: number, y: number, w: number, h: number, c: RGB) => void
  /** A real color in the light of the scene. */
  paint: (hex: string) => RGB
}
type Drawing = {
  w: number
  h: number
  lamp?: { x: number; y: number }
  draw: (b: Brush) => void
}

const STEEL = ["#4f73a8", "#a34c3d", "#4d7d62", "#c4923f", "#8ea6b5"]

/** Layered boughs, narrow at the top; lit from the right like the coast. */
function pine({ rect, p, seed }: Brush, x: number, base: number, tall: number) {
  rect(x - 1, base - 6, 3, 6, p.near)
  for (let y = 0; y < tall - 5; y++) {
    const tier = (y % 9) / 9
    const half = Math.round(1 + (y / tall) * tall * 0.24 + tier * 3)
    const row = base - tall + y
    rect(x - half, row, half * 2 + 1, 1, p.near)
    const shine = Math.max(1, Math.round(half * 0.7))
    if (hash(y, seed) > 0.25) rect(x + half - shine, row, shine, 1, p.mid)
  }
}

function hull({ rect, p, paint }: Brush, w: number, y: number, h: number, hex: string) {
  const c = paint(hex)
  for (let row = 0; row < h; row++) {
    const cut = Math.round((row / h) * h * 0.7)
    rect(cut, y + row, w - cut * 2 + (row < h / 2 ? 2 : 0), 1, row < 2 ? mix(c, p.light, 0.4) : c)
  }
}

const DRAWINGS: Record<PropKind, Drawing> = {
  pine: { w: 34, h: 58, draw: (b) => pine(b, 17, 58, 50 + (b.seed % 3) * 4) },

  bush: {
    w: 30,
    h: 14,
    draw({ rect, p, seed }) {
      for (let x = 0; x < 30; x++) {
        const tall = Math.round(5 + Math.sin((x / 30) * Math.PI) * 6 + hash(x >> 1, seed) * 3)
        rect(x, 14 - tall, 1, tall, p.near)
        if (x % 3) rect(x, 14 - tall, 1, 2, p.mid)
      }
    },
  },

  rock: {
    w: 36,
    h: 16,
    draw({ rect, p, seed }) {
      for (let x = 0; x < 36; x++) {
        const tall = Math.round(Math.sin((x / 36) * Math.PI) * 12 * (0.7 + hash(x >> 2, seed) * 0.4))
        rect(x, 16 - tall, 1, tall, x < 20 ? p.near : p.mid)
        rect(x, 16 - tall, 1, 1, p.light)
      }
    },
  },

  house: {
    w: 46,
    h: 40,
    draw({ rect, p, seed }) {
      const wall = seed % 2 ? p.mid : mix(p.mid, p.light, 0.35)
      rect(5, 18, 36, 22, wall)
      rect(5, 18, 6, 22, p.near)
      for (let y = 0; y < 14; y++) rect(20 - y * 1.4, 5 + y, 6 + y * 2.8, 1, p.near)
      rect(31, 2, 4, 9, p.near)
      rect(14, 24, 5, 6, p.window)
      rect(30, 24, 5, 6, seed % 3 ? p.window : p.near)
      rect(22, 28, 6, 12, p.near)
    },
  },

  shed: {
    w: 104,
    h: 44,
    draw({ rect, p, paint, seed }) {
      const wall = mix(p.mid, paint(STEEL[seed % 3]), 0.25)
      rect(0, 14, 104, 30, wall)
      for (let x = 0; x < 104; x += 4) rect(x, 14, 1, 30, mix(wall, p.near, 0.4))
      for (let y = 0; y < 9; y++) rect(y * 2, 13 - y, 104 - y * 4, 1, p.near)
      for (const x of [10, 42, 74]) {
        rect(x, 24, 20, 20, p.near)
        if (hash(x, seed) > 0.4) rect(x + 2, 26, 16, 3, p.window)
      }
    },
  },

  stack: {
    w: 78,
    h: 48,
    draw({ rect, p, paint, seed }) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          if (row === 2 && hash(col, seed) > 0.55) continue
          const c = mix(paint(STEEL[Math.floor(hash(col + row * 2, seed + 1) * 5)]), p.near, 0.25)
          const [x, y] = [col * 39, 48 - 16 * (row + 1)]
          rect(x, y, 38, 15, mix(c, p.near, 0.6))
          rect(x + 1, y + 1, 36, 13, c)
          rect(x + 1, y + 1, 36, 2, mix(c, p.light, 0.4))
          for (let k = 4; k < 35; k += 4) rect(x + k, y + 5, 2, 7, mix(c, p.near, 0.4))
        }
      }
    },
  },

  crane: {
    w: 150,
    h: 138,
    lamp: { x: 99, y: 2 },
    draw({ rect, p, paint, seed }) {
      const c = mix(paint(seed % 2 ? "#a34c3d" : "#4f73a8"), p.near, 0.45)
      const lit = mix(c, p.light, 0.4)
      const line = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
        for (let i = 0; i <= n; i++) {
          rect(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 2, 2, c)
        }
      }
      for (const x of [80, 118]) {
        rect(x, 46, 6, 92, c)
        rect(x + 4, 46, 2, 92, lit)
      }
      rect(80, 90, 44, 4, c)
      line(84, 92, 118, 48)
      rect(0, 40, 146, 6, c)
      rect(0, 40, 146, 2, lit)
      rect(97, 4, 5, 38, c)
      line(98, 6, 14, 40)
      line(100, 6, 142, 40)
      rect(112, 28, 24, 13, c)
      rect(116, 31, 8, 5, p.window)
      const load = 20 + (seed % 3) * 16
      rect(load + 8, 46, 2, 26, c)
      rect(load, 72, 24, 10, mix(paint(STEEL[seed % 5]), p.near, 0.2))
    },
  },

  block: {
    w: 62,
    h: 128,
    draw({ rect, p, seed }) {
      const tall = 64 + (seed % 5) * 14
      const top = 128 - tall
      const wall = seed % 2 ? p.mid : mix(p.mid, p.near, 0.5)
      rect(2, top, 58, tall, wall)
      rect(52, top, 8, tall, mix(wall, p.light, 0.3))
      rect(0, top - 2, 62, 3, p.near)
      rect(12, top - 11, 14, 9, p.near)
      for (let y = top + 6; y < 118; y += 9) {
        for (let x = 7; x < 48; x += 9) {
          rect(x, y, 5, 5, hash(x + y * 3, seed) > 0.45 ? p.window : p.near)
        }
      }
      rect(2, 121, 58, 7, p.near)
    },
  },

  tower: {
    w: 54,
    h: 210,
    lamp: { x: 27, y: 1 },
    draw({ rect, p, seed }) {
      const top = 26 + (seed % 3) * 18
      rect(4, top, 46, 210 - top, p.near)
      rect(42, top, 8, 210 - top, p.mid)
      rect(12, top - 10, 30, 10, p.near)
      rect(26, 2, 2, top - 8, p.near)
      for (let y = top + 6; y < 200; y += 7) {
        for (let x = 8; x < 40; x += 6) {
          if (hash(x + y * 5, seed) > 0.5) rect(x, y, 4, 3, p.window)
        }
      }
    },
  },

  lamp: {
    w: 14,
    h: 42,
    lamp: { x: 11, y: 4 },
    draw({ rect, p }) {
      rect(3, 4, 2, 38, p.near)
      rect(3, 2, 9, 2, p.near)
      rect(9, 4, 4, 2, p.window)
      rect(1, 39, 6, 3, p.near)
    },
  },

  tug: {
    w: 74,
    h: 46,
    lamp: { x: 37, y: 2 },
    draw(b) {
      const { rect, p, paint, seed } = b
      hull(b, 72, 28, 18, seed % 2 ? "#a34c3d" : "#4d7d62")
      const cabin = mix(paint("#d8d6c8"), p.mid, 0.25)
      rect(22, 13, 28, 15, cabin)
      rect(26, 6, 16, 8, cabin)
      rect(22, 12, 28, 2, p.near)
      for (const x of [26, 34, 42]) rect(x, 17, 5, 5, p.window)
      rect(52, 10, 6, 18, paint("#c4923f"))
      rect(52, 8, 6, 3, p.near)
      rect(36, 1, 2, 6, p.near)
    },
  },

  sail: {
    w: 48,
    h: 64,
    draw(b) {
      const { rect, p, paint } = b
      hull(b, 44, 54, 10, "#8a6a4a")
      rect(22, 2, 2, 52, p.near)
      const cloth = mix(paint("#e4e2d4"), p.mid, 0.15)
      for (let y = 4; y < 50; y++) {
        rect(25, y, 2 + y * 0.36, 1, cloth)
        if (y > 10) rect(21 - (y - 8) * 0.3, y, (y - 8) * 0.3, 1, mix(cloth, p.mid, 0.35))
      }
    },
  },

  islet: {
    w: 150,
    h: 74,
    draw(b) {
      const { rect, p, seed } = b
      for (let x = 0; x < 150; x++) {
        const tall = Math.sin((x / 150) * Math.PI) ** 0.7 * (13 + hash(x >> 3, seed) * 8)
        for (let y = 0; y < tall; y++) {
          const lit = x / 150 + (y / tall) * 0.5 + dither(x, y) * 0.5
          rect(x, 73 - y, 1, 1, lit > 1.05 ? p.far : lit > 0.62 ? p.mid : p.near)
        }
      }
      for (const [x, tall] of [[48, 44], [66, 56], [88, 38], [104, 46]]) {
        if (hash(x, seed) > 0.2) pine(b, x, 62, tall)
      }
    },
  },

  barrel: {
    w: 26,
    h: 26,
    draw({ rect, p, paint, seed }) {
      const c = paint(seed % 2 ? "#3f658c" : "#4f73a8")
      for (let y = 0; y < 26; y++) {
        const hoop = y === 6 || y === 7 || y === 17 || y === 18
        const row = hoop ? mix(c, p.light, 0.45) : c
        rect(0, y, 26, 1, row)
        rect(0, y, 4, 1, mix(row, p.near, 0.55))
        rect(19, y, 7, 1, mix(row, p.near, 0.35))
      }
      rect(3, 0, 20, 2, mix(c, p.light, 0.5))
    },
  },

  buoyRed: { w: 17, h: 32, lamp: { x: 8, y: 1 }, draw: (b) => buoy(b, "#a34c3d") },
  buoyGreen: { w: 17, h: 32, lamp: { x: 8, y: 1 }, draw: (b) => buoy(b, "#4d7d62") },
}

/** Channel marker: a cage with a lamp on a float. */
function buoy({ rect, paint }: Brush, hex: string) {
  const c = paint(hex)
  const tone = (k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]
  rect(7, 0, 3, 3, tone(1.7))
  for (let y = 3; y < 22; y++) {
    const half = 1 + Math.floor(y / 5)
    rect(8 - half, y, 1, 1, tone(0.8))
    rect(8 + half, y, 1, 1, tone(0.55))
    if (y % 6 === 3) rect(8 - half, y, half * 2, 1, tone(0.7))
  }
  rect(6, 7, 5, 6, tone(1.1))
  rect(1, 22, 15, 7, tone(1))
  rect(1, 22, 15, 1, tone(1.45))
  rect(11, 23, 5, 6, tone(0.65))
  rect(3, 29, 11, 3, tone(0.5))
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
    const { w, h, lamp, draw } = DRAWINGS[kind]
    const [clear, ctx] = makeCanvas(w, h)
    const { shipLight: light } = this.palette
    draw({
      p: this.palette,
      seed: variant,
      rect(x, y, width, height, c) {
        ctx.fillStyle = css(c)
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
      },
      paint(hex) {
        const c = rgb(hex)
        return [c[0] * light[0], c[1] * light[1], c[2] * light[2]]
      },
    })
    const haze = this.palette.sky[2][1]
    const tones = [0, 0.3, 0.58].map((amount) => {
      if (!amount) return clear
      const [canvas, tint] = makeCanvas(w, h)
      tint.drawImage(clear, 0, 0)
      tint.globalCompositeOperation = "source-atop"
      tint.fillStyle = css(haze, amount)
      tint.fillRect(0, 0, w, h)
      return canvas
    })
    const prop = { w, h, tones, lamp }
    this.made.set(key, prop)
    return prop
  }
}
