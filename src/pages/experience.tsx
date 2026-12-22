import ExperienceCard from "@/components/molecules/experience-card"
import PortTemplate from "@/components/templates/port-template"
import { EXPERIENCE } from "@/data"

export default function ExperiencePage() {
  return (
    <PortTemplate>
      <div className="depth-in flex flex-col gap-8">
        {EXPERIENCE.map((job) => (
          <ExperienceCard key={job.role + job.org} job={job} />
        ))}
      </div>
    </PortTemplate>
  )
}
