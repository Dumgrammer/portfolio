import { DOT, type Accent } from "@/data"

/** Square accent marker. */
export default function Dot({
  accent,
  className = "",
}: {
  accent: Accent
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2 w-2 shrink-0 ${DOT[accent]} ${className}`}
    />
  )
}
