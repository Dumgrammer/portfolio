import { useEffect, useState } from "react"
import { prefersReducedMotion } from "@/motion"

/** What someone says, a line at a time, in a box along the bottom. */
export default function Talk({ who, lines, onDone }: { who: string; lines: string[]; onDone: () => void }) {
  const [at, setAt] = useState(0)
  const last = at === lines.length - 1
  const line = lines[at]
  const [said, setSaid] = useState(0)
  const whole = said >= line.length

  // the first press shows the rest of the line, the next one goes on
  const onNext = () => (!whole ? setSaid(line.length) : last ? onDone() : setAt(at + 1))

  // a letter at a time, as it is said
  useEffect(() => {
    setSaid(prefersReducedMotion() ? line.length : 0)
    const timer = setInterval(() => setSaid((n) => (n >= line.length ? n : n + 1)), 28)
    return () => clearInterval(timer)
  }, [line])

  // the space bar and Enter go on without having to find the button first
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code !== "Space" && e.code !== "Enter") || e.repeat || (e.target as HTMLElement).closest("a, button")) return
      e.preventDefault()
      onNext()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  return (
    <section aria-label={`${who} says`} className="talk">
      <p className="talk-who">{who}</p>
      <p className="talk-line">
        <span className="sr-only" aria-live="polite">
          {line}
        </span>
        <span aria-hidden="true">
          {line.slice(0, said)}
          <span className="talk-rest">{line.slice(said)}</span>
        </span>
      </p>
      <button type="button" className="talk-next" onClick={onNext}>
        <span className="sr-only">{last ? "Let's go" : "Next"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 3.5c0-1.6 1.4-2 2.4-1.2l10 8.2c1 .8 1 2.2 0 3l-10 8.2c-1 .8-2.4.4-2.4-1.2z" />
        </svg>
      </button>
    </section>
  )
}
