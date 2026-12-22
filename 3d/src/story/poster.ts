import { useEffect, useState } from "react"

/** Printed area on a container's long side, in scene units. */
export const PRINT = { w: 5.12, h: 1.84 }
const SIDE = { w: 6, h: 2.2 }

/** Vertical field of view of the story camera, in degrees. */
export const FOV = 35
const VIEW = 2 * Math.tan((FOV * Math.PI) / 360)

/** Height of the navigation, which posters stay clear of. */
const NAV = 96

export type PosterLayout = {
  /** Poster size in CSS pixels when the camera is at rest in front of it. */
  width: number
  height: number
  /** Camera distance from the container's side at rest, in scene units. */
  distance: number
  /** Where the details go: on the poster, or next to it if it is too small. */
  details: "inside" | "below" | "beside"
  /** Resting centre on screen. */
  x: number
  y: number
}

export function posterLayout(): PosterLayout {
  const w = window.innerWidth
  const h = window.innerHeight
  // a phone on its side has no height to spare
  const beside = w > h && h < 560
  const share = beside ? 0.5 : w < 700 ? 0.95 : 0.84
  const distance = Math.max(
    SIDE.w / (VIEW * (Math.min(w * share, 1240) / h)),
    SIDE.h / (VIEW * 0.66),
  )
  const unit = h / (VIEW * distance)
  const width = PRINT.w * unit
  const details = beside ? "beside" : width < 880 ? "below" : "inside"
  return {
    width,
    height: PRINT.h * unit,
    distance,
    details,
    x: beside ? w * 0.27 : w / 2,
    // clear of the navigation bar when details need the space below
    y:
      details === "below"
        ? Math.max(h * 0.3, NAV + 12 + (SIDE.h * unit) / 2)
        : (h + NAV * 0.6) / 2,
  }
}

export function usePosterLayout(): PosterLayout {
  const [layout, setLayout] = useState(() => posterLayout())
  useEffect(() => {
    const update = () => setLayout(posterLayout())
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])
  return layout
}

export type Point = { x: number; y: number }

/** CSS transform that lays a w × h box over four corners, clockwise from top left. */
export function cornersToMatrix(
  [p0, p1, p2, p3]: Point[],
  w: number,
  h: number,
): string {
  const dx1 = p1.x - p2.x
  const dy1 = p1.y - p2.y
  const dx2 = p3.x - p2.x
  const dy2 = p3.y - p2.y
  const sx = p0.x - p1.x + p2.x - p3.x
  const sy = p0.y - p1.y + p2.y - p3.y
  const den = dx1 * dy2 - dy1 * dx2
  const g = (sx * dy2 - sy * dx2) / den
  const k = (dx1 * sy - dy1 * sx) / den
  const m = [
    (p1.x - p0.x + g * p1.x) / w, (p1.y - p0.y + g * p1.y) / w, 0, g / w,
    (p3.x - p0.x + k * p3.x) / h, (p3.y - p0.y + k * p3.y) / h, 0, k / h,
    0, 0, 1, 0,
    p0.x, p0.y, 0, 1,
  ]
  return `matrix3d(${m.map((v) => v.toFixed(9)).join()})`
}
