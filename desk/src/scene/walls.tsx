import { CERTS } from "@/data"
import { LOG } from "@/log/entries"
import { PAINT as P } from "./paint"

type Pt = { x: number; y: number }

/** Swags of string lights, as quadratic curves from hook to hook. */
const HOOKS = [
  { x: 590, y: 128 },
  { x: 790, y: 124 },
  { x: 990, y: 126 },
  { x: 1190, y: 120 },
]
const SAG = 62

function along(a: Pt, b: Pt, t: number): Pt {
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + SAG * 2 }
  const u = 1 - t
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }
}

const swags = HOOKS.slice(1).map((b, i) => ({ a: HOOKS[i], b }))
const bulbs = swags.flatMap(({ a, b }) => [0.08, 0.24, 0.4, 0.56, 0.72, 0.88].map((t) => along(a, b, t)))
/** Where the photos are clipped on. */
export const CLIPS = [
  along(HOOKS[0], HOOKS[1], 0.32),
  along(HOOKS[0], HOOKS[1], 0.7),
  along(HOOKS[1], HOOKS[2], 0.3),
  along(HOOKS[1], HOOKS[2], 0.68),
]

/** The string lights alone; the glow of the bulbs is drawn with the night. */
export function Lights() {
  return (
    <g>
      {swags.map(({ a, b }, i) => {
        const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + SAG * 2 }
        return <path key={i} d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke="#6b5444" strokeWidth="1.6" fill="none" />
      })}
      {HOOKS.map((h) => (
        <circle key={h.x} cx={h.x} cy={h.y} r="3" fill="#6b5444" />
      ))}
      {bulbs.map((b, i) => (
        <g key={i}>
          <rect x={b.x - 1.5} y={b.y} width="3" height="4" fill="#8a7464" />
          <ellipse cx={b.x} cy={b.y + 8} rx="3.4" ry="5" fill="#fbf0d8" stroke="#e8d6b4" strokeWidth="0.8" />
        </g>
      ))}
    </g>
  )
}

export function LightsGlow() {
  return (
    <g className="night-only">
      {bulbs.map((b, i) => (
        <circle key={i} className="twinkle" style={{ animationDelay: `${(i % 5) * 0.6}s` }} cx={b.x} cy={b.y + 8} r="17" fill="url(#bulb)" />
      ))}
    </g>
  )
}

/** Photos clipped to the string lights with little wooden pegs. */
export function Polaroids({ photos }: { photos: string[] }) {
  return (
    <g>
      {CLIPS.map((p, i) => {
        const tilt = [-7, 5, -4, 8][i]
        return (
          <g key={i} transform={`rotate(${tilt} ${p.x} ${p.y})`}>
          <g className="swing" style={{ transformOrigin: `${p.x}px ${p.y}px` }}>
            <rect x={p.x - 27} y={p.y + 6} width="54" height="64" fill="#000" opacity="0.12" transform="translate(3 3)" />
            <rect x={p.x - 27} y={p.y + 6} width="54" height="64" fill={P.paper} />
            <clipPath id={`polaroid-${i}`}>
              <rect x={p.x - 23} y={p.y + 10} width="46" height="44" />
            </clipPath>
            <image
              href={photos[i % photos.length]}
              x={p.x - 23}
              y={p.y + 10}
              width="46"
              height="44"
              preserveAspectRatio="xMidYMid slice"
              clipPath={`url(#polaroid-${i})`}
            />
            <rect x={p.x - 3} y={p.y - 4} width="6" height="15" rx="1.5" fill="#c79b6d" />
          </g>
          </g>
        )
      })}
    </g>
  )
}

/** This month on the wall, with the days in the log marked. */
export function Calendar() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const days = new Date(year, month + 1, 0).getDate()
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const marked = new Set(LOG.filter((e) => e.precise && e.year === year && e.month === month).map((e) => e.day))
  const name = now.toLocaleString("en-US", { month: "long" })
  const x = 584
  const y = 282
  return (
    <g>
      <rect x={x + 3} y={y + 3} width="100" height="132" fill="#000" opacity="0.1" />
      <rect x={x} y={y} width="100" height="132" fill={P.paper} />
      <rect x={x} y={y} width="100" height="30" fill={P.docker} />
      <circle cx={x + 50} cy={y - 8} r="2.5" fill="#6b5444" />
      <path d={`M${x + 50} ${y - 8} L${x + 22} ${y} M${x + 50} ${y - 8} L${x + 78} ${y}`} stroke="#6b5444" strokeWidth="1" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={x + 12 + i * 15} y={y - 3} width="3" height="7" rx="1.5" fill="#8c8277" />
      ))}
      <text x={x + 50} y={y + 20} textAnchor="middle" fontSize="11" fontFamily="Jersey 10, monospace" fill="#fff" textLength={86} lengthAdjust="spacingAndGlyphs">
        {name.toUpperCase()} {year}
      </text>
      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
        <text key={i} x={x + 10 + i * 13.3} y={y + 42} textAnchor="middle" fontSize="6" fontFamily="JetBrains Mono, monospace" fill="#8c8277">
          {d}
        </text>
      ))}
      {Array.from({ length: days }, (_, i) => {
        const cell = lead + i
        const cx = x + 10 + (cell % 7) * 13.3
        const cy = y + 54 + Math.floor(cell / 7) * 13
        const day = i + 1
        const today = day === now.getDate()
        return (
          <g key={day}>
            {marked.has(day) ? <rect x={cx - 5.5} y={cy - 7} width="11" height="10" fill={P.brass} opacity="0.85" /> : null}
            {today ? <circle cx={cx} cy={cy - 2} r="6.5" fill="none" stroke={P.rust} strokeWidth="1.4" /> : null}
            <text x={cx} y={cy} textAnchor="middle" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill={P.ink}>
              {day}
            </text>
          </g>
        )
      })}
    </g>
  )
}

