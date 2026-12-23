import { useEffect, useState } from "react"

/** What someone says, a line at a time, in a box along the bottom. */
export default function Talk({ who, lines, onDone }: { who: string; lines: string[]; onDone: () => void }) {
  const [at, setAt] = useState(0)
  const last = at === lines.length - 1

  const onNext = () => (last ? onDone() : setAt(at + 1))

  // Enter goes on without having to find the button first
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.code === "Enter" && !(e.target as HTMLElement).closest("a, button") && onNext()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  return (
    <section aria-label={`${who} says`} className="talk">
      <p className="talk-who">{who}</p>
      <p className="talk-line" aria-live="polite">
        {lines[at]}
      </p>
      <button type="button" className="talk-next" onClick={onNext}>
        {last ? "Let's go" : "Next"}
      </button>
    </section>
  )
}
