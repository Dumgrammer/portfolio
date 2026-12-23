import { useCallback, useEffect, useRef } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { asset } from "@/asset"
import { ABOUT } from "@/data"
import { useTheme } from "@/theme"
import PierScene from "../organisms/pier-scene"
import SpotPanel from "../organisms/spot-panel"
import { SPOTS, spotName, type SpotId } from "../../spots"

/** Where phones open: at the flukes, with the stack beside them and clear of the note. */
const OPENS_AT = 0.42

/**
 * The painting fills the screen; on tall screens it is wider than the screen
 * and pans sideways. Choosing a container slides its section over it.
 */
export default function PierShell() {
  const { spot } = useParams()
  const open = SPOTS.find((s) => s.id === spot)?.id ?? null
  const navigate = useNavigate()
  const { resolved, setMode } = useTheme()
  const night = resolved === "dark"
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = open ? `${spotName(open)} — Karl's pier` : "Karl Lacap — The pier"
  }, [open])

  useEffect(() => {
    const el = stage.current
    if (el) el.scrollLeft = el.scrollWidth * OPENS_AT - el.clientWidth / 2
  }, [])

  const onOpen = useCallback((id: SpotId) => navigate(`/${id}`), [navigate])
  const onClose = useCallback(() => navigate("/"), [navigate])
  const onLamp = useCallback(
    (from: { x: number; y: number }) => setMode(night ? "light" : "dark", from),
    [night, setMode],
  )

  return (
    <div className="font-body text-[#3c2f25]">
      <div ref={stage} className="pier-stage">
        <PierScene night={night} onOpen={onOpen} onLamp={onLamp} />
      </div>

      <header className="pier-title">
        <h1 className="font-display text-5xl leading-none font-bold sm:text-6xl">Karl Lacap</h1>
        <p className="mt-1 text-lg leading-snug sm:text-xl">{ABOUT.role}</p>
        <p className="mt-2 text-lg leading-snug portrait:hidden">Every container has something in it.</p>
        <p className="mt-2 text-lg leading-snug">
          See also: <a href={asset("")}>3D harbor</a>, <a href={asset("2d/")}>2D ocean</a>
        </p>
      </header>

      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          onLamp({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
        className="pier-switch"
      >
        {night ? "Day" : "Night"}
        <span className="sr-only"> view</span>
      </button>

      <nav aria-label="Sections" className="pier-nav">
        <ul>
          {SPOTS.map((s) => (
            <li key={s.id}>
              <Link to={`/${s.id}`}>{s.name}</Link>
            </li>
          ))}
        </ul>
      </nav>

      {open ? <SpotPanel spot={open} onClose={onClose} /> : null}
    </div>
  )
}
