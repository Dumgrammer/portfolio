import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useNavigationType } from "react-router-dom"
import { CERTS, PROJECTS, STACK } from "@/data"
import { prefersReducedMotion } from "@/motion"
import { placeOrb } from "~/components/molecules/sky-orb"
import { cornersToMatrix, type Point } from "~/story/poster"
import { onSignal, showPicture } from "~/story/signals"
import { HONORS, PHOTO_STOPS, stageAt, STAGES } from "~/story/stages"
import { goToStage, position } from "~/story/travel"
import { useTheme } from "@/theme"
import { CARGO } from "~/world/cargo"
import type { HarborEngine } from "~/world/engine"
import type { Hit } from "~/world/fleet"

/** Anything here handles its own pointer events. */
const CONTROLS =
  "a, button, input, textarea, label, header, nav, aside, dialog, .frame, [data-poster]"
/** How quickly panels fade, as a share of their stage. */
const FADE = 0.06

const TOOLS = STACK.flatMap((group) =>
  group.items.map((name) => ({ name, group: group.group })),
)

/** Lines of the label shown next to the pointer. */
function describe({ kind, index }: Hit): string[] {
  if (kind === "crate") return [TOOLS[index].name, `layer: ${TOOLS[index].group}`]
  if (kind === "badge") return [CERTS[index].name, CERTS[index].issuer, "open certificate"]
  const project = PROJECTS[index]
  return project
    ? [CARGO[index].tag, `base: ${project.stack[0]}`, `layers: ${project.stack.length}`]
    : [CARGO[index].tag, `sails to: ${CARGO[index].note}`]
}

/**
 * The 3D harbor behind every section. Turns scroll into camera movement, keeps
 * the address in step with the current stage, fades each stage's panels, and
 * handles pointing at things. Without WebGL a still of the harbor is shown.
 */
