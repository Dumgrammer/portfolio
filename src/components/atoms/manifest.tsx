import type { ReactNode } from "react"

/** Shipping paper: the surface for records such as jobs and awards. */
export default function Manifest({
  title,
  stamp,
  className = "",
  children,
}: {
  title: string
  /** Inked in the corner, like a customs stamp. */
  stamp?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`frame frame-paper bg-sheet text-ink ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-ink/35 px-4 py-2 font-mono text-xs font-bold">
        <span className="min-w-0 truncate">{title}</span>
        {stamp ? <span className="stamp shrink-0">{stamp}</span> : null}
      </div>
      {children}
    </div>
  )
}
