/** Things in the room that open a section, with what the label says on them. */
export const SPOTS = [
  { id: "about", name: "About me", hint: "The badge on the monitor" },
  { id: "projects", name: "Projects", hint: "The monitor" },
  { id: "experience", name: "Experience", hint: "The homelab rack" },
  { id: "stack", name: "Tech stack", hint: "The container shelf" },
  { id: "certifications", name: "Certifications", hint: "The corkboard" },
  { id: "achievements", name: "Achievements", hint: "The photos on the lights" },
  { id: "log", name: "Captain's log", hint: "The wall calendar" },
  { id: "contact", name: "Coffee chat", hint: "The mug" },
] as const

export type SpotId = (typeof SPOTS)[number]["id"]

export const spotName = (id: string) => SPOTS.find((s) => s.id === id)?.name
