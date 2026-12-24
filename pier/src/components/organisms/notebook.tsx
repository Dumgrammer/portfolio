import { useEffect, useState, type ReactNode } from "react"
import Pages from "@/components/organisms/pages"

/** The notebook from the desk: the cover turns over, and there are two pages, or one on a narrow screen, to leaf through. */
export default function Notebook({ title, name, close, first, children }: { title: ReactNode; name: string; close: ReactNode; first: ReactNode; children: ReactNode }) {
  const [opening, setOpening] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setOpening(false), 1100)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="thing notebook" data-opening={opening ? "" : undefined}>
      <div className="sr-only">{title}</div>
      <Pages
        paper="notebook-page"
        group={1}
        parts={[
          <>
            {/* the heading itself is not on a page, since those come and go */}
            <p aria-hidden="true" className="thing-name">
              {name}
            </p>
            {first}
            {children}
            {/* the ship, as Karl would scribble it */}
            <svg className="notebook-sketch" viewBox="0 0 240 150" aria-hidden="true">
              <path d="M42 78c-3 24 8 42 34 43h104c22-1 34-17 37-41l-176-1M42 80C30 74 26 60 30 46M30 47C18 47 9 39 7 27c11-3 21 2 25 11 2-11 11-18 23-18 1 12-9 25-24 27" />
              <path d="M66 78V54h34v24M100 54h34v24M134 78V54h34v24M83 54V31h34v23M117 32h34v22M182 79V50h20v29M188 50V38h8v12" />
              <path d="M73 60v13M80 60v13M87 60v13M94 60v13M107 60v13M114 60v13M121 60v13M128 60v13M141 60v13M148 60v13M155 60v13M162 60v13M90 37v12M97 37v12M104 37v12M111 37v12M124 37v12M131 37v12M138 37v12M145 37v12" />
              <circle cx="196" cy="96" r="5" />
              <path d="M192 30c-4-6-10-7-15-4M193 28c1-8 6-12 13-11M8 128c9-8 16-8 24 0s16 8 24 0 16-8 24 0 16 8 24 0 16-8 24 0 16 8 24 0 16-8 24 0 16 8 24 0 14-8 22-2M40 142c8-7 15-7 22 0s15 7 22 0M130 141c8-7 15-7 22 0s15 7 22 0" />
            </svg>
          </>,
        ]}
      />
      <div className="notebook-lid">
        <div className="notebook-cover" />
      </div>
      <span className="notebook-ribbon" />
      {close}
    </div>
  )
}
