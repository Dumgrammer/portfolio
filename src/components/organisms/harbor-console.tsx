import { useEffect, useState } from "react"
import DockerTerminal from "@/components/organisms/docker-terminal"
import { prefersReducedMotion } from "@/motion"

/** Types text out one character at a time. */
function useTyped(text: string): string {
  const [length, setLength] = useState(text.length)
  useEffect(() => {
    if (prefersReducedMotion()) {
      setLength(text.length)
      return
    }
    let n = 0
    setLength(0)
    const timer = setInterval(() => {
      n++
      setLength(n)
      if (n >= text.length) clearInterval(timer)
    }, 22)
    return () => clearInterval(timer)
  }, [text])
  return text.slice(0, length)
}

/** Dock status in the corner. Opens into a terminal that really works. */
export default function HarborConsole({
  status,
  command,
}: {
  status: string
  command: string
}) {
  const [open, setOpen] = useState(false)
  const typed = useTyped(command)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <aside
      aria-label="Harbor console"
      className="fixed bottom-3 left-3 z-40 flex max-w-[calc(100vw-1.5rem)] flex-col items-start gap-3 sm:bottom-4 sm:left-4"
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
        className="frame max-w-[calc(100vw-14.5rem)] cursor-pointer bg-hull/95 px-3 py-1.5 text-left font-mono text-xs text-foam transition hover:bg-rim"
      >
        <span className="flex items-center gap-2 text-[0.65rem] text-mist">
          <span className="h-2 w-2 shrink-0 animate-pulse bg-[#5fd38a]" />
          <span className="truncate">
            <span className="hidden sm:inline">DOCK_STATUS: </span>
            {status}
          </span>
        </span>
        <span className="block truncate">
          <span className="text-[#7cc4ff]">$</span> {typed}
          <span className="cli-caret">▌</span>
        </span>
      </button>
    </aside>
  )
}
