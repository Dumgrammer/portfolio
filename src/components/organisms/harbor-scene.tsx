import CloudSprite from "@/components/atoms/cloud-sprite"
import ContainerSprite from "@/components/atoms/container-sprite"
import Sprite from "@/components/atoms/sprite"
import { PROJECTS } from "@/data"

const WHALE = "#2f8fe0"
const WHALE_DARK = "#1f6bb3"
const WHALE_LIGHT = "#6bb8f5"
const BELLY = "#cfeaff"
const INK = "#10203a"

/** Body silhouette as [y, xStart, xEnd] runs; the deck is flat at y = 0. */
const BODY: [number, number, number][] = [
  [0, 16, 82],
  [1, 11, 85],
  [2, 9, 87],
  [3, 8, 88],
  [4, 8, 89],
  [5, 8, 89],
  [6, 9, 90],
  [7, 9, 90],
  [8, 10, 90],
  [9, 12, 90],
  [10, 14, 89],
  [11, 17, 88],
  [12, 20, 86],
  [13, 24, 83],
  [14, 29, 78],
]

const TAIL = [
  "##........##......",
  "####....####......",
  ".##########.......",
  "..########........",
  "....####..........",
  "....####..........",
  "....####..........",
  "....#####.........",
  "....#####.........",
  "....######........",
  "....########......",
  "....##########....",
  ".....###########..",
]

/** Deck slots: three containers on the bottom row, two on top. */
const SLOTS = [
  { x: 17, y: -10 },
  { x: 38, y: -10 },
  { x: 59, y: -10 },
  { x: 27, y: -20 },
  { x: 48, y: -20 },
]

