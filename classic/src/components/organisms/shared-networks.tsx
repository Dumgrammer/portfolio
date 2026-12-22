import { projectId, PROJECTS } from "@/data"
import { SHARED_TECH } from "@/story/network"
import { Link } from "react-router-dom"
import ContainerIcon from "~/components/atoms/container-icon"

/** Patch panel: one cable per technology, plugged into the projects using it. */
export default function SharedNetworks() {
  return (
    <section data-stop="Shared technology" className="px-box bg-surface p-6 sm:p-8">
      <code className="font-mono text-xs text-faint">
        $ docker network inspect projects
      </code>
      <h2 className="mt-2 font-display text-3xl sm:text-4xl">Everything connects</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Each cable is a technology that more than one project runs on.
      </p>
      <table className="mt-6 w-full table-fixed border-collapse text-left">
        <thead>
          <tr>
            <th scope="col" className="w-[38%] sm:w-1/3">
              <span className="sr-only">Project</span>
            </th>
            {SHARED_TECH.map(({ tech }) => (
              <th
                key={tech}
                scope="col"
                className="pb-3 text-center align-bottom font-mono text-[0.65rem] font-medium text-muted sm:text-xs"
              >
                <span className="max-sm:rotate-180 max-sm:[writing-mode:vertical-rl]">
                  {tech}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PROJECTS.map((project, row) => (
            <tr key={project.name} className="h-12">
              <th scope="row" className="pr-2 text-sm font-medium">
                <Link
                  to={`/projects#${projectId(project.name)}`}
                  className="inline-flex items-center gap-2.5 hover:text-t-blue"
                >
                  <ContainerIcon
                    accent={project.accent}
                    className="hidden h-4 w-8 shrink-0 sm:block"
                  />
                  {project.name}
                </Link>
              </th>
              {SHARED_TECH.map(({ tech, projects }) => {
                const first = projects[0]
                const last = projects[projects.length - 1]
                return (
                  <td key={tech} className="p-0">
                    <span className="patch">
                      {row > first && row <= last ? (
                        <span className="patch-cable bottom-1/2 top-0" />
                      ) : null}
                      {row >= first && row < last ? (
                        <span className="patch-cable bottom-0 top-1/2" />
                      ) : null}
                      {projects.includes(row) ? (
                        <span className="patch-plug">
                          <span className="sr-only">Uses {tech}</span>
                        </span>
                      ) : null}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
