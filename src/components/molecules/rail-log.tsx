import type { ReactNode } from "react"

/**
 * The captain's log at the end of the mooring rail: a brass square apart from
 * the sections, since it opens pages of its own. `link` renders the anchor, so
 * each site can use its own router or a plain link.
 */
export default function RailLog({
  link,
}: {
  link: (props: { className: string; "aria-label": string; children: ReactNode }) => ReactNode
}) {
  return link({
    className: "rail-stop rail-log",
    "aria-label": "Captain's log",
    children: (
      <>
        <span aria-hidden="true" className="rail-dot" />
        <span aria-hidden="true" className="rail-tag">
          <span className="rail-path">/log</span> Captain&apos;s log
        </span>
      </>
    ),
  })
}
