import type { ReactNode } from "react"
import type { Accent } from "@/data"
import { ACCENT } from "@/ports"

const VARIANTS = {
  /** Framed label: project type, employer, status */
  tag: "px-chip px-3 py-1 font-mono text-xs",
  /** Small framed label on gallery cards */
  badge: "px-chip shrink-0 px-2.5 py-1 font-mono text-[0.65rem] font-semibold",
  /** Square framed label that leads a list row */
  square:
    "px-chip flex h-11 w-11 shrink-0 items-center justify-center font-mono text-[0.65rem] font-bold",
  /** Framed tech stack item */
  tech: "px-chip px-3.5 py-1.5 text-sm font-medium transition hover:bg-surface",
  /** Frameless project dependency */
  layer: "px-2.5 py-1 font-mono text-xs text-muted",
}

export default function Chip({
  variant,
  accent,
  className = "",
  children,
}: {
  variant: keyof typeof VARIANTS
  /** Tints the chip; neutral when omitted. */
  accent?: Accent
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={`${VARIANTS[variant]} ${accent ? ACCENT[accent].soft : "bg-paper"} ${className}`}
    >
      {children}
    </span>
  )
}
