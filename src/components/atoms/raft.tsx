import type { ReactNode } from "react"

/** A sign standing on a float, bobbing on the water. */
export default function Raft({ turn, children }: { turn: number; children: ReactNode }) {
  return (
    <div className="raft" style={{ animationDelay: `${turn * -0.7}s` }}>
      <div className="px-box flex-1 bg-surface text-ink">{children}</div>
      <div aria-hidden="true" className="raft-hull" />
    </div>
  )
}
