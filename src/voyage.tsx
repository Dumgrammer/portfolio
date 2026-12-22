import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { useLocation, type Location } from "react-router-dom"
import { portIndex } from "@/data"

const FADE_MS = 420
const SAIL_MS = 2300
/** The next page is already flying in while the ship slows down. */
const REVEAL_MS = SAIL_MS - FADE_MS - 600

export type Phase = "docked" | "leaving" | "sailing"

type VoyageValue = {
  phase: Phase
  /** Port the ship is at, or on its way to. */
  destination: number
  /** Location whose page is on screen; trails the URL during a voyage. */
  shown: Location
  sailMs: number
  /** Ends the current voyage early. */
  skip: () => void
}

const VoyageContext = createContext<VoyageValue | null>(null)

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Turns route changes into voyages: the page fades out, the ship sails, and
 * the new page appears on arrival. The URL changes immediately, so links,
 * reloads, and the back button behave normally.
 */
export function VoyageProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const [shown, setShown] = useState(location)
  const [phase, setPhase] = useState<Phase>("docked")
  const shownRef = useRef(shown)
  const latest = useRef(location)
  latest.current = location

  const arrive = useCallback(() => {
    shownRef.current = latest.current
    setShown(latest.current)
    setPhase("docked")
  }, [])

  useEffect(() => {
    if (location === shownRef.current) return
    const samePort =
      portIndex(location.pathname) === portIndex(shownRef.current.pathname)
    if (samePort || prefersReducedMotion()) {
      if (!samePort) window.scrollTo({ top: 0, behavior: "instant" })
      arrive()
      return
    }

    setPhase((current) => (current === "sailing" ? "sailing" : "leaving"))
    const fade = setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "instant" })
      setPhase("sailing")
    }, FADE_MS)
    const reveal = setTimeout(arrive, FADE_MS + REVEAL_MS)
    return () => {
      clearTimeout(fade)
      clearTimeout(reveal)
    }
  }, [location, arrive])

  const skip = useCallback(() => {
    if (shownRef.current === latest.current) return
    window.scrollTo({ top: 0, behavior: "instant" })
    arrive()
  }, [arrive])

  return (
    <VoyageContext.Provider
      value={{
        phase,
        destination: portIndex(location.pathname),
        shown,
        sailMs: SAIL_MS,
        skip,
      }}
    >
      {children}
    </VoyageContext.Provider>
  )
}

export function useVoyage() {
  const ctx = useContext(VoyageContext)
  if (!ctx) throw new Error("useVoyage must be used within VoyageProvider")
  return ctx
}
