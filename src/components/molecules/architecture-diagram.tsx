import { Fragment } from "react"

/** Boxes and arrows for each path data takes through a project. */
export default function ArchitectureDiagram({ paths }: { paths: string[][] }) {
  return (
    <div className="space-y-2.5">
      {paths.map((path) => (
        <ol
          key={path.join()}
          className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 font-mono text-[0.7rem] text-[#d9ebfb]"
        >
          {path.map((node, i) => (
            <Fragment key={node}>
              {i > 0 ? (
                <li aria-hidden="true" className="text-[#58b1f5]">
                  →
                </li>
              ) : null}
              <li className="border border-[#2496ed]/60 bg-[#2496ed]/15 px-2 py-1">
                {node}
              </li>
            </Fragment>
          ))}
        </ol>
      ))}
    </div>
  )
}
