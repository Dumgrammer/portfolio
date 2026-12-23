import { Fragment, memo, type KeyboardEvent, type MouseEvent } from "react"
import { asset } from "@/asset"
import { HEIGHT, pointsOf, SPOTS, WIDTH, type SpotId } from "../../spots"

type Props = {
  night: boolean
  onOpen: (spot: SpotId) => void
  onLamp: (from: { x: number; y: number }) => void
}

const DAY = asset("pier/day.webp")
const NIGHT = asset("pier/night.webp")
const polygon = (thing: Parameters<typeof pointsOf>[0]) => pointsOf(thing).map((p) => p.join(",")).join(" ")
const [cup] = pointsOf("steam")
const BULBS = pointsOf("bulbs")
/** Leaves coming off the branch in the corner. */
const LEAVES = [
  { x: 1090, y: 250, delay: 0 },
  { x: 1330, y: 260, delay: 5.5 },
  { x: 1200, y: 290, delay: 10 },
]

/** A paper tag tied to a container, there while the container is pointed at. */
function Tag({ id, name }: { id: SpotId; name: string }) {
  const corners = pointsOf(id)
  const x = corners.reduce((sum, [cx]) => sum + cx, 0) / corners.length
  const y = corners.reduce((sum, [, cy]) => sum + cy, 0) / corners.length
  const w = name.length * 11.5 + 52
  return (
    <g className="tag" data-for={id} aria-hidden="true" transform={`translate(${x} ${y}) rotate(-3)`}>
      <path d={`M${-w / 2 + 14} -22H${w / 2}V22H${-w / 2 + 14}L${-w / 2} 8V-8Z`} />
      <circle cx={-w / 2 + 15} cy="0" r="3.5" />
      <text x="9" y="8" textAnchor="middle">
        {name}
      </text>
    </g>
  )
}

/**
 * The painting, by day and by night, with everything that can be picked laid
 * over it. A container that is pointed at lights up: by night it is shown as
 * it looks by day.
 */
function PierScene({ night, onOpen, onLamp }: Props) {
  // beside what is picked, not in it, so that keeps its own size
  const lit = (id: string) => (
    <image
      className="lit"
      href={DAY}
      width={WIDTH}
      height={HEIGHT}
      clipPath={`url(#cut-${id})`}
      style={night ? undefined : { filter: "brightness(1.1) saturate(1.12)" }}
    />
  )
  const press = (run: (el: Element) => void) => ({
    onClick: (e: MouseEvent<Element>) => run(e.currentTarget),
    onKeyDown: (e: KeyboardEvent<Element>) => {
      if (e.key !== "Enter" && e.key !== " ") return
      e.preventDefault()
      run(e.currentTarget)
    },
  })

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className="pier-picture"
      role="group"
      aria-label="Docker's whale moored at a wooden pier, carrying a container for each section"
    >
      <defs>
        {SPOTS.map(({ id }) => (
          <clipPath key={id} id={`cut-${id}`}>
            <polygon points={polygon(id)} />
          </clipPath>
        ))}
        <radialGradient id="bulb">
          <stop offset="0" stopColor="#ffd58c" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffb95e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <image href={DAY} width={WIDTH} height={HEIGHT} />
      <image href={NIGHT} width={WIDTH} height={HEIGHT} className="pier-night" opacity={night ? 1 : 0} />

      <g aria-hidden="true" pointerEvents="none">
        {night
          ? BULBS.map(([x, y], i) => (
              <circle key={x} className="twinkle" style={{ animationDelay: `${(i % 5) * -0.8}s` }} cx={x} cy={y + 12} r="26" fill="url(#bulb)" />
            ))
          : LEAVES.map((leaf) => (
              <g key={leaf.x} transform={`translate(${leaf.x} ${leaf.y})`}>
                <path className="drift" style={{ animationDelay: `${leaf.delay}s` }} d="M0 0q8 -8 17 0q-9 8 -17 0z" fill="#93a878" stroke="#6a4a36" strokeWidth="0.8" />
              </g>
            ))}
        <path className="steam" d={`M${cup[0] - 4} ${cup[1] - 8}q-7 -11 0 -20t0 -18`} />
        <path className="steam" d={`M${cup[0] + 6} ${cup[1] - 8}q-7 -11 0 -18t0 -16`} />
      </g>

      {SPOTS.map((spot) => (
        <Fragment key={spot.id}>
          <g className="spot" data-spot={spot.id} role="link" tabIndex={0} aria-label={spot.name} {...press(() => onOpen(spot.id))}>
            <polygon points={polygon(spot.id)} />
          </g>
          {lit(spot.id)}
        </Fragment>
      ))}
      {/* after every container, so a tag is never behind one */}
      {SPOTS.map((spot) => (
        <Tag key={spot.id} id={spot.id} name={spot.name} />
      ))}
      <g
        className="spot"
        role="button"
        tabIndex={0}
        aria-label={night ? "Lantern: switch to day" : "Lantern: switch to night"}
        {...press((el) => {
          const r = el.getBoundingClientRect()
          onLamp({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
        })}
      >
        <polygon points={polygon("lamp")} />
      </g>
    </svg>
  )
}

export default memo(PierScene)
