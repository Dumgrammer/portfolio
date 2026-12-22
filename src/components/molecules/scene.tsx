import type { CSSProperties, ReactNode } from "react"
import { STAGES } from "@/story/stages"

/**
 * One stage of the story: a tall section whose panel stays pinned while the
 * camera moves. DockerWorld reads the data attributes and writes `--u`, the
 * progress through the stage.
 */
export default function Scene({
  stage,
  show,
  align = "left",
  children,
}: {
  stage: number
  /** Progress at which the panel appears and disappears. */
  show: [number, number]
  align?: "left" | "center"
  children: ReactNode
}) {
  const { id, screens } = STAGES[stage]
  return (
    <section
      id={id}
      data-stage={stage}
      data-show={show.join(",")}
      className="relative"
      style={{ height: `${screens * 100}svh`, "--u": 0 } as CSSProperties}
    >
      <div
        className={`sticky top-0 flex h-svh flex-col justify-end pb-20 pt-20 sm:justify-center sm:pb-14 sm:pt-24 ${
          align === "center" ? "items-center" : "items-start"
        }`}
      >
        <div data-panel className="story-panel w-full">
          {children}
        </div>
      </div>
    </section>
  )
}
