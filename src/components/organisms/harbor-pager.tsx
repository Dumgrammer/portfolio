import { useEffect, useState } from "react"
import { currentStep, stopTravel, travelTo } from "@/story/travel"
import { STEPS } from "@/story/stages"

const TYPING = "input, textarea, select, dialog"

const move = (by: number) => travelTo(currentStep() + by)

/** Back and Next, for getting through the harbor without scrolling. */
export default function HarborPager() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const update = () => setStep(currentStep())
    const onKey = (e: KeyboardEvent) => {
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (by && plain && !(e.target as Element).closest?.(TYPING)) move(by)
      else if (e.key !== "Enter") stopTravel()
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("keydown", onKey)
    window.addEventListener("wheel", stopTravel, { passive: true })
    window.addEventListener("touchmove", stopTravel, { passive: true })
    return () => {
      stopTravel()
      window.removeEventListener("scroll", update)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("wheel", stopTravel)
      window.removeEventListener("touchmove", stopTravel)
    }
  }, [])

  const next = STEPS[step + 1]
  return (
    <div
      role="group"
      aria-label="Move through the harbor"
      className="fixed bottom-4 right-[4.25rem] z-40 flex gap-2.5 sm:right-5"
    >
      <button
        type="button"
        aria-label="Back"
        disabled={step === 0}
        onClick={() => move(-1)}
        className="key-dark h-10 px-3"
      >
        ←<span className="hidden lg:inline"> Back</span>
      </button>
      <button
        type="button"
        onClick={() => (next ? move(1) : travelTo(0))}
        className="key-blue h-10 px-3 sm:px-4"
      >
        {next ? "Next" : "Restart"}
        <span className="hidden lg:inline">{next ? `: ${next.name}` : ""}</span>
        {next ? " →" : " ↑"}
      </button>
      <span role="status" className="sr-only">
        {STEPS[step].name}
      </span>
    </div>
  )
}