export default function HarborWorld({
  onStage,
}: {
  onStage: (stage: number) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<HarborEngine | null>(null)
  const [visible, setVisible] = useState(false)
  const [tag, setTag] = useState<{ hit: Hit; x: number; y: number } | null>(null)
  const { resolved } = useTheme()
  const night = useRef(resolved === "dark")
  const navigate = useNavigate()
  const location = useLocation()
  const arrival = useNavigationType()
  const pathname = useRef(location.pathname)
  pathname.current = location.pathname

  useEffect(() => {
    night.current = resolved === "dark"
    engine.current?.setNight(night.current)
  }, [resolved])

  // Links and the back button move the camera; addresses written while
  // scrolling do not.
  useEffect(() => {
    if (arrival === "REPLACE" && location.state?.scrolled) return
    const stage = stageAt(location.pathname, location.hash)
    if (stage === 0 && window.scrollY === 0) return
    goToStage(stage)
  }, [location, arrival])

  useEffect(() => {
    let cancelled = false
    import("~/world/engine")
      .then(({ HarborEngine }) => {
        if (cancelled) return
        const world = new HarborEngine(
          canvas.current!,
          night.current,
          prefersReducedMotion(),
          { onPoster: placePoster, onLayer: placeLayer, onOrb: placeOrb },
        )
        world.setGoal(restingGoal(position()), true)
        world.start()
        engine.current = world
        setVisible(true)
      })
      .catch((error) => {
        console.warn("3D harbor unavailable, showing a still.", error)
      })
    return () => {
      cancelled = true
      engine.current?.dispose()
      engine.current = null
    }
  }, [])

  useEffect(() => {
    history.scrollRestoration = "manual"
    let current = -1

    const update = () => {
      if (!engine.current) hangPosters()
      const at = position()
      const shown = stageOf(at)
      engine.current?.setGoal(restingGoal(at))
      for (const el of sections()) {
        const u = at - Number(el.dataset.stage)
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
        onStage(shown)
      }
      setTag(null)
      engine.current?.setHover(null)
    }

    // Written once the page has settled, so gliding past stops leaves no trail.
    let settle: ReturnType<typeof setTimeout>
    const onScroll = () => {
      update()
      clearTimeout(settle)
      settle = setTimeout(() => {
        const { path } = STAGES[stageOf(position())]
        if (path !== pathname.current) {
          navigate(path, { replace: true, state: { scrolled: true } })
        }
      }, 250)
    }

    const point = (e: PointerEvent | MouseEvent): Hit | null => {
      const world = engine.current
      if (!world) return null
      world.point(e.clientX, e.clientY)
      return (e.target as Element).closest?.(CONTROLS) ? null : world.pick()
    }
    const label = (e: PointerEvent | MouseEvent, hit: Hit | null) => {
      engine.current?.setHover(hit)
      setTag(hit && { hit, x: e.clientX, y: e.clientY })
    }
    let hovering = false
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const hit = point(e)
      // leave highlights set by a list in a panel alone
      if (hit || hovering) label(e, hit)
      hovering = Boolean(hit)
      document.documentElement.style.cursor = hit ? "pointer" : ""
    }
    const onClick = (e: MouseEvent) => {
      const hit = point(e)
      if (!hit) return
      if (hit.kind === "container") navigate(CARGO[hit.index].to)
      else if (hit.kind === "crate") label(e, hit)
      else {
        const { image, name, issuer } = CERTS[hit.index]
        showPicture({ image, title: name, note: issuer })
      }
    }
    // Tabbing into a panel that is off screen brings the camera to it.
    const onFocus = (e: FocusEvent) => {
      const target = e.target as Element
      const section = target.closest?.<HTMLElement>("[data-stage]")
      const panel = target.closest?.<HTMLElement>("[data-panel]")
      if (!section || !panel) return
      const stage = Number(section.dataset.stage)
      // something in the panel that has a place of its own to be seen from
      const place = target.closest<HTMLElement>("[data-place]")?.dataset.place
      if (place && target.matches(":focus-visible")) {
        if (Math.abs(position() - stage - Number(place)) > 0.05) goToStage(stage, Number(place))
        return
      }
      if (Number(panel.style.opacity) >= 0.5) return
      const [from, to] = panel.dataset.show!.split(",").map(Number)
      goToStage(stage, (from + FADE + to) / 2)
    }
    const onResize = () => {
      engine.current?.resize()
      update()
    }

    update()
    const signals = [
      onSignal("story:jump", (to) => engine.current?.glide(to)),
      onSignal("story:tech", (tech) => engine.current?.setTech(tech)),
      onSignal("story:hover", (index) =>
        engine.current?.setHover(index < 0 ? null : { kind: "container", index }),
      ),
      onSignal("story:badge", (index) =>
        engine.current?.setHover(index < 0 ? null : { kind: "badge", index }),
      ),
    ]
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("click", onClick)
    window.addEventListener("focusin", onFocus)
    return () => {
      clearTimeout(settle)
      for (const stop of signals) stop()
      document.documentElement.style.cursor = ""
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("click", onClick)
      window.removeEventListener("focusin", onFocus)
    }
  }, [navigate, onStage])

  return (
    <>
      <div aria-hidden="true" className="harbor-still fixed inset-0 z-0" />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[1] transition-opacity duration-500 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2]">
        {STACK.map((group, i) => (
          <span key={group.group} data-layer={i} className="layer-tag">
            {group.group}
          </span>
        ))}
      </div>
      {tag ? (
        <div
          aria-hidden="true"
          className="frame pointer-events-none fixed z-[60] w-max max-w-64 bg-hull px-3 py-2 font-mono text-xs text-foam"
          style={{
            left: Math.min(tag.x + 16, window.innerWidth - 270),
            top: Math.min(tag.y + 18, window.innerHeight - 110),
          }}
        >
          {describe(tag.hit).map((line, i) => (
            <div key={line} className={i ? "text-mist" : "font-bold"}>
              {line}
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}

const sections = () => document.querySelectorAll<HTMLElement>("[data-stage]")

const stageOf = (at: number) => Math.min(STAGES.length - 1, Math.floor(at + 0.04))

/** With reduced motion the camera cuts between resting points. */
function restingGoal(at: number): number {
  if (!prefersReducedMotion()) return at
  const stage = stageOf(at)
  // the stack still builds up layer by layer, since that is its content
  if (STAGES[stage].id === "build") return at
  // the photos are looked at from somewhere else than the awards
  if (stage === HONORS && at > HONORS + 0.28) return HONORS + PHOTO_STOPS[0]
  return stage + STAGES[stage].rest
}

function placeLayer(index: number, at: Point | null) {
  const el = document.querySelector<HTMLElement>(`[data-layer="${index}"]`)
  if (!el) return
  el.style.opacity = at ? "1" : "0"
  if (at) {
    el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`
  }
}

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

/** Without the 3D harbor, posters simply hang at their resting place. */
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
