import { useEffect } from "react"
import { goBack, goNext, nextBeat, useJourney } from "@/story/journey"
import { BEATS } from "@/story/route"

const TYPING = "input, textarea, select, dialog"

/** Back and Next: the whole voyage without a mouse wheel. */
export default function DockPager() {
  const { here } = useJourney()
  const next = nextBeat(here.at)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
      if (!plain || (e.target as Element).closest?.(TYPING)) return
      if (e.key === "ArrowRight") goNext()
      if (e.key === "ArrowLeft") goBack()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div
      role="group"
      aria-label="Move through the site"
      className="fixed bottom-4 right-4 z-40 flex gap-3"
    >
      <button
        type="button"
        aria-label="Back"
        disabled={here === BEATS[0]}
        onClick={goBack}
        className="px-key bg-surface text-ink"
      >
        ←<span className="hidden lg:inline">Back</span>
      </button>
      <button type="button" onClick={goNext} className="px-key bg-[#1d63a3] text-white">
        <span>
          {next ? "Next" : "Restart"}
          {next ? <span className="hidden lg:inline">: {next.name}</span> : null}
        </span>
        <span aria-hidden="true">{next ? "→" : "↺"}</span>
      </button>
    </div>
  )
}
