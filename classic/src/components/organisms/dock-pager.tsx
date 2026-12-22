import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { PORTS } from "~/ports"
import { placeAt, scrollToTop, type Place } from "~/stops"
import { useVoyage } from "~/voyage"

const TYPING = "input, textarea, select, dialog"
/** Longest a smooth scroll is trusted to still be on its way. */
const TRAVEL_MS = 1200

/** Back and Next: through a page first, then on to the next port. */
export default function DockPager() {
  const { phase, destination, shown } = useVoyage()
  const navigate = useNavigate()
  const docked = phase === "docked"
  const [place, setPlace] = useState<Place>({ here: null, next: null, back: null })
  // Where the last press is scrolling to, so quick presses add up.
  const heading = useRef<{ top: number; at: number } | null>(null)

  function position() {
    const to = heading.current
    return to && performance.now() - to.at < TRAVEL_MS ? to.top : window.scrollY
  }

  function travel(top: number) {
    heading.current = { top, at: performance.now() }
    scrollToTop(top)
    setPlace(placeAt(top))
  }

  function move(by: number) {
    if (!docked) return
    const { next, back } = placeAt(position())
    if (by > 0 && next) travel(next.top)
    else if (by < 0 && back !== null) travel(back)
    else if (by > 0) navigate(PORTS[(destination + 1) % PORTS.length].path)
    else if (destination > 0) navigate(PORTS[destination - 1].path)
  }

  const live = useRef(move)
  live.current = move

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setPlace(placeAt(position())))
    }
    const release = () => {
      heading.current = null
      update()
    }
    const onKey = (e: KeyboardEvent) => {
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (by && plain && !(e.target as Element).closest?.(TYPING)) live.current(by)
    }
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    window.addEventListener("keydown", onKey)
    window.addEventListener("scrollend", release)
    window.addEventListener("wheel", release, { passive: true })
    window.addEventListener("touchmove", release, { passive: true })
    // pages grow as their images and fonts arrive
    const grown = new ResizeObserver(update)
    grown.observe(document.body.querySelector("main")!)
    release()
    return () => {
      cancelAnimationFrame(frame)
      grown.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("scrollend", release)
      window.removeEventListener("wheel", release)
      window.removeEventListener("touchmove", release)
    }
  }, [shown])

  const last = destination === PORTS.length - 1
  const nextPort = PORTS[(destination + 1) % PORTS.length]
  const restart = !place.next && last
  const name = place.next ? (place.next.name ?? "Keep reading") : nextPort.label

  return (
    <div
      role="group"
      aria-label="Move through the site"
      className="fixed bottom-4 right-4 z-40 flex gap-3"
    >
      <button
        type="button"
        aria-label="Back"
        disabled={!docked || (destination === 0 && place.back === null)}
        onClick={() => move(-1)}
        className="px-key bg-surface text-ink"
      >
        ←<span className="hidden lg:inline">Back</span>
      </button>
      <button
        type="button"
        disabled={!docked}
        onClick={() => move(1)}
        className="px-key bg-[#1d63a3] text-white"
      >
        <span>
          {restart ? "Restart" : "Next"}
          {restart ? null : <span className="hidden lg:inline">: {name}</span>}
        </span>
        <span aria-hidden="true">{restart ? "↺" : place.next ? "↓" : "→"}</span>
      </button>
      <span role="status" className="sr-only">
        {docked ? (place.here ?? PORTS[destination].label) : ""}
      </span>
    </div>
  )
}