function Whale() {
  return (
    <g transform="translate(68 53)">
      <g className="px-spout">
        <rect x={84} y={-9} width={1} height={8} fill="var(--foam)" />
        <rect x={81} y={-10} width={3} height={1} fill="var(--foam)" />
        <rect x={85} y={-10} width={3} height={1} fill="var(--foam)" />
        <rect x={80} y={-9} width={1} height={2} fill="var(--foam)" />
        <rect x={88} y={-9} width={1} height={2} fill="var(--foam)" />
      </g>
      <Sprite rows={TAIL} palette={{ "#": WHALE }} x={2} y={-11} />
      {BODY.map(([y, a, b]) => (
        <rect key={y} x={a} y={y} width={b - a} height={1} fill={WHALE} />
      ))}
      <rect x={16} y={0} width={66} height={1} fill={WHALE_LIGHT} />
      <rect x={58} y={9} width={32} height={1} fill={BELLY} />
      <rect x={50} y={10} width={39} height={1} fill={BELLY} />
      <rect x={46} y={11} width={42} height={4} fill={BELLY} />
      <rect x={52} y={7} width={8} height={2} fill={WHALE_DARK} />
      <rect x={49} y={9} width={8} height={2} fill={WHALE_DARK} />
      <rect x={78} y={3} width={3} height={3} fill={INK} />
      <rect x={79} y={3} width={1} height={1} fill="#ffffff" />
      <rect x={83} y={7} width={7} height={1} fill={INK} />
      <rect x={82} y={6} width={1} height={1} fill={INK} />
      {PROJECTS.slice(0, SLOTS.length).map((p, i) => (
        <a
          key={p.name}
          href={p.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open project ${p.name}`}
          className="px-crate"
        >
          <title>{p.name}</title>
          <ContainerSprite accent={p.accent} x={SLOTS[i].x} y={SLOTS[i].y} />
        </a>
      ))}
    </g>
  )
}

function Crane() {
  return (
    <g>
      <rect x={186} y={65} width={54} height={19} fill="#6b7890" />
      <rect x={186} y={65} width={54} height={2} fill="#a3afc2" />
      {[192, 206, 220, 234].map((x) => (
        <rect key={x} x={x} y={69} width={3} height={15} fill="#4b566c" />
      ))}
      {/* legs and bracing */}
      <rect x={204} y={22} width={3} height={43} fill="#ea4335" />
      <rect x={220} y={22} width={3} height={43} fill="#ea4335" />
      <rect x={207} y={34} width={13} height={2} fill="#b32a1f" />
      <rect x={207} y={48} width={13} height={2} fill="#b32a1f" />
      {/* boom */}
      <rect x={170} y={19} width={66} height={3} fill="#ea4335" />
      <rect x={170} y={21} width={66} height={1} fill="#b32a1f" />
      <rect x={211} y={10} width={3} height={9} fill="#ea4335" />
      <rect x={228} y={22} width={7} height={5} fill="#6b7890" />
      <rect x={207} y={24} width={7} height={6} fill="#ffdc70" />
      {/* nested viewport clips the cables at the boom while they retract */}
      <svg x={170} y={22} width={34} height={40}>
        <g className="px-hoist">
          <rect x={11} y={-10} width={1} height={22} fill="#8696b0" />
          <rect x={20} y={-10} width={1} height={22} fill="#8696b0" />
          <ContainerSprite accent="green" x={6} y={12} />
        </g>
      </svg>
      <ContainerSprite accent="blue" x={218} y={55} />
      <ContainerSprite accent="yellow" x={190} y={55} />
    </g>
  )
}

function Lighthouse() {
  return (
    <g>
      <rect x={4} y={61} width={34} height={8} fill="#4b566c" />
      <rect x={9} y={58} width={24} height={3} fill="#6b7890" />
      {[30, 37, 44, 51].map((y, i) => (
        <rect
          key={y}
          x={16 - Math.floor(i / 2)}
          y={y}
          width={9 + Math.floor(i / 2) * 2}
          height={7}
          fill={i % 2 ? "#ffffff" : "#ea4335"}
        />
      ))}
      <rect x={14} y={28} width={13} height={2} fill={INK} />
      <rect className="px-lamp" x={17} y={22} width={7} height={6} fill="#ffdc70" />
      <rect x={16} y={20} width={9} height={2} fill="#b32a1f" />
      <rect x={18} y={18} width={5} height={2} fill="#b32a1f" />
    </g>
  )
}

/** One wave strip, wider than the scene so it can scroll by one 16px tile. */
function Waves({
  y,
  fill,
  className,
}: {
  y: number
  fill: string
  className: string
}) {
  let d = ""
  for (let x = -16; x < 272; x += 16) {
    d += `M${x} ${y + 2}h2v-1h2v-1h5v1h2v1h5v24h-16z`
  }
  return <path className={className} d={d} fill={fill} />
}

export default function HarborScene() {
  return (
    <svg
      viewBox="0 0 240 84"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      className="block h-56 w-full sm:h-auto"
      role="group"
      aria-label="Pixel-art harbor: a whale carrying one shipping container per project"
    >
      <rect width={240} height={84} fill="var(--sky)" />
      <rect y={40} width={240} height={44} fill="var(--sky-low)" />
      <g className="px-stars" fill="#ffffff">
        {[
          [48, 8],
          [66, 20],
          [92, 6],
          [118, 14],
          [147, 5],
          [160, 27],
          [54, 34],
          [232, 7],
        ].map(([x, y]) => (
          <rect key={x} x={x} y={y} width={1} height={1} />
        ))}
      </g>
      {/* sun by day, moon by night */}
      <rect x={52} y={11} width={12} height={8} fill="var(--orb)" />
      <rect x={54} y={9} width={8} height={12} fill="var(--orb)" />
      <g className="px-cloud-slow">
        <CloudSprite x={92} y={7} />
        <CloudSprite x={222} y={2} />
      </g>
      <g className="px-cloud-fast">
        <CloudSprite x={34} y={24} />
        <CloudSprite x={146} y={12} />
      </g>
      <Lighthouse />
      <Waves y={62} fill="var(--sea-back)" className="px-wave-back" />
      <Crane />
      <g className="px-bob">
        <Whale />
      </g>
      <Waves y={67} fill="var(--sea)" className="px-wave" />
      <Waves y={75} fill="var(--sea-front)" className="px-wave-back" />
    </svg>
  )
}
