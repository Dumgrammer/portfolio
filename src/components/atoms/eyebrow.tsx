import type { ReactNode } from "react"

/** Tiny uppercase label above a group of controls or links. */
export default function Eyebrow({
  className = "",
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={`font-mono text-[0.65rem] uppercase tracking-[0.12em] text-faint ${className}`}
    >
      {children}
    </div>
  )
}
