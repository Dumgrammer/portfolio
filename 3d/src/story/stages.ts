import { EXPERIENCE, PROJECTS, projectId } from "@/data"

/** Where the harbor lives; the pier is at the root. */
export const HARBOR = "/3d"

/** Places along the harbor, in sailing order. These are the navigation. */
export const STOPS = [
  { id: "harbor", label: "Harbor", path: HARBOR, title: "Karl Lacap — Portfolio" },
  { id: "build", label: "Build", path: `${HARBOR}/build`, title: "Build — Karl Lacap" },
  { id: "images", label: "Images", path: `${HARBOR}/images`, title: "Images — Karl Lacap" },
  { id: "certified", label: "Certified", path: `${HARBOR}/certified`, title: "Certified — Karl Lacap" },
  { id: "network", label: "Network", path: `${HARBOR}/network`, title: "Network — Karl Lacap" },
  { id: "cloud", label: "Cloud", path: `${HARBOR}/cloud`, title: "Cloud — Karl Lacap" },
] as const

export type StopId = (typeof STOPS)[number]["id"]

/**
 * The site is one long shot through a working harbor. Each stage is a scroll
 * section; positions on the camera path are measured in stages, so 3.5 is
 * halfway through the fourth one.
 */
export type Stage = {
  id: string
  name: string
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
    name: "Harbor",
    stop: "harbor",
    path: HARBOR,
    command: "docker pull portfolio:latest",
    status: "RUNNING",
    screens: 1.9,
    rest: 0,
  },
  {
    id: "about",
    name: "About me",
    stop: "build",
    path: `${HARBOR}/about`,
    command: "docker inspect karl",
    status: "INSPECTING",
    screens: 1.8,
    rest: 0.24,
  },
  {
    id: "build",
    name: "Tech stack",
    stop: "build",
    path: `${HARBOR}/build`,
    command: "docker build -t karl/stack .",
    status: "BUILDING",
    screens: 3.6,
    rest: 0.2,
  },
  {
    id: "images",
    name: "Projects",
    stop: "images",
    path: `${HARBOR}/images`,
    command: "docker images",
    status: "TAGGED",
    screens: 2,
    rest: 0.22,
  },
  ...PROJECTS.map((project) => ({
    id: `run-${projectId(project.name)}`,
    name: project.name,
    stop: "images" as const,
    path: `${HARBOR}/images/${projectId(project.name)}`,
    command: `docker run -d ${projectId(project.name)}`,
    status: "RUNNING",
    screens: 2.1,
    rest: 0.48,
  })),
  {
    id: "certified",
    name: "Certifications",
    stop: "certified",
    path: `${HARBOR}/certified`,
    command: "docker trust inspect karl",
    status: "VERIFIED",
    screens: 2.4,
    rest: 0.36,
  },
  {
    id: "honors",
    name: "Achievements",
    stop: "certified",
    path: `${HARBOR}/honors`,
    command: "docker history wins",
    status: "VERIFIED",
    screens: 4.6,
    rest: 0.15,
  },
  {
    id: "network",
    name: "Experience",
    stop: "network",
    path: `${HARBOR}/network`,
    command: "docker logs experience",
    status: "CONNECTED",
    // the same time on every job, however many there are
    screens: 1.1 + 0.77 * EXPERIENCE.length,
    rest: 0.16,
  },
  {
    id: "cloud",
    name: "Resume and contact",
    stop: "cloud",
    path: `${HARBOR}/cloud`,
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

/** When each job is shown, as parts of the network stage. */
export const JOBS = { start: 0.07, each: 0.72 / EXPERIENCE.length }

/** Where the line of photos stops, as parts of the honors stage. */
export const PHOTO_STOPS = [0.42, 0.63, 0.84]

export type Step = {
  name: string
  /** Position in stages. */
  at: number
  /** How long the trip there takes when moving forward. */
  seconds: number
}

/** Where the Next button stops: once per stage, more where there is more to see. */
export const STEPS: Step[] = STAGES.flatMap(({ name, rest }, i): Step[] => {
  if (i === BUILD) {
    // slow enough to watch the crane work; stops when the last layer is down
    return [{ name, at: i + 0.76, seconds: 6 }]
  }
  if (i === NETWORK) {
    return [
      ...EXPERIENCE.map((_, n) => ({
        name: `${name} ${n + 1}/${EXPERIENCE.length}`,
        at: i + JOBS.start + n * JOBS.each + 0.09,
        seconds: n ? 1 : 2,
      })),
      {
        name: "Shared tech",
        at: i + JOBS.start + EXPERIENCE.length * JOBS.each + 0.09,
        seconds: 1,
      },
    ]
  }
  if (i === HONORS) {
    return [
      { name, at: i + rest, seconds: 2 },
      ...PHOTO_STOPS.map((stop, n) => ({
        name: `Photos ${n + 1}/${PHOTO_STOPS.length}`,
        at: i + stop,
        // the line is towed past slowly enough to look at
        seconds: n ? 2.6 : 3,
      })),
    ]
  }
  return [{ name, at: i + rest, seconds: 2 }]
})

/** Names of sections from before the site was a single harbor. */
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
  const clean = pathname.replace(HARBOR, "").replace(/\/+$/, "")
  const path =
    clean === "/projects" && hash
      ? `/images/${hash.slice(1)}`
      : (MOVED[clean] ?? clean)
  return Math.max(0, STAGES.findIndex((stage) => stage.path === HARBOR + path))
}
