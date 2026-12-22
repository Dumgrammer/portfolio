import type { ReactNode } from "react"

export default function Brackets({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono text-g-blue">{"{"}</span>
      {children}
      <span className="font-mono text-g-green">{"}"}</span>
    </span>
  )
}
