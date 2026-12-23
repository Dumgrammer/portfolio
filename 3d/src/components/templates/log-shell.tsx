import { useEffect, type ReactNode } from "react"
import { Link, useLocation } from "react-router-dom"
import SkyOrb from "@/components/molecules/sky-orb"

/** The log's pages: off the water, with a way back to the harbor. */
export default function LogShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname])

  return (
    <div className="log-page font-body">
      <header className="mx-auto flex max-w-5xl items-center gap-4 px-5 pb-2 pt-6 pr-20 font-mono text-sm">
        <Link to="/" className="log-chip whitespace-nowrap hover:border-(--log-ink) hover:text-(--log-ink)">
          ← Back to the harbor
        </Link>
        <Link to="/log" className="hidden text-(--log-muted) hover:text-(--log-ink) sm:inline">
          karl@harbor:~/log
        </Link>
      </header>
      <SkyOrb />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-8">{children}</main>
    </div>
  )
}
