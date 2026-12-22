import type { ReactNode } from "react"

/** Pixel-framed terminal: the surface for anything Docker would print. */
export default function TerminalWindow({
  title,
  className = "",
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`frame bg-hull/95 text-foam ${className}`}>
      <div className="flex items-center gap-1.5 bg-rim px-3 py-2 font-mono text-xs">
        <span aria-hidden="true" className="h-2.5 w-2.5 bg-rust" />
        <span aria-hidden="true" className="h-2.5 w-2.5 bg-brass" />
        <span aria-hidden="true" className="h-2.5 w-2.5 bg-kelp" />
        <span className="ml-2 min-w-0 truncate">{title}</span>
      </div>
      {children}
    </div>
  )
}
