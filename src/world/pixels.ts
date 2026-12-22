/** Low-level pixel helpers shared by everything drawn in the ocean world. */

export type RGB = [number, number, number]
export type Ctx = CanvasRenderingContext2D

export function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

export const clamp = (v: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, v))

const soft = (t: number) => t * t * (3 - 2 * t)

/** Eases from 0 to 1 as v goes from a to b. */
export const smooth = (a: number, b: number, v: number) =>
  soft(clamp((v - a) / (b - a)))

/** Remainder that is never negative. */
export const wrap = (v: number, size: number) => ((v % size) + size) % size

export function css([r, g, b]: RGB, a = 1): string {
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`
}

/** Deterministic 0..1 hash, so scenery is the same on every visit. */
export function hash(x: number, y = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function noise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = soft(x - ix)
  const fy = soft(y - iy)
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx
  const low =
    hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx
  return top + (low - top) * fy
}

export function fbm(x: number, y: number): number {
  return (
    noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 +
    noise(x * 4.3, y * 4.3) * 0.15
  )
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** Ordered-dither threshold, -0.5..0.5. */
export const dither = (x: number, y: number) =>
  (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.ceil(w))
  canvas.height = Math.max(1, Math.ceil(h))
  return [canvas, canvas.getContext("2d")!]
}

/** Fills a canvas pixel by pixel; return null for transparent. */
export function paint(
  w: number,
  h: number,
  shade: (x: number, y: number) => RGB | null,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h)
  const img = ctx.createImageData(canvas.width, canvas.height)
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const c = shade(x, y)
      if (!c) continue
      const i = (y * canvas.width + x) * 4
      img.data[i] = c[0]
      img.data[i + 1] = c[1]
      img.data[i + 2] = c[2]
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

/** Samples colour stops in flat bands, dithered where the bands meet. */
export function ramp(
  stops: [number, RGB][],
  t: number,
  bands: number,
  x: number,
  y: number,
): RGB {
  const q = clamp(Math.round(t * bands + dither(x, y)) / bands)
  for (let i = 1; i < stops.length; i++) {
    if (q <= stops[i][0]) {
      const [t0, a] = stops[i - 1]
      const [t1, b] = stops[i]
      return mix(a, b, (q - t0) / (t1 - t0))
    }
  }
  return stops[stops.length - 1][1]
}

export type Points = [number, number][]

/** Smooth curve through sorted points that never overshoots them. */
export function curveAt(points: Points, x: number): number {
  const last = points.length - 1
  if (x <= points[0][0]) return points[0][1]
  if (x >= points[last][0]) return points[last][1]
  let i = 0
  while (points[i + 1][0] < x) i++
  const rise = (n: number) =>
    (points[n + 1][1] - points[n][1]) / (points[n + 1][0] - points[n][0])
  const slope = (n: number) => {
    if (n === 0 || n === last) return 0
    const [a, b] = [rise(n - 1), rise(n)]
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }
  const [x0, y0] = points[i]
  const [x1, y1] = points[i + 1]
  const span = x1 - x0
  const t = (x - x0) / span
  const t2 = t * t
  const t3 = t2 * t
  return (
    y0 * (2 * t3 - 3 * t2 + 1) +
    slope(i) * span * (t3 - 2 * t2 + t) +
    y1 * (-2 * t3 + 3 * t2) +
    slope(i + 1) * span * (t3 - t2)
  )
}

/** Interpolates [x, y] control points, pausing at each. */
export function curve(points: Points, x: number): number {
  if (x <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i - 1]
      const [x1, y1] = points[i]
      return y0 + (y1 - y0) * soft((x - x0) / (x1 - x0))
    }
  }
  return points[points.length - 1][1]
}

export function insidePolygon(
  poly: [number, number][],
  x: number,
  y: number,
): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}
