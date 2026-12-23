/**
 * How legs go round, from one landing of the right foot to the next. The
 * angles are those of people walking and jogging, a value for every twentieth
 * of the way: the thigh and the foot against the ground, forward and toes up
 * above 0, and how far the knee is bent.
 */
const WALK = {
  thigh: [23, 22.8, 20.9, 16.3, 13.2, 7, 1.5, -1.5, -8.8, -9.6, -14, -11.7, -4.4, 5, 14.5, 21.5, 26, 28, 27.5, 26.5],
  knee: [7, 11, 14.5, 15.5, 14.5, 12.5, 10.5, 9, 9, 11, 16, 26, 39, 51, 58, 58, 50, 36, 20, 9],
  foot: [18, 9, 2, 0, 0, 0, 0, 0, -3, -9, -18, -30, -42, -46, -40, -28, -13, 2, 13, 19],
}
const JOG = {
  thigh: [28, 27.4, 25.7, 19.8, 11, 0.6, -9.7, -16.6, -18.9, -17.3, -11.2, -0.9, 10.1, 19.8, 28.1, 33.6, 35.8, 36.1, 34.6, 30.9],
  knee: [17, 30, 41, 45, 42, 34, 25, 19, 21, 32, 49, 65, 76, 79, 74, 62, 46, 30, 18, 12],
  foot: [7, 2, 0, 0, -3, -11, -23, -37, -50, -61, -68, -68, -60, -47, -32, -18, -6, 3, 8, 9],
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
const curves = (g: typeof WALK) => ({ thigh: wave(g.thigh), knee: wave(g.knee), foot: wave(g.foot) })
const walk = curves(WALK)
const jog = curves(JOG)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** What of a shoe touches the ground, from the ankle: the heel, and the ball of the foot. */
const SOLE = [[-0.082, -0.1], [0.075, -0.1]]
export type Pose = { thigh: number; knee: number; foot: number }

/** When the last foot leaves the ground in a jog, of half a round. */
const OFF = 0.56

/** One pair of legs, `thigh` and `shin` long. `run` goes from 0, a walk, to 1, a jog. */
export class Gait {
  private high: Curve[]
  private pull: Curve[]
  private legs: [number, number]

  constructor(thigh: number, shin: number) {
    this.legs = [thigh, shin]
    // both are the same for either foot, so they go round twice
    const half = [0, 1].map((run) => Array.from({ length: 40 }, (_, i) => this.ground(i / 80, run)))
    const [, j] = half
    // a jog flies from one foot to the other
    const off = Math.round(OFF * 40)
    for (let i = off + 1; i < 40; i++) {
      const u = (i - off) / (40 - off)
      j[i] = [j[off][0] + (j[0][0] - j[off][0]) * u + u * (1 - u) * 0.1 * (thigh + shin), j[off][1] + (j[0][1] - j[off][1]) * u]
    }
    this.high = half.map((g) => wave(g.map((x) => x[0]), 4, 1))
    this.pull = half.map((g) => wave(g.map((x) => x[1]), 4, 1))
  }

  pose(t: number, run: number): Pose {
    return { thigh: mix(walk.thigh(t), jog.thigh(t), run), knee: mix(walk.knee(t), jog.knee(t), run), foot: mix(walk.foot(t), jog.foot(t), run) }
  }

  /** How high the hips are above the ground. */
  height(t: number, run: number) {
    return mix(this.high[0](2 * t), this.high[1](2 * t), run)
  }

  /** How far a whole round goes at the rate of this moment, for the foot on the ground to stay where it is. */
  length(t: number, run: number) {
    return mix(this.pull[0](2 * t), this.pull[1](2 * t), run)
  }

  /** The two ends of the sole, seen from the hip: forward and up. */
  sole(t: number, run: number) {
    const { thigh, knee, foot } = this.pose(t, run)
    const [a, b] = this.legs
    const z = Math.sin(thigh) * a + Math.sin(thigh - knee) * b
    const y = -Math.cos(thigh) * a - Math.cos(thigh - knee) * b
    return SOLE.map(([c, d]) => [z + c * Math.cos(foot) - d * Math.sin(foot), y + c * Math.sin(foot) + d * Math.cos(foot)])
  }

  /** The same two, worked out from the lower foot. */
  private ground(t: number, run: number) {
    const e = 0.004
    const now = [...this.sole(t, run), ...this.sole(t + 0.5, run)]
    const next = [...this.sole(t + e, run), ...this.sole(t + 0.5 + e, run)]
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
