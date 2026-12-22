import { prefersReducedMotion } from "@/motion"

/**
 * Anything with a `data-stop="Name"` attribute is a stop: a place on the page
 * that Back and Next go to. The top of every page is one as well.
 */

/** Room kept free for the Back and Next buttons at the bottom of the screen. */
const PAGER_ROOM = 84
/** Closer than this counts as being there. */
const NEAR = 8

type Stop = { name: string; top: number; bottom: number }

/** Page position without transforms, which animate while scrolling. */
function pageTop(el: HTMLElement): number {
  let y = 0
  for (let at: Element | null = el; at instanceof HTMLElement; at = at.offsetParent) {
    y += at.offsetTop
  }
  return y
}

const furthest = () =>
  document.documentElement.scrollHeight - window.innerHeight

/** Where to scroll so an element sits just below the navigation. */
export function scrollTopFor(el: HTMLElement): number {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  return Math.max(0, Math.min(pageTop(el) - margin, furthest()))
}

function stops(): Stop[] {
  return [...document.querySelectorAll<HTMLElement>("main [data-stop]")].map(
    (el) => ({
      name: el.dataset.stop!,
      top: scrollTopFor(el),
      bottom: pageTop(el) + el.offsetHeight,
    }),
  )
}

export type Place = {
  /** Stop on screen; null at the top of the page. */
  here: string | null
  /** Where Next scrolls to; null when the page has nothing more to show. */
  next: { name: string | null; top: number } | null
  /** Where Back scrolls to; null at the top of the page. */
  back: number | null
}

/** What is on screen at a scroll position, and what is either side of it. */
export function placeAt(y: number): Place {
  const all = stops()
  const passed = all.filter((stop) => stop.top <= y + NEAR)
  const here = passed[passed.length - 1]
  const ahead = all.find((stop) => stop.top > y + NEAR)
  const back = [0, ...all.map((stop) => stop.top)].filter((top) => top < y - NEAR)

  let next: Place["next"] = ahead ? { name: ahead.name, top: ahead.top } : null
  // a stop taller than the screen is read to its end before moving on
  const unread = here ? here.bottom - (y + window.innerHeight - PAGER_ROOM) : 0
  if (unread > NEAR) {
    const top = Math.min(y + unread, y + window.innerHeight * 0.8, furthest())
    if (top > y + NEAR && (!next || top < next.top)) next = { name: null, top }
  }
  return { here: here?.name ?? null, next, back: back.pop() ?? null }
}

export function scrollToTop(top: number) {
  window.scrollTo({
    top,
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  })
}
