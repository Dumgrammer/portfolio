/**
 * The sections, what their container says on top, and its paint. The four on the ship have the paint of
 * their container there (`front` in `world/ship.ts`). Where each one is: `world/layout.ts`.
 */
export const SPOTS = [
  { id: "about", name: "About me", hint: "docker inspect karl", paint: "teal" },
  { id: "projects", name: "Projects", hint: "docker ps", paint: "blue" },
  { id: "experience", name: "Experience", hint: "docker logs karl", paint: "yellow" },
  { id: "stack", name: "Tech stack", hint: "docker images", paint: "red" },
  { id: "certifications", name: "Certifications", hint: "docker trust inspect", paint: "green" },
  { id: "achievements", name: "Achievements", hint: "docker stats", paint: "blue" },
  { id: "log", name: "Captain's log", hint: "docker events", paint: "cream" },
  { id: "contact", name: "Coffee chat", hint: "docker exec -it karl", paint: "red" },
] as const

export type SpotId = (typeof SPOTS)[number]["id"]

export const spotOf = (id: string | undefined) => SPOTS.find((s) => s.id === id)
