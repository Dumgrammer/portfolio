import { Link } from "react-router-dom"

/**
 * One square on the mooring rail. The first of each stop is bigger; the one
 * the harbor is at is lit, and those already passed are filled in.
 */
export default function RailStop({
  to,
  name,
  state,
}: {
  to: string
  name: string
  state: "passed" | "here" | "ahead"
}) {
  return (
    <Link
      to={to}
      aria-label={name}
      aria-current={state === "here" ? "location" : undefined}
      data-passed={state === "passed" ? "" : undefined}
      className="rail-stop"
    >
      <span aria-hidden="true" className="rail-dot" />
      <span aria-hidden="true" className="rail-tag">
        <span className="text-mist">{to === "/" ? "~" : to}</span> {name}
      </span>
    </Link>
  )
}
