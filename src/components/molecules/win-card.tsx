import type { Win } from "@/data"
import { ACCENT } from "@/ports"

export default function WinCard({ win }: { win: Win }) {
  return (
    <div className="px-box bg-surface p-6 px-lift px-tilt">
      <div
        className={`font-display text-3xl font-extrabold sm:text-4xl ${ACCENT[win.accent].text}`}
      >
        {win.stat}
      </div>
      <div className="mt-3 font-semibold leading-snug">{win.label}</div>
      <div className="mt-1 text-sm text-muted">{win.note}</div>
    </div>
  )
}
