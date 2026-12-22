import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react"
import DockConsole from "@/components/organisms/dock-console"
import DockPager from "@/components/organisms/dock-pager"
import OceanWorld from "@/components/organisms/ocean-world"
import SideNav from "@/components/organisms/side-nav"
import TopNav from "@/components/organisms/top-nav"
import { PORTS, portIndex } from "@/ports"
import { useNavLayout } from "@/nav-layout"
import { scrollToTop, scrollTopFor } from "@/stops"
import { followPointer } from "@/tilt"
import { useVoyage } from "@/voyage"

/** Ocean, navigation, and the page currently docked. Stays mounted. */
export default function SiteShell({ children }: { children: ReactNode }) {
  const { layout } = useNavLayout()
  const { phase, shown } = useVoyage()
  const main = useRef<HTMLElement>(null)
  const firstPage = useRef(shown.pathname)
  const isSide = layout === "side"

  useEffect(() => {
    const port = PORTS[portIndex(shown.pathname)]
    document.title =
      port.path === "/"
        ? "Karl Lacap — Portfolio"
        : `${port.title} — Karl Lacap`

    if (firstPage.current !== shown.pathname) {
      firstPage.current = ""
      main.current?.focus({ preventScroll: true })
    }
    if (shown.hash) {
      const target = document.getElementById(shown.hash.slice(1))
      const timer = setTimeout(() => {
        if (target) scrollToTop(scrollTopFor(target))
      }, 450)
      return () => clearTimeout(timer)
    }
  }, [shown])

  useEffect(followPointer, [])

  // Aim the 3D vanishing point at the middle of the visible screen.
  useLayoutEffect(() => {
    if (phase !== "sailing") {
      const eye = window.scrollY + window.innerHeight * 0.45
      main.current?.style.setProperty("--eye", `${eye}px`)
    }
  }, [phase, shown])

  return (
    <div className="relative min-h-full overflow-x-clip font-body text-ink">
      <OceanWorld />
      {isSide ? <SideNav /> : <TopNav />}
      <main
        ref={main}
        key={shown.pathname}
        tabIndex={-1}
        data-phase={phase}
        inert={phase !== "docked"}
        className={`voyage-page relative z-10 mx-auto max-w-6xl px-5 outline-none ${
          isSide
            ? "pt-24 lg:ml-56 lg:w-[calc(100%-14rem)] lg:max-w-none lg:px-10 lg:pt-14"
            : "pt-24 sm:pt-28 short:pt-20"
        }`}
      >
        <div className="voyage-plane">{children}</div>
      </main>
      <DockConsole beside={isSide} />
      <DockPager />
    </div>
  )
}
