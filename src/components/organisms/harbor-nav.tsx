import { useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import NavTag from "@/components/molecules/nav-tag"
import SiteMark from "@/components/molecules/site-mark"
import ThemeToggle from "@/components/molecules/theme-toggle"
import { STOPS, type StopId } from "@/story/stages"

/** Gantry crane across the top; its trolley parks over the current stop. */
export default function HarborNav({ stop }: { stop: StopId }) {
  const list = useRef<HTMLUListElement>(null)
  const [trolley, setTrolley] = useState(0)

  useLayoutEffect(() => {
    const park = () => {
      const tag = list.current?.querySelector<HTMLElement>("[aria-current]")
      if (!tag) return
      const { left, width } = tag.getBoundingClientRect()
      setTrolley(left + width / 2)
    }
    park()
    const watch = new ResizeObserver(park)
    watch.observe(list.current!)
    window.addEventListener("resize", park)
    return () => {
      watch.disconnect()
      window.removeEventListener("resize", park)
    }
  }, [stop])

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div aria-hidden="true" className="nav-beam" />
      <div
        aria-hidden="true"
        className="nav-trolley"
        style={{ transform: `translateX(${Math.round(trolley)}px)` }}
      />
      <nav
        aria-label="Main"
        className="pointer-events-none mx-auto flex max-w-6xl items-start justify-between gap-3 px-2 sm:px-5"
      >
        <Link to="/" className="nav-cab hidden px-3.5 lg:flex">
          <SiteMark />
        </Link>
        <ul ref={list} className="flex flex-1 justify-between gap-1 sm:justify-center sm:gap-3">
          {STOPS.map((item) => (
            <li key={item.id} className="min-w-0 flex-1 sm:flex-none">
              <NavTag
                to={item.path}
                label={item.label}
                icon={item.id}
                active={item.id === stop}
              />
            </li>
          ))}
        </ul>
        <div className="nav-cab fixed bottom-4 right-3 flex p-1 sm:static">
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
