import type { Accent } from "@/data"
import { ACCENT } from "~/ports"

const SIZES = { sm: "h-2 w-2", md: "h-3 w-3" }

/** Square accent marker. */
export default function Dot({
  accent,
  size = "md",
  className = "",
}: {
  accent: Accent
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <span
      className={`shrink-0 ${SIZES[size]} ${ACCENT[accent].dot} ${className}`}
    />
  )
}
