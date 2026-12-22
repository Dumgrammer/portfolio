import {
  ACHIEVEMENT_PHOTOS,
  CERTS,
  EXPERIENCE,
  projectId,
  PROJECTS,
  STACK,
  WINS,
  type Accent,
} from "@/data"
import { rgb, type RGB } from "~/world/pixels"

type Paint = Accent | "steel"

/** Weathered container paint, matching the site's accents. */
export const ACCENT_PAINT: Record<Paint, RGB> = {
  blue: rgb("#4f73a8"),
  red: rgb("#a34c3d"),
  green: rgb("#4d7d62"),
  yellow: rgb("#c4923f"),
  steel: rgb("#a9c3d2"),
}

export type Cargo = {
  /** Image name painted on the container. */
  tag: string
  to: string
  paint: Paint
  /** What is inside, as image metadata. */
  meta: [key: string, value: string][]
}

/** Every container leads somewhere: projects first, then pages. */
export const CARGO: Cargo[] = [
  ...PROJECTS.map((project): Cargo => ({
    tag: `${projectId(project.name)}:latest`,
    to: `/projects#${projectId(project.name)}`,
    paint: project.accent,
    meta: [
      ["base", project.stack[0]],
      ["layers", String(project.stack.length)],
    ],
  })),
  {
    tag: "karl/experience:latest",
    to: "/experience",
    paint: "steel",
    meta: [["roles", String(EXPERIENCE.length)]],
  },
  {
    tag: "karl/stack:latest",
    to: "/stack",
    paint: "steel",
    meta: [["crates", String(STACK.length)]],
  },
  {
    tag: "karl/certifications:latest",
    to: "/certifications",
    paint: "steel",
    meta: [["seals", String(CERTS.length)]],
  },
  {
    tag: "karl/achievements:latest",
    to: "/achievements",
    paint: "steel",
    meta: [
      ["awards", String(WINS.length)],
      ["photos", String(ACHIEVEMENT_PHOTOS.length)],
    ],
  },
]
