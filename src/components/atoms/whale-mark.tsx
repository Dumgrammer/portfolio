import Sprite from "@/components/atoms/sprite"

const MINI_WHALE = [
  ".....rryy.......",
  ".....rryy.......",
  "..bbbggrr.......",
  "..bbbggrr..#..#.",
  "..bbbggrr...##..",
  ".llllllllll.#...",
  "###########.##..",
  "##############..",
  "#############...",
  ".ddddddddd......",
  "...ddddd........",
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
          "#": "#41607a",
          l: "#7f9cad",
          d: "#2c4559",
          r: "#9a4a3c",
          y: "#bd8d3e",
          g: "#4d7660",
          b: "#3f658c",
        }}
      />
    </svg>
  )
}

