import { PAINT as P } from "./paint"

/** Shared gradients and filters, referenced by id from every part of the room. */
export function Defs() {
  return (
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={P.wallShade} />
        <stop offset="0.45" stopColor={P.wall} />
        <stop offset="0.85" stopColor={P.wallLight} />
        <stop offset="1" stopColor={P.wall} />
      </linearGradient>
      <linearGradient id="wall-fall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.06" />
        <stop offset="0.5" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#5a3e24" stopOpacity="0.08" />
      </linearGradient>
      <linearGradient id="side-wall" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={P.sideShade} />
        <stop offset="1" stopColor={P.sideWall} />
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={P.floor} />
        <stop offset="1" stopColor={P.floorLight} />
      </linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={P.woodLight} />
        <stop offset="1" stopColor={P.wood} />
      </linearGradient>
      <linearGradient id="wood-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={P.woodDark} />
        <stop offset="1" stopColor={P.wood} />
      </linearGradient>
      <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#bcd3dc" />
        <stop offset="1" stopColor="#f1e6d2" />
      </linearGradient>
      <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0f1a33" />
        <stop offset="1" stopColor="#2a3556" />
      </linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fa2b3" />
        <stop offset="1" stopColor="#5d8296" />
      </linearGradient>
      <linearGradient id="curtain" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#efe6d8" />
        <stop offset="0.25" stopColor="#fbf6ee" />
        <stop offset="0.5" stopColor="#e3d7c5" />
        <stop offset="0.75" stopColor="#f8f1e6" />
        <stop offset="1" stopColor="#e6dac8" />
      </linearGradient>
      <linearGradient id="screen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1f2738" />
        <stop offset="1" stopColor="#161c29" />
      </linearGradient>
      <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d2c9bd" />
        <stop offset="0.5" stopColor="#ece6dd" />
        <stop offset="1" stopColor="#bdb3a6" />
      </linearGradient>
      <radialGradient id="window-light" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fff6e2" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff6e2" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="bulb" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffe9b0" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#ffd27a" stopOpacity="0.45" />
        <stop offset="1" stopColor="#ffc35c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lamp-pool" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffdca0" stopOpacity="0.75" />
        <stop offset="0.5" stopColor="#ffc777" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="screen-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#8fc7ff" stopOpacity="0.45" />
        <stop offset="1" stopColor="#8fc7ff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="vignette" cx="0.55" cy="0.5" r="0.75">
        <stop offset="0.6" stopColor="#3c2a1a" stopOpacity="0" />
        <stop offset="1" stopColor="#3c2a1a" stopOpacity="0.28" />
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id="softer" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="14" />
      </filter>
      {/* a fine grain over everything, so it reads as painted rather than flat */}
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
        <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.14  0 0 0 0.5 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id="brush" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.08" numOctaves="3" seed="9" />
        <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0.16 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <clipPath id="window-glass">
        <rect x="1270" y="150" width="240" height="340" />
      </clipPath>
    </defs>
  )
}

/** Plaster walls, the floorboards, and the skirting where they meet. */
export function Walls() {
  // floorboards get wider towards the viewer
  const seams = [736, 756, 781, 811, 847, 889, 937, 992]
  return (
    <g>
      <rect x="300" y="0" width="1300" height="720" fill="url(#wall)" />
      <rect x="300" y="0" width="1300" height="720" fill="url(#wall-fall)" />
      <rect x="300" y="0" width="1300" height="720" fill="#fff" filter="url(#brush)" />
      <polygon points="0,0 300,0 300,720 0,880" fill="url(#side-wall)" />
      <polygon points="0,0 300,0 300,720 0,880" fill="#fff" filter="url(#brush)" opacity="0.7" />
      {/* the corner, a touch darker */}
      <rect x="292" y="0" width="16" height="720" fill="#a88b6c" opacity="0.12" filter="url(#soft)" />

      <polygon points="0,880 300,720 1600,720 1600,1000 0,1000" fill="url(#floor)" />
      {seams.map((y, i) => {
        const left = 300 - (y - 720) * (300 / 160)
        const step = 120 + i * 26
        return (
          <g key={y}>
            <line x1={Math.max(0, left)} y1={y} x2="1600" y2={y} stroke={P.floorSeam} strokeWidth={1 + i * 0.25} opacity="0.55" />
            {Array.from({ length: 16 }, (_, j) => {
              const x = ((j * step + (i % 2) * step * 0.5) % 1700) - 50
              if (x < left) return null
              const next = seams[i + 1] ?? 1000
              return <line key={j} x1={x} y1={y} x2={x - 4} y2={next} stroke={P.floorSeam} strokeWidth="1" opacity="0.35" />
            })}
          </g>
        )
      })}
      <polygon points="0,880 300,720 1600,720 1600,1000 0,1000" fill="#fff" filter="url(#brush)" opacity="0.6" />

      {/* skirting boards */}
      <rect x="300" y="700" width="1300" height="20" fill={P.trim} />
      <rect x="300" y="700" width="1300" height="3" fill="#e2c9ab" />
      <polygon points="0,856 300,700 300,720 0,880" fill={P.trimShade} />
    </g>
  )
}

/** Sunlight through the window lying on the floor and the wall, by day. */
export function Daylight() {
  return (
    <g className="day-only" style={{ mixBlendMode: "soft-light" }}>
      <polygon points="1265,520 1515,520 1420,1000 980,1000" fill="#fff4dc" opacity="0.55" filter="url(#softer)" />
      <ellipse cx="1390" cy="330" rx="320" ry="260" fill="url(#window-light)" />
    </g>
  )
}
