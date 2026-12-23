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
          {night ? "Day" : "Night"}
          <span className="sr-only"> view</span>
        </button>
        {fixed ? null : (
          <button type="button" className="slab" aria-expanded={open} aria-controls="pier-sections" onClick={() => setOpen(!open)}>
            Menu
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
