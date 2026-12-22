import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import LayoutToggle from "@/components/molecules/layout-toggle"
import MenuButton from "@/components/molecules/menu-button"
import NavItem from "@/components/molecules/nav-item"
import SiteMark from "@/components/molecules/site-mark"
import TalkLink from "@/components/molecules/talk-link"
import ThemeToggle from "@/components/molecules/theme-toggle"
import { PORTS } from "@/data"

/** Glass bar across the top, with a drop-down menu on smaller screens. */
export default function TopNav({ className = "" }: { className?: string }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  useEffect(close, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className={className}>
      {open ? (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-40 bg-[#04101f]/60 xl:hidden"
        />
      ) : null}
      <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-5">
        <nav aria-label="Main" className="glass relative mx-auto max-w-6xl">
          <div className="flex h-14 items-center justify-between gap-3 pl-4 pr-2.5">
            <Link to="/" className="shrink-0">
              <SiteMark />
            </Link>
            <ul className="hidden items-center gap-1 xl:flex">
              {PORTS.slice(1, -1).map((port) => (
                <li key={port.path}>
                  <NavItem
                    variant="bar"
                    to={port.path}
                    label={port.label}
                    active={pathname === port.path}
                  />
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <div className="hidden w-[6.5rem] sm:block">
                <ThemeToggle />
              </div>
              <div className="hidden lg:block">
                <LayoutToggle />
              </div>
              <TalkLink className="hidden sm:inline-flex" />
              <MenuButton
                open={open}
                onToggle={() => setOpen((v) => !v)}
                className="xl:hidden"
              />
            </div>
          </div>
          <span aria-hidden="true" className="nav-progress" />
          {open ? (
            <div className="border-t border-[#2496ed]/30 p-2 xl:hidden">
              <ul>
                {PORTS.map((port) => (
                  <li key={port.path}>
                    <NavItem
                      to={port.path}
                      label={port.label}
                      active={pathname === port.path}
                      onNavigate={close}
                    />
                  </li>
                ))}
              </ul>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#2496ed]/30 pt-2 sm:hidden">
                <ThemeToggle />
                <TalkLink onNavigate={close} className="flex" />
              </div>
            </div>
          ) : null}
        </nav>
      </header>
    </div>
  )
}
