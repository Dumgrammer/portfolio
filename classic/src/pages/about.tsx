import { STATS } from "@/data"
import StatCard from "~/components/molecules/stat-card"
import DockerTerminal from "~/components/organisms/docker-terminal"
import PortTemplate from "~/components/templates/port-template"

export default function AboutPage() {
  return (
    <PortTemplate>
      <div data-stop="Terminal">
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STATS.map((stat) => (
            <StatCard key={stat.v} stat={stat} />
          ))}
        </div>
        <DockerTerminal />
      </div>
    </PortTemplate>
  )
}
