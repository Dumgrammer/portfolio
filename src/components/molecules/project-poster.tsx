import { useLocation } from "react-router-dom"
import ProjectArt from "@/components/atoms/project-art"
import { projectId, type Project } from "@/data"
import ButtonLink from "@/components/atoms/button-link"
import Chip from "@/components/atoms/chip"
import Eyebrow from "@/components/atoms/eyebrow"
import ArchitectureDiagram from "@/components/molecules/architecture-diagram"
import { ACCENT } from "@/ports"
import { SHADES } from "@/shades"

/** A project as a poster on the side of its container. */
export default function ProjectPoster({
  project,
  number,
  total,
}: {
  project: Project
  number: number
  total: number
}) {
  const id = projectId(project.name)
  const shade = SHADES[project.accent]
  // Set when the visitor clicked this project's container on the ship.
  const chosen = useLocation().hash === `#${id}`

  return (
    <article
      id={id}
      data-stop={project.name}
      className={`px-box px-tilt px-tilt-wide bg-surface ${chosen ? "px-chosen" : ""}`}
    >
      <div className={`px-corrugated ${ACCENT[project.accent].dot}`} />
      <div className="grid md:grid-cols-[2fr_3fr]">
        <div
          className="flex h-44 items-center justify-center overflow-hidden border-line max-md:border-b-2 md:h-auto md:border-r-2 lg:min-h-96"
          style={{ background: `color-mix(in srgb, ${shade.dark} 45%, #0b1424)` }}
        >
          {project.preview ? (
            <img
              src={project.preview}
              alt={`${project.name} home page`}
              width={800}
              height={450}
              className="poster-shot h-full w-full scale-105 object-cover object-left-top"
            />
          ) : (
            <ProjectArt
              name={project.name}
              color={shade.light}
              className="px-float h-3/5 w-3/5 opacity-85"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start p-6 sm:p-8">
          <div className="flex w-full items-baseline justify-between gap-3 font-mono text-xs text-faint">
            <span className="min-w-0 truncate">{id}:latest</span>
            <span className="shrink-0">
              {number} of {total}
            </span>
          </div>
          <h2 className="mt-2 font-display text-4xl leading-none sm:text-5xl">
            {project.name}
          </h2>
          <Chip variant="tag" accent={project.accent} className="mt-3">
            {project.tag}
          </Chip>
          <p className="mt-4 text-sm leading-relaxed text-muted">{project.blurb}</p>
          <Eyebrow className="mb-2.5 mt-5">Architecture</Eyebrow>
          <ArchitectureDiagram paths={project.architecture} />
          <Eyebrow className="mb-1.5 mt-5">Layers</Eyebrow>
          <p className="font-mono text-xs leading-relaxed text-muted">
            {project.stack.join(" · ")}
          </p>
          <div className="mt-6">
            <ButtonLink variant="primary" href={project.href} external>
              {project.href.includes("github.com") ? "View on GitHub" : "Open live site"}
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  )
}
