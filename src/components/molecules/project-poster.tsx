import ArchitectureDiagram from "@/components/molecules/architecture-diagram"
import ButtonLink from "@/components/atoms/button-link"
import Chip from "@/components/atoms/chip"
import ProjectArt from "@/components/atoms/project-art"
import { projectId, type Project } from "@/data"
import { ACCENT } from "@/ports"
import { SHADES } from "@/shades"

/**
 * A project as a poster on the side of its container. `story/floats.ts` flies it
 * over from the ship; on the way it still looks like the container.
 */
export default function ProjectPoster({
  project,
  index,
  total,
  at,
}: {
  project: Project
  index: number
  total: number
  /** Position along the route where it is on show. */
  at: number
}) {
  const id = projectId(project.name)
  const shade = SHADES[project.accent]

  return (
    <article id={id} data-poster={index} data-at={at} className="poster">
      <div className="poster-body px-box room bg-surface text-ink">
        <div className={`px-corrugated ${ACCENT[project.accent].dot}`} />
        <div className="poster-grid">
          <div
            className="poster-art flex items-center justify-center overflow-hidden border-line"
            style={{ background: `color-mix(in srgb, ${shade.dark} 45%, #0b1424)` }}
          >
            {project.preview ? (
              <img
                src={project.preview}
                alt={`${project.name} home page`}
                width={800}
                height={450}
                className="poster-shot h-full w-full object-cover object-left-top"
              />
            ) : (
              <ProjectArt name={project.name} color={shade.light} className="h-3/5 w-3/5 opacity-85" />
            )}
          </div>
          <div className="flex min-w-0 flex-col items-start p-5 sm:p-7">
            <div className="flex w-full items-baseline justify-between gap-3 font-mono text-xs text-faint">
              <span className="min-w-0 truncate">{id}:latest</span>
              <span className="shrink-0">
                {index + 1} of {total}
              </span>
            </div>
            <h3 className="mt-2 font-display text-4xl leading-none">{project.name}</h3>
            <Chip variant="tag" accent={project.accent} className="mt-3">
              {project.tag}
            </Chip>
            <p className="mt-4 text-sm leading-relaxed text-muted">{project.blurb}</p>
            <div className="mt-4">
              <ArchitectureDiagram paths={project.architecture} />
            </div>
            <p className="mt-4 font-mono text-xs leading-relaxed text-muted">
              {project.stack.join(" · ")}
            </p>
            <div className="mt-5 pb-1">
              <ButtonLink variant="primary" href={project.href} external>
                {project.href.includes("github.com") ? "View on GitHub" : "Open live site"}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="poster-face"
        style={{ background: shade.base, borderColor: shade.dark }}
      />
    </article>
  )
}
