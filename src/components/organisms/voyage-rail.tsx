import { useEffect, useRef } from "react"
import RailLog from "@/components/molecules/rail-log"
import RailStop from "@/components/molecules/rail-stop"
import { asset } from "@/asset"
import { PORTS } from "@/ports"
import { crossTo, position, useJourney } from "@/story/journey"
import { BEATS } from "@/story/route"

/** Where along the voyage each stop is: where Next and the dots land. */
const ANCHORS = BEATS.map((beat) => beat.at)

/**
 * The navigation: a mooring line of square dots, one per stop of the voyage,
 * gathered by port. The line fills in as the ship sails; any dot sails there.
 */
export default function VoyageRail() {
  const rail = useRef<HTMLElement>(null)
  const { here } = useJourney()
  // a port's heading counts as its first stop
  const current = Math.max(
    0,
    BEATS.indexOf(here) >= 0 ? BEATS.indexOf(here) : BEATS.findIndex((b) => b.port === here.port),
  )

  useEffect(() => {
    let frame = 0
    const fill = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const nav = rail.current
        if (!nav) return
        const dots = [...nav.querySelectorAll(".rail-dot")].map((dot) => {
          const r = dot.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        })
        const at = position()
        let i = 0
        while (i < ANCHORS.length - 1 && ANCHORS[i + 1] <= at) i++
        const next = Math.min(i + 1, ANCHORS.length - 1)
        const part =
          next === i ? 0 : Math.min(1, Math.max(0, (at - ANCHORS[i]) / (ANCHORS[next] - ANCHORS[i])))
        const across = getComputedStyle(nav).getPropertyValue("--across") === "1"
        const axis = across ? "x" : "y"
        const start = dots[0][axis]
        const end = dots[i][axis] + (dots[next][axis] - dots[i][axis]) * part
        nav.style.setProperty("--fill", `${Math.max(0, end - start)}px`)
      })
    }
    fill()
    window.addEventListener("scroll", fill, { passive: true })
    window.addEventListener("resize", fill)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", fill)
      window.removeEventListener("resize", fill)
    }
  }, [])

  return (
    <nav ref={rail} aria-label="Main" className="rail rail-voyage">
      <span aria-hidden="true" className="rail-line">
        <span className="rail-fill" />
      </span>
      <ol className="rail-list">
        {BEATS.map((beat, i) => {
          const head = i === 0 || BEATS[i - 1].port !== beat.port
          const port = PORTS[beat.port]
          return (
            <li key={beat.id} data-head={head ? "" : undefined}>
              <RailStop
                to={beat.path}
                name={head && beat.port ? `${port.label}: ${beat.name}` : beat.name}
                state={i < current ? "passed" : i === current ? "here" : "ahead"}
                onClick={(e) => {
                  // several stops share a port's address; sail to this one
                  e.preventDefault()
                  crossTo(beat.at)
                }}
              />
            </li>
          )
        })}
        <li data-log="">
          {/* the log is part of the harbor, outside this site's addresses */}
          <RailLog link={(props) => <a href={asset("log")} {...props} />} />
        </li>
      </ol>
    </nav>
  )
}
