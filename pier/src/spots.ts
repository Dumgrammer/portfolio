import outlines from "./outlines.json"

/** The containers on the whale, bottom row first, and what their sheet says on top. */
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

export const spotName = (id: string) => SPOTS.find((s) => s.id === id)?.name

/** The picture is laid out on a canvas this big. */
export const WIDTH = 1600
export const HEIGHT = 1000

/** Where things are in the picture, from `pier/art/scene.py`, which measures them in percent. */
export const pointsOf = (thing: keyof typeof outlines): [number, number][] =>
  outlines[thing].map(([x, y]) => [(x * WIDTH) / 100, (y * HEIGHT) / 100])
