import ProjectDetails from "@/components/molecules/project-details"
import ProjectPoster from "@/components/molecules/project-poster"
import Scene from "@/components/molecules/scene"
import type { Project } from "@/data"
import { usePosterLayout } from "@/story/poster"
import { FIRST_PROJECT } from "@/story/stages"

/**
 * A project printed on the side of its container. HarborWorld keeps the poster
 * glued to the moving steel; without the 3D scene it hangs in place.
 */
export default function ProjectScene({
  project,
  index,
}: {
  project: Project
  index: number
}) {
  const { width, height, details: place, x, y } = usePosterLayout()
  const details = <ProjectDetails project={project} />
  const box =
    place === "beside"
      ? { top: 88, left: "54%", bottom: 12 }
      : { top: y + height / 2 + 28, bottom: 76 }

  return (
    <Scene stage={FIRST_PROJECT + index} label={project.name}>
      <div data-panel data-show="0.06,0.92" className="absolute inset-0">
        <div
          data-poster={index}
          data-rest={`${x - width / 2},${y - height / 2}`}
          className="panel-body absolute left-0 top-0 origin-top-left"
          style={{ width, height }}
        >
          <ProjectPoster project={project}>
            {place === "inside" ? <div className="mt-[1.4cqw]">{details}</div> : null}
          </ProjectPoster>
        </div>
      </div>
      {place === "inside" ? null : (
        <div
          data-panel
          data-show="0.22,0.7"
          className="story-panel absolute inset-x-0 mx-auto max-w-2xl"
          style={box}
        >
          <div
            className="panel-body frame max-h-full overflow-y-auto bg-hull/95 p-4"
          >
            {details}
          </div>
        </div>
      )}
    </Scene>
  )
}
