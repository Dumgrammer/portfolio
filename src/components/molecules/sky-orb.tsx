import { useEffect, useState } from "react"
import PixelIcon from "@/components/atoms/pixel-icon"
import { useTheme } from "@/theme"

/** Where the sun or moon is on screen, in CSS pixels, and whether it is in view. */
export type Orb = { x: number; y: number; radius: number; ahead: boolean }

/** Gap kept from the edge of the screen while the orb is out of sight. */
const EDGE = 30
/** Shown once, so the first visit learns that the sky can be touched. */
const HINTED = "harbor-orb-hint"

/**
 * The sun by day and the moon by night, painted in the sky of either site.
 * This button sits right over it; touching it turns day to night, spreading
 * out from the sun or moon itself. While the sky has it out of view, it waits
 * at the edge of the screen on its side.
 */
export default function SkyOrb() {
  const { resolved, setMode } = useTheme()
  const [hint, setHint] = useState(false)
  const next = resolved === "dark" ? "light" : "dark"
  const label = next === "light" ? "Raise the sun" : "Bring out the moon"

  useEffect(() => {
    if (localStorage.getItem(HINTED)) return
    const show = setTimeout(() => setHint(true), 2500)
    const hide = setTimeout(() => {
      setHint(false)
      localStorage.setItem(HINTED, "1")
    }, 8500)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [])

  return (
    <button
      type="button"
      data-orb
      data-docked=""
      data-hint={hint ? "" : undefined}
      aria-label={next === "light" ? "Switch to day" : "Switch to night"}
      onClick={(e) => {
        const { left, top, width, height } =
          e.currentTarget.getBoundingClientRect()
        localStorage.setItem(HINTED, "1")
        setHint(false)
        setMode(next, { x: left + width / 2, y: top + height / 2 })
      }}
      className="sky-orb"
    >
      <span aria-hidden="true" className="sky-orb-icon">
        <PixelIcon name={resolved === "dark" ? "moon" : "sun"} />
      </span>
      <span aria-hidden="true" className="sky-orb-tag">
        {label}
      </span>
    </button>
  )
}

/** Keeps the button over the orb, or at the screen edge in its direction. */
export function placeOrb({ x, y, radius, ahead }: Orb) {
  const el = document.querySelector<HTMLElement>("[data-orb]")
  if (!el) return
  const docked = el.hasAttribute("data-docked")
  // the camera sways towards the pointer; a docked orb holds still under it
  if (docked && el.matches(":hover")) return
  const w = window.innerWidth
  const h = window.innerHeight
  // on phones the navigation runs along the top
  const top = w < 640 ? 84 : EDGE
  // leaves the edge only once it is well inside, so it doesn't flicker
  // between the two while the camera sways
  const margin = docked ? radius * 1.1 : radius * 0.4
  const seen =
    ahead &&
    x > margin &&
    x < w - margin &&
    y > top - EDGE + margin &&
    y < h * 0.8
  const at = seen
    ? { x, y }
    : {
        x: Math.min(w - EDGE, Math.max(EDGE, x)),
        y: Math.min(Math.max(top, h * 0.2), Math.max(top, y)),
      }
  el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -50%)`
  el.style.setProperty("--size", `${Math.round(Math.max(44, radius * 2))}px`)
  el.toggleAttribute("data-docked", !seen)
}
