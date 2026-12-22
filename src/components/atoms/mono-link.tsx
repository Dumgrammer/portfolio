import type { ReactNode } from "react"
import { Link } from "react-router-dom"

/** Quiet monospace link: "ALL PROJECTS", "BACK HOME". */
export default function MonoLink({
  to,
  className = "",
  children,
}: {
  to: string
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={`font-mono text-xs tracking-widest text-faint transition hover:text-ink ${className}`}
    >
      {children}
    </Link>
  )
}
