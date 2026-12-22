import CardGrid from "@/components/atoms/card-grid"
import ProjectCard from "@/components/molecules/project-card"
import ListingTemplate from "@/components/templates/listing-template"
import { PROJECTS } from "@/data"

export default function ProjectsPage() {
  return (
    <ListingTemplate
      title="All projects"
      command="docker ps"
      accent="red"
      intro="Selected builds across cloud SaaS, accounting platforms, attendance systems, and PWAs — with live demos and source where available."
    >
      <CardGrid>
        {PROJECTS.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </CardGrid>
    </ListingTemplate>
  )
}
