import {
  EXPOSE_STAGE,
  FIRST_PROJECT,
  IMAGES_STAGE,
  NETWORK_STAGE,
} from "@/story/stages"
import { PROJECTS } from "@/data"
import type { PosterLayout } from "@/story/poster"
import { BOX, SLOTS } from "@/world/deck/models"

/** Where a container is held while its poster is read, relative to its slot. */
export const HELD = { y: 14, z: 7 }

/** Camera on a sphere around a target. Angles are in degrees. */
export type Pose = {
  azimuth: number
  elevation: number
  radius: number
  x: number
  y: number
  z: number
  /** Pushes the subject aside to make room for a panel, in screen widths. */
  shift: number
  /** Lifts the subject up the screen, in screen heights. */
  rise: number
}
type Key = Pose & { at: number }

const FIELDS = ["azimuth", "elevation", "radius", "x", "y", "z", "shift", "rise"] as const

function buildPath(aspect: number, poster: PosterLayout): Key[] {
  const tall = aspect < 1
  // step back on tall screens so the whole whale still fits
  const fit = aspect < 1.4 ? Math.min(2, 1.4 / aspect) : 1
  const key = (
    at: number, azimuth: number, elevation: number, radius: number,
    target: [number, number, number], shift: number,
  ): Key => ({
    at, azimuth, elevation, radius: radius * fit,
    x: target[0], y: target[1], z: target[2],
    shift: tall ? 0 : shift,
    rise: tall ? shift * 0.9 : 0,
  })

  const keys = [
    // alongside the whale, drawing level with it
    key(0, -26, 3, 58, [aspect < 1 ? -1 : -11, 0, 0], aspect < 1 ? 0 : 0.04),
    key(0.42, 0, 4, 47, [0, 0, 0], 0),
    // drone ascent: one arc, never a cut
    key(0.72, 9, 34, 45, [0, 0.5, 0], 0),
    key(1, 14, 60, 44, [0, 1, 0], 0.1),
    key(1.16, 12, 61, 45, [0, 1, 0], 0.2),
    key(1.85, -14, 50, 42, [0, 1, 0], 0.2),
    key(IMAGES_STAGE + 0.18, -30, 36, 38, [1, 2, 0], 0.2),
    key(IMAGES_STAGE + 0.75, -14, 26, 36, [1, 3, 0], 0.18),
  ]
  PROJECTS.forEach((_, i) => {
    const at = FIRST_PROJECT + i
    const { x, y } = SLOTS[i]
    // watch the container leave the stack, then square up to its poster
    keys.push(key(at, -16, 15, 33, [x, 6, 3], 0))
    for (const [offset, azimuth] of [[0.27, -3.5], [0.74, 3.5]]) {
      keys.push({
        ...key(at + offset, azimuth, 0, 0, [x, y + HELD.y, HELD.z], 0),
        radius: poster.distance + BOX.w / 2,
        shift: poster.inset / 2 / window.innerWidth,
        rise: 0.5 - poster.y / window.innerHeight,
      })
    }
  })
  keys.push(
    key(NETWORK_STAGE + 0.18, 32, 34, 42, [1, 2, 0], 0.2),
    key(NETWORK_STAGE + 0.75, 50, 28, 41, [1, 2, 0], 0.2),
    key(EXPOSE_STAGE, 16, 10, 48, [0, -2, 2], 0.2),
    key(EXPOSE_STAGE + 1, 8, 6, 50, [0, -2, 2], 0.2),
  )
  return keys
}

/** Eases through every key without stopping at, or overshooting, any of them. */
export class CameraPath {
  private keys: Key[]
  private slopes: Pose[]

  constructor(aspect: number, poster: PosterLayout) {
    this.keys = buildPath(aspect, poster)
    this.slopes = this.keys.map((k, i) => {
      const before = this.keys[i - 1]
      const after = this.keys[i + 1]
      const slope = {} as Pose
      for (const f of FIELDS) {
        slope[f] = 0
        if (!before || !after) continue
        const a = (k[f] - before[f]) / (k.at - before.at)
        const b = (after[f] - k[f]) / (after.at - k.at)
        if (a * b > 0) slope[f] = (2 * a * b) / (a + b)
      }
      return slope
    })
  }

  at(position: number): Pose {
    const { keys, slopes } = this
    const last = keys.length - 1
    if (position <= keys[0].at) return keys[0]
    if (position >= keys[last].at) return keys[last]
    let i = 0
    while (keys[i + 1].at < position) i++
    const a = keys[i]
    const b = keys[i + 1]
    const span = b.at - a.at
    const t = (position - a.at) / span
    const t2 = t * t
    const t3 = t2 * t
    const pose = {} as Pose
    for (const f of FIELDS) {
      pose[f] =
        a[f] * (2 * t3 - 3 * t2 + 1) +
        slopes[i][f] * span * (t3 - 2 * t2 + t) +
        b[f] * (-2 * t3 + 3 * t2) +
        slopes[i + 1][f] * span * (t3 - t2)
    }
    return pose
  }
}

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const pose = {} as Pose
  for (const f of FIELDS) pose[f] = a[f] + (b[f] - a[f]) * t
  return pose
}
