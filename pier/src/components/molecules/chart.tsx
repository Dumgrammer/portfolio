import type { ReactNode } from "react"

/** The old chart from the wall, which unrolls between its two rods. */
export default function Chart({ title, close, children }: { title: ReactNode; close: ReactNode; children: ReactNode }) {
  return (
    <div className="thing chart">
      <svg className="chart-cord" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M14 10 50 1 86 10" />
        <path d="M14 10 50 1 86 10" />
      </svg>
      <div className="rod" />
      <div className="chart-sheet">
        <div className="chart-inside" data-scroll="">
          <div className="flex items-start justify-between gap-4">
            {title}
            {close}
          </div>
          {children}
        </div>
      </div>
      <div className="rod" />
    </div>
  )
}
