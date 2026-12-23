/**
 * How legs go round in a walk, from one landing of the right foot to the next.
 * The angles are those of people walking, a value for every twentieth of the
 * way: the thigh and the foot against the ground, forward and toes up above 0,
 * and how far the knee is bent.
 */
const WALK = {
  thigh: [23, 22.8, 20.9, 16.3, 13.2, 7, 1.5, -1.5, -8.8, -9.6, -14, -11.7, -4.4, 5, 14.5, 21.5, 26, 28, 27.5, 26.5],
  knee: [7, 11, 14.5, 15.5, 14.5, 12.5, 10.5, 9, 9, 11, 16, 26, 39, 51, 58, 58, 50, 36, 20, 9],
  foot: [18, 9, 2, 0, 0, 0, 0, 0, -3, -9, -18, -30, -42, -46, -40, -28, -13, 2, 13, 19],
}
type Curve = (t: number) => number

/** A smooth wave through the values: its first few harmonics, so it never jerks. */
function wave(values: number[], harmonics = 6, unit = Math.PI / 180): Curve {
  const n = values.length
  const parts = Array.from({ length: harmonics + 1 }, (_, k) => {
    let a = 0
    let b = 0
    values.forEach((v, i) => {
      a += (v * Math.cos((2 * Math.PI * k * i) / n) * (k ? 2 : 1)) / n
      b += (v * Math.sin((2 * Math.PI * k * i) / n) * 2) / n
    })
    return [a, b]
  })
  return (t) => parts.reduce((sum, [a, b], k) => sum + a * Math.cos(2 * Math.PI * k * t) + b * Math.sin(2 * Math.PI * k * t), 0) * unit
}
const thigh = wave(WALK.thigh)
const knee = wave(WALK.knee)
const foot = wave(WALK.foot)

/** What of a shoe touches the ground, from the ankle: the heel, and the ball of the foot. */
const SOLE = [[-0.082, -0.1], [0.075, -0.1]]
export type Pose = { thigh: number; knee: number; foot: number }

/** One pair of legs. */
export class Gait {
  private legs: [number, number]
  private high: Curve
  private pull: Curve

  constructor(thighLong: number, shinLong: number) {
    this.legs = [thighLong, shinLong]
    // both are the same for either foot, so they go round twice
    const half = Array.from({ length: 40 }, (_, i) => this.ground(i / 80))
    this.high = wave(half.map((g) => g[0]), 4, 1)
    this.pull = wave(half.map((g) => g[1]), 4, 1)
  }

  pose(t: number): Pose {
    return { thigh: thigh(t), knee: knee(t), foot: foot(t) }
  }

  /** How high the hips are above the ground. */
  height(t: number) {
    return this.high(2 * t)
  }

  /** How far a whole round goes at the rate of this moment, for the foot on the ground to stay where it is. */
  length(t: number) {
    return this.pull(2 * t)
  }

  /** The two ends of the sole, seen from the hip: forward and up. */
  sole(t: number) {
    const { thigh, knee, foot } = this.pose(t)
    const [a, b] = this.legs
    const z = Math.sin(thigh) * a + Math.sin(thigh - knee) * b
    const y = -Math.cos(thigh) * a - Math.cos(thigh - knee) * b
    return SOLE.map(([c, d]) => [z + c * Math.cos(foot) - d * Math.sin(foot), y + c * Math.sin(foot) + d * Math.cos(foot)])
  }

  /** The same two, worked out from the lower foot. */
  private ground(t: number) {
    const e = 0.004
    const now = [...this.sole(t), ...this.sole(t + 0.5)]
    const next = [...this.sole(t + e), ...this.sole(t + 0.5 + e)]
    // the lowest counts most, the others a little, so the change from foot to foot is soft
    const low = Math.min(...now.map((p) => p[1]))
    let [sum, high, pull] = [0, 0, 0]
    now.forEach((p, i) => {
      const w = Math.exp((low - p[1]) / 0.007)
      sum += w
      high -= p[1] * w
      pull -= ((next[i][0] - p[0]) / e) * w
    })
    return [high / sum, pull / sum]
  }
}
