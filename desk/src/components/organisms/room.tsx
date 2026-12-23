import { memo, useState, type KeyboardEvent, type ReactNode } from "react"
import { asset } from "@/asset"
import { ACHIEVEMENT_PHOTOS } from "@/data"
import { Badge, CatBox, Chair, Desk, Keyboard, Lamp, Monitor, Mug, Rack, Rug, Shelf, Whale } from "../../scene/furniture"
import { Daylight, Defs, Walls } from "../../scene/shell"
import { Calendar, Corkboard, HarborPoster, Lights, LightsGlow, OceanPoster, Polaroids } from "../../scene/walls"
import Window from "../../scene/window"
import { spotName, type SpotId } from "../../spots"

export type Hover = { label: string; x: number; y: number } | null

type Props = {
  night: boolean
  onOpen: (spot: SpotId) => void
  onLamp: (from: { x: number; y: number }) => void
  onHover: (hover: Hover) => void
}

const PHOTOS = ACHIEVEMENT_PHOTOS.slice(0, 4).map((p) => p.image)

/**
 * Karl's room, drawn in SVG. Everything worth a look is a spot: pointing at it
 * lifts it and says what it is, and choosing it opens that section.
 */
function Room({ night, onOpen, onLamp, onHover }: Props) {
  const [poke, setPoke] = useState<string | null>(null)

  const where = (el: Element) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top }
  }
  const press = (run: (el: Element) => void) => ({
    onClick: (e: { currentTarget: Element }) => run(e.currentTarget),
    onKeyDown: (e: KeyboardEvent<Element>) => {
      if (e.key !== "Enter" && e.key !== " ") return
      e.preventDefault()
      run(e.currentTarget)
    },
  })
  const label = (text: string) => ({
    onPointerMove: (e: { clientX: number; clientY: number }) => onHover({ label: text, x: e.clientX, y: e.clientY }),
    onPointerLeave: () => onHover(null),
    onFocus: (e: { currentTarget: Element }) => onHover({ label: text, ...where(e.currentTarget) }),
    onBlur: () => onHover(null),
  })

  /** Something that opens a section. */
  const spot = (id: SpotId, thing: string, children: ReactNode) => (
    <g
      key={id}
      className="spot"
      role="link"
      tabIndex={0}
      aria-label={`${spotName(id)}: ${thing}`}
      {...label(`${thing} → ${spotName(id)}`)}
      {...press(() => onOpen(id))}
    >
      {children}
    </g>
  )

  /** Something that only does something small and silly. */
  const toy = (id: string, name: string, children: ReactNode) => (
    <g
      key={id}
      className={`spot toy ${poke === id ? "poked" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={name}
      {...label(name)}
      {...press(() => {
        setPoke(null)
        requestAnimationFrame(() => setPoke(id))
      })}
      onAnimationEnd={() => setPoke(null)}
    >
      {children}
    </g>
  )

  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="room" data-night={night ? "" : undefined} role="group" aria-label="Karl's room: a desk, shelves of containers, a homelab rack, and a window onto the harbor">
      <Defs />
      <Walls />
      <Daylight />
      <Window />

      <a href={asset("")} aria-label="The harbor, the 3D version of this site" className="spot" {...label("A poster → the 3D harbor")}>
        <HarborPoster />
      </a>
      <a href={asset("2d/")} aria-label="The ocean, the 2D version of this site" className="spot" {...label("A print → the 2D ocean")}>
        <OceanPoster />
      </a>

      {spot("stack", "The container shelf", <Shelf />)}
      <Lights />
      {spot("achievements", "Photos on the string lights", <Polaroids photos={PHOTOS} />)}
      {spot("log", "The wall calendar", <Calendar />)}
      {spot("certifications", "The corkboard", <Corkboard />)}

      <Rug />
      {spot("experience", "The homelab rack", <Rack />)}
      <Desk />
      {spot("projects", "The monitor", <Monitor />)}
      <Keyboard />
      {toy("whale", "Squeeze the whale", <Whale />)}
      {spot("about", "My badge", <Badge photo={asset("Karl.png")} />)}
      {spot("contact", "A coffee", <Mug />)}
      <g
        className="spot"
        role="button"
        tabIndex={0}
        aria-label={night ? "Turn the lamp off: switch to day" : "Turn the lamp on: switch to night"}
        aria-pressed={night}
        {...label(night ? "The lamp → lights off, it's day" : "The lamp → lights on, it's night")}
        {...press((el) => onLamp(where(el)))}
      >
        <Lamp />
      </g>
      {toy("cat", "Pet the cat", <CatBox />)}
      <Chair />

      {/* night: the room darkens, except where light comes from */}
      <mask id="night-mask">
        <rect width="1600" height="1000" fill="#fff" />
        <rect x="772" y="362" width="236" height="148" fill="#000" />
        <path d="M1104 452 h72 l-12 -52 h-48 z" fill="#000" />
      </mask>
      <rect className="night-only night-shade" width="1600" height="1000" mask="url(#night-mask)" />
      <g className="night-only" style={{ mixBlendMode: "screen" }}>
        <ellipse cx="1140" cy="560" rx="190" ry="120" fill="url(#lamp-pool)" />
        <ellipse cx="1140" cy="470" rx="110" ry="80" fill="url(#lamp-pool)" />
        <ellipse cx="890" cy="450" rx="210" ry="150" fill="url(#screen-glow)" />
        <ellipse cx="1390" cy="330" rx="170" ry="210" fill="url(#screen-glow)" opacity="0.4" />
        <LightsGlow />
      </g>

      <rect width="1600" height="1000" fill="#fff" filter="url(#grain)" opacity="0.35" pointerEvents="none" />
      <rect width="1600" height="1000" fill="url(#vignette)" pointerEvents="none" />
    </svg>
  )
}

export default memo(Room)
