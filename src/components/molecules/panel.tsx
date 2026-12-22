import type { ReactNode } from "react"

/**
 * 2D content over the harbor. Beside the subject on wide screens; below it on
 * tall ones, where it scrolls inside itself if it is long.
 */
export default function Panel({
  show,
  side = "left",
  className = "max-w-md",
  children,
}: {
  /** Progress through the stage at which the panel appears and disappears. */
  show: [number, number]
  side?: "left" | "right"
  className?: string
  children: ReactNode
}) {
  return (
    <div
      data-panel
      data-show={show.join(",")}
      className={`story-panel absolute inset-0 flex flex-col justify-end pb-[4.75rem] pt-24 landscape:justify-center ${
        side === "right" ? "landscape:items-end" : "landscape:items-start"
      }`}
    >
      <div className={`panel-body w-full ${className}`}>{children}</div>
    </div>
  )
}
