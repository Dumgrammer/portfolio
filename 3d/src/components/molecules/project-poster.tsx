import type { ReactNode } from "react"
import ProjectArt from "@/components/atoms/project-art"
import type { Accent, Project } from "@/data"

/** Printing inks: the sheet, the art block, and the bright spot colour. */
const INKS: Record<Accent, { sheet: string; block: string; spot: string }> = {
  blue: { sheet: "#0f2540", block: "#264a75", spot: "#7cc4ff" },
  green: { sheet: "#122c25", block: "#2c5642", spot: "#7fdcb4" },
  yellow: { sheet: "#322611", block: "#86642a", spot: "#ffd07a" },
  red: { sheet: "#351a18", block: "#70372d", spot: "#ffa893" },
}

/** The sheet pasted on a container's side. Fills whatever box it is given. */
export default function ProjectPoster({
  project,
  children,
}: {
  project: Project
  /** Details, when the poster is large enough to hold them. */
  children?: ReactNode
}) {
  const ink = INKS[project.accent]
  return (
    <div
      className="@container flex h-full w-full overflow-hidden text-[#f3ecd9]"
      style={{ background: ink.sheet }}
    >
      <div
        className="flex w-[38%] shrink-0 items-center justify-center overflow-hidden"
        style={{ background: ink.block }}
      >
        {project.preview ? (
          <img
            src={project.preview}
            alt={`${project.name} home page`}
            width={800}
            height={450}
            className="h-full w-full object-cover object-left-top"
          />
        ) : (
          <ProjectArt name={project.name} color={ink.spot} className="h-[72%] w-[80%]" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center px-[3.2cqw]">
        <h2 className="font-display text-[8cqw] leading-[0.9] @min-[860px]:text-[4.6cqw]">
          {project.name}
        </h2>
        <p
          className="mt-[1cqw] font-mono text-xs @min-[860px]:text-sm"
          style={{ color: ink.spot }}
        >
          {project.tag}
        </p>
        {children}
      </div>
    </div>
  )
}
