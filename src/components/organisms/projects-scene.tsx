import { Link } from "react-router-dom"
import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import TerminalWindow from "@/components/atoms/terminal-window"
import ProjectPoster from "@/components/molecules/project-poster"
import PortScene from "@/components/organisms/port-scene"
import { projectId, PROJECTS } from "@/data"
import { SHARED_TECH } from "@/network"
import { beat } from "@/story/route"
import { pointAtCrate, traceTech } from "@/story/signals"
import { CARGO } from "@/world/cargo"

/** Projects are containers on the ship; each comes over to show its poster. */
export default function ProjectsScene() {
  return (
    <PortScene path="/projects">
      <Slot>
        <Float beat={beat("images")}>
          <TerminalWindow title="docker images">
            <p className="px-4 pb-2 pt-4 text-sm leading-relaxed text-[#a9bfd9]">
              Pick a container here or on the whale to bring it over.
            </p>
            <ul className="pb-2 font-mono text-sm">
              {PROJECTS.map((project, i) => (
                <li key={project.name}>
                  <Link
                    to={CARGO[i].to}
                    onPointerEnter={() => pointAtCrate(i)}
                    onPointerLeave={() => pointAtCrate(-1)}
                    onFocus={() => pointAtCrate(i)}
                    onBlur={() => pointAtCrate(-1)}
                    className="flex items-baseline justify-between gap-3 px-4 py-2.5 transition hover:bg-[#1b2c4a]"
                  >
                    <span>{CARGO[i].tag}</span>
                    <span className="shrink-0 text-xs text-[#a9bfd9]">{project.stack[0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </TerminalWindow>
        </Float>
      </Slot>

      {PROJECTS.map((project, i) => (
        <Slot key={project.name} className="max-w-[50rem]">
          <div className="poster-berth">
            <ProjectPoster
              project={project}
              index={i}
              total={PROJECTS.length}
              at={beat(projectId(project.name)).at}
            />
          </div>
        </Slot>
      ))}

      <Slot>
        <Float beat={beat("networks")}>
          <TerminalWindow title="docker network inspect projects">
            <h3 className="px-4 pt-4 font-display text-3xl leading-none">Everything connects</h3>
            <p className="px-4 pb-2 pt-2 text-sm leading-relaxed text-[#a9bfd9]">
              Every cable on the whale is technology two projects share. Pick one
              to trace it.
            </p>
            <ul className="pb-2">
              {SHARED_TECH.map(({ tech, projects }) => (
                <li key={tech}>
                  <button
                    type="button"
                    onPointerEnter={() => traceTech(tech)}
                    onPointerLeave={() => traceTech(null)}
                    onFocus={() => traceTech(tech)}
                    onBlur={() => traceTech(null)}
                    onClick={() => traceTech(tech)}
                    className="flex w-full cursor-pointer items-baseline gap-4 px-4 py-2 text-left transition hover:bg-[#1b2c4a]"
                  >
                    <span className="w-20 shrink-0 font-mono text-sm">{tech}</span>
                    <span className="text-xs leading-relaxed text-[#a9bfd9]">
                      {projects.map((p) => PROJECTS[p].name).join(", ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </TerminalWindow>
        </Float>
      </Slot>
    </PortScene>
  )
}
