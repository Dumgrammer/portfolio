import type { SpotId } from "../spots"

/**
 * Where everything is. x runs along the pier from the room to the ship's bow,
 * z towards whoever is watching, y up; the pier's planks are at 0.
 */
export const ROOM = { x0: -5, x1: 5, z0: -3.6, z1: 3.2, h: 3.5 }
export const DOOR = { z0: -1.5, z1: 0, h: 2.45 }
export const PIER = { x0: -5, x1: 30.2, z0: -4.2, z1: 4.8 }
/** The ship's deck: how high, and the line down its middle. */
export const DECK = 2
export const SHIP_Z = -9.6
/** The front row of containers: where it starts and how long each one is. */
export const CARGO = { x: 11.6, length: 3.1, depth: 2.4, height: 2.35, z: -9 }
export const GANGWAY = { x0: 12.45, x1: 13.65, z0: -6.1, z1: -1.7 }

/** The glass of the computer on the desk: its middle, its size, and how it is turned. `art/room.py` has the same. */
export const SCREEN = { x: -0.22, y: 1.262, z: -2.97, w: 0.72, h: 0.405, lean: -0.07, yaw: 0.1 }

type Rect = [x0: number, x1: number, z0: number, z1: number]

/** Floor that can be walked on. */
const FLOORS: Rect[] = [
  [ROOM.x0 + 0.35, ROOM.x1 - 0.35, ROOM.z0 + 0.35, ROOM.z1 - 0.3],
  [ROOM.x1 - 0.5, ROOM.x1 + 0.7, DOOR.z0 + 0.25, DOOR.z1 - 0.25],
  [ROOM.x1 + 0.45, PIER.x1 - 0.35, PIER.z0 + 0.5, PIER.z1 - 0.4],
  [GANGWAY.x0 + 0.2, GANGWAY.x1 - 0.2, GANGWAY.z0, GANGWAY.z1 + 0.1],
  [11.9, 25.4, -7.35, -5.9],
]

/** What stands in the way, already as wide as the walker's shoulders need. */
const BLOCKS: Rect[] = [
  [-4.2, -2.25, -3.6, -2.75], // bookshelf
  [-1.1, 3.35, -3.6, -2.15], // desk
  [-5, -4.05, -2.7, -0.3], // coffee counter
  [-4.15, -2.95, 0.05, 1.25], // coffee table
  [6.3, 8.35, -4.2, -2.1], // crates
  [27.2, 28.8, -4.2, -2.9], // rope
  [9.75, 10.65, 2.85, 3.75], // lantern
]

export type SeatId = "chair" | "stool"
/** What can be sat on: where it stands at first, which way it faces, how high it is, and how far from it Karl takes hold; an arm is only 0.45 long. */
export const SEATS: Record<SeatId, { home: [number, number]; facing: number; high: number; trail: number }> = {
  chair: { home: [-0.45, -1.65], facing: Math.PI - 0.7, high: 0.57, trail: 0.62 },
  stool: { home: [-3.35, 1.65], facing: 0, high: 0.55, trail: 0.53 },
}
/** Where each stands now, or null while Karl has hold of it. */
export const seatSpots: Record<SeatId, [number, number] | null> = { chair: [...SEATS.chair.home], stool: [...SEATS.stool.home] }
/** How close to the middle of a seat one can walk. */
const SEAT_WIDTH = 0.34
const taken = (x: number, z: number) => Object.values(seatSpots).some((s) => s && Math.hypot(s[0] - x, s[1] - z) < SEAT_WIDTH)

/** The cup on the coffee table, which Karl drinks from. */
export const CUP: [number, number, number] = [-3.37, 0.79, 0.73]

