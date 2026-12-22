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
    <div className={`frame bg-sheet/95 text-foam ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-mist/30 px-4 py-2 font-mono text-xs text-mist">
        <span className="min-w-0 truncate">{title}</span>
        {stamp ? <span className="stamp shrink-0">{stamp}</span> : null}
      </div>
      {children}
    </div>
  )
}
