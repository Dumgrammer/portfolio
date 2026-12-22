import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import ExperienceCard from "@/components/molecules/experience-card"
import PortScene from "@/components/organisms/port-scene"
import { EXPERIENCE } from "@/data"
import { beat } from "@/story/route"

/** One job at a time, along the city quay. */
export default function ExperienceScene() {
  return (
    <PortScene path="/experience">
      {EXPERIENCE.map((job, i) => (
        <Slot key={job.org}>
          <Float beat={beat(`job-${i}`)}>
            <ExperienceCard job={job} number={i + 1} total={EXPERIENCE.length} />
          </Float>
        </Slot>
      ))}
    </PortScene>
  )
}
