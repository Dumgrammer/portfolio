import ContainerSprite from "~/components/atoms/container-sprite"
import type { Accent } from "@/data"

export default function ContainerIcon({
  accent,
  className = "",
}: {
  accent: Accent
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 20 10"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <ContainerSprite accent={accent} />
    </svg>
  )
}
