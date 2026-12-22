import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import MenuButton from "@/components/molecules/menu-button"
import SiteMark from "@/components/molecules/site-mark"
import ThemeToggle from "@/components/molecules/theme-toggle"
import Sidebar from "@/components/organisms/sidebar"

export default function SideNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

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
        <Link to="/" className="font-display text-xl font-bold">
          <SiteMark />
        </Link>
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
