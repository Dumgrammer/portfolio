import { Fragment } from "react"

/** Boxes and arrows for each path data takes through a project. */
export default function ArchitectureDiagram({ paths }: { paths: string[][] }) {
  return (
    <div role="group" aria-label="Architecture" className="space-y-3">
      {paths.map((path) => (
        <ol
          key={path.join()}
          className="flex flex-wrap items-center gap-x-2 gap-y-2.5 font-mono text-xs"
        >
          {path.map((node, i) => (
            <Fragment key={node}>
              {i > 0 ? (
                <li aria-hidden="true" className="text-faint">
                  →
                </li>
              ) : null}
              <li className="px-chip bg-paper px-2.5 py-1">{node}</li>
            </Fragment>
          ))}
        </ol>
      ))}
    </div>
  )
}
