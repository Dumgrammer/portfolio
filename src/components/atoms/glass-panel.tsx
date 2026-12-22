import type { ReactNode } from "react"

/** Frosted navy surface that floats over the 3D scene, in either theme. */
export default function GlassPanel({
  title,
  className = "",
  children,
}: {
  /** File name or command shown in the title bar. */
  title?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`glass ${className}`}>
      {title ? (
        <div className="flex items-center gap-2 border-b border-[#2496ed]/30 px-4 py-2 font-mono text-xs text-[#9fc4e6]">
          <span aria-hidden="true" className="h-2 w-2 bg-[#2496ed]" />
          {title}
        </div>
      ) : null}
      {children}
    </div>
  )
}
