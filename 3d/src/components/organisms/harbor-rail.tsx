import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import RailLog from "@/components/molecules/rail-log"
import RailStop from "@/components/molecules/rail-stop"
import { STAGES } from "~/story/stages"
import { position } from "~/story/travel"

/** Where along the rail each stage is reached: where links to it land. */
const ANCHORS = STAGES.map((stage, i) => i + stage.rest)

/**
 * The navigation: a mooring line of square dots, one per section, gathered by
 * stop. The line fills in as the harbor goes by; any dot sails there.
 */
export default function HarborRail({ stage }: { stage: number }) {
  const rail = useRef<HTMLElement>(null)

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
          next === i
            ? 0
            : Math.min(
                1,
                Math.max(0, (at - ANCHORS[i]) / (ANCHORS[next] - ANCHORS[i])),
              )
        const across =
          getComputedStyle(nav).getPropertyValue("--across") === "1"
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
    <nav ref={rail} aria-label="Main" className="rail">
      <span aria-hidden="true" className="rail-line">
        <span className="rail-fill" />
      </span>
      <ol className="rail-list">
        {STAGES.map((item, i) => (
          <li
            key={item.id}
            data-head={
              i === 0 || STAGES[i - 1].stop !== item.stop ? "" : undefined
            }
          >
            <RailStop
              to={item.path}
              name={item.name}
              state={i < stage ? "passed" : i === stage ? "here" : "ahead"}
            />
          </li>
        ))}
        <li data-log="">
          <RailLog link={(props) => <Link to="/log" {...props} />} />
        </li>
      </ol>
    </nav>
  )
}
