import { EXPERIENCE, PROJECTS, projectId } from "@/data"
import { PORTS } from "@/ports"
import { smooth } from "@/world/pixels"

/**
 * The whole site is one voyage. Scrolling sails it, and positions along it are
 * measured in screens of scrolling. Between two ports lies a leg of open water
 * where the next port's heading floats by; each port then shows its content one
 * piece at a time.
 */

export type Beat = {
  id: string
  /** Shown on the Next button. */
  name: string
  port: number
  /** Address that opens the site here. */
  path: string
  /** Where Next and links stop. */
  at: number
  /** When its content arrives and starts to leave. */
  from: number
  to: number
  /** Whether the whale sails with its bow ahead here, seen from above. */
  ahead: boolean
}

export type Stage = {
  port: number
  start: number
  /** Where the leg ends and the port begins. */
  arrival: number
  end: number
  /** The port's name and introduction, passed on the way in. */
  heading: Beat | null
  beats: Beat[]
}

/** Scrolling it takes content to float in or out. */
export const FADE = 0.3
const LEG = 2

type Plan = {
  id: string
  name: string
  length: number
  /** Address after the port's own, for pieces that have one. */
  hash?: string
  /** Where in the beat to stop, 0 to 1. */
  rest?: number
}

const PLANS: Record<string, { ahead?: string[]; beats: Plan[] }> = {
  "/": { beats: [{ id: "hero", name: "Home", length: 0.8 }] },
  "/about": {
    ahead: ["stats", "terminal"],
    beats: [
      { id: "stats", name: "At a glance", length: 1.7, rest: 0.6 },
      { id: "terminal", name: "Terminal", length: 1.3 },
    ],
  },
  "/experience": {
    beats: EXPERIENCE.map((job, i) => ({ id: `job-${i}`, name: job.org, length: 1.3 })),
  },
  "/projects": {
    beats: [
      { id: "images", name: "All projects", length: 1.3 },
      ...PROJECTS.map(({ name }) => ({
        id: projectId(name),
        name,
        length: 1.6,
        hash: `#${projectId(name)}`,
      })),
      { id: "networks", name: "Shared technology", length: 1.5 },
    ],
  },
  "/stack": { beats: [{ id: "build", name: "The stack", length: 5, rest: 0.8 }] },
  "/certifications": {
    beats: [{ id: "badges", name: "Certificates", length: 2.4, rest: 0.6 }],
  },
  "/achievements": {
    ahead: ["wins"],
    beats: [
      { id: "wins", name: "Awards", length: 1.7, rest: 0.6 },
      { id: "photos-1", name: "Photos", length: 1.1 },
      { id: "photos-2", name: "More photos", length: 1.1 },
      { id: "photos-3", name: "Last photos", length: 1.1 },
    ],
  },
  "/contact": { beats: [{ id: "contact", name: "Send a message", length: 1.2 }] },
}

function plot(): Stage[] {
  let cursor = 0
  return PORTS.map((port, index) => {
    const { ahead = [], beats } = PLANS[port.path]
    const start = cursor
    const arrival = index ? start + LEG : start
    cursor = arrival
    const stage: Stage = {
      port: index,
      start,
      arrival,
      end: 0,
      heading: index
        ? {
            id: `${port.path.slice(1)}-heading`,
            name: port.label,
            port: index,
            path: port.path,
            at: start + 1,
            from: start + 0.45,
            to: start + 1.3,
            ahead: true,
          }
        : null,
      beats: beats.map(({ id, name, length, hash = "", rest = 0.5 }) => {
        const from = cursor
        cursor += length
        return {
          id,
          name,
          port: index,
          path: port.path + hash,
          at: from + length * rest,
          from: from - 0.05,
          to: cursor - FADE - 0.05,
          ahead: ahead.includes(id),
        }
      }),
    }
    if (!index) {
      // the voyage starts at the headline, not halfway through it
      stage.beats[0].at = 0
      stage.beats[0].from = -1
      stage.beats[0].to = 0.25
    }
    stage.end = cursor
    return stage
  })
}

export const STAGES = plot()

/** Where Next stops, in order. */
export const BEATS = STAGES.flatMap((stage) => stage.beats)

const lastBeat = BEATS[BEATS.length - 1]
lastBeat.to = Infinity
/** Length of the voyage, in screens. */
export const LENGTH = lastBeat.at

export const beat = (id: string): Beat => {
  const found = [...BEATS, ...STAGES.flatMap((s) => s.heading ?? [])].find((b) => b.id === id)
  if (!found) throw new Error(`No beat called ${id}`)
  return found
}

export const stageAt = (at: number): Stage =>
  STAGES.findLast((stage) => at >= stage.start + (stage.port ? 0.3 : 0)) ?? STAGES[0]

/** What is on screen at a position: a heading or a piece of content. */
export function beatAt(at: number): Beat {
  const { heading, beats } = stageAt(at)
  const shown = [...(heading ? [heading] : []), ...beats]
  return shown.findLast((b) => at >= b.from + FADE / 2) ?? shown[0]
}

/** Position for an address. Ports open at their heading, projects at the poster. */
export function positionFor(pathname: string, hash: string): number {
  const path = pathname.replace(/\/+$/, "") || "/"
  const piece = hash && BEATS.find((b) => b.path === path + hash)
  if (piece) return piece.at
  const stage = STAGES.find((s) => PORTS[s.port].path === path) ?? STAGES[0]
  return stage.heading?.at ?? 0
}

/** The build crane sets down one layer of the stack after another. */
const build = beat("build")
export const LAYER = { start: build.from + 0.75, each: 0.5 }

/** Gap between content that arrives one after another. */
export const STAGGER = 0.14

/** Container that has left the ship to show its poster, and how far it is out. */
export function liftedAt(at: number, content: number): { project: number; out: number } {
  const project = PROJECTS.findIndex(({ name }) => {
    const { from, to } = beat(projectId(name))
    return at > from - 0.1 && at < to + 0.45
  })
  if (project < 0) return { project, out: 0 }
  const { from, to } = beat(projectId(PROJECTS[project].name))
  return {
    project,
    out: smooth(from, from + 0.45, at) * (1 - smooth(to, to + 0.4, at)) * content,
  }
}
