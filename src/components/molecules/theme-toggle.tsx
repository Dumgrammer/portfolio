import PixelIcon from "@/components/atoms/pixel-icon"
import { useTheme } from "@/theme"

/** Turns the harbor from night to day and back. */
export default function ThemeToggle() {
  const { resolved, setMode } = useTheme()
  const next = resolved === "dark" ? "light" : "dark"
  const label = next === "light" ? "Switch to day" : "Switch to night"
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={() => setMode(next)}
      className="flex h-9 w-9 cursor-pointer items-center justify-center bg-rim transition hover:bg-dock"
    >
      <PixelIcon name={resolved === "dark" ? "moon" : "sun"} />
    </button>
  )
}
