import type { CSSProperties } from "react"
import GlassPanel from "@/components/atoms/glass-panel"
import ProjectDetails from "@/components/molecules/project-details"
import ProjectPoster from "@/components/molecules/project-poster"
import type { Project } from "@/data"
import { usePosterLayout } from "@/story/poster"
import { FIRST_PROJECT, STAGES } from "@/story/stages"

/**
 * A project printed on the side of its container. DockerWorld keeps the poster
 * glued to the moving steel; until the 3D scene is up it hangs in place.
 *
 * The pinned layer runs one screen past the section so that the poster stays
 * put for the whole stage.
 */
export default function ProjectScene({
  project,
  index,
}: {
  project: Project
  index: number
}) {
  const { width, height, compact, x, y } = usePosterLayout()
  const stage = FIRST_PROJECT + index
  const { id, screens } = STAGES[stage]
  const details = <ProjectDetails project={project} />

  return (
    <section
      id={id}
      data-stage={stage}
      className="pointer-events-none relative"
      style={{ height: `${screens * 100}svh`, "--u": 0 } as CSSProperties}
    >
      <div
        className="absolute inset-x-0 top-0"
        style={{ height: `${(screens + 1) * 100}svh` }}
      >
        <div className="sticky top-0 h-svh">
          <div data-panel data-show="0.06,0.92" className="absolute inset-0">
            <div
              data-poster={index}
              className="pointer-events-auto absolute left-0 top-0 origin-top-left"
              style={{ width, height }}
              data-rest={`${x - width / 2},${y - height / 2}`}
            >
              <ProjectPoster project={project}>
                {compact ? null : <div className="mt-[1.4cqw]">{details}</div>}
              </ProjectPoster>
            </div>
          </div>
          {compact ? (
            <div
              data-panel
              data-show="0.22,0.7"
              className="story-panel absolute inset-x-0 mx-auto max-w-2xl"
              style={{
                top: y + height / 2 + 28,
                maxHeight: `calc(100svh - ${y + height / 2 + 28 + 72}px)`,
              }}
            >
              <GlassPanel className="pointer-events-auto p-4">{details}</GlassPanel>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
