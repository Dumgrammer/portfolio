import { PORTS, projectId, PROJECTS, type Accent } from "@/data"
import { rgb, type RGB } from "@/world/pixels"

type Paint = Accent | "steel"

/** Weathered container paint, matching the site's accents. */
export const ACCENT_PAINT: Record<Paint, RGB> = {
  blue: rgb("#4f73a8"),
  red: rgb("#a34c3d"),
  green: rgb("#4d7d62"),
  yellow: rgb("#c4923f"),
  steel: rgb("#a9c3d2"),
}

export type Cargo = { label: string; tag: string; to: string; paint: Paint }

/** Pages carried above the projects. */
const PAGES = ["/experience", "/stack", "/certifications", "/achievements"]

/** Every container leads somewhere: projects first, then pages. */
export const CARGO: Cargo[] = [
  ...PROJECTS.map((project) => ({
    label: project.name,
    tag: `${projectId(project.name)}:latest`,
    to: `/projects#${projectId(project.name)}`,
    paint: project.accent,
  })),
  ...PORTS.filter((port) => PAGES.includes(port.path)).map((port) => ({
    label: port.label,
    tag: `karl/${port.label.toLowerCase()}:latest`,
    to: port.path,
    paint: "steel" as const,
  })),
].slice(0, 9)
