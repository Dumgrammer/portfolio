import ArchitectureDiagram from "@/components/molecules/architecture-diagram"
import type { Project } from "@/data"

/** What the project does, how it is wired, and where to see it. */
export default function ProjectDetails({ project }: { project: Project }) {
  const isSource = project.href.includes("github.com")
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#eef3f7]">{project.blurb}</p>
      <ArchitectureDiagram paths={project.architecture} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a
          href={project.href}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 bg-[#2496ed] px-4 py-2 font-mono text-sm font-bold text-[#04101f] transition hover:bg-[#7cc4ff]"
        >
          {isSource ? "View on GitHub" : "Open live site"}
        </a>
        <p className="min-w-0 flex-1 font-mono text-[0.7rem] leading-relaxed text-[#d5e2ee]">
          {project.stack.join(" · ")}
        </p>
      </div>
    </div>
  )
}
