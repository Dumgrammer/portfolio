import { PAINT as P } from "./paint"

/** A little gantry crane on the quay outside, as seen from the room. */
function Crane({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#6d6a6a" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M0 0 V-58 M18 0 V-58 M0 -58 H18 M0 -30 L18 -58 M18 -30 L0 -58" />
      <path d="M-26 -58 H62 M-26 -58 L9 -76 L62 -58 M9 -76 V-58" />
      <path d="M40 -58 V-44" strokeWidth="1.4" />
      <rect x="35" y="-44" width="10" height="6" fill="#b9705a" stroke="none" />
      <circle className="night-only blink" cx="9" cy="-77" r="2.2" fill="#ff7a5c" stroke="none" />
    </g>
  )
}

/** The window: curtains, and a harbor outside with cranes and a whale of a ship. */
export default function Window() {
  const stacks = [
    ["#5b8fc7", "#bf6b4f", "#d9a549"],
    ["#6f9a7c", "#5b8fc7"],
    ["#d9a549", "#bf6b4f", "#6f9a7c", "#5b8fc7"],
  ]
  return (
    <g>
      {/* outside */}
      <g clipPath="url(#window-glass)">
        <rect x="1270" y="150" width="240" height="340" fill="url(#sky-day)" className="day-only" />
        <rect x="1270" y="150" width="240" height="340" fill="url(#sky-night)" className="night-only" />
        <g className="day-only">
          <circle cx="1460" cy="205" r="20" fill="#fff3d6" />
          <circle cx="1460" cy="205" r="34" fill="#fff3d6" opacity="0.3" />
          <path d="M1290 240 q18 -14 38 -4 q14 -12 30 0 q16 -2 18 8 z" fill="#fbf7ef" opacity="0.9" />
          <path d="M1400 280 q14 -10 30 -3 q12 -8 24 2 z" fill="#fbf7ef" opacity="0.8" />
        </g>
        <g className="night-only">
          <circle cx="1455" cy="205" r="15" fill="#f3ecd6" />
          <circle cx="1449" cy="201" r="3" fill="#ddd3b9" />
          <circle cx="1460" cy="211" r="2" fill="#ddd3b9" />
          <circle cx="1455" cy="205" r="30" fill="#f3ecd6" opacity="0.12" />
          {[
            [1290, 170], [1318, 210], [1350, 182], [1392, 165], [1410, 230], [1300, 262], [1488, 260], [1372, 240],
          ].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="2" height="2" fill="#e8eef8" opacity="0.8" />
          ))}
        </g>
        {/* far hills */}
        <path d="M1270 360 q40 -30 80 -12 q30 -22 70 -6 q40 -18 90 4 V400 H1270 z" fill="#9fb2a6" opacity="0.8" />
        <path d="M1270 360 q40 -30 80 -12 q30 -22 70 -6 q40 -18 90 4 V400 H1270 z" fill="#2c3a52" className="night-only" opacity="0.85" />
        {/* the quay with cranes and stacked containers */}
        <rect x="1270" y="378" width="240" height="22" fill="#a79c8e" />
        <Crane x={1292} y={380} s={0.9} />
        <Crane x={1352} y={380} s={0.75} />
        {stacks.map((stack, i) =>
          stack.map((c, j) => <rect key={`${i}-${j}`} x={1400 + i * 22} y={372 - j * 8} width="20" height="7" fill={c} />),
        )}
        <rect x="1270" y="398" width="240" height="92" fill="url(#sea)" />
        <rect x="1270" y="398" width="240" height="92" fill="#1b2944" className="night-only" opacity="0.7" />
        {[412, 428, 446, 466].map((y, i) => (
          <path key={y} d={`M${1280 + i * 9} ${y} h${30 - i * 2} M${1350 + i * 13} ${y + 4} h${24} M${1430 - i * 7} ${y - 2} h${30}`} stroke="#e9f0f2" strokeWidth="1.4" opacity="0.5" />
        ))}
        {/* a whale-shaped ship carrying containers, sailing past */}
        <g className="sail">
          <path d="M1300 452 q4 18 36 18 h56 q16 0 22 -18 z" fill={P.whale} />
          <path d="M1300 452 q-10 -16 -4 -24 q6 10 12 12 q4 -12 12 -10 q-6 8 -8 22 z" fill={P.whale} />
          <circle cx="1404" cy="458" r="1.8" fill="#fff" />
          {["#bf6b4f", "#d9a549", "#6f9a7c", "#5b8fc7", "#bf6b4f"].map((c, i) => (
            <rect key={i} x={1330 + i * 12} y="440" width="11" height="11" fill={c} stroke="#00000022" />
          ))}
          <rect x="1342" y="430" width="11" height="10" fill="#5b8fc7" stroke="#00000022" />
          <rect x="1354" y="430" width="11" height="10" fill="#d9a549" stroke="#00000022" />
          <path d="M1306 472 h110" stroke="#fff" strokeWidth="1.5" opacity="0.6" />
        </g>
      </g>

      {/* frame and muntins */}
      <rect x="1258" y="138" width="264" height="364" fill="none" stroke={P.woodLight} strokeWidth="14" />
      <rect x="1264" y="144" width="252" height="352" fill="none" stroke={P.woodDark} strokeWidth="2" opacity="0.4" />
      <rect x="1386" y="150" width="8" height="340" fill={P.woodLight} />
      <rect x="1270" y="316" width="240" height="8" fill={P.woodLight} />
      {/* sill, with a succulent */}
      <rect x="1244" y="500" width="292" height="14" fill={P.woodLight} />
      <rect x="1244" y="512" width="292" height="6" fill={P.woodDark} opacity="0.5" />
      <g>
        <path d="M1460 500 h26 l-4 -18 h-18 z" fill="#c98b62" />
        <path d="M1473 482 q-14 -16 -6 -26 q8 8 6 26 q2 -22 12 -26 q4 14 -12 26 q-4 -18 2 -30 q6 10 -2 30" fill={P.leaf} />
      </g>

      {/* curtains and rod */}
      <rect x="1214" y="112" width="360" height="6" rx="3" fill={P.woodDark} />
      <circle cx="1214" cy="115" r="7" fill={P.woodDark} />
      <circle cx="1574" cy="115" r="7" fill={P.woodDark} />
      <path d="M1222 118 h46 q-4 240 6 520 h-58 q10 -280 6 -520 z" fill="url(#curtain)" />
      <path d="M1512 118 h50 q-6 260 8 520 h-60 q-8 -260 2 -520 z" fill="url(#curtain)" />
      <path d="M1222 118 h46 q-4 240 6 520 h-58 q10 -280 6 -520 z" fill="#000" opacity="0.04" />
    </g>
  )
}
