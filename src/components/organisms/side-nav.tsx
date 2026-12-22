import { Link, useLocation } from "react-router-dom"
import LayoutToggle from "@/components/molecules/layout-toggle"
import NavItem from "@/components/molecules/nav-item"
import SiteMark from "@/components/molecules/site-mark"
import TalkLink from "@/components/molecules/talk-link"
import ThemeToggle from "@/components/molecules/theme-toggle"
import TopNav from "@/components/organisms/top-nav"
import { CONTACT, PORTS } from "@/data"

/** Glass panel down the left. Smaller screens get the top bar instead. */
export default function SideNav() {
  const { pathname } = useLocation()

  return (
    <>
      <TopNav className="lg:hidden" />
      <aside className="glass fixed inset-y-4 left-4 z-40 hidden w-52 flex-col lg:flex">
        <Link to="/" className="border-b border-[#2496ed]/30 px-4 py-4">
          <SiteMark />
        </Link>
        <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {PORTS.slice(0, -1).map((port) => (
              <li key={port.path}>
                <NavItem
                  to={port.path}
                  label={port.label}
                  active={pathname === port.path}
                />
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-2 border-t border-[#2496ed]/30 p-2.5">
          <a
            href={CONTACT.cv}
            download={CONTACT.cvFile}
            className="block px-1 py-1 font-mono text-xs text-[#9fc4e6] transition hover:text-white"
          >
            Download CV
          </a>
          <div className="flex gap-2">
            <ThemeToggle />
            <LayoutToggle />
          </div>
          <TalkLink className="flex" />
        </div>
      </aside>
    </>
  )
}
