import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import CliIndicator from "@/components/molecules/cli-indicator"
import { PROJECTS } from "@/data"
import { useNavLayout } from "@/nav-layout"
import { cornersToMatrix, type Point } from "@/story/poster"
import { onSignal } from "@/story/signals"
import {
  EXPOSE_STAGE,
  FIRST_PROJECT,
  goToStage,
  IMAGES_STAGE,
  NETWORK_STAGE,
  pageTop,
  restPoint,
  STAGES,
} from "@/story/stages"
import { useTheme } from "@/theme"
import { prefersReducedMotion } from "@/voyage"
import { CARGO } from "@/world/cargo"
import type { DeckEngine } from "@/world/deck/engine"

const CONTROLS = "a, button, input, textarea, label, header, aside, .glass"
/** How quickly panels fade, as a share of their stage. */
const FADE = 0.07

/** Stops offered by the side rail; projects share one. */
const RAIL = [0, 1, IMAGES_STAGE, FIRST_PROJECT, NETWORK_STAGE, EXPOSE_STAGE]
const RAIL_LABELS = ["Intro", "Build", "Images", "Run", "Network", "Contact"]

type Tag = { index: number; x: number; y: number }

/**
 * Runs the home page story: turns scroll into camera movement, fades each
 * stage's panel, and handles pointing at containers. Without WebGL the panels
 * still work over the 2D ocean.
 */
