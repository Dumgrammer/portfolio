import { ACCENT_PAINT, CARGO } from "@/world/cargo"
import {
  clamp,
  css,
  makeCanvas,
  mix,
  type RGB,
} from "@/world/pixels"
import {
  CRATES,
  DECK,
  hullTone,
  insideHull,
  shine,
  SHIP_H,
  SHIP_W,
  SHIP_WATERLINE,
  skin,
  unitX,
  unitY,
} from "@/world/ship"

/** Half the ship's width across the deck. */
const BEAM = 26
/** Half the length of containers across the deck; upper rows are set back. */
const BOX = [19, 11, 11]
/** Extra length ahead of the containers, so the head shows from above. */
const HEAD = 26
const FRAMES = 20
const FRAME_W = 210
const FRAME_H = 260
/** Where the middle of the ship, at the water, sits in a frame. */
const ANCHOR = { x: 105, y: 165 }

/** Level with the ship and side-on, then high above its stern. */
const REST = { yaw: 0, pitch: 0 }
const AHEAD = { yaw: Math.PI / 2, pitch: 1.12 }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export type View = { yaw: number; pitch: number }

/** Point of view for a turn from side-on (0) to seen from above and astern (1). */
export const viewAt = (turn: number): View => ({
  yaw: lerp(REST.yaw, AHEAD.yaw, turn),
  pitch: lerp(REST.pitch, AHEAD.pitch, turn),
})

/**
 * Screen offset from the ship's middle for a point on the water: `along` runs
 * from stern to bow, `side` towards the viewer when the ship is side-on.
 */
export function onWater(view: View, along: number, side: number) {
  const away = along * Math.sin(view.yaw) - side * Math.cos(view.yaw)
  return {
    x: along * Math.cos(view.yaw) + side * Math.sin(view.yaw),
    y: -away * Math.sin(view.pitch),
  }
}

/** Half width of the hull at the water, from stern (-85) to bow (85); 0 beyond it. */
export const waterBeam = (along: number) =>
  widthAt(along + SHIP_W / 2, SHIP_WATERLINE - 1)

// ------------------------------------------------------------------ model

/** Lowest hull row in each column. */
const KEEL = Array.from({ length: SHIP_W }, (_, px) => {
  let y = SHIP_H
  while (y > DECK && !insideHull(px, y)) y--
  return y
})

function widthAt(px: number, py: number): number {
  const column = Math.round(clamp(px, 0, SHIP_W - 1))
  const x = unitX(column)
  const keel = KEEL[column]
  if (keel <= DECK || py > keel) return 0
  const stern = clamp((12 - x) / 9)
  const bow = clamp((x - 19.6) / 4.45)
  const plan = (1 - stern ** 1.5 * 0.85) * Math.sqrt(1 - bow ** 2.1) * BEAM
  const down = clamp((py - DECK) / (keel - DECK + 1))
  return Math.max(2, plan) * Math.sqrt(1 - down ** 2.6)
}

/** Where a point along the ship lands once the head has been drawn out. */
const drawnOut = (px: number, turn: number) =>
  px + HEAD * turn * clamp((px - 146) / 24)

/** One pixel of the ship's surface. Whale pixels keep a tone, to be dithered. */
type Dot = { x: number; y: number; z: number; tone: number; color: RGB | null }

function hullDots(): Dot[] {
  const dots: Dot[] = []
  for (let px = 24; px < SHIP_W; px++) {
    for (let py = DECK; py < SHIP_WATERLINE + 2; py++) {
      if (!insideHull(px, py)) continue
      const wide = widthAt(px, py)
      const around = [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]].map(
        ([x, y]) => (insideHull(x, y) ? widthAt(x, y) : 0),
      )
      const inner = Math.min(...around)
      const top = !insideHull(px, py - 1)
      for (let z = wide; z >= Math.min(inner, wide - 1) && z >= 0; z--) {
        // across the back: a pale rim, then a broad shine along the spine
        const back = z / Math.max(wide, 1)
        const tone = !top
          ? hullTone(px, py)
          : wide - z < 1.6
            ? 4
            : 2.1 + (1 - back) * 0.7
        dots.push({ x: px, y: py, z, tone, color: null }, { x: px, y: py, z: -z, tone, color: null })
      }
    }
  }
  // blowhole
  for (const z of [-3, -2, 2, 3]) {
    for (let x = 156; x < 158; x++) dots.push({ x, y: DECK - 2, z, tone: 0, color: null })
  }
  return dots
}

function boxDots(light: RGB): Dot[] {
  const shadow: RGB = [8, 18, 30]
  const sun: RGB = [255, 246, 226]
  const dots: Dot[] = []
  CARGO.forEach((cargo, i) => {
    const { x, y, w, h } = CRATES[i]
    const box = BOX[Math.round((CRATES[0].y - y) / 15)]
    const base = ACCENT_PAINT[cargo.paint]
    const add = (dx: number, dy: number, z: number, c: RGB) =>
      dots.push({ x: x + dx, y: y + dy, z, tone: 0, color: shine(c, light) })
    const wall = (at: number, dy: number, size: number) =>
      at === 0 || at === size || dy === 0 || dy === h - 1
        ? mix(base, shadow, 0.6)
        : dy === 1
          ? mix(base, sun, 0.45)
          : at % 3 === 0 && dy > 2 && dy < h - 3
            ? mix(base, shadow, 0.3)
            : base
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        for (const z of [box, -box]) add(dx, dy, z, wall(dx, dy, w - 1))
      }
      for (let z = -box; z <= box; z++) {
        for (const dx of [0, w - 1]) {
          add(dx, dy, z, mix(wall(z + box, dy, box * 2), shadow, 0.24))
        }
      }
    }
    for (let dx = 0; dx < w; dx++) {
      for (let z = -box; z <= box; z++) {
        const edge = dx === 0 || dx === w - 1 || Math.abs(z) === box
        const groove = (z + box) % 4 === 0
        add(dx, 0, z, edge ? mix(base, shadow, 0.35) : mix(base, sun, groove ? 0.12 : 0.32))
      }
    }
  })
  return dots
}

