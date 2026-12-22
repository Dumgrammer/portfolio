import { useLocation } from "react-router-dom"
import Chip from "@/components/atoms/chip"
import { ACCENT, projectId, type Project } from "@/data"

export default function ProjectCard({ project }: { project: Project }) {
  const accent = ACCENT[project.accent]
  const id = projectId(project.name)
  // Set when the visitor clicked this project's container on the ship.
  const chosen = useLocation().hash === `#${id}`

  return (
    <a
      id={id}
      href={project.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex scroll-mt-28 flex-col px-box bg-surface px-lift ${
        chosen ? "px-chosen" : ""
      }`}
    >
      <div className={`px-corrugated ${accent.dot}`} />
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-4 flex items-start justify-between gap-2">
          <Chip variant="tag" accent={project.accent}>
            {project.tag}
          </Chip>
          <span
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-mono text-xs font-semibold tracking-wide ${accent.text}`}
          >
            View project
            <span className="transition group-hover:translate-x-0.5">→</span>
          </span>
        </div>
        <h3 className="font-display text-2xl font-bold">{project.name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
          {project.blurb}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {project.stack.map((item) => (
            <Chip key={item} variant="layer">
              {item}
            </Chip>
          ))}
        </div>
      </div>
    </a>
  )
}
