import type { Accent } from "@/data"

/** Shade ramp per accent, used wherever a shipping container is drawn. */
const CONTAINER_SHADES: Record<
  Accent,
  { base: string; dark: string; light: string }
> = {
  blue: { base: "#4285f4", dark: "#2a5fc0", light: "#86b2ff" },
  red: { base: "#ea4335", dark: "#b32a1f", light: "#ff8478" },
  green: { base: "#34a853", dark: "#207a39", light: "#74d08c" },
  yellow: { base: "#fbbc04", dark: "#c28a00", light: "#ffdc70" },
}

const OUTLINE = "#10203a"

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

