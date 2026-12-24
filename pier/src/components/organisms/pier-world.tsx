import { memo, useEffect, useRef, useState } from "react"
import { asset } from "@/asset"
import { leaveDesk } from "@/desk"
import { openingTheme } from "@/theme"
import type { World } from "../../world/engine"
import { PLACES, type PlaceId, type Zone } from "../../world/layout"

const ZONES: Record<Zone, string> = { room: "Karl's room", pier: "The pier", deck: "On deck" }

/** Whether the 3D harbor will open at night, which it does for anyone who has never chosen. */
const harborDark = () => openingTheme("dark") === "dark"

type Props = {
  night: boolean
  talking: boolean
  /** The section that is open, which Karl stands at. */
  open: PlaceId | null
  /** Karl comes back from the 3D harbor, out of the computer. */
  back: boolean
  onReach: (id: PlaceId) => void
  onWalk: () => void
  /** The world can't be shown on this device. */
  onFail: () => void
}

/** The world Karl walks around in, with a tag over everything that has a name. */
function PierWorld({ night, talking, open, back, onReach, onWalk, onFail }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tags = useRef(new Map<PlaceId, HTMLElement>())
  const [world, setWorld] = useState<World | null>(null)
  const [zone, setZone] = useState<Zone>("room")
  const [near, setNear] = useState<PlaceId | null>(null)
  const events = useRef({ onReach, onWalk, onFail })
  const start = useRef(night)
  const from = useRef(back)
  events.current = { onReach, onWalk, onFail }

  useEffect(() => {
    let made: World | null = null
    let gone = false
    import("../../world/engine")
      .then(async ({ World }) => {
        if (gone || !canvas.current) return
        const world = await World.create(canvas.current, start.current, harborDark(), {
          onNear: setNear,
          onZone: setZone,
          onReach: (id) => events.current.onReach(id),
          onWalk: () => events.current.onWalk(),
        })
        // left while it was loading
        if (gone) return world.dispose()
        made = world
        if (from.current) world.leaveScreen()
        tags.current.forEach((el, id) => made!.setTag(id, el))
        if (import.meta.env.DEV) Object.assign(window, { pier: made })
        setWorld(made)
      })
      .catch((error) => {
        console.error(error)
        if (!gone) events.current.onFail()
      })
    return () => {
      gone = true
      made?.dispose()
      setWorld(null)
    }
  }, [])

  // the browser may bring this page back just as it was left, with the screen filling the view
  useEffect(() => {
    if (!world) return
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return
      leaveDesk()
      world.leaveScreen()
    }
    window.addEventListener("pageshow", onShow)
    return () => window.removeEventListener("pageshow", onShow)
  }, [world])
  useEffect(() => world?.setNight(night), [world, night])
  useEffect(() => {
    if (!world) return
    world.setReading(!!open)
    if (open && !world.isAt(open)) world.put(open)
  }, [world, open])
  useEffect(() => world?.setTalking(talking), [world, talking])

  return (
    <div className="world" data-ready={world ? "" : undefined}>
      <img src={asset(from.current ? `harbor-${harborDark() ? "night" : "day"}.png` : `pier/${night ? "night" : "day"}.webp`)} alt="" className="world-still" />
      <canvas ref={canvas} role="img" aria-label="Karl's room at the head of a pier, where a container ship shaped like Docker's whale is moored" />
      {world && !talking && !open ? (
        // where Karl has just come, named for a moment
        <p key={zone} className="place" aria-hidden="true">
          {ZONES[zone]}
        </p>
      ) : null}
      {PLACES.map((place) => (
        <button
          key={place.id}
          type="button"
          ref={(el) => {
            if (el) tags.current.set(place.id, el)
            else tags.current.delete(place.id)
          }}
          className="tag"
          data-near={near === place.id ? "" : undefined}
          onClick={() => world?.goTo(place.id)}
        >
          <span className="tag-name">{place.name}</span>
        </button>
      ))}
    </div>
  )
}

export default memo(PierWorld)
