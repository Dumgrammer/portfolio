import type { CSSProperties } from "react"
import CloudSprite from "@/components/atoms/cloud-sprite"
import ContainerSprite from "@/components/atoms/container-sprite"
import type { Accent } from "@/data"

type Floater = {
  id: string
  accent?: Accent
  top: string
  left: string
  width: number
  duration: number
  delay: number
}

/** Clouds by default; an accent makes it a drifting container. */
const FLOATERS: Floater[] = [
  { id: "c1", top: "6%", left: "4%", width: 108, duration: 22, delay: 0 },
  { id: "c2", top: "16%", left: "86%", width: 144, duration: 26, delay: -4 },
  { id: "c3", top: "44%", left: "46%", width: 108, duration: 24, delay: -9 },
  { id: "c4", top: "72%", left: "2%", width: 126, duration: 21, delay: -2 },
  { id: "c5", top: "84%", left: "80%", width: 108, duration: 25, delay: -7 },
  { id: "b1", accent: "blue", top: "36%", left: "1%", width: 60, duration: 17, delay: -5 },
  { id: "b2", accent: "red", top: "58%", left: "94%", width: 60, duration: 19, delay: -8 },
  { id: "b3", accent: "yellow", top: "90%", left: "36%", width: 60, duration: 18, delay: -3 },
  { id: "b4", accent: "green", top: "3%", left: "58%", width: 60, duration: 20, delay: -11 },
]

export default function PlayfulBackground() {
  return (
    <div className="playful-bg" aria-hidden="true">
      {FLOATERS.map((f) => (
        <svg
          key={f.id}
          viewBox={f.accent ? "0 0 20 10" : "0 0 18 7"}
          shapeRendering="crispEdges"
          className="playful-bg__item"
          style={
            {
              top: f.top,
              left: f.left,
              width: f.width,
              "--dur": `${f.duration}s`,
              "--delay": `${f.delay}s`,
            } as CSSProperties
          }
        >
          {f.accent ? <ContainerSprite accent={f.accent} /> : <CloudSprite />}
        </svg>
      ))}
    </div>
  )
}
