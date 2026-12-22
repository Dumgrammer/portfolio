import { PROJECTS, projectId } from "@/data"

/**
 * The home page is one long shot through a running Docker host. Each stage is
 * a scroll section; `at` positions on the camera path are measured in stages,
 * so 3.5 is halfway through the fourth one.
 */
export type Stage = {
  id: string
  label: string
  /** Shown in the corner terminal while this stage is on screen. */
  command: string
  /** Section height in screens. */
  screens: number
}

export const STAGES: Stage[] = [
  {
    id: "pull",
    label: "Intro",
    command: "docker pull portfolio:latest",
    screens: 1.9,
  },
  {
    id: "build",
    label: "Build",
    command: "docker build -t karl/about-me .",
    screens: 3.4,
  },
  {
    id: "images",
    label: "Images",
    command: "docker images",
    screens: 2,
  },
  ...PROJECTS.map((project) => ({
    id: `run-${projectId(project.name)}`,
    label: project.name,
    command: `docker exec -it ${projectId(project.name)} sh`,
    screens: 2.1,
  })),
  {
    id: "network",
    label: "Network",
    command: "docker network inspect experience",
    screens: 2.4,
  },
  {
    id: "expose",
    label: "Contact",
    command: "docker run -p 3000:3000 contact-me",
    screens: 1.2,
  },
]

export const IMAGES_STAGE = 2
export const FIRST_PROJECT = 3
export const NETWORK_STAGE = FIRST_PROJECT + PROJECTS.length
export const EXPOSE_STAGE = NETWORK_STAGE + 1

/** Part of each stage, 0..1, where its panel is fully open. */
export function restPoint(stage: number): number {
  if (stage === 0 || stage === EXPOSE_STAGE) return 0
  if (stage >= FIRST_PROJECT && stage < NETWORK_STAGE) return 0.34
  return 0.22
}

/** Distance from the top of the page, ignoring any page transition. */
export function pageTop(el: HTMLElement): number {
  let top = 0
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
    top += e.offsetTop
  }
  return top
}

/** Scrolls straight to a stage; the camera glides there on its own. */
export function goToStage(stage: number) {
  const el = document.getElementById(STAGES[stage].id)
  if (!el) return
  window.dispatchEvent(new CustomEvent("story:jump"))
  window.scrollTo({
    top: pageTop(el) + el.offsetHeight * restPoint(stage),
    behavior: "instant",
  })
}
