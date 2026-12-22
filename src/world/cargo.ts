import { projectId, PROJECTS, type Accent } from "@/data"
import { rgb, type RGB } from "@/world/pixels"

/** Container and crate paint, shared by the 3D harbor and its labels. */
export const PAINT: Record<Accent | "steel", RGB> = {
  blue: rgb("#3b86d8"),
  red: rgb("#d2543f"),
  green: rgb("#3f9c66"),
  yellow: rgb("#e6ab3c"),
  steel: rgb("#b4cad6"),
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
    to: `/images/${projectId(project.name)}`,
    note: project.stack[0],
    paint: project.accent,
  })),
  { tag: "karl/tech-stack:latest", to: "/build", note: "Build", paint: "steel" },
  { tag: "karl/certifications:latest", to: "/certified", note: "Certified", paint: "steel" },
  { tag: "karl/experience:latest", to: "/network", note: "Network", paint: "steel" },
  { tag: "karl/resume:latest", to: "/cloud", note: "Cloud", paint: "steel" },
]
