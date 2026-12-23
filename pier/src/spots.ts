import type { BoxPaint } from "./world/paint"

type Spot = { name: string; hint?: string; paint?: BoxPaint }

/**
 * The sections. Each opens as the thing Karl walked up to: see `BODIES` in `organisms/spot-panel.tsx`.
 * The four on the ship are containers, in the paint of theirs there (`front` in `world/ship.ts`), and
 * say `hint` on top. Where each one is: `world/layout.ts`.
 */
export const SPOTS = [
  { id: "about", name: "About me" },
  { id: "projects", name: "Projects", hint: "docker ps" },
  { id: "experience", name: "Experience", hint: "docker logs karl", paint: "yellow" },
  { id: "stack", name: "Tech stack", hint: "docker images", paint: "red" },
  { id: "certifications", name: "Certifications", hint: "docker trust inspect", paint: "green" },
  { id: "achievements", name: "Achievements", hint: "docker stats", paint: "blue" },
  { id: "log", name: "Captain's log" },
  { id: "contact", name: "Coffee chat" },
] as const satisfies readonly (Spot & { id: string })[]

export type SpotId = (typeof SPOTS)[number]["id"]

export const spotOf = (id: string | undefined): (Spot & { id: SpotId }) | undefined => SPOTS.find((s) => s.id === id)
