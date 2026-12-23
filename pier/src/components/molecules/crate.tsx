import type { ReactNode } from "react"
import type { BoxPaint } from "../../world/paint"

/** A container from the ship, whose doors swing open. */
export default function Crate({ title, close, hint, paint, children }: { title: ReactNode; close: ReactNode; hint?: string; paint?: BoxPaint; children: ReactNode }) {
  return (
    <div className="thing crate" data-paint={paint}>
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className="crate-corner" />
      ))}
      <div className="crate-head">
        <div className="min-w-0">
          {title}
          <p className="thing-hint">$ {hint}</p>
        </div>
        {close}
      </div>
      <div className="crate-hold">
        <div className="crate-inside" data-scroll="">
          {children}
        </div>
        <div className="crate-door" />
        <div className="crate-door" />
      </div>
    </div>
  )
}
