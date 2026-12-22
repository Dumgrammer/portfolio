import { useEffect, useState } from "react"
import DockerTerminal from "@/components/organisms/docker-terminal"
import { PORTS } from "@/ports"
import { useVoyage } from "@/voyage"

/**
 * Dock status in the corner. Opens into a terminal that really works.
 * `beside` keeps it clear of the side navigation.
 */
export default function DockConsole({ beside }: { beside: boolean }) {
  const { phase, destination } = useVoyage()
  const [open, setOpen] = useState(false)
  const port = PORTS[destination]
  const docked = phase === "docked"

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <aside
      aria-label="Dock console"
      className={`fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-start gap-4 ${
        beside ? "lg:left-60" : ""
      }`}
    >
      {open ? (
        <div className="w-[34rem] max-w-full">
          <DockerTerminal />
        </div>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close the terminal" : "Open the terminal"}
        onClick={() => setOpen((v) => !v)}
        className="px-chip max-w-[calc(100vw-13.5rem)] cursor-pointer bg-[#0b1424] px-3 py-1.5 text-left font-mono text-xs text-[#d7e6f7] transition hover:bg-[#1b2c4a]"
      >
        <span className="flex items-center gap-2 text-[0.65rem] text-[#a9bfd9]">
          <span
            className={`h-2 w-2 shrink-0 ${docked ? "bg-g-green" : "bg-g-yellow"}`}
          />
          <span className="truncate">
            <span className="hidden sm:inline">DOCK_STATUS: </span>
            {docked ? port.status : "SAILING"}
          </span>
        </span>
        <span className="block truncate">
          <span className="text-[#74d08c]">$</span> {port.command}
        </span>
      </button>
    </aside>
  )
}
