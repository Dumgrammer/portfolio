import Sprite from "@/components/atoms/sprite"

const MINI_WHALE = [
  ".....rryy.......",
  ".....rryy.......",
  "..bbbggrr.......",
  "..bbbggrr....#.#",
  "..bbbggrr....###",
  ".###########..#.",
  "#############.#.",
  "#o#############.",
  "##############..",
  "wwww#########...",
  ".wwwwww#####....",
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
          "#": "#2f8fe0",
          w: "#bfe3ff",
          o: "#10203a",
          r: "#ea4335",
          y: "#fbbc04",
          g: "#34a853",
          b: "#4285f4",
        }}
      />
    </svg>
  )
}

