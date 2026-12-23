/** The sections, and what their sheet says on top. Where each one is: `world/layout.ts`. */
export const SPOTS = [
  { id: "about", name: "About me", hint: "docker inspect karl" },
  { id: "projects", name: "Projects", hint: "docker ps" },
  { id: "experience", name: "Experience", hint: "docker logs karl" },
  { id: "stack", name: "Tech stack", hint: "docker images" },
  { id: "certifications", name: "Certifications", hint: "docker trust inspect karl" },
  { id: "achievements", name: "Achievements", hint: "docker stats" },
  { id: "log", name: "Captain's log", hint: "docker events" },
  { id: "contact", name: "Coffee chat", hint: "docker exec -it karl" },
] as const

export type SpotId = (typeof SPOTS)[number]["id"]

export const spotOf = (id: string | undefined) => SPOTS.find((s) => s.id === id)
