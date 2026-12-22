import { EXPERIENCE } from "@/data"
import ExperienceCard from "@/components/molecules/experience-card"
import PortTemplate from "@/components/templates/port-template"

export default function ExperiencePage() {
  return (
    <PortTemplate>
      <div className="depth-in flex flex-col gap-10">
        {EXPERIENCE.map((job, i) => (
          <ExperienceCard
            key={job.role + job.org}
            job={job}
            number={i + 1}
            total={EXPERIENCE.length}
          />
        ))}
      </div>
    </PortTemplate>
  )
}
