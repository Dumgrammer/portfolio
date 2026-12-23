import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { asset } from "@/asset"
import { ABOUT } from "@/data"
import { useTheme } from "@/theme"
import Room, { type Hover } from "../organisms/room"
import SpotPanel from "../organisms/spot-panel"
import { SPOTS, spotName, type SpotId } from "../../spots"

/** Where the desk is across the picture, so phones open looking at it. */
const DESK_AT = 890 / 1600

/**
 * The room fills the screen; on tall screens it is wider than the screen and
 * pans sideways. Choosing something in it slides its section over the room.
 */
export default function DeskShell() {
  const { spot } = useParams()
  const open = SPOTS.find((s) => s.id === spot)?.id ?? null
  const navigate = useNavigate()
  const { resolved, setMode } = useTheme()
  const night = resolved === "dark"
  const [hover, setHover] = useState<Hover>(null)
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = open ? `${spotName(open)} — Karl's desk` : "Karl Lacap — The desk"
  }, [open])

  useEffect(() => {
    const el = stage.current
    if (!el) return
    el.scrollLeft = el.scrollWidth * DESK_AT - el.clientWidth / 2
  }, [])

  const onOpen = useCallback(
    (id: SpotId) => {
      setHover(null)
      navigate(`/${id}`)
    },
    [navigate],
  )
  const onClose = useCallback(() => navigate("/"), [navigate])
  const onLamp = useCallback(
    (from: { x: number; y: number }) => setMode(resolved === "dark" ? "light" : "dark", from),
    [resolved, setMode],
  )

  return (
    <div className="desk font-body text-[#3c2f25]">
      <div ref={stage} className="desk-stage">
        <Room night={night} onOpen={onOpen} onLamp={onLamp} onHover={setHover} />
      </div>

      <header className="desk-plate pointer-events-auto">
        <p className="font-display text-4xl leading-none sm:text-5xl">Karl Lacap</p>
        <p className="mt-1 text-sm sm:text-base">{ABOUT.role}</p>
        <p className="mt-2 font-hand text-xl leading-none text-[#8c7a68]">
          Pick anything in the room.<span className="portrait-only"> Swipe to look around.</span>
        </p>
      </header>

      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setMode(night ? "light" : "dark", { x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
        className="desk-switch"
        aria-label={night ? "Switch to day" : "Switch to night"}
      >
        <span aria-hidden="true" className="desk-switch-toggle" data-on={night ? "" : undefined} />
        {night ? "Lamp on" : "Lamp off"}
      </button>

      <nav aria-label="Sections" className="desk-nav">
        <ul>
          {SPOTS.map((s) => (
            <li key={s.id}>
              <Link to={`/${s.id}`} aria-current={open === s.id ? "page" : undefined}>
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
        <p className="desk-elsewhere">
          Also: <a href={asset("")}>the 3D harbor</a> · <a href={asset("2d/")}>the 2D ocean</a>
        </p>
      </nav>

      {hover ? (
        <p aria-hidden="true" className="desk-label" style={{ left: hover.x, top: hover.y }}>
          {hover.label}
        </p>
      ) : null}

      {open ? <SpotPanel spot={open} onClose={onClose} /> : null}
    </div>
  )
}
