import { STAGES } from "@/story/route"
import { curveAt, type Points } from "@/world/pixels"

/** Everything about the view that follows from how far the visitor has scrolled. */
export type Pose = {
  /** Distance sailed, in ship pixels: the whale is 170 long. */
  sailed: number
  /** 0 side-on, 1 bow ahead and seen from above. */
  turn: number
  /** 1 lifts the view on tall screens, to make room for content below. */
  rise: number
  /** Where the ship sits across a wide screen, 0 to 1. */
  across: number
  /** Speed the ship keeps up by itself while nobody scrolls, per second. */
  cruise: number
}

/** Ship pixels sailed on a leg, and per screen of scrolling in a port. */
const LEG = 950
const IN_PORT = 130
/** How far the pier is when the ship starts pulling in to it. */
export const APPROACH = 340

type Track = Record<keyof Pose, Points>

/** Distance sailed on arrival at each port. */
export const BERTHS: { from: number; to: number }[] = []

function chart(): Track {
  const track: Track = { sailed: [], turn: [], rise: [], across: [], cruise: [] }
  let sailed = 0
  for (const { start, arrival, end, beats, port } of STAGES) {
    if (port) {
      const { turn } = track
      const already = turn[turn.length - 1][1]
      const { ahead } = beats[0]
      turn.push([start + 0.05, already], [start + 0.6, 1], [start + 1.35, 1])
      turn.push([arrival - 0.05, ahead ? 1 : 0])
      track.sailed.push(
        [start, sailed],
        [start + 0.5, sailed + LEG * 0.24],
        [start + 1.4, sailed + LEG * 0.78],
      )
      track.cruise.push([start, 10], [start + 0.6, 26], [start + 1.35, 26])
      track.cruise.push([arrival, ahead ? 26 : 10])
      sailed += LEG
    }
    const from = sailed
    track.sailed.push([arrival, sailed])
    track.across.push([arrival - 0.3, 0.7])
    for (const { id, from: b0, to, ahead } of beats) {
      const [first, last] = [Math.max(b0, arrival), Math.min(to + 0.3, end)]
      const length = last - first
      if (id === "build") {
        // pulls in to the pier, waits while the crane works, and casts off
        track.sailed.push([first + 0.6, sailed + APPROACH], [last - 0.7, sailed + APPROACH])
        track.cruise.push([first + 0.3, 0], [last - 0.6, 0], [last, 10])
        sailed += APPROACH * 2
      } else {
        sailed += IN_PORT * length
      }
      track.sailed.push([last, sailed])
      if (ahead) {
        track.turn.push([last - 0.1, 1])
      } else if (track.turn[track.turn.length - 1]?.[1] === 1) {
        track.turn.push([first + 0.4, 0])
      }
    }
    // posters need the room, so the ship moves over
    if (beats.length > 5) {
      track.across.push([beats[0].to, 0.72], [beats[1].at, 0.8])
      track.across.push([beats[beats.length - 2].at, 0.8], [beats[beats.length - 1].at, 0.72])
    }
    if (!track.turn.length) track.turn.push([0, 0])
    if (!track.cruise.length) track.cruise.push([0, 10])
    BERTHS.push({ from, to: sailed })
  }
  track.rise = [[0.1, 0], [0.9, 1]]
  for (const points of Object.values(track)) points.sort((a, b) => a[0] - b[0])
  return track
}

const TRACK = chart()

export function poseAt(at: number): Pose {
  return {
    sailed: curveAt(TRACK.sailed, at),
    turn: curveAt(TRACK.turn, at),
    rise: curveAt(TRACK.rise, at),
    across: curveAt(TRACK.across, at),
    cruise: curveAt(TRACK.cruise, at),
  }
}

export function blend(a: Pose, b: Pose, t: number): Pose {
  const mix = (key: keyof Pose) => a[key] + (b[key] - a[key]) * t
  return {
    sailed: mix("sailed"),
    turn: mix("turn"),
    rise: mix("rise"),
    across: mix("across"),
    cruise: mix("cruise"),
  }
}
