/** Small helpers shared by everything drawn in the harbor. */

export type RGB = [number, number, number]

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

/** Eases from 0 to 1 as v goes from a to b. */
export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Rises over a..b and falls over c..d. */
export const between = (a: number, b: number, c: number, d: number, v: number) =>
  smooth(a, b, v) * (1 - smooth(c, d, v))

/** Deterministic 0..1 hash, so scenery is the same on every visit. */
export function hash(x: number, y = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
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
    const a = rise(n - 1)
    const b = rise(n)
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
