import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { asset } from "@/asset"
import { SPOTS } from "../../spots"

type Props = {
  night: boolean
  /** Always open, where there is no world to walk around in. */
  fixed: boolean
  onLamp: (from: { x: number; y: number }) => void
}

/** Every section as a plain list, and the switch between day and night. */
export default function PierMenu({ night, fixed, onLamp }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const shown = open || fixed

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onDown)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onDown)
    }
  }, [open])

  return (
    <div ref={box} className="menu">
      <div className="menu-bar">
        <button
          type="button"
          className="slab"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            onLamp({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
          }}
        >
          <span className="sr-only">{night ? "Day view" : "Night view"}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {night ? (
              <path d="M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM10.8 1.5h2.4v3.3h-2.4zM10.8 19.2h2.4v3.3h-2.4zM1.5 10.8h3.3v2.4H1.5zM19.2 10.8h3.3v2.4h-3.3zM3.7 5.4l1.7-1.7 2.3 2.3L6 7.7zM16.3 18l1.7-1.7 2.3 2.3-1.7 1.7zM3.7 18.6 6 16.3 7.7 18l-2.3 2.3zM16.3 6l2.3-2.3 1.7 1.7L18 7.7z" />
            ) : (
              <path d="M14.5 2.5a9.8 9.8 0 1 0 7 13.6A8.3 8.3 0 0 1 14.5 2.5z" />
            )}
          </svg>
        </button>
        {fixed ? null : (
          <button type="button" className="slab" aria-expanded={open} aria-controls="pier-sections" onClick={() => setOpen(!open)}>
            <span className="sr-only">Menu</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2.5 4.2h3.6v3.6H2.5zM8.5 4.2h13v3.6h-13zM2.5 10.2h3.6v3.6H2.5zM8.5 10.2h13v3.6h-13zM2.5 16.2h3.6v3.6H2.5zM8.5 16.2h13v3.6h-13z" />
            </svg>
          </button>
        )}
      </div>
      <nav id="pier-sections" aria-label="Sections" hidden={!shown} className="menu-list">
        <ul>
          {SPOTS.map((s) => (
            <li key={s.id}>
              <Link to={`/${s.id}`} onClick={() => setOpen(false)}>
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="menu-more">
          <li>
            <a href={asset("")}>3D harbor</a>
          </li>
          <li>
            <a href={asset("2d/")}>2D ocean</a>
          </li>
        </ul>
      </nav>
    </div>
  )
}
