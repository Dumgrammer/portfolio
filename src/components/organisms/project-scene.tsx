import GlassPanel from "@/components/atoms/glass-panel"
import ArchitectureDiagram from "@/components/molecules/architecture-diagram"
import Scene from "@/components/molecules/scene"
import type { Project } from "@/data"
import { FIRST_PROJECT } from "@/story/stages"
import { CARGO } from "@/world/cargo"

const Label = ({ children }: { children: string }) => (
  <h3 className="mb-1.5 font-mono text-xs text-[#8fbfe6]">{children}</h3>
)

/** Inside a running container: preview, architecture, stack, and links. */
export default function ProjectScene({
  project,
  index,
}: {
  project: Project
  index: number
}) {
  const isSource = project.href.includes("github.com")

  return (
    <Scene stage={FIRST_PROJECT + index} show={[0.24, 0.52]} align="center">
      <GlassPanel
        title={`${CARGO[index].tag} — running`}
        className="mx-auto max-w-3xl"
      >
        <div
          className={`grid gap-4 p-4 sm:gap-6 sm:p-6 ${
            project.preview ? "sm:grid-cols-[1fr_1.1fr]" : ""
          }`}
        >
          {project.preview ? (
            <img
              src={project.preview}
              alt={`${project.name} home page`}
              width={800}
              height={450}
              loading="lazy"
              className="h-32 w-full border border-[#2496ed]/40 object-cover object-top sm:h-full"
            />
          ) : null}
          <div>
            <h2 className="font-display text-4xl leading-none text-white">
              {project.name}
            </h2>
            <p className="mt-1 font-mono text-xs text-[#8ccbfb]">{project.tag}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#cfe0f0]">
              {project.blurb}
            </p>
            <a
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block bg-[#2496ed] px-4 py-2 font-mono text-sm font-bold text-[#04101f] transition hover:bg-[#58b1f5]"
            >
              {isSource ? "View on GitHub" : "Open live site"}
            </a>
          </div>
        </div>
        <div className="grid gap-4 border-t border-[#2496ed]/30 p-4 sm:grid-cols-[1.4fr_1fr] sm:gap-6 sm:p-6">
          <div>
            <Label>Architecture</Label>
            <ArchitectureDiagram paths={project.architecture} />
          </div>
          <div>
            <Label>Layers</Label>
            <p className="font-mono text-xs leading-relaxed text-[#e4f0fb]">
              {project.stack.join(" · ")}
            </p>
          </div>
        </div>
      </GlassPanel>
    </Scene>
  )
}
