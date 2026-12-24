import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { prefersReducedMotion } from "@/motion"

export type ThemeMode = "light" | "dark" | "system"

type ThemeContextValue = {
  mode: ThemeMode
  resolved: "light" | "dark"
  /** `from` is where on screen the change starts spreading out. */
  setMode: (mode: ThemeMode, from?: Origin) => void
}

type Origin = { x: number; y: number }

const STORAGE_KEY = "karl-theme"
const ThemeContext = createContext<ThemeContextValue | null>(null)

function getSystemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

function applyTheme(resolved: "light" | "dark") {
  document.documentElement.classList.toggle("dark", resolved === "dark")
  document.documentElement.style.colorScheme = resolved
}

function resolveMode(mode: ThemeMode): "light" | "dark" {
  return mode === "system" ? getSystemTheme() : mode
}

/** Light expands from top-right; dark expands from bottom-left. */
function rippleOrigin(next: "light" | "dark") {
  if (next === "light") {
    return { x: window.innerWidth, y: 0 }
  }
  return { x: 0, y: window.innerHeight }
}

function runThemeRipple(
  next: "light" | "dark",
  commit: () => void,
  from?: Origin,
) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>
    }
  }

  if (!doc.startViewTransition || prefersReducedMotion()) {
    commit()
    return
  }

  const { x, y } = from ?? rippleOrigin(next)
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  )

  const transition = doc.startViewTransition(commit)

  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 640,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        pseudoElement: "::view-transition-new(root)",
      },
    )
  })
}

/** What a site opens in: what was chosen before, or `first` for someone who has never chosen. */
export function openingTheme(first: "light" | "dark"): "light" | "dark" {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === "system") return getSystemTheme()
  return stored === "light" || stored === "dark" ? stored : first
}

/** `first` is what someone sees who has never chosen. */
export function ThemeProvider({ children, first = "dark" }: { children: ReactNode; first?: "light" | "dark" }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "system"
    const stored = localStorage.getItem(STORAGE_KEY) as ThemeMode | null
    return stored === "light" || stored === "dark" || stored === "system"
      ? stored
      : first
  })
  const [resolved, setResolved] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light"
    return openingTheme(first)
  })

  useEffect(() => {
    if (mode !== "system") return

    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = () => {
      const sys = getSystemTheme()
      setResolved(sys)
      applyTheme(sys)
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [mode])

  const setMode = useCallback(
    (next: ThemeMode, from?: Origin) => {
      const nextResolved = resolveMode(next)

      const commit = () => {
        setModeState(next)
        localStorage.setItem(STORAGE_KEY, next)
        setResolved(nextResolved)
        applyTheme(nextResolved)
      }

      if (nextResolved === resolved) {
        commit()
        return
      }

      runThemeRipple(nextResolved, commit, from)
    },
    [resolved],
  )

  return (
    <ThemeContext.Provider value={{ mode, resolved, setMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
