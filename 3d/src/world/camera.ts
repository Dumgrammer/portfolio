import { PROJECTS } from "@/data"
import type { PosterLayout } from "~/story/poster"
import {
  ABOUT,
  BUILD,
  CERTIFIED,
  CLOUD,
  FIRST_PROJECT,
  HONORS,
  IMAGES,
  NETWORK,
} from "~/story/stages"
import { BOX, SLOTS } from "~/world/fleet"
import { curveAt } from "~/world/pixels"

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
  /** How far the whale has sailed along the harbor. */
  sailed: number
}

const FIELDS = [
  "azimuth", "elevation", "radius", "x", "y", "z", "shift", "rise", "sailed",
] as const

/** Where the whale waits while the crane builds the stack beside it. */
export const BUILD_BERTH = 112

function buildPath(aspect: number, poster: PosterLayout): [number, Pose][] {
  const tall = aspect < 1
  // step back on tall screens so the whole whale still fits
  const fit = aspect < 1.4 ? Math.min(2, 1.4 / aspect) : 1
  const side = 0.19
  // the row of crates is wide, and squarer screens leave less room beside a panel
  const crates = tall ? 60 : (60 * Math.max(1, 1.6 / aspect)) / fit
  const pose = (
    sailed: number, azimuth: number, elevation: number, radius: number,
    target: [number, number, number], shift = 0,
  ): Pose => ({
    sailed, azimuth, elevation, radius: radius * fit,
    x: target[0], y: target[1], z: target[2],
    shift: tall ? 0 : shift,
    rise: tall ? Math.abs(shift) * 1.05 : 0,
  })

  const under = (sailed: number, azimuth: number): Pose => {
    const view = pose(sailed, azimuth, 5, 56, [1, 1, 0], 0.13)
    return { ...view, rise: tall ? 0.2 : -0.2 }
  }

  const keys: [number, Pose][] = [
    // alongside the whale, drawing level with it
    [0, pose(0, -26, 3, 58, [tall ? -1 : -11, 0.5, 0], tall ? 0 : 0.04)],
    [0.42, pose(34, 0, 4, 47, [0, 1, 0])],
    // drone ascent: one arc, never a cut
    [0.72, pose(48, 9, 32, 46, [0, 1, 0])],
    [ABOUT, pose(56, 14, 56, 49, [0, 1, 0], side / 2)],
    [ABOUT + 0.2, pose(60, 12, 58, 49, [0, 1, 0], side)],
    [ABOUT + 0.7, pose(74, 2, 42, 48, [2, 1, 2], side)],
    // berth at the building crane
    [BUILD + 0.1, pose(BUILD_BERTH, 6, 17, crates + 2, [15, 3.4, 11], 0.21)],
    [BUILD + 0.8, pose(BUILD_BERTH, -5, 13, crates - 1, [15, 3.6, 11], 0.21)],
    [IMAGES + 0.2, pose(182, -30, 34, 43, [1, 2, 0], side)],
    [IMAGES + 0.75, pose(188, -14, 25, 41, [1, 3, 0], side)],
  ]
  PROJECTS.forEach((_, i) => {
    const at = FIRST_PROJECT + i
    const { x, y } = SLOTS[i]
    const sailed = 194 + i * 15
    // watch the container leave the stack, then square up to its poster
    keys.push([at, pose(sailed, -16, 15, 33, [x, 6, 3])])
    for (const [offset, azimuth] of [[0.27, -3.5], [0.74, 3.5]]) {
      keys.push([
        at + offset,
        {
          ...pose(sailed + offset * 9, azimuth, 0, 0, [x, y + HELD.y, HELD.z]),
          radius: poster.distance + BOX.w / 2,
          shift: poster.x / window.innerWidth - 0.5,
          rise: 0.5 - poster.y / window.innerHeight,
        },
      ])
    }
  })
  keys.push(
    [CERTIFIED + 0.24, pose(292, 9, -7, 50, [1, 8.6, 0], side)],
    [CERTIFIED + 0.8, pose(306, -8, -6, 48, [1, 8.6, 0], side)],
    [HONORS + 0.1, pose(322, -26, 12, 50, [1, 1, 0], -side)],
    [HONORS + 0.24, pose(327, -18, 13, 49, [1, 1, 0], -side)],
    // low in the frame, sailing along under the line of photos
    [HONORS + 0.4, under(334, -7)],
    [HONORS + 0.88, under(356, 7)],
    [NETWORK + 0.12, pose(372, 30, 24, 44, [1, 2, 0], side)],
    [NETWORK + 0.85, pose(404, 46, 19, 43, [1, 2, 0], side)],
    [CLOUD, pose(462, 14, 7, 52, [0, 0.5, 2], side)],
    [CLOUD + 0.17, pose(472, 8, 5, 54, [0, 1, 2], side)],
  )
  return keys
}

/** Eases through every key without stopping at, or overshooting, any of them. */
export class CameraPath {
  private tracks: Record<(typeof FIELDS)[number], [number, number][]>

  constructor(aspect: number, poster: PosterLayout) {
    const keys = buildPath(aspect, poster)
    this.tracks = Object.fromEntries(
      FIELDS.map((f) => [f, keys.map(([at, pose]) => [at, pose[f]])]),
    ) as typeof this.tracks
  }

  at(position: number): Pose {
    const pose = {} as Pose
    for (const f of FIELDS) pose[f] = curveAt(this.tracks[f], position)
    return pose
  }
}

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const pose = {} as Pose
  for (const f of FIELDS) pose[f] = a[f] + (b[f] - a[f]) * t
  return pose
}
