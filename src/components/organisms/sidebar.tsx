import { Link, useLocation } from "react-router-dom"
import Eyebrow from "@/components/atoms/eyebrow"
import Icon from "@/components/atoms/icon"
import LayoutToggle from "@/components/molecules/layout-toggle"
import NavItem from "@/components/molecules/nav-item"
import SiteMark from "@/components/molecules/site-mark"
import ThemeToggle from "@/components/molecules/theme-toggle"
import { CONTACT, NAV_PAGES, NAV_SECTIONS } from "@/data"

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname, hash } = useLocation()

  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavigate}
        className="mb-6 font-display text-xl font-bold tracking-tight"
      >
        <SiteMark />
      </Link>

      <div className="flex flex-col gap-6">
        <div>
          <Eyebrow className="mb-2 px-2.5">On this site</Eyebrow>
          <ul className="space-y-0.5">
            {NAV_SECTIONS.map((item) => (
              <li key={item.id}>
                <NavItem
                  to={item.to}
                  label={item.label}
                  active={pathname === "/" && hash === `#${item.id}`}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-sidebar-border pt-5">
          <Eyebrow className="mb-2 px-2.5">Explore</Eyebrow>
          <ul className="space-y-0.5">
            {NAV_PAGES.map((item) => (
              <li key={item.id}>
                <NavItem
                  to={item.to}
                  label={item.label}
                  active={pathname === item.to}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-auto space-y-3 border-t border-sidebar-border pt-5">
        <div className="space-y-1.5">
          <Eyebrow className="px-1">Theme</Eyebrow>
          <ThemeToggle />
        </div>
        <div className="space-y-1.5">
          <Eyebrow className="px-1">Layout</Eyebrow>
          <LayoutToggle />
        </div>
        <div className="space-y-1.5 px-1 pt-2">
          <p className="text-xs leading-relaxed text-faint">
            For work, collabs &amp; everything else
          </p>
          <a
            href={`mailto:${CONTACT.email}`}
            className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] text-ink transition hover:text-t-blue"
          >
            <Icon name="mail" className="h-3.5 w-3.5" />
            {CONTACT.email}
          </a>
        </div>
        <a
          href={CONTACT.cv}
          download={CONTACT.cvFile}
          className="inline-flex items-center gap-1 px-1 font-mono text-xs text-muted transition hover:text-ink"
        >
          Download CV ↗
        </a>
      </div>
    </div>
  )
}
