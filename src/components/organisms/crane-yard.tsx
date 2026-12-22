import { useCallback, useEffect, useRef, useState } from "react"
import { STACK } from "@/data"
import { prefersReducedMotion } from "@/motion"
import CraneTrolley from "@/components/atoms/crane-trolley"
import StackCard from "@/components/molecules/stack-card"

/** Time between one crate leaving the rail and the next. */
const EVERY_MS = 540
const DROP_MS = 420

type State = "waiting" | "building" | "built"

/** A dock crane that builds the tech stack crate by crate, bottom row first. */
export default function CraneYard() {
  const [state, setState] = useState<State>(() =>
    prefersReducedMotion() ? "built" : "waiting",
  )
  const yard = useRef<HTMLDivElement>(null)
  const trolley = useRef<HTMLDivElement>(null)
  const running = useRef<Animation[]>([])

  const build = useCallback(() => {
    running.current.forEach((animation) => animation.cancel())
    if (prefersReducedMotion()) return setState("built")
    setState("building")

    const crates = [...yard.current!.querySelectorAll<HTMLElement>("[data-crate]")]
    const rows = [...new Set(crates.map((crate) => crate.offsetTop))].reverse()
    const order = rows.flatMap((top) =>
      crates.filter((crate) => crate.offsetTop === top),
    )
    const total = (order.length - 1) * EVERY_MS + DROP_MS
    const centre = (crate: HTMLElement) =>
      `translateX(${crate.offsetLeft + crate.offsetWidth / 2}px)`

    running.current = order.flatMap((crate, i) => {
      const timing = {
        delay: i * EVERY_MS,
        duration: DROP_MS,
        fill: "backwards" as const,
      }
      const lift = crate.offsetTop + crate.offsetHeight
      return [
        crate.animate(
          [
            { transform: `translateY(${-lift}px)`, easing: "cubic-bezier(.3,.1,.3,1)" },
            { transform: "none" },
          ],
          timing,
        ),
        crate
          .querySelector("[data-cable]")!
          .animate([{ opacity: 1 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], timing),
      ]
    })
    const run = trolley.current!.animate(
      order.flatMap((crate, i) => {
        const at = (i * EVERY_MS) / total
        const last = i === order.length - 1
        return [
          { transform: centre(crate), offset: at },
          { transform: centre(crate), offset: last ? 1 : at + DROP_MS / total },
        ]
      }),
      { duration: total, fill: "forwards" },
    )
    run.onfinish = () => setState("built")
    running.current.push(run)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion()) return
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        seen.disconnect()
        build()
      },
      { rootMargin: "0px 0px -35% 0px" },
    )
    // the page is still flying in, which moves everything across the screen
    const settled = setTimeout(() => seen.observe(yard.current!), 1200)
    return () => {
      clearTimeout(settled)
      seen.disconnect()
      running.current.forEach((animation) => animation.cancel())
    }
  }, [build])

  return (
    <section data-stop="The stack">
      <div className="mb-5 flex items-center justify-between gap-4 px-chip bg-surface px-4 py-2.5 text-ink">
        <code className="font-mono text-xs">$ docker compose up --build</code>
        <button
          type="button"
          onClick={build}
          disabled={state !== "built"}
          className="cursor-pointer font-mono text-xs underline underline-offset-4 disabled:invisible"
        >
          Build it again
        </button>
      </div>
      <div ref={yard} data-state={state} className="crane-yard">
        <div className="crane-rail" aria-hidden="true">
          <div ref={trolley} className="absolute left-0 top-2">
            <CraneTrolley className="h-[21px] w-12 -translate-x-1/2" />
          </div>
        </div>
        <div className="grid gap-7 px-1 pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {STACK.map((group) => (
            <div key={group.group} data-crate className="crane-crate">
              <span data-cable aria-hidden="true" className="crane-cable" />
              <StackCard group={group} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
