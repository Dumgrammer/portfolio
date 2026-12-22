import type { Accent } from "@/data"

/** Shade ramp per accent, used wherever a shipping container is drawn. */
const CONTAINER_SHADES: Record<
  Accent,
  { base: string; dark: string; light: string }
> = {
  blue: { base: "#3f658c", dark: "#2c4966", light: "#7d9ab8" },
  red: { base: "#9a4a3c", dark: "#6f3329", light: "#c98374" },
  green: { base: "#4d7660", dark: "#365645", light: "#86a893" },
  yellow: { base: "#bd8d3e", dark: "#8b652a", light: "#deba78" },
}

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
  const c = CONTAINER_SHADES[accent]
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