/** Root of the tail, and which way it points: up on the icon, astern under way. */
const ROOT = { x: 36, y: DECK - 6 }
const RAISED = Math.atan2(-0.9, -0.44)
const TRAILING = Math.atan2(-0.22, -1)

/**
 * Seen side-on the flukes are spread to the viewer, as on Docker's whale. As
 * the ship turns they swing back and lie flat across it, as on a real one.
 */
function tailDots(turn: number): Dot[] {
  const dots: Dot[] = []
  const twist = (turn * Math.PI) / 2
  const cos = Math.cos(twist)
  const sin = Math.sin(twist)
  const angle = lerp(RAISED, TRAILING, turn)
  const from = { x: Math.cos(RAISED), y: Math.sin(RAISED) }
  const to = { x: Math.cos(angle), y: Math.sin(angle) }
  for (let px = 0; px < 52; px += 0.5) {
    for (let py = 0; py < DECK + 14; py += 0.5) {
      if (!insideHull(px, py) || (px > 26 && unitY(py) > 11.8)) continue
      const dx = px - ROOT.x
      const dy = py - ROOT.y
      const out = dx * from.x + dy * from.y
      const across = (dy * from.x - dx * from.y) * (1 + 0.35 * sin)
      const flat = across * cos
      const rim = !insideHull(px + 1, py + 1) && turn > 0.3
      for (let n = -3; n <= 3; n += 1.5) {
        const lift = flat - n * sin
        dots.push({
          x: ROOT.x + out * to.x - lift * to.y,
          y: ROOT.y + out * to.y + lift * to.x,
          z: across * sin + n * cos,
          tone: lerp(hullTone(px, py), rim ? 3.6 : 2 + clamp(out / 40) * 0.8, turn),
          color: null,
        })
      }
    }
  }
  return dots
}

// ----------------------------------------------------------------- frames

/** The ship turning from side-on to bow-ahead, as a strip of sprites. */
export class ShipTurn {
  private frames: (HTMLCanvasElement | undefined)[] = new Array(FRAMES)
  private parts: { hull: Dot[]; boxes: Dot[] } | null = null

  constructor(private light: RGB) {}

  /** Draws one more sprite ahead of time. Called while the ship is in port. */
  prepare() {
    const missing = this.frames.findIndex((frame) => !frame)
    if (missing >= 0) this.frame(missing)
  }

  /** Draws the ship with its middle, at the water, at x and y. */
  draw(ctx: CanvasRenderingContext2D, turn: number, x: number, y: number) {
    const frame = this.frame(Math.round(clamp(turn) * (FRAMES - 1)))
    ctx.drawImage(frame, Math.round(x - ANCHOR.x), Math.round(y - ANCHOR.y))
  }

  private frame(i: number): HTMLCanvasElement {
    const ready = this.frames[i]
    if (ready) return ready
    const { light } = this
    const { hull, boxes } = (this.parts ??= { hull: hullDots(), boxes: boxDots(light) })
    const turn = i / (FRAMES - 1)
    const stretched = (dot: Dot) => ({ ...dot, x: drawnOut(dot.x, turn) })
    const frame = project(
      [...hull.map(stretched), ...boxes, ...tailDots(turn)],
      viewAt(turn),
      skin(light),
    )
    this.frames[i] = frame
    return frame
  }
}

function project(dots: Dot[], view: View, blue: ReturnType<typeof skin>): HTMLCanvasElement {
  const near = new Float32Array(FRAME_W * FRAME_H).fill(-Infinity)
  const seen: (Dot | undefined)[] = new Array(FRAME_W * FRAME_H)
  const [cy, sy] = [Math.cos(view.yaw), Math.sin(view.yaw)]
  const [cp, sp] = [Math.cos(view.pitch), Math.sin(view.pitch)]
  for (const dot of dots) {
    const along = dot.x - SHIP_W / 2
    const height = SHIP_WATERLINE - dot.y
    if (height < 0) continue
    const away = along * sy - dot.z * cy
    const x = Math.floor(ANCHOR.x + along * cy + dot.z * sy)
    const y = Math.floor(ANCHOR.y - height * cp - away * sp)
    const depth = height * sp - away * cp
    // two pixels each way, so turned surfaces have no holes
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) {
        const at = (y + j) * FRAME_W + x + i
        if (at < 0 || at >= near.length || depth <= near[at] + (i || j ? 0.6 : 0)) continue
        near[at] = depth
        seen[at] = dot
      }
    }
  }
  const [canvas, ctx] = makeCanvas(FRAME_W, FRAME_H)
  for (let y = 0; y < FRAME_H; y++) {
    for (let x = 0; x < FRAME_W; x++) {
      const dot = seen[y * FRAME_W + x]
      if (!dot) continue
      ctx.fillStyle = css(dot.color ?? blue(dot.tone, x, y))
      ctx.fillRect(x, y, 1, 1)
    }
  }
  return canvas
}
