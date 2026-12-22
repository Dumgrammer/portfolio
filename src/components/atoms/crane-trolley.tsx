import Sprite from "@/components/atoms/sprite"

const ROWS = [
  "..kk........kk..",
  ".kddk......kddk.",
  "bbbbbbbbbbbbbbbb",
  "blllllllllllwwwb",
  "bssssssssssswwwb",
  "bbbbbbbbbbbbbbbb",
  "...k........k...",
]

/** Crane operator's cab, running along its rail. */
export default function CraneTrolley({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 7"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <Sprite
        rows={ROWS}
        palette={{
          k: "#0d1624",
          d: "#6b7f95",
          b: "#22384a",
          l: "#6f9cc4",
          s: "#3f658c",
          w: "#e3b566",
        }}
      />
    </svg>
  )
}
