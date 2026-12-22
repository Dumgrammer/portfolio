import type { ReactNode } from "react"

export default function CardGrid({
  className = "",
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`depth-in grid gap-8 sm:grid-cols-2 ${className}`}>{children}</div>
  )
}
