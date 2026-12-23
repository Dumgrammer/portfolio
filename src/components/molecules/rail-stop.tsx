import type { MouseEvent } from "react"
import { Link } from "react-router-dom"

/**
 * One square on the mooring rail. The first of each stop is bigger; the one
 * the harbor is at is lit, and those already passed are filled in.
 */
export default function RailStop({
  to,
  name,
  state,
  onClick,
}: {
  to: string
  name: string
  state: "passed" | "here" | "ahead"
  /** For stops that share an address with others, to reach this one. */
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <Link
      to={to}
      aria-label={name}
      aria-current={state === "here" ? "location" : undefined}
      data-passed={state === "passed" ? "" : undefined}
      onClick={onClick}
      className="rail-stop"
    >
      <span aria-hidden="true" className="rail-dot" />
      <span aria-hidden="true" className="rail-tag">
        <span className="rail-path">{to === "/" ? "~" : to}</span> {name}
      </span>
    </Link>
  )
}
