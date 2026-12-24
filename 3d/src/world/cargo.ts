import { projectId, PROJECTS, type Accent } from "@/data"
import { HARBOR } from "~/story/stages"
import { rgb, type RGB } from "~/world/pixels"

/** Weathered container and crate paint, shared by the 3D harbor and its labels. */
export const PAINT: Record<Accent | "steel", RGB> = {
  blue: rgb("#4a72ad"),
  red: rgb("#a34c3d"),
  green: rgb("#4d8264"),
  yellow: rgb("#c4923f"),
  steel: rgb("#a3bccd"),
}

export type Cargo = {
  tag: string
  /** Where it takes you. */
  to: string
  note: string
  paint: keyof typeof PAINT
}

/** What the whale carries: one container per project, then the other stops. */
export const CARGO: Cargo[] = [
  ...PROJECTS.map((project) => ({
    tag: `${projectId(project.name)}:latest`,
    to: `${HARBOR}/images/${projectId(project.name)}`,
    note: project.stack[0],
    paint: project.accent,
  })),
  { tag: "karl/tech-stack:latest", to: `${HARBOR}/build`, note: "Build", paint: "steel" },
  { tag: "karl/certifications:latest", to: `${HARBOR}/certified`, note: "Certified", paint: "steel" },
  { tag: "karl/experience:latest", to: `${HARBOR}/network`, note: "Network", paint: "steel" },
  { tag: "karl/resume:latest", to: `${HARBOR}/cloud`, note: "Cloud", paint: "steel" },
]
