import { prefersReducedMotion } from "@/motion"
import { announceJump } from "@/story/signals"
import { STAGES, STEPS } from "@/story/stages"

/** Moving through the page: jumps for links, and guided travel for Next. */

const sections = () => document.querySelectorAll<HTMLElement>("[data-stage]")

/** Distance from the top of the page. */
function pageTop(el: HTMLElement): number {
  let top = 0
  for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
    top += e.offsetTop
  }
  return top
}

/** Scroll position measured in stages. */
export function position(): number {
  let at = 0
  for (const el of sections()) {
    const u = (window.scrollY - pageTop(el)) / el.offsetHeight
    if (u >= 0) at = Number(el.dataset.stage) + Math.min(1, u)
  }
  return at
}

function scrollTo(at: number) {
  const stage = Math.min(STAGES.length - 1, Math.floor(at))
  const el = document.getElementById(STAGES[stage].id)
  if (!el) return
  window.scrollTo({
    top: pageTop(el) + el.offsetHeight * (at - stage),
    behavior: "instant",
  })
}

let journey: { step: number; frame: number } | null = null

/** Hands the page back to the visitor. */
export function stopTravel() {
  if (journey) cancelAnimationFrame(journey.frame)
  journey = null
}

/** Jumps to a stage; the camera glides there on its own. */
export function goToStage(stage: number, rest = STAGES[stage].rest) {
  stopTravel()
  announceJump(stage + rest)
  scrollTo(stage + rest)
}

/** The step being shown, or the one already on its way. */
export function currentStep(): number {
  if (journey) return journey.step
  const at = position() + 0.03
  return Math.max(0, STEPS.filter((step) => step.at <= at).length - 1)
}

/**
 * Plays the page forward or back to a step. It scrolls rather than jumps, so
 * the crane and the containers do their part on the way.
 */
export function travelTo(step: number) {
  if (!STEPS[step]) return
  stopTravel()
  const { at: to, seconds } = STEPS[step]
  const from = position()
  if (prefersReducedMotion()) {
    scrollTo(to)
    return
  }
  const forward = to > from
  const length = (forward ? seconds : 1.8) * 1000
  const start = performance.now()
  const trip = { step, frame: 0 }
  const move = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / length))
    scrollTo(from + (to - from) * t * t * (3 - 2 * t))
    if (t < 1) trip.frame = requestAnimationFrame(move)
    else journey = null
  }
  trip.frame = requestAnimationFrame(move)
  journey = trip
}