export default function DockerWorld({
  active,
  onReady,
}: {
  active: boolean
  /** Called once the scene is on screen, or can no longer be shown. */
  onReady: (ready: boolean) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<DeckEngine | null>(null)
  const [visible, setVisible] = useState(false)
  const [stage, setStage] = useState(0)
  const [tag, setTag] = useState<Tag | null>(null)
  const { resolved } = useTheme()
  const night = useRef(resolved === "dark")
  const isSide = useNavLayout().layout === "side"
  const side = useRef(isSide)
  const navigate = useNavigate()

  useEffect(() => {
    night.current = resolved === "dark"
    engine.current?.setNight(night.current)
  }, [resolved])

  useEffect(() => {
    side.current = isSide
    engine.current?.setSideNav(isSide)
  }, [isSide])

  // Load Three.js only when the story is first opened.
  useEffect(() => {
    if (!active) {
      setVisible(false)
      onReady(false)
      const timer = setTimeout(() => engine.current?.stop(), 600)
      return () => clearTimeout(timer)
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const begin = async () => {
      if (!engine.current) {
        const { DeckEngine } = await import("@/world/deck/engine")
        if (cancelled) return
        engine.current = new DeckEngine(
          canvas.current!,
          night.current,
          prefersReducedMotion(),
          side.current,
          placePoster,
        )
      }
      engine.current.setGoal(position(), true)
      engine.current.start()
      setVisible(true)
      timer = setTimeout(() => onReady(true), 700)
    }
    begin().catch((error) => {
      console.warn("3D scene unavailable, using the 2D ocean.", error)
    })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, onReady])

  useEffect(
    () => () => {
      engine.current?.dispose()
      engine.current = null
    },
    [],
  )

  useEffect(() => {
    if (!active) return
    let current = -1

    const update = () => {
      if (!engine.current) hangPosters()
      const at = position()
      const shown = Math.min(STAGES.length - 1, Math.floor(at + 0.04))
      engine.current?.setGoal(
        prefersReducedMotion() ? shown + restPoint(shown) : at,
      )
      for (const el of sections()) {
        const index = Number(el.dataset.stage)
        const u = at - index
        el.style.setProperty("--u", u.toFixed(4))
        for (const panel of el.querySelectorAll<HTMLElement>("[data-panel]")) {
          const [from, to] = panel.dataset.show!.split(",").map(Number)
          const opacity = Math.min(
            1,
            Math.max(0, Math.min((u - from) / FADE, (to + FADE - u) / FADE)),
          )
          panel.style.opacity = String(opacity)
          panel.toggleAttribute("data-off", opacity < 0.5)
        }
      }
      if (shown !== current) {
        current = shown
        setStage(shown)
      }
      setTag(null)
    }

    const point = (e: PointerEvent | MouseEvent) => {
      const world = engine.current
      if (!world) return -1
      world.point(e.clientX, e.clientY)
      return (e.target as Element).closest?.(CONTROLS) ? -1 : world.pick()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      if ((e.target as Element).closest?.(CONTROLS)) {
        engine.current?.point(e.clientX, e.clientY)
        setTag(null)
        document.documentElement.style.cursor = ""
        return
      }
      const index = point(e)
      engine.current?.setHover(index)
      setTag(index < 0 ? null : { index, x: e.clientX, y: e.clientY })
      document.documentElement.style.cursor = index < 0 ? "" : "pointer"
    }
    const onClick = (e: MouseEvent) => {
      const index = point(e)
      if (index < 0) return
      if (index < PROJECTS.length) goToStage(FIRST_PROJECT + index)
      else navigate(CARGO[index].to)
    }
    // Tabbing into a panel that is off screen brings the camera to it.
    const onFocus = (e: FocusEvent) => {
      const section = (e.target as Element).closest?.<HTMLElement>("[data-stage]")
      const panel = section?.querySelector<HTMLElement>("[data-panel]")
      if (section && panel && Number(panel.style.opacity) < 0.5) {
        goToStage(Number(section.dataset.stage))
      }
    }
    const onJump = () => engine.current?.glide()
    const onResize = () => {
      engine.current?.resize()
      update()
    }

    update()
    const stopHover = onSignal("story:hover", (i) => engine.current?.setHover(i))
    const stopTech = onSignal("story:tech", (t) => engine.current?.setTech(t))
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", onResize)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("click", onClick)
    window.addEventListener("focusin", onFocus)
    window.addEventListener("story:jump", onJump)
    return () => {
      stopHover()
      stopTech()
      setTag(null)
      document.documentElement.style.cursor = ""
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("click", onClick)
      window.removeEventListener("focusin", onFocus)
      window.removeEventListener("story:jump", onJump)
    }
  }, [active, navigate])

  const railStop = RAIL.reduce((best, s, i) => (stage >= s ? i : best), 0)
  const project = tag ? PROJECTS[tag.index] : undefined

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[1] transition-opacity duration-500 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />
      {active ? (
        <>
          <CliIndicator
            command={STAGES[stage].command}
            className={`fixed bottom-4 left-4 z-30 max-w-[calc(100vw-2rem)] ${isSide ? "lg:left-60" : ""}`}
          />
          <nav
            aria-label="Story"
            className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 lg:block"
          >
            <ul className="space-y-1">
              {RAIL.map((target, i) => (
                <li key={target}>
                  <button
                    type="button"
                    aria-current={i === railStop ? "step" : undefined}
                    onClick={() => goToStage(target)}
                    className="group flex w-full cursor-pointer items-center justify-end gap-2 py-1.5 font-mono text-xs"
                  >
                    <span
                      className={`glass px-2 py-0.5 text-[#e4f0fb] transition ${
                        i === railStop
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                      }`}
                    >
                      {RAIL_LABELS[i]}
                    </span>
                    <span
                      className={`h-3 w-3 border border-[#2496ed] transition ${
                        i === railStop ? "bg-[#2496ed]" : "bg-[#0b1a2e]/70"
                      }`}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </>
      ) : null}
      {tag ? (
        <div
          aria-hidden="true"
          className="glass pointer-events-none fixed z-40 whitespace-nowrap px-3 py-2 font-mono text-xs text-[#e4f0fb]"
          style={{ left: tag.x + 16, top: tag.y + 16 }}
        >
          <div className="font-bold text-white">{CARGO[tag.index].tag}</div>
          {project ? (
            <>
              <div>base: {project.stack[0]}</div>
              <div>layers: {project.stack.length}</div>
            </>
          ) : (
            <div>opens the {CARGO[tag.index].label} page</div>
          )}
        </div>
      ) : null}
    </>
  )
}

const sections = () => document.querySelectorAll<HTMLElement>("[data-stage]")

/** Glues a project's poster to its container, or hides it while it faces away. */
function placePoster(index: number, corners: Point[] | null) {
  const el = document.querySelector<HTMLElement>(`[data-poster="${index}"]`)
  if (!el) return
  // stays focusable while hidden, so tabbing can bring it into view
  el.style.opacity = corners ? "" : "0"
  if (!corners) return
  let left = 0
  for (let e = el.offsetParent; e instanceof HTMLElement; e = e.offsetParent) {
    left += e.offsetLeft
  }
  el.style.transform = cornersToMatrix(
    corners.map(({ x, y }) => ({ x: x - left, y })),
    el.offsetWidth,
    el.offsetHeight,
  )
}

/** Without the 3D scene, posters simply hang at their resting place. */
function hangPosters() {
  document.querySelectorAll<HTMLElement>("[data-poster]").forEach((el, i) => {
    const [x, y] = el.dataset.rest!.split(",").map(Number)
    const { offsetWidth: w, offsetHeight: h } = el
    placePoster(i, [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ])
  })
}

/** Scroll position measured in stages. */
function position(): number {
  let at = 0
  for (const el of sections()) {
    const u = (window.scrollY - pageTop(el)) / el.offsetHeight
    if (u >= 0) at = Number(el.dataset.stage) + Math.min(1, u)
  }
  return at
}
