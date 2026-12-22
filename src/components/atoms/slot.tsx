import type { ReactNode } from "react"

const PLACES = {
  /** Beside the ship on wide screens, below it on tall ones. */
  beside: "slot",
  /** Same, but leaves the pier in front of the ship in view as well. */
  pier: "slot slot-pier",
  /** Along the top, over the ship. */
  sky: "slot slot-sky",
}

/** Where content floats to rest over the ocean. */
export default function Slot({
  place = "beside",
  className = "max-w-md",
  children,
}: {
  place?: keyof typeof PLACES
  className?: string
  children: ReactNode
}) {
  return (
    <div className={PLACES[place]}>
      <div className={`min-h-0 w-full ${className}`}>{children}</div>
    </div>
  )
}
