import { Fragment } from "react"

/** Boxes and arrows for each path data takes through a project. */
export default function ArchitectureDiagram({ paths }: { paths: string[][] }) {
  return (
    <div role="group" aria-label="Architecture" className="space-y-2">
      {paths.map((path) => (
        <ol
          key={path.join()}
          className="flex flex-wrap items-center gap-1.5 font-mono text-[0.7rem] text-[#f1f6fb]"
        >
          {path.map((node, i) => (
            <Fragment key={node}>
              {i > 0 ? (
                <li aria-hidden="true" className="opacity-70">
                  →
                </li>
              ) : null}
              <li className="border border-white/35 bg-[#071222]/45 px-2 py-1">
                {node}
              </li>
            </Fragment>
          ))}
        </ol>
      ))}
    </div>
  )
}
