import type { ReactNode } from "react"

/** A mug from above, steaming. */
function Mug({ color, shade, turn }: { color: string; shade: string; turn: number }) {
  return (
    <svg className="mug" viewBox="0 0 120 130" aria-hidden="true">
      <ellipse cx="63" cy="84" rx="42" ry="41" className="mug-shadow" />
      <g transform={`rotate(${turn} 55 75)`}>
        <path d="M92 66h12c8 0 8 18 0 18H92" fill="none" stroke="var(--edge)" strokeWidth="13" />
        <path d="M92 66h12c8 0 8 18 0 18H92" fill="none" stroke={shade} strokeWidth="6.5" />
      </g>
      <circle cx="55" cy="75" r="40" fill={color} stroke="var(--edge)" strokeWidth="3.5" />
      <circle cx="55" cy="75" r="32" fill={shade} stroke="var(--edge)" strokeWidth="3" />
      <circle cx="55" cy="78" r="28" fill="#5a3a2a" />
      <path d="M33 70a24 24 0 0 1 20-17" fill="none" stroke="#8a5f45" strokeWidth="5" strokeLinecap="round" />
      <g className="steam" fill="#ffffff">
        <ellipse cx="46" cy="44" rx="5" ry="10" />
        <ellipse cx="62" cy="28" rx="4" ry="9" />
        <ellipse cx="50" cy="11" rx="3" ry="7" />
      </g>
    </svg>
  )
}

/** The round table with two coffees on it, seen from above. */
export default function CafeTable({ title, close, children }: { title: ReactNode; close: ReactNode; children: ReactNode }) {
  return (
    <div className="thing table-top">
      <div className="table-wood" />
      <div className="table-inside" data-scroll="">
        <div className="flex items-start justify-between gap-4">
          {title}
          {close}
        </div>
        <div className="flex justify-center gap-6">
          <Mug color="#5595bd" shade="#3a6d90" turn={-28} />
          <Mug color="#f2efe3" shade="#c9c4b2" turn={205} />
        </div>
        {children}
      </div>
    </div>
  )
}
