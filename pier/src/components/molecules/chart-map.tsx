const TAU = Math.PI * 2
const round = (n: number) => Math.round(n * 10) / 10

/** The outline of an island, rough in its own way for every `seed`, in a square of 100. */
function shore(seed: number, n = 22) {
  return Array.from({ length: n }, (_, i) => {
    const rough = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
    const r = 40 + 9.5 * (rough - Math.floor(rough))
    return `${round(50 + Math.cos((i / n) * TAU) * r)},${round(50 + Math.sin((i / n) * TAU) * r)}`
  }).join(" ")
}
const SHORES = [1, 2, 3, 6].map((seed) => shore(seed))
const ROSE = Array.from({ length: 16 }, (_, i) => {
  const r = [48, 11, 21, 11][i % 4]
  return `${round(50 + Math.sin((i / 16) * TAU) * r)},${round(50 - Math.cos((i / 16) * TAU) * r)}`
}).join(" ")

/** Islands for what is behind Karl, and a route past them to where the cross is. */
export default function ChartMap({ stops, goal }: { stops: { k: string; v: string }[]; goal: string }) {
  return (
    <div className="chart-map">
      <svg className="chart-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M24 20C38 2 58 6 76 21S60 44 24 60 56 78 77 62 74 92 45 92" />
      </svg>
      <dl className="contents">
        {stops.map((s, i) => (
          <div key={s.v} className="island">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polygon points={SHORES[i % SHORES.length]} />
            </svg>
            <dt>{s.k}</dt>
            <dd>{s.v}</dd>
          </div>
        ))}
      </dl>
      <p className="chart-goal">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 3 20 21M20 3 4 21" />
          <path d="M4 3 20 21M20 3 4 21" />
        </svg>
        {goal}
      </p>
      <svg className="chart-rose" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={ROSE} />
      </svg>
    </div>
  )
}
