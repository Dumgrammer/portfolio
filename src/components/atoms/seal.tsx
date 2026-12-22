import type { Accent } from "@/data"
import Sprite from "@/components/atoms/sprite"
import { SHADES } from "@/shades"

const ROWS = [
  ".....ooooo.....",
  "...oolllllloo..",
  "..olllbbbbbbo..",
  ".ollbbdddddbbo.",
  ".olbbdwwwwwdbo.",
  "olbbdwwwwwwwdbo",
  "olbdwwwwwwcwdbo",
  "olbdwcwwwccwdbo",
  "olbdwccwccwwdbo",
  "olbdwwcccwwwdbo",
  "olbbdwwcwwwwdbo",
  ".obbbdwwwwwdbo.",
  ".obbbbdddddbbo.",
  "..obbbbbbbbbo..",
  "..rrooooooorr..",
  "..rrr.....rrr..",
  "..rrrr...rrrr..",
  "..rrr.....rrr..",
  "..rr.......rr..",
]

/** Wax-and-ribbon seal: the mark of a verified certificate. */
export default function Seal({
  accent,
  className = "",
}: {
  accent: Accent
  className?: string
}) {
  const { base, dark, light } = SHADES[accent]
  return (
    <svg
      viewBox="0 0 15 19"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <Sprite
        rows={ROWS}
        palette={{
          o: "#101c2b",
          l: light,
          b: base,
          d: dark,
          w: "#dfe7ee",
          c: "#2f5e8c",
          r: dark,
        }}
      />
    </svg>
  )
}
