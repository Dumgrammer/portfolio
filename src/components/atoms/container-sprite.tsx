import type { Accent } from "@/data"
import { SHADES } from "@/shades"

const OUTLINE = "#1a2733"

/** A 20x10 corrugated shipping container. */
export default function ContainerSprite({
  accent,
  x = 0,
  y = 0,
}: {
  accent: Accent
  x?: number
  y?: number
}) {
  const c = SHADES[accent]
  return (
    <g>
      <rect x={x} y={y} width={20} height={10} fill={OUTLINE} />
      <rect x={x + 1} y={y + 1} width={18} height={8} fill={c.base} />
      <rect x={x + 1} y={y + 1} width={18} height={1} fill={c.light} />
      {[3, 5, 7, 9, 11, 13, 15].map((dx) => (
        <rect
          key={dx}
          x={x + dx + 1}
          y={y + 3}
          width={1}
          height={5}
          fill={c.dark}
        />
      ))}
    </g>
  )
}

