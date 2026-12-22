import { useEffect, useState } from "react"
import { useNavLayout } from "@/nav-layout"

/** Printed area on a container's long side, in scene units. */
export const PRINT = { w: 5.12, h: 1.84 }
const SIDE = { w: 6, h: 2.25 }

/** Vertical field of view of the story camera, in degrees. */
export const FOV = 35
const VIEW = 2 * Math.tan((FOV * Math.PI) / 360)

/** Room taken by the side navigation on wide screens. */
const SIDE_NAV = 240

export type PosterLayout = {
  /** Poster size in CSS pixels when the camera is at rest in front of it. */
  width: number
  height: number
  /** Camera distance from the container's side at rest, in scene units. */
  distance: number
  /** Too small for body text: details move below the container. */
  compact: boolean
  /** Screen width covered by navigation on the left. */
  inset: number
  /** Resting centre on screen. */
  x: number
  y: number
}

export function posterLayout(sideNav: boolean): PosterLayout {
  const w = window.innerWidth
  const h = window.innerHeight
  const inset = sideNav && w >= 1024 ? SIDE_NAV : 0
  const free = w - inset
  const distance = Math.max(
    SIDE.w / (VIEW * (Math.min(free * (free < 700 ? 0.95 : 0.84), 1240) / h)),
    SIDE.h / (VIEW * 0.7),
  )
  const unit = h / (VIEW * distance)
  const width = PRINT.w * unit
  const compact = width < 880
  return {
    width,
    height: PRINT.h * unit,
    distance,
    compact,
    inset,
    x: inset + free / 2,
    // clear of the navigation bar when details need the space below
    y: compact ? Math.max(h * 0.3, 92 + (SIDE.h * unit) / 2) : h * 0.5,
  }
}

export function usePosterLayout(): PosterLayout {
  const side = useNavLayout().layout === "side"
  const [layout, setLayout] = useState(() => posterLayout(side))
  useEffect(() => {
    const update = () => setLayout(posterLayout(side))
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [side])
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
