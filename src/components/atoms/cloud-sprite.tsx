import Sprite from "@/components/atoms/sprite"

const CLOUD = [
  "......####........",
  "....########.##...",
  "..##############..",
  ".################.",
  "##################",
  "##################",
  ".ssssssssssssssss.",
]

export default function CloudSprite({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <Sprite
      rows={CLOUD}
      palette={{ "#": "var(--cloud)", s: "var(--cloud-shade)" }}
      x={x}
      y={y}
    />
  )
}

