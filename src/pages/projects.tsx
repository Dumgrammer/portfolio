import CardGrid from "@/components/atoms/card-grid"
import ProjectCard from "@/components/molecules/project-card"
import PortTemplate from "@/components/templates/port-template"
import { PROJECTS } from "@/data"

export default function ProjectsPage() {
  return (
    <PortTemplate>
      <CardGrid>
        {PROJECTS.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </CardGrid>
    </PortTemplate>
  )
}
