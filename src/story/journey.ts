import { useSyncExternalStore } from "react"
import { prefersReducedMotion } from "@/motion"
import { blend, poseAt, type Pose } from "@/story/course"
import { BEATS, LENGTH, STAGES, stageAt, type Beat } from "@/story/route"
import { clamp, curveAt, smooth, type Points } from "@/world/pixels"

/**
 * Moves the visitor along the route. Scrolling is one way; Next and Back play
 * the scrolling for them; links to somewhere further off cross over directly,
 * through a bank of fog when that means another port.
 */

const IN_PORT_MS = 2800
/** Slow enough to read the heading that floats by on the way. */
const LEG_MS = 10_000
const LAST_LEG_MS = 5200
const BUILD_MS = 11_000
const REWIND_MS = 1700
const HURRY_MS = 1500
const FOG_MS = 5600
const HOP_MS = 2200
/** Scrolling further than this at once, such as with the End key, crosses over. */
const TOO_FAR = 3
/** Distance sailed on either side of the fog. */
const FOG_RUN = 420

// ------------------------------------------------------------------- state

export type Journey = {
  /** What is on screen. */
  here: Beat
  /** On the way somewhere without the visitor scrolling. */
  sailing: boolean
  /** Layers of the stack set down so far. */
  layers: number
}

let journey: Journey = { here: BEATS[0], sailing: false, layers: 0 }
const listeners = new Set<() => void>()

export function report(change: Partial<Journey>) {
  const keys = Object.keys(change) as (keyof Journey)[]
  if (keys.every((key) => journey[key] === change[key])) return
  journey = { ...journey, ...change }
  for (const listener of listeners) listener()
}

export function useJourney(): Journey {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => journey,
  )
}

// ------------------------------------------------------------------ scroll

const screenHeight = () =>
  (document.documentElement.scrollHeight - window.innerHeight) / LENGTH

/** How far the page is scrolled, in screens. */
export const position = () => clamp(window.scrollY / screenHeight(), 0, LENGTH)

function scrollTo(at: number) {
  window.scrollTo({ top: at * screenHeight(), behavior: "instant" })
}

// ------------------------------------------------------------------ travel

type Trip = { to: number; path: Points; start: number; ms: number }
type Crossing = { from: number; start: number; ms: number; fog: boolean }

let trip: Trip | null = null
let crossing: Crossing | null = null
/** Position on screen, which trails the scroll position a little. */
let shown = 0

/** Hands control back to the visitor. */
export function stopTrip() {
  trip = null
}

/** Ends whatever is under way at its destination. */
export function skip() {
  if (!trip && !crossing) return
  if (trip) scrollTo(trip.to)
  trip = null
  crossing = null
  shown = position()
}

/** Crosses over to a position without passing what lies between. */
export function crossTo(to: number, scroll = true) {
  const from = shown
  trip = null
  if (scroll) scrollTo(to)
  if (prefersReducedMotion() || Math.abs(to - from) < 0.05) return
  const fog = stageAt(from) !== stageAt(to)
  crossing = { from, start: performance.now(), ms: fog ? FOG_MS : HOP_MS, fog }
}

/** Starts at a position, with nothing to see on the way. */
export function startAt(to: number) {
  scrollTo(to)
  shown = to
}

function sailTo(to: Beat, hurry: boolean) {
  const from = position()
  if (prefersReducedMotion()) return scrollTo(to.at)
  const { heading, port } = STAGES[to.port]
  let ms = hurry ? HURRY_MS : to.id === "build" ? BUILD_MS : IN_PORT_MS
  let path: Points = [[0, from], [1, to.at]]
  if (heading && from < heading.from) {
    ms = hurry ? LAST_LEG_MS : LEG_MS + (to.id === "build" ? BUILD_MS * 0.7 : 0)
    const share = LEG_MS / Math.max(LEG_MS, ms)
    // lingers while the heading is on screen
    path = [
      [0, from],
      [0.32 * share, heading.at - 0.24],
      [0.68 * share, heading.at + 0.24],
      [1, to.at],
    ]
  } else if (heading && from < STAGES[port].arrival) {
    ms = hurry ? HURRY_MS : to.id === "build" ? BUILD_MS + LAST_LEG_MS : LAST_LEG_MS
  }
  trip = { to: to.at, path, start: performance.now(), ms }
}

/** Where Next and Back count from: the destination while on the way to one. */
const reference = () => trip?.to ?? position()

export const nextBeat = (at = reference()) => BEATS.find((b) => b.at > at + 0.04)

export function goNext() {
  const to = nextBeat()
  if (!to) return crossTo(0)
  crossing = null
  sailTo(to, trip !== null)
}

export function goBack() {
  const at = reference()
  const to = BEATS.findLast((b) => b.at < at - 0.04)
  if (!to) return
  const same = stageAt(position()) === STAGES[to.port] && !crossing
  // the whale never swims backwards from one port to another
  if (!same || prefersReducedMotion() || at - to.at > 2) return crossTo(to.at)
  trip = {
    to: to.at,
    path: [[0, position()], [1, to.at]],
    start: performance.now(),
    ms: REWIND_MS,
  }
}

// ------------------------------------------------------------------- frame

export type Moment = {
  /** Position whose content is on screen. */
  at: number
  pose: Pose
  /** How present content is: 0 while crossing over, 1 otherwise. */
  content: number
  fog: number
}

const settled = (at: number): Moment => ({ at, pose: poseAt(at), content: 1, fog: 0 })

/** With reduced motion there are only stops, and cuts between them. */
export function restingMoment(): Moment {
  const at = position()
  const stops = [...STAGES.flatMap((s) => s.heading ?? []), ...BEATS]
  const near = stops.reduce((a, b) => (Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a))
  shown = near.at
  return settled(near.at)
}

/** Advances by one frame and says what to show. */
export function advance(now: number, dt: number): Moment {
  if (trip) {
    const t = clamp((now - trip.start) / trip.ms)
    scrollTo(curveAt(trip.path, t))
    if (t === 1) trip = null
  }
  const goal = position()
  if (!crossing && Math.abs(goal - shown) > TOO_FAR) crossTo(goal, false)
  report({ sailing: trip !== null || crossing !== null })

  if (!crossing) {
    shown += (goal - shown) * (1 - Math.exp(-dt * 11))
    if (Math.abs(goal - shown) < 0.0004) shown = goal
    return settled(shown)
  }

  const t = clamp((now - crossing.start) / crossing.ms)
  const { from, fog } = crossing
  shown = goal
  if (t === 1) crossing = null
  const [a, b] = [poseAt(from), poseAt(goal)]
  const leaving = t < 0.5
  const at = leaving ? from : goal
  if (!fog) {
    const content = 1 - smooth(0, 0.4, t) + smooth(0.55, 1, t)
    return { at, pose: blend(a, b, smooth(0.1, 0.9, t)), content, fog: 0 }
  }
  const pose = leaving ? a : b
  const run = leaving ? t * t * 4 : -((1 - t) ** 2) * 4
  return {
    at,
    pose: {
      ...pose,
      sailed: pose.sailed + run * FOG_RUN,
      // bow ahead through the fog, whichever way the ship lay before
      turn: leaving
        ? a.turn + (1 - a.turn) * smooth(0, 0.3, t)
        : b.turn + (1 - b.turn) * (1 - smooth(0.68, 0.98, t)),
    },
    content: 1 - smooth(0, 0.14, t) + smooth(0.74, 1, t),
    fog: smooth(0.22, 0.46, t) * (1 - smooth(0.54, 0.8, t)),
  }
}
