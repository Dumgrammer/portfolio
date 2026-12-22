import { PROJECTS } from "@/data"
import ProjectPoster from "~/components/molecules/project-poster"
import SharedNetworks from "~/components/organisms/shared-networks"
import PortTemplate from "~/components/templates/port-template"

export default function ProjectsPage() {
  return (
    <PortTemplate>
      <div className="depth-in flex flex-col gap-10">
        {PROJECTS.map((project, i) => (
          <ProjectPoster
            key={project.name}
            project={project}
            number={i + 1}
            total={PROJECTS.length}
          />
        ))}
        <SharedNetworks />
      </div>
    </PortTemplate>
  )
}
