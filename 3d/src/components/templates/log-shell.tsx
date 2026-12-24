import { useEffect, type ReactNode } from "react"
import { Link, useLocation } from "react-router-dom"
import { asset } from "@/asset"
import SkyOrb from "@/components/molecules/sky-orb"
import { useTheme } from "@/theme"
import { HARBOR } from "~/story/stages"

/** The desk the log lies on, with a way back to the harbor. */
export default function LogShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const night = useTheme().resolved === "dark"

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname])

  return (
    <div className="log-page">
      <img src={asset(`log/desk-${night ? "night" : "day"}.webp`)} alt="" className="log-desk" />
      <Link to={HARBOR} className="log-back">
        ← Back to the harbor
      </Link>
      <SkyOrb />
      <main>{children}</main>
    </div>
  )
}
