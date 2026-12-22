import Sprite from "@/components/atoms/sprite"

const MINI_WHALE = [
  "................",
  "......ss........",
  ".#....ss........",
  ".#.#..ssttss....",
  "######ssttss....",
  ".##.rrggyybbrr..",
  ".llllllllllllll.",
  "..#############.",
  "...############.",
  "....dddddddddd..",
  "......dddddd....",
]

/** Small whale used as the site mark. */
export default function WhaleMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 11"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <Sprite
        rows={MINI_WHALE}
        palette={{
          "#": "#1f74b4",
          l: "#5fb0e6",
          d: "#15558a",
          r: "#a34c3d",
          y: "#c4923f",
          g: "#4d7d62",
          b: "#4f73a8",
          s: "#a9c3d2",
          t: "#8aa9bb",
        }}
      />
    </svg>
  )
}

