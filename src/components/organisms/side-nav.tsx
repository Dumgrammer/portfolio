import { useEffect, useState } from "react"
import { useLocation } from "react-router-dom"
import ContainerIcon from "@/components/atoms/container-icon"
import MenuButton from "@/components/molecules/menu-button"
import ThemeToggle from "@/components/molecules/theme-toggle"
import Sidebar from "@/components/organisms/sidebar"
import { PORTS } from "@/ports"
import { useJourney } from "@/story/journey"

export default function SideNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const here = PORTS[useJourney().here.port]

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 border-r border-sidebar-border bg-sidebar/95 px-4 py-6 backdrop-blur lg:flex lg:flex-col">
        <Sidebar />
      </aside>

      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-sidebar-border bg-sidebar/90 px-4 py-3 backdrop-blur lg:hidden">
        <span className="flex items-center gap-2.5 text-sm font-medium">
          <ContainerIcon accent={here.accent} className="h-3.5 w-7" />
          {here.label}
        </span>
        <div className="flex items-center gap-2">
          <div className="w-28">
            <ThemeToggle />
          </div>
          <MenuButton
              open={open}
              onToggle={() => setOpen((v) => !v)}
              className="border border-sidebar-border text-ink"
            />
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu overlay"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 pt-16 shadow-xl">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  )
}