/** A corkboard with a card pinned up for every certificate. */
export function Corkboard() {
  const x = 1036
  const y = 206
  const colors = { blue: "#a9c8e6", red: "#e7b3a3", green: "#b5d1bd", yellow: "#efd59d" } as const
  return (
    <g>
      <rect x={x + 4} y={y + 4} width="150" height="118" fill="#000" opacity="0.12" />
      <rect x={x} y={y} width="150" height="118" fill={P.woodLight} />
      <rect x={x + 7} y={y + 7} width="136" height="104" fill="#c9a27a" />
      <rect x={x + 7} y={y + 7} width="136" height="104" fill="#fff" filter="url(#grain)" opacity="0.6" />
      {CERTS.slice(0, 8).map((cert, i) => {
        const cx = x + 14 + (i % 4) * 32
        const cy = y + 16 + Math.floor(i / 4) * 46
        const tilt = ((i * 37) % 11) - 5
        return (
          <g key={cert.name} transform={`rotate(${tilt} ${cx + 14} ${cy + 18})`}>
            <rect x={cx} y={cy} width="28" height="36" fill={colors[cert.accent]} />
            <rect x={cx + 4} y={cy + 8} width="20" height="2" fill={P.ink} opacity="0.4" />
            <rect x={cx + 4} y={cy + 13} width="14" height="2" fill={P.ink} opacity="0.3" />
            <text x={cx + 14} y={cy + 29} textAnchor="middle" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fill={P.ink}>
              {cert.badge.slice(0, 5)}
            </text>
            <circle cx={cx + 14} cy={cy + 2} r="2.6" fill={["#d9534f", "#2496ed", "#d9a549", "#5b9474"][i % 4]} />
          </g>
        )
      })}
    </g>
  )
}

/** Posters on the side wall, leaning with it: the harbor, and the ocean in 2D. */
export function HarborPoster() {
  return (
    <g transform="translate(72 214) skewY(-10)">
      <rect x="4" y="4" width="160" height="210" fill="#000" opacity="0.12" />
      <rect x="0" y="0" width="160" height="210" fill={P.woodDark} />
      <rect x="8" y="8" width="144" height="194" fill="#1d2a45" />
      <circle cx="118" cy="48" r="12" fill="#f3ecd6" />
      {[[28, 30], [60, 22], [92, 40], [40, 64], [130, 80]].map(([sx, sy]) => (
        <rect key={`${sx}`} x={sx} y={sy} width="2" height="2" fill="#e8eef8" />
      ))}
      <path d="M8 130 q36 -12 72 0 t72 0 V202 H8 z" fill="#2b4a6d" />
      <path d="M40 132 q4 16 32 16 h40 q14 0 18 -16 z" fill={P.whale} />
      <path d="M40 132 q-8 -14 -2 -20 q4 8 10 10 z" fill={P.whale} />
      {["#bf6b4f", "#d9a549", "#6f9a7c", "#5b8fc7"].map((c, i) => (
        <rect key={c} x={64 + i * 11} y="120" width="10" height="11" fill={c} />
      ))}
      <text x="80" y="176" textAnchor="middle" fontSize="20" fontFamily="Jersey 10, monospace" fill="#f5ecdf" letterSpacing="1">
        THE HARBOR
      </text>
      <text x="80" y="191" textAnchor="middle" fontSize="7" fontFamily="JetBrains Mono, monospace" fill="#a3b5ca">
        docker run karl/harbor
      </text>
    </g>
  )
}

export function OceanPoster() {
  return (
    <g transform="translate(110 470) skewY(-10)">
      <rect x="3" y="3" width="104" height="80" fill="#000" opacity="0.12" />
      <rect x="0" y="0" width="104" height="80" fill={P.woodLight} />
      <rect x="6" y="6" width="92" height="68" fill="#cfe0e6" />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 12 }, (_, c) => (
          <rect key={`${r}-${c}`} x={6 + c * 7.7} y={40 + r * 5.7} width="7.7" height="5.7" fill={(r + c) % 3 ? "#7fa2b3" : "#6d93a8"} />
        )),
      )}
      <rect x="34" y="30" width="30" height="10" fill="#2496ed" />
      <rect x="40" y="24" width="7" height="6" fill="#bf6b4f" />
      <rect x="48" y="24" width="7" height="6" fill="#d9a549" />
      <rect x="22" y="26" width="6" height="14" fill="#2496ed" />
      <text x="52" y="18" textAnchor="middle" fontSize="11" fontFamily="Jersey 10, monospace" fill={P.ink}>
        THE OCEAN, 2D
      </text>
    </g>
  )
}
