import type { BoxPaint } from "./world/paint"

type Spot = { name: string; hint?: string; paint?: BoxPaint; path?: string }

/**
 * The sections. Each opens as the thing Karl walked up to: see `BODIES` in `organisms/spot-panel.tsx`.
 * The four on the ship are containers, in the paint of theirs there (`front` in `world/ship.ts`), and
 * say `hint` on top. Where each one is: `world/layout.ts`. The address is the id, unless `path` says otherwise:
 * the whole captain's log is at /log.
 */
export const SPOTS = [
  { id: "about", name: "About me" },
  { id: "projects", name: "Projects", hint: "docker ps" },
  { id: "experience", name: "Experience", hint: "docker logs karl", paint: "yellow" },
  { id: "stack", name: "Tech stack", hint: "docker images", paint: "red" },
  { id: "certifications", name: "Certifications", hint: "docker trust inspect", paint: "green" },
  { id: "achievements", name: "Achievements", hint: "docker stats", paint: "blue" },
  { id: "log", name: "Captain's log", path: "notebook" },
  { id: "contact", name: "Coffee chat" },
] as const satisfies readonly (Spot & { id: string })[]

export type SpotId = (typeof SPOTS)[number]["id"]

const LIST: readonly (Spot & { id: SpotId })[] = SPOTS

export const spotOf = (id: string | undefined) => LIST.find((s) => s.id === id)
/** The section an address opens, and the address of a section. */
export const spotAt = (path: string | undefined) => LIST.find((s) => (s.path ?? s.id) === path)
export const addressOf = (id: SpotId) => `/${spotOf(id)?.path ?? id}`
