import Sprite from "@/components/atoms/sprite"

const PALETTE = {
  "#": "currentColor",
  b: "#2496ed",
  l: "#7cc4ff",
  r: "#d2543f",
  y: "#e6ab3c",
  g: "#3f9c66",
  w: "#fdf3d8",
  k: "#1b2a3a",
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

/** 11 × 11 icon drawn in the harbor's colours. */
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
