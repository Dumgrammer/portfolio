import { Link } from "react-router-dom"
import { when, type LogEntry } from "@/log/entries"

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

type Props = {
  entries: LogEntry[]
  year: number
  /** 0 to 11. */
  month: number
  onMonth: (year: number, month: number) => void
}

/** A month drawn by hand, with a ring around every day that has a page. */
export default function LogCalendar({ entries, year, month, onMonth }: Props) {
  const now = new Date()
  const first = new Date(year, month, 1)
  const name = first.toLocaleString("en-US", { month: "long" })
  const days = new Date(year, month + 1, 0).getDate()
  // weeks start on Monday
  const lead = (first.getDay() + 6) % 7
  const here = entries.filter((e) => e.year === year && e.month === month).reverse()
  const step = (by: number) => {
    const to = new Date(year, month + by, 1)
    onMonth(to.getFullYear(), to.getMonth())
  }

  return (
    <section aria-label={`${name} ${year}`}>
      <div className="log-month">
        <button type="button" aria-label="Month before" onClick={() => step(-1)}>
          ‹
        </button>
        <h2 aria-live="polite">
          {name} {year}
        </h2>
        <button type="button" aria-label="Month after" onClick={() => step(1)}>
          ›
        </button>
      </div>
      <div className="log-grid">
        {WEEKDAYS.map((d) => (
          <span key={d} aria-hidden="true" className="log-weekday">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1
          const entry = here.find((e) => e.precise && e.day === day)
          const today = year === now.getFullYear() && month === now.getMonth() && day === now.getDate()
          if (!entry) {
            return (
              <span key={day} className="log-date" data-today={today ? "" : undefined} title={today ? "Today" : undefined}>
                {day}
              </span>
            )
          }
          return (
            <Link
              key={day}
              to={`/log/${entry.slug}`}
              aria-label={`${when(entry)}: ${entry.title}`}
              title={entry.title}
              className={`log-date log-kind-${entry.kind}`}
              data-today={today ? "" : undefined}
            >
              <svg viewBox="0 0 48 32" preserveAspectRatio="none" aria-hidden="true">
                <path d="M30 3C16 1 4 6 3 16s12 14 24 13 19-8 18-15S34 2 20 4" />
              </svg>
              {day}
            </Link>
          )
        })}
      </div>
      {here.length ? (
        <ul className="log-this-month">
          {here.map((entry) => (
            <li key={entry.slug} className={`log-kind-${entry.kind}`}>
              <Link to={`/log/${entry.slug}`}>
                <b>{entry.precise ? `The ${ordinal(entry.day)}` : "This month"}:</b> {entry.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="log-this-month log-faint">Nothing written down this month.</p>
      )}
    </section>
  )
}

function ordinal(n: number): string {
  const teen = n % 100 > 10 && n % 100 < 14
  return `${n}${teen ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`
}
