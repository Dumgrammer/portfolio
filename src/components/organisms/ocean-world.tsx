import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { PORTS } from "@/data"
import { useTheme } from "@/theme"
import { prefersReducedMotion, useVoyage } from "@/voyage"
import { CARGO } from "@/world/cargo"
import { OceanEngine, type Hit } from "@/world/engine"

/** Anything here handles its own pointer events. */
const CONTROLS = "a, button, input, label, header, aside, .px-box"

/** The living ocean behind every page. Rests while the 3D scene covers it. */
export default function OceanWorld({ covered }: { covered: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<OceanEngine | null>(null)
  const { resolved } = useTheme()
  const { destination, phase, sailMs, skip } = useVoyage()
  const navigate = useNavigate()
  const [cargo, setCargo] = useState<Extract<Hit, { kind: "crate" }> | null>(
    null,
  )
  const initial = useRef({ destination, night: resolved === "dark" })
  const port = useRef(destination)
  const live = useRef({ phase, skip, navigate, covered })
  live.current = { phase, skip, navigate, covered }

  useEffect(() => {
    const world = new OceanEngine(
      canvas.current!,
      initial.current.destination,
      initial.current.night,
      prefersReducedMotion(),
    )
    engine.current = world
    port.current = initial.current.destination

    let lastRipple = 0
    const locate = (e: PointerEvent | MouseEvent): Hit =>
      (e.target as Element).closest?.(CONTROLS)
        ? null
        : world.hit(e.clientX, e.clientY)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || live.current.covered) return
      world.point(e.clientX, e.clientY)
      const hit = live.current.phase === "docked" ? locate(e) : null
      const crate = hit?.kind === "crate" ? hit : null
      world.hover(crate ? crate.index : -1)
      setCargo((now) => (now?.index === crate?.index ? now : crate))
      document.documentElement.style.cursor =
        hit && hit.kind !== "water" ? "pointer" : ""
      if (hit?.kind === "water" && e.timeStamp - lastRipple > 110) {
        lastRipple = e.timeStamp
        world.ripple(e.clientX, e.clientY)
      }
    }
    const onClick = (e: MouseEvent) => {
      if (live.current.covered) return
      if ((e.target as Element).closest?.(CONTROLS)) return
      if (live.current.phase !== "docked") {
        live.current.skip()
        world.arrive()
        return
      }
      const hit = locate(e)
      if (hit?.kind === "crate") {
        live.current.navigate(CARGO[hit.index].to)
      } else if (hit?.kind === "whale") {
        world.spout()
      } else if (hit) {
        world.ripple(e.clientX, e.clientY)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && live.current.phase !== "docked") {
        live.current.skip()
        world.arrive()
      }
    }
    const onResize = () => world.resize()
    const onScroll = () => {
      setCargo(null)
      world.hover(-1)
      world.refresh()
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("click", onClick)
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", onResize)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      world.stop()
      engine.current = null
      document.documentElement.style.cursor = ""
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("click", onClick)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  useEffect(() => {
    if (port.current === destination) return
    port.current = destination
    setCargo(null)
    engine.current?.hover(-1)
    engine.current?.sailTo(destination, prefersReducedMotion() ? 0 : sailMs)
  }, [destination, sailMs])

  useEffect(() => {
    if (covered) engine.current?.stop()
    else engine.current?.start()
  }, [covered])

  const night = useRef(resolved === "dark")
  useEffect(() => {
    if (night.current === (resolved === "dark")) return
    night.current = resolved === "dark"
    engine.current?.setNight(night.current)
  }, [resolved])

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="ocean fixed left-0 top-0 z-0"
      />
      {cargo ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap pb-3"
          style={{ left: cargo.x, top: cargo.y }}
        >
          <div className="px-chip bg-surface px-3 py-1.5 font-mono text-xs text-ink">
            {CARGO[cargo.index].label}
          </div>
        </div>
      ) : null}
      <p
        role="status"
        className={`voyage-status pointer-events-none fixed inset-x-0 bottom-8 z-20 text-center font-mono text-sm text-[#f1f6fa] ${
          phase === "docked" ? "opacity-0" : "opacity-100"
        }`}
      >
        {phase === "docked" ? "" : `Sailing to ${PORTS[destination].label}`}
      </p>
    </>
  )
}
