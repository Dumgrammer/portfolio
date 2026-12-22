import Float from "@/components/atoms/float"
import Raft from "@/components/atoms/raft"
import Slot from "@/components/atoms/slot"
import DockerTerminal from "@/components/organisms/docker-terminal"
import PortScene from "@/components/organisms/port-scene"
import { STATS } from "@/data"
import { beat } from "@/story/route"

/** The short version, one sign after another, and a terminal that works. */
export default function AboutScene() {
  return (
    <PortScene path="/about">
      <Slot>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-5">
          {STATS.map((stat, i) => (
            <li key={stat.v}>
              <Float beat={beat("stats")} turn={i} className="h-full">
                <Raft turn={i}>
                  <div className="p-4 sm:p-5">
                    <p className="font-display text-2xl leading-none sm:text-3xl">{stat.k}</p>
                    <p className="mt-1.5 text-xs text-muted sm:text-sm">{stat.v}</p>
                  </div>
                </Raft>
              </Float>
            </li>
          ))}
        </ul>
      </Slot>
      <Slot className="max-w-lg">
        <Float beat={beat("terminal")}>
          <DockerTerminal />
        </Float>
      </Slot>
    </PortScene>
  )
}
