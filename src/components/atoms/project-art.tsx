import Sprite from "@/components/atoms/sprite"

const LEDGER = [
  ".......oo.......",
  ".....oooooo.....",
  "...oooo##oooo...",
  ".oooooooooooooo.",
  ".==============.",
  "..oo.oo..oo.oo..",
  "..oo.oo..oo.oo..",
  "..oo.oo..oo.oo..",
  "..oo.oo..oo.oo..",
  "..oo.oo..oo.oo..",
  ".==============.",
  "oooooooooooooooo",
]
const CARD = [
  ".............=..",
  "...........=..=.",
  ".........=..=.=.",
  "..........=.=.=.",
  "...........=..=.",
  "ooooooooooo..=..",
  "o#########o.....",
  "o##oo#####o.....",
  "o##oo#===#o.....",
  "o#oooo####o.....",
  "o#oooo#==#o.....",
  "ooooooooooo.....",
]
const TOOTH = [
  "....ooo..ooo....",
  "...oooooooooo...",
  "..oo=ooooooooo..",
  "..o==ooooooooo..",
  "..o=oooooooooo..",
  "..oooooooooooo..",
  "...oooooooooo...",
  "...oooooooooo...",
  "...oooo..oooo...",
  "...ooo....ooo...",
  "...ooo....ooo...",
  "....o......o....",
]
const SHIELD = [
  ".......oo.......",
  ".....oooooo.....",
  "..oooo####oooo..",
  "..o##########o..",
  "..o####=#####o..",
  "..o####==####o..",
  "..o===#=#=###o..",
  "..o##===#====o..",
  "...o###=####o...",
  "....o##=###o....",
  ".....oo##oo.....",
  ".......oo.......",
]

const ART: Record<string, string[]> = {
  "Provident Loan System": LEDGER,
  "LASC RFID": CARD,
  Smile: TOOTH,
  SentinelStream: SHIELD,
}

/** Poster illustration for projects without a screenshot. */
export default function ProjectArt({
  name,
  color,
  className = "",
}: {
  name: string
  color: string
  className?: string
}) {
  const rows = ART[name]
  if (!rows) return null
  return (
    <svg
      viewBox="0 0 16 12"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <Sprite rows={rows} palette={{ o: "#f3ecd9", "=": color, "#": "#0a1829" }} />
    </svg>
  )
}