const inside = ([x0, x1, z0, z1]: Rect, x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1

export function heightAt(x: number, z: number): number {
  if (x >= GANGWAY.x0 && x <= GANGWAY.x1 && z <= GANGWAY.z1 && z >= GANGWAY.z0) {
    return DECK * Math.min(1, (GANGWAY.z1 - z) / (GANGWAY.z1 + 5.5))
  }
  return z < -5 ? DECK : 0
}

export const isFree = (x: number, z: number) =>
  FLOORS.some((r) => inside(r, x, z)) && !BLOCKS.some((r) => inside(r, x, z)) && !taken(x, z)

/** Whether a small step is possible: onto floor, and not up the side of the gangway. */
export const canStep = (x: number, z: number, toX: number, toZ: number) =>
  isFree(toX, toZ) && Math.abs(heightAt(toX, toZ) - heightAt(x, z)) < 0.2

/** A small step that would go into a seat goes round it instead; null if no seat is in the way. */
export function round(x: number, z: number, sx: number, sz: number): [number, number] | null {
  const seat = Object.values(seatSpots).find((s) => s && Math.hypot(s[0] - x - sx, s[1] - z - sz) < SEAT_WIDTH)
  if (!seat) return null
  const long = Math.hypot(sx, sz)
  const far = Math.hypot(x - seat[0], z - seat[1]) || 1
  const [ox, oz] = [(x - seat[0]) / far, (z - seat[1]) / far]
  // the way it was going anyway, or to the front if that is straight at it
  const lead = -oz * sx + ox * sz
  const side = Math.abs(lead) > long * 0.05 ? Math.sign(lead) : Math.sign(ox) || 1
  for (const way of [side, -side]) {
    const to: [number, number] = [x - oz * way * long + ox * 0.006, z + ox * way * long + oz * 0.006]
    if (canStep(x, z, ...to)) return to
  }
  return null
}

export type Zone = "room" | "pier" | "deck"
export const zoneOf = (x: number, z: number): Zone => (x < ROOM.x1 ? "room" : heightAt(x, z) > 1 ? "deck" : "pier")

export type PlaceId = SpotId | "computer" | "lamp" | "lantern" | "out" | "in" | "aboard" | "ashore"
export type Place = {
  id: PlaceId
  name: string
  /** Where its marker floats. */
  mark: [number, number, number]
  /** The middle of where it can be reached from, and what to face from there. */
  stand: [number, number]
  look: [number, number]
  /** Where it is offered from. */
  zone: Zone
}

const box = (i: number) => CARGO.x + CARGO.length * (i + 0.5)
const cargo = (id: SpotId, name: string, i: number): Place => ({
  id,
  name,
  mark: [box(i), DECK + 2.0, -7.7],
  stand: [box(i), -6.7],
  look: [box(i), -9],
  zone: "deck",
})

export const PLACES: Place[] = [
  { id: "about", name: "About me", mark: [-1.7, 2.85, -3.4], stand: [-1.7, -2.6], look: [-1.7, -4], zone: "room" },
  { id: "projects", name: "Projects", mark: [-3.1, 1.75, -3.1], stand: [-3.1, -2.5], look: [-3.2, -4], zone: "room" },
  { id: "log", name: "Captain's log", mark: [1.05, 1.2, -2.7], stand: [1.05, -1.6], look: [1.05, -3], zone: "room" },
  { id: "contact", name: "Coffee chat", mark: [-3.55, 1.5, 0.65], stand: [-2.7, 0.75], look: [-3.55, 0.65], zone: "room" },
  { id: "computer", name: "3D portfolio", mark: [-0.22, 1.66, -3], stand: [-0.1, -1.6], look: [-0.15, -3], zone: "room" },
  { id: "lamp", name: "Lamp", mark: [1.92, 1.85, -3], stand: [2.0, -1.95], look: [1.95, -3], zone: "room" },
  { id: "out", name: "Go outside", mark: [4.9, 2.15, -0.75], stand: [7.6, 0.2], look: [12, -3], zone: "room" },
  { id: "in", name: "Go inside", mark: [5.3, 2.9, -0.75], stand: [3.5, -0.4], look: [0, 1.5], zone: "pier" },
  { id: "aboard", name: "Go aboard", mark: [13.05, 1.9, -3.2], stand: [14.4, -6.6], look: [15, -9], zone: "pier" },
  { id: "lantern", name: "Lantern", mark: [10.2, 1.5, 3.3], stand: [9.35, 3.2], look: [10.2, 3.4], zone: "pier" },
  { id: "ashore", name: "Go ashore", mark: [13.05, 1.75, -4.4], stand: [13.05, 0], look: [13, 5], zone: "deck" },
  cargo("experience", "Experience", 0),
  cargo("stack", "Tech stack", 1),
  cargo("certifications", "Certifications", 2),
  cargo("achievements", "Achievements", 3),
]
/** From how far off something can be reached: anywhere within this counts, not one spot. */
export const REACH = 1.6
/** These are gone through, so Karl has to walk there. */
export const WAYS = new Set<PlaceId>(["out", "in", "aboard", "ashore"])

/**
 * Where Karl sits down to something: where the seat ends up, and where it is while Karl gets on it. `facing` is
 * the way Karl faces while getting on; without it that is the open side, away from where the seat came from.
 * `via` is a point to drag it past, clear of the table.
 */
export type Sit = { seat: SeatId; at: [number, number]; out: [number, number]; facing?: number; via?: [number, number] }
export const SITS: Partial<Record<PlaceId, Sit>> = {
  computer: { seat: "chair", at: [-0.14, -2.15], out: [-0.14, -1.55] },
  log: { seat: "chair", at: [1.06, -2.15], out: [1.06, -1.55] },
  contact: { seat: "stool", at: [-2.95, 0.65], out: [-2.41, 0.65], facing: -Math.PI / 2, via: [-2.4, 1.25] },
}

/**
 * What Karl puts a hand on: the point, how far out from it the hand is, and how far off Karl stands, on
 * whichever side is closest. What is low is reached from one knee.
 */
export type Touch = { at: [number, number, number]; out: number; from: number; kneel: number; lean: number }
export const TOUCHES: Partial<Record<PlaceId, Touch>> = {
  lamp: { at: [1.92, 1.29, -2.92], out: 0.24, from: 0.86, kneel: 0, lean: 0.56 },
  lantern: { at: [10.2, 0.8, 3.3], out: 0.15, from: 0.64, kneel: 1, lean: 0.6 },
}
/** The closest spot to put a hand on it from, square to one of its sides or nearly. */
export function besides({ at: [x, , z], from }: Touch, spot: [number, number]): [number, number] {
  let best = spot
  let least = Infinity
  for (let side = 0; side < 4; side++) {
    for (const off of [-0.3, -0.15, 0, 0.15, 0.3]) {
      const a = (side * Math.PI) / 2 + off
      const p: [number, number] = [x + Math.sin(a) * from, z + Math.cos(a) * from]
      const d = Math.hypot(p[0] - spot[0], p[1] - spot[1])
      if (d < least && isFree(...p)) [best, least] = [p, d]
    }
  }
  return best
}

export const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!

const CELL = 0.25
const X0 = -5
const Z0 = -8
const COLS = 142
const ROWS = 52
const at = (c: number, r: number): [number, number] => [X0 + c * CELL, Z0 + r * CELL]

function nearestCell(x: number, z: number): number | null {
  let best: number | null = null
  let least = Infinity
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const [cx, cz] = at(c, r)
      const d = (cx - x) ** 2 + (cz - z) ** 2
      if (d < least && isFree(cx, cz)) {
        least = d
        best = r * COLS + c
      }
    }
  }
  return best
}

