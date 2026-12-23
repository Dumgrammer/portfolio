import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useNavigationType } from "react-router-dom"
import CrateLabel from "@/components/molecules/crate-label"
import { placeOrb } from "@/components/molecules/sky-orb"
import { CERT_PICTURES, CERTS } from "@/data"
import { prefersReducedMotion } from "@/motion"
import { PORTS } from "@/ports"
import { Floats } from "@/story/floats"
import {
  advance,
  crossTo,
  position,
  report,
  restingMoment,
  skip,
  startAt,
  stopTrip,
  useJourney,
  type Moment,
} from "@/story/journey"
import { beatAt, positionFor, stageAt } from "@/story/route"
import { onSignal, openAlbum } from "@/story/signals"
import { useTheme } from "@/theme"
import { CARGO } from "@/world/cargo"
import { OceanEngine, type Hit } from "@/world/engine"
import { TOOLS, Yard } from "@/world/yard"

/** Anything here handles its own pointer events. */
const CONTROLS =
  "a, button, input, textarea, label, nav, aside, dialog, .px-box, [data-poster]"
/** The address is updated once the page has been still this long. */
const SETTLE_MS = 300

type Tag = Extract<Hit, { index: number }>

/** Name and details of something in the scene, for the label over it. */
function describe({ kind, index }: Tag): { tag: string; meta: [string, string][] } {
  if (kind === "crate") return CARGO[index]
  if (kind === "tool") return { tag: TOOLS[index].name, meta: [["layer", TOOLS[index].group]] }
  return { tag: CERTS[index].name, meta: [["issuer", CERTS[index].issuer]] }
}

/**
 * The living ocean behind everything, and the clock that drives the site: every
 * frame it moves the voyage along and places the content that floats on it.
 */
export default function OceanWorld() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<OceanEngine | null>(null)
  const { resolved } = useTheme()
  const night = useRef(resolved === "dark")
  const navigate = useNavigate()
  const location = useLocation()
  const arrival = useNavigationType()
  const [tag, setTag] = useState<Tag | null>(null)
  const { here, sailing } = useJourney()
  const live = useRef({ navigate, location })
  live.current = { navigate, location }

  useEffect(() => {
    history.scrollRestoration = "manual"
    const { pathname, hash } = live.current.location
    startAt(positionFor(pathname, hash))

    const still = prefersReducedMotion()
    const floats = new Floats(document.querySelector("main")!)
    const onFrame = (moment: Moment) => {
      floats.place(moment, still, (index) => world.crateBox(index))
      report({ here: beatAt(moment.at), layers: Yard.landed(moment.at) })
      placeOrb(world.orb())
    }
    const world = new OceanEngine(
      canvas.current!,
      night.current,
      still,
      still ? restingMoment : advance,
      onFrame,
    )
    engine.current = world
    world.start()

    const locate = (e: PointerEvent | MouseEvent) =>
      (e.target as Element).closest?.(CONTROLS) ? null : world.hit(e.clientX, e.clientY)
    let hovering = false
    const label = (hit: Hit | null) => {
      const next = hit && "index" in hit ? hit : null
      // leaves alone what a list in the page is pointing at
      if (next || hovering) world.hover(next?.kind ?? null, next?.index)
      hovering = Boolean(next)
      setTag((now) => (now?.kind === next?.kind && now?.index === next?.index ? now : next))
    }

    let lastRipple = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      world.point(e.clientX, e.clientY)
      const hit = locate(e)
      label(hit)
      document.documentElement.style.cursor = hit && hit.kind !== "water" ? "pointer" : ""
      if (hit?.kind === "water" && e.timeStamp - lastRipple > 110) {
        lastRipple = e.timeStamp
        world.ripple(e.clientX, e.clientY)
      }
    }
    const onClick = (e: MouseEvent) => {
      const hit = locate(e)
      if (hit?.kind === "crate") live.current.navigate(CARGO[hit.index].to)
      else if (hit?.kind === "badge") openAlbum({ pictures: CERT_PICTURES, index: hit.index })
      else if (hit?.kind === "tool") label(hit)
      else if (hit?.kind === "whale") world.spout()
      else if (!(e.target as Element).closest?.(CONTROLS)) {
        skip()
        world.ripple(e.clientX, e.clientY)
      }
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip()
    const onResize = () => {
      world.resize()
      world.refresh()
    }

    // Written once the voyage has settled, so passing stops leaves no trail.
    let settle: ReturnType<typeof setTimeout>
    const onScroll = () => {
      label(null)
      world.refresh()
      clearTimeout(settle)
      settle = setTimeout(() => {
        const { pathname, hash } = live.current.location
        const { path } = beatAt(position())
        if (path !== pathname.replace(/(.)\/$/, "$1") + hash) {
          live.current.navigate(path, { replace: true, state: { scrolled: true } })
        }
      }, SETTLE_MS)
    }
    // Tabbing to something out of sight brings it into view.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>("main [data-at]")
      if (!el) return
      const at = Number(el.dataset.at)
      const hidden = el.closest("[data-off]") || Math.abs(at - position()) > 0.7
      if (hidden) crossTo(at)
    }

    const signals = [
      onSignal("story:crate", (index) => world.hover("crate", index)),
      onSignal("story:badge", (index) => world.hover("badge", index)),
      onSignal("story:tech", (tech) => world.setTech(tech)),
    ]
    window.addEventListener("pointermove", onMove)
    window.addEventListener("click", onClick)
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", onResize)
    window.addEventListener("focusin", onFocus)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("wheel", stopTrip, { passive: true })
    window.addEventListener("touchmove", stopTrip, { passive: true })
    return () => {
      world.stop()
      engine.current = null
      clearTimeout(settle)
      for (const stop of signals) stop()
      document.documentElement.style.cursor = ""
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("click", onClick)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("focusin", onFocus)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("wheel", stopTrip)
      window.removeEventListener("touchmove", stopTrip)
    }
  }, [])

  // Links and the back button cross over; addresses written while scrolling don't.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (arrival === "REPLACE" && location.state?.scrolled) return
    setTag(null)
    const to = positionFor(location.pathname, location.hash)
    crossTo(to)
    const port = PORTS[stageAt(to).port]
    document.getElementById(port.path.slice(1) || "home")?.focus({ preventScroll: true })
  }, [location, arrival])

  useEffect(() => {
    if (night.current === (resolved === "dark")) return
    night.current = resolved === "dark"
    engine.current?.setNight(night.current)
  }, [resolved])

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="ocean fixed left-0 top-0 z-0" />
      {tag ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap pb-3"
          style={{ left: Math.min(Math.max(tag.x, 130), window.innerWidth - 130), top: tag.y }}
        >
          <CrateLabel {...describe(tag)} />
        </div>
      ) : null}
      <p role="status" className="sr-only">
        {sailing ? "" : `${PORTS[here.port].label}: ${here.name}`}
      </p>
    </>
  )
}
