import { useNavigate } from "react-router-dom"
import GlassPanel from "@/components/atoms/glass-panel"
import Scene from "@/components/molecules/scene"
import { PROJECTS } from "@/data"
import { hoverContainer } from "@/story/signals"
import { FIRST_PROJECT, goToStage, IMAGES_STAGE } from "@/story/stages"
import { CARGO } from "@/world/cargo"

/** Every container on deck, listed the way Docker would. */
export default function ImagesScene() {
  const navigate = useNavigate()

  return (
    <Scene stage={IMAGES_STAGE} show={[0.08, 0.5]}>
      <GlassPanel title="docker images" className="max-w-md">
        <h2 className="px-4 pt-3 font-display text-3xl text-white">On deck</h2>
        <p className="px-4 pb-2 text-sm text-[#b9cee2]">
          Pick a container here or on the whale to bring it over.
        </p>
        <ul className="pb-2 font-mono text-xs">
          {CARGO.map((cargo, i) => {
            const project = PROJECTS[i]
            return (
              <li key={cargo.to}>
                <button
                  type="button"
                  onPointerEnter={() => hoverContainer(i)}
                  onPointerLeave={() => hoverContainer(-1)}
                  onFocus={() => hoverContainer(i)}
                  onBlur={() => hoverContainer(-1)}
                  onClick={() =>
                    project ? goToStage(FIRST_PROJECT + i) : navigate(cargo.to)
                  }
                  className="flex w-full cursor-pointer items-baseline justify-between gap-3 px-4 py-1.5 text-left text-[#e4f0fb] transition hover:bg-[#2496ed]/25"
                >
                  <span>{cargo.tag}</span>
                  <span className="shrink-0 text-[#8fa9c4]">
                    {project ? project.stack[0] : "page"}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </GlassPanel>
    </Scene>
  )
}
