import type { CSSProperties, ReactNode } from "react"
import { STAGES } from "@/story/stages"

/**
 * One stage of the journey: a tall section with a layer that stays pinned to
 * the screen while the camera moves behind it. HarborWorld writes `--u`, the
 * progress through the stage.
 *
 * The pinned layer runs one screen past its section, so it holds still for the
 * whole stage. The last stage ends the page instead.
 */
export default function Scene({
  stage,
  label,
  children,
}: {
  stage: number
  label: string
  children: ReactNode
}) {
  const { id, screens } = STAGES[stage]
  const last = stage === STAGES.length - 1
  return (
    <section
      id={id}
      data-stage={stage}
      aria-label={label}
      tabIndex={-1}
      className="pointer-events-none relative outline-none"
      style={{ height: `${screens * 100}svh`, "--u": 0 } as CSSProperties}
    >
      <div
        className="absolute inset-x-0 top-0"
        style={{ height: `${(last ? screens : screens + 1) * 100}svh` }}
      >
        <div className="sticky top-0 h-svh">{children}</div>
      </div>
    </section>
  )
}