/** Whether a straight walk is possible. */
function clear(a: [number, number], b: [number, number]) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)
  let [x, z] = a
  for (let i = 1; i <= n; i++) {
    const nx = a[0] + ((b[0] - a[0]) * i) / n
    const nz = a[1] + ((b[1] - a[1]) * i) / n
    if (!canStep(x, z, nx, nz)) return false
    x = nx
    z = nz
  }
  return true
}

/** The way from one place to another, as corners to walk to; empty if there is none. */
export function findPath(from: [number, number], to: [number, number]): [number, number][] {
  const goal: [number, number] | null = isFree(...to) ? to : null
  if (goal && clear(from, goal)) return [goal]
  const start = nearestCell(...from)
  const end = nearestCell(...to)
  if (start === null || end === null) return []
  const cost = new Float32Array(COLS * ROWS).fill(Infinity)
  const back = new Int32Array(COLS * ROWS).fill(-1)
  const [ex, ez] = [end % COLS, Math.floor(end / COLS)]
  const guess = (i: number) => Math.hypot((i % COLS) - ex, Math.floor(i / COLS) - ez)
  const open = new Set([start])
  cost[start] = 0
  while (open.size) {
    let here = -1
    let least = Infinity
    for (const i of open) {
      const f = cost[i] + guess(i)
      if (f < least) [least, here] = [f, i]
    }
    if (here === end) break
    open.delete(here)
    const [c, r] = [here % COLS, Math.floor(here / COLS)]
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const [nc, nr] = [c + dc, r + dr]
        if ((!dc && !dr) || nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue
        if (!clear(at(c, r), at(nc, nr))) continue
        const next = nr * COLS + nc
        const total = cost[here] + Math.hypot(dc, dr)
        if (total < cost[next]) {
          cost[next] = total
          back[next] = here
          open.add(next)
        }
      }
    }
  }
  if (back[end] < 0 && end !== start) return []
  const cells: [number, number][] = []
  for (let i = end; i !== -1; i = back[i]) cells.unshift(at(i % COLS, Math.floor(i / COLS)))
  if (goal) cells.push(goal)
  // cut the corners that can be cut
  const path: [number, number][] = []
  let here = from
  let i = 0
  while (i < cells.length) {
    let j = cells.length - 1
    while (j > i && !clear(here, cells[j])) j--
    here = cells[j]
    path.push(here)
    i = j + 1
  }
  return path
}
