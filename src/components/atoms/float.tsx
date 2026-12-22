import type { ReactNode } from "react"
import { STAGGER, type Beat } from "@/story/route"

/**
 * Content that drifts in when its beat comes up and away again after it. Moved
 * by `story/floats.ts`.
 */
export default function Float({
  beat,
  turn = 0,
  pace = 1,
  className = "",
  children,
}: {
  beat: Beat
  /** Place in line, for several things that arrive one after another. */
  turn?: number
  /** Faster things seem closer. */
  pace?: number
  className?: string
  children: ReactNode
}) {
  const from = beat.from + turn * STAGGER
  // the last thing on the route has nowhere to go
  const to = Math.min(beat.to + turn * STAGGER * 0.4, 1e6)
  return (
    <div
      data-show={`${from},${to}`}
      data-at={beat.at}
      data-pace={pace}
      className={`float ${className}`}
    >
      {children}
    </div>
  )
}
