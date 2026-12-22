import type { ReactNode } from "react"

/** Dark window with the three familiar lights. Scrolls inside when it is long. */
export default function TerminalWindow({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="px-box room bg-[#0b1424] text-[#d7e6f7]">
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-[#1b2c4a] px-4 py-2 font-mono text-xs">
        <span className="h-2.5 w-2.5 bg-g-red" />
        <span className="h-2.5 w-2.5 bg-g-yellow" />
        <span className="h-2.5 w-2.5 bg-g-green" />
        <span className="ml-2 truncate">{title}</span>
      </div>
      {children}
    </div>
  )
}
