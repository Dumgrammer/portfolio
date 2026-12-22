import Sprite from "@/components/atoms/sprite"

/** Steel blues, so icons stay as quiet as the harbor. */
const PALETTE = {
  "#": "#a9c3dd",
  b: "#2496ed",
  l: "#8fb0d0",
  r: "#6d8cb0",
  y: "#a9c3dd",
  g: "#50709a",
  w: "#e4eef8",
  k: "#4b6890",
}

const ICONS = {
  harbor: [
    "....##.....",
    "...#..#....",
    "....##.....",
    "..######...",
    "....##.....",
    "....##.....",
    "#...##...#.",
    "##..##..##.",
    ".#..##..#..",
    "..######...",
    "....##.....",
  ],
  build: [
    "...y.......",
    "..yyyyyyyyy",
    ".y.y.....k.",
    "yyyyyyyy.k.",
    "...y.....k.",
    "...y....bbb",
    "...y....blb",
    "...y....bbb",
    "...y.......",
    "..yyy......",
    ".yyyyy.....",
  ],
  images: [
    "...........",
    "....rrr....",
    "....rrr....",
    "....rrr....",
    ".bbb.yyy...",
    ".bbb.yyy...",
    ".bbb.yyy...",
    "ggg.bbb.rrr",
    "ggg.bbb.rrr",
    "ggg.bbb.rrr",
    "...........",
  ],
  certified: [
    "...yyyyy...",
    "..yywwwyy..",
    ".yywwwwwyy.",
    ".ywwwwwkwy.",
    ".ywkwwkwwy.",
    ".ywwkkwwwy.",
    ".yywwwwwyy.",
    "..yywwwyy..",
    "..byyyyyb..",
    "..bb...bb..",
    "..b.....b..",
  ],
  network: [
    "..k....k...",
    "..k....k...",
    ".rrrrrrrr..",
    ".rrrrrrrr..",
    ".rrrrrrrr..",
    "..rrrrrr...",
    "...rrrr....",
    "....kk.....",
    "....kk.....",
    "....kkkkk..",
    "........kkk",
  ],
  cloud: [
    "...........",
    "....lll....",
    "...lllll...",
    ".llllllll..",
    "lllllllllll",
    "lllllllllll",
    ".lllllllll.",
    "...........",
    "..b..b..b..",
    ".b..b..b...",
    "...........",
  ],
  sun: [
    ".....y.....",
    ".y...y...y.",
    "...........",
    "...yyyyy...",
    "...yyyyy...",
    "yy.yyyyy.yy",
    "...yyyyy...",
    "...yyyyy...",
    "...........",
    ".y...y...y.",
    ".....y.....",
  ],
  moon: [
    "...........",
    "...www.....",
    "..www......",
    ".wwww......",
    ".wwww......",
    ".wwwww.....",
    ".wwwwwww.w.",
    "..wwwwwwww.",
    "...wwwwww..",
    "...........",
    "...........",
  ],
}

export type PixelIconName = keyof typeof ICONS

/** 11 × 11 icon . */
export default function PixelIcon({
  name,
  className = "h-[22px] w-[22px]",
}: {
  name: PixelIconName
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 11 11"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <Sprite rows={ICONS[name]} palette={PALETTE} />
    </svg>
  )
}
