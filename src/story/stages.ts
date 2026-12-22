import { PROJECTS, projectId } from "@/data"
import { announceJump } from "@/story/signals"

/** Places along the harbor, in sailing order. These are the navigation. */
export const STOPS = [
  { id: "harbor", label: "Harbor", path: "/", title: "Karl Lacap — Portfolio" },
  { id: "build", label: "Build", path: "/build", title: "Build — Karl Lacap" },
  { id: "images", label: "Images", path: "/images", title: "Images — Karl Lacap" },
  { id: "certified", label: "Certified", path: "/certified", title: "Certified — Karl Lacap" },
  { id: "network", label: "Network", path: "/network", title: "Network — Karl Lacap" },
  { id: "cloud", label: "Cloud", path: "/cloud", title: "Cloud — Karl Lacap" },
] as const

export type StopId = (typeof STOPS)[number]["id"]

/**
 * The site is one long shot through a working harbor. Each stage is a scroll
 * section; positions on the camera path are measured in stages, so 3.5 is
 * halfway through the fourth one.
 */
export type Stage = {
  id: string
  stop: StopId
  /** Address that opens the harbor here. */
  path: string
  /** Shown in the corner console while this stage is on screen. */
  command: string
  status: string
  /** Section height in screens. */
  screens: number
  /** Part of the stage, 0..1, where links to it land. */
  rest: number
}

export const STAGES: Stage[] = [
  {
    id: "harbor",
    stop: "harbor",
    path: "/",
    command: "docker pull portfolio:latest",
    status: "RUNNING",
    screens: 1.9,
    rest: 0,
  },
  {
    id: "about",
    stop: "build",
    path: "/about",
    command: "docker inspect karl",
    status: "INSPECTING",
    screens: 1.8,
    rest: 0.24,
  },
  {
    id: "build",
    stop: "build",
    path: "/build",
    command: "docker build -t karl/stack .",
    status: "BUILDING",
    screens: 3.6,
    rest: 0.2,
  },
  {
    id: "images",
    stop: "images",
    path: "/images",
    command: "docker images",
    status: "TAGGED",
    screens: 2,
    rest: 0.22,
  },
  ...PROJECTS.map((project) => ({
    id: `run-${projectId(project.name)}`,
    stop: "images" as const,
    path: `/images/${projectId(project.name)}`,
    command: `docker run -d ${projectId(project.name)}`,
    status: "RUNNING",
    screens: 2.1,
    rest: 0.48,
  })),
  {
    id: "certified",
    stop: "certified",
    path: "/certified",
    command: "docker trust inspect karl",
    status: "VERIFIED",
    screens: 2.4,
    rest: 0.36,
  },
  {
    id: "honors",
    stop: "certified",
    path: "/honors",
    command: "docker history wins",
    status: "VERIFIED",
    screens: 1.9,
    rest: 0.26,
  },
  {
    id: "network",
    stop: "network",
    path: "/network",
    command: "docker logs experience",
    status: "CONNECTED",
    screens: 3.4,
    rest: 0.16,
  },
  {
    id: "cloud",
    stop: "cloud",
    path: "/cloud",
    command: "docker run -p 3000:3000 contact",
    status: "EXPOSED :3000",
    screens: 1.2,
    rest: 0,
  },
]

const indexOf = (id: string) => STAGES.findIndex((stage) => stage.id === id)

export const ABOUT = indexOf("about")
export const BUILD = indexOf("build")
export const IMAGES = indexOf("images")
export const FIRST_PROJECT = IMAGES + 1
export const CERTIFIED = indexOf("certified")
export const HONORS = indexOf("honors")
export const NETWORK = indexOf("network")
export const CLOUD = indexOf("cloud")

/** When each layer of the stack is lowered, as parts of the build stage. */
export const LIFT = { start: 0.12, each: 0.1 }

/** Addresses from before the site was a single harbor. */
const MOVED: Record<string, string> = {
  "/stack": "/build",
  "/projects": "/images",
  "/certifications": "/certified",
  "/achievements": "/honors",
  "/experience": "/network",
  "/contact": "/cloud",
}

/** Stage for an address; unknown ones open at the harbor entrance. */
export function stageAt(pathname: string, hash = ""): number {
  const clean = pathname.replace(/\/+$/, "") || "/"
  const path =
    clean === "/projects" && hash
      ? `/images/${hash.slice(1)}`
      : (MOVED[clean] ?? clean)
  return Math.max(0, STAGES.findIndex((stage) => stage.path === path))
}

/** Distance from the top of the page. */
export function pageTop(el: HTMLElement): number {
  let top = 0
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
    top += e.offsetTop
  }
  return top
}

/** Scrolls straight to a stage; the camera glides there on its own. */
export function goToStage(stage: number, rest = STAGES[stage].rest) {
  const el = document.getElementById(STAGES[stage].id)
  if (!el) return
  announceJump(stage + rest)
  window.scrollTo({
    top: pageTop(el) + el.offsetHeight * rest,
    behavior: "instant",
  })
}
