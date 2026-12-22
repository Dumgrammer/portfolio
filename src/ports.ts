import { PROJECTS, type Accent } from "@/data"

/** Colors the site tints things with, per accent. */
export const ACCENT: Record<
  Accent,
  { dot: string; soft: string; text: string }
> = {
  blue: { dot: "bg-g-blue", soft: "bg-g-blue-soft", text: "text-t-blue" },
  red: { dot: "bg-g-red", soft: "bg-g-red-soft", text: "text-t-red" },
  green: { dot: "bg-g-green", soft: "bg-g-green-soft", text: "text-t-green" },
  yellow: {
    dot: "bg-g-yellow",
    soft: "bg-g-yellow-soft",
    text: "text-t-yellow",
  },
}

export type Landmark =
  | "sea"
  | "lighthouse"
  | "city"
  | "terminal"
  | "turbines"
  | "mountain"
  | "bridge"
  | "mast"

/** What lines the coast on the way in, close to the ship. */
export type Shore = "open" | "village" | "city" | "harbor" | "forest"

export type Port = {
  path: string
  label: string
  title: string
  intro: string
  /** Terminal command that prints the same content. */
  command: string
  accent: Accent
  /** Shown in the corner while the ship is here. */
  status: string
  /** Scenery drawn on the horizon while the ship is here. */
  landmark: Landmark
  shore: Shore
}

/** Every page is a port of call, in sailing order. */
export const PORTS: Port[] = [
  {
    path: "/",
    label: "Home",
    title: "Home",
    intro: "",
    command: "docker run karl/portfolio",
    accent: "blue",
    status: "RUNNING",
    landmark: "sea",
    shore: "open",
  },
  {
    path: "/about",
    label: "About",
    title: "About me",
    intro:
      "I build modern web apps and ship them with CI/CD, containers, and AWS. These days I'm focused on reliable cloud infrastructure — turning rough ideas into systems people can actually depend on.",
    command: "docker inspect karl",
    accent: "blue",
    status: "INSPECTING",
    landmark: "lighthouse",
    shore: "village",
  },
  {
    path: "/experience",
    label: "Experience",
    title: "Experience",
    intro: "From QA to software engineering, cloud mentorship, and public service IT.",
    command: "docker logs experience",
    accent: "yellow",
    status: "CONNECTED",
    landmark: "city",
    shore: "city",
  },
  {
    path: "/projects",
    label: "Projects",
    title: "Projects",
    intro:
      "Builds across cloud SaaS, accounting platforms, attendance systems, and PWAs — with live demos and source where available.",
    command: "docker ps",
    accent: "red",
    status: `RUNNING ${PROJECTS.length}/${PROJECTS.length}`,
    landmark: "terminal",
    shore: "harbor",
  },
  {
    path: "/stack",
    label: "Stack",
    title: "Tech stack",
    intro: "The languages, frameworks, and cloud services I build and ship with.",
    command: "docker images",
    accent: "green",
    status: "BUILDING",
    landmark: "turbines",
    shore: "harbor",
  },
  {
    path: "/certifications",
    label: "Certifications",
    title: "Certifications",
    intro:
      "AWS, Cisco Networking Academy, and DICT Python credentials — each one sealed. Pick a badge to open the real certificate.",
    command: "docker inspect certs",
    accent: "yellow",
    status: "VERIFIED",
    landmark: "mountain",
    shore: "forest",
  },
  {
    path: "/achievements",
    label: "Achievements",
    title: "Achievements",
    intro:
      "Competition placements, academic honors, leadership, and moments from the road — pick any photo to open it full size.",
    command: "docker history wins",
    accent: "red",
    status: "VERIFIED",
    landmark: "bridge",
    shore: "village",
  },
  {
    path: "/contact",
    label: "Contact",
    title: "Contact",
    intro:
      "Open to roles in software engineering, QA automation, and cloud. Reach out anytime.",
    command: "docker pull cv",
    accent: "green",
    status: "EXPOSED :3000",
    landmark: "mast",
    shore: "forest",
  },
]

/** Index of the port for a path; unknown paths land at home. */
export function portIndex(pathname: string): number {
  const clean = pathname.replace(/\/+$/, "") || "/"
  return Math.max(0, PORTS.findIndex((port) => port.path === clean))
}
