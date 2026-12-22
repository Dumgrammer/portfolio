import { Link } from "react-router-dom"
import TerminalWindow from "@/components/atoms/terminal-window"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { PROJECTS } from "@/data"
import { hoverContainer } from "@/story/signals"
import { IMAGES } from "@/story/stages"
import { CARGO } from "@/world/cargo"

/** Every project container on deck, listed the way Docker would. */
export default function ImagesScene() {
  return (
    <Scene stage={IMAGES} label="Projects">
      <Panel show={[0.08, 0.74]}>
        <TerminalWindow title="docker images">
          <h2 className="px-4 pt-4 font-display text-4xl leading-none">Projects</h2>
          <p className="px-4 pb-3 pt-2 text-sm text-mist">
            Pick a container here or on the whale to bring it over.
          </p>
          <ul className="pb-2 font-mono text-sm">
            {PROJECTS.map((project, i) => (
              <li key={project.name}>
                <Link
                  to={CARGO[i].to}
                  onPointerEnter={() => hoverContainer(i)}
                  onPointerLeave={() => hoverContainer(-1)}
                  onFocus={() => hoverContainer(i)}
                  onBlur={() => hoverContainer(-1)}
                  className="flex items-baseline justify-between gap-3 px-4 py-2 transition hover:bg-dock/30"
                >
                  <span>{CARGO[i].tag}</span>
                  <span className="shrink-0 text-xs text-mist">{project.stack[0]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </TerminalWindow>
      </Panel>
    </Scene>
  )
}
