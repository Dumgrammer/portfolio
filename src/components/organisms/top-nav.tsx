import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import ContainerIcon from "@/components/atoms/container-icon"
import LayoutToggle from "@/components/molecules/layout-toggle"
import MenuButton from "@/components/molecules/menu-button"
import ThemeToggle from "@/components/molecules/theme-toggle"
import { PORTS } from "@/ports"
import { useJourney } from "@/story/journey"

export default function TopNav() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const links = PORTS.slice(0, -1)
  const here = PORTS[useJourney().here.port]

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <nav className="relative z-50 flex w-full max-w-5xl items-center justify-between gap-2 px-box bg-surface p-1.5 pl-4 xl:pl-1.5">
          <span className="flex items-center gap-2.5 text-sm font-medium xl:hidden">
            <ContainerIcon accent={here.accent} className="h-3.5 w-7" />
            {here.label}
          </span>
          <ul className="hidden items-center gap-0.5 xl:flex">
            {links.map((item) => {
              const active = item === here
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    aria-current={active ? "page" : undefined}
                    className={`px-3 py-1.5 text-sm font-medium transition ${
                      active ? "bg-ink text-paper" : "hover:bg-paper"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
          <div className="flex items-center gap-1.5">
            <div className="hidden w-[7rem] sm:block">
              <ThemeToggle />
            </div>
            <div className="hidden w-[5rem] sm:block">
              <LayoutToggle />
            </div>
            <Link
              to="/contact"
              className="hidden px-chip bg-g-yellow px-4 py-1.5 text-sm font-semibold text-[#0f0f0f] transition hover:-translate-y-0.5 sm:inline-flex"
            >
              Let&apos;s talk
            </Link>
            <MenuButton
              open={open}
              onToggle={() => setOpen((v) => !v)}
              className="px-chip xl:hidden"
            />
          </div>
        </nav>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 bg-paper/95 px-4 pb-8 pt-24 backdrop-blur xl:hidden">
          <ul className="mx-auto flex max-w-md flex-col gap-1">
            {links.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 text-lg font-medium hover:bg-surface"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:hidden">
            <ThemeToggle />
            <LayoutToggle />
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="px-chip bg-g-yellow px-4 py-2.5 text-center text-sm font-semibold text-[#0f0f0f]"
            >
              Let&apos;s talk
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
