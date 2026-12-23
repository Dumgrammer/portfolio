import { useEffect, type ReactNode } from "react"
import DockConsole from "@/components/organisms/dock-console"
import DockPager from "@/components/organisms/dock-pager"
import SkyOrb from "@/components/molecules/sky-orb"
import OceanWorld from "@/components/organisms/ocean-world"
import VoyageRail from "@/components/organisms/voyage-rail"
import { PORTS } from "@/ports"
import { useJourney } from "@/story/journey"
import { LENGTH } from "@/story/route"
import { followPointer } from "@/tilt"

/**
 * The ocean and the content floating over it stay fixed to the screen. The page
 * itself is only as tall as the voyage is long, so that it can be scrolled.
 */
export default function SiteShell({ children }: { children: ReactNode }) {
  const { port } = useJourney().here

  useEffect(() => {
    document.title = port ? `${PORTS[port].title} — Karl Lacap` : "Karl Lacap — Portfolio"
  }, [port])

  useEffect(followPointer, [])

  return (
    <div className="relative font-body text-ink">
      <div aria-hidden="true" style={{ height: `${(LENGTH + 1) * 100}svh` }} />
      <main className="fixed inset-0 z-10 overflow-clip">
        {children}
      </main>
      <OceanWorld />
      <SkyOrb />
      <VoyageRail />
      <DockConsole />
      <DockPager />
    </div>
  )
}
