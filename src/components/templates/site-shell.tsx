import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import DockerWorld from "@/components/organisms/docker-world"
import OceanWorld from "@/components/organisms/ocean-world"
import SideNav from "@/components/organisms/side-nav"
import TopNav from "@/components/organisms/top-nav"
import { PORTS, portIndex } from "@/data"
import { useNavLayout } from "@/nav-layout"
import { useVoyage } from "@/voyage"

/** Ocean, navigation, and the page currently docked. Stays mounted. */
export default function SiteShell({ children }: { children: ReactNode }) {
  const { layout } = useNavLayout()
  const { phase, shown } = useVoyage()
  const main = useRef<HTMLElement>(null)
  const firstPage = useRef(shown.pathname)
  const [covered, setCovered] = useState(false)
  const atHome = portIndex(shown.pathname) === 0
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
    if (shown.hash && shown.pathname !== "/") {
      const target = document.getElementById(shown.hash.slice(1))
      const timer = setTimeout(() => target?.scrollIntoView(), 450)
      return () => clearTimeout(timer)
    }
  }, [shown])

  // Aim the 3D vanishing point at the middle of the visible screen.
  useLayoutEffect(() => {
    if (phase !== "sailing") {
      const eye = window.scrollY + window.innerHeight * 0.45
      main.current?.style.setProperty("--eye", `${eye}px`)
    }
  }, [phase, shown])

  return (
    <div className="relative min-h-full overflow-x-clip font-body text-ink">
      <OceanWorld covered={covered} />
      <DockerWorld active={atHome && phase === "docked"} onReady={setCovered} />
      {isSide ? <SideNav /> : <TopNav />}
      <main
        ref={main}
        key={shown.pathname}
        tabIndex={-1}
        data-phase={phase}
        inert={phase !== "docked"}
        className={`voyage-page relative z-10 mx-auto max-w-6xl px-5 outline-none ${
          isSide ? "lg:ml-56 lg:w-[calc(100%-14rem)] lg:max-w-none lg:px-10" : ""
        } ${atHome ? "" : isSide ? "pt-24 lg:pt-14" : "pt-24 sm:pt-28"}`}
      >
        <div className="voyage-plane">{children}</div>
      </main>
    </div>
  )
}
