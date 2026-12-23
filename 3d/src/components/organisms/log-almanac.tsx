import { Link } from "react-router-dom"
import { KINDS, MONTHS, when, type LogEntry } from "@/log/entries"

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"]

const label = (list: LogEntry[]) => list.map((e) => `${when(e)}: ${e.title}`).join("; ")

/**
 * A year of the log at a glance: twelve small months of square days, with the
 * days that have an entry lit in the color of its kind. Entries known only by
 * their month sit beside the month's name.
 */
export default function LogAlmanac({
  entries,
  year,
  years,
  onYear,
}: {
  entries: LogEntry[]
  year: number
  years: number[]
  onYear: (year: number) => void
}) {
  const now = new Date()
  const inYear = entries.filter((e) => e.year === year)
  const at = years.indexOf(year)

  return (
    <section aria-labelledby="almanac" className="log-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="almanac" className="font-display text-3xl leading-none">
          Almanac
        </h2>
        <div className="flex items-center gap-2 font-mono text-sm">
          <button
            type="button"
            aria-label="Year before"
            disabled={at <= 0}
            onClick={() => onYear(years[at - 1])}
            className="log-chip disabled:opacity-40"
          >
            ‹
          </button>
          <span aria-live="polite" className="w-12 text-center">
            {year}
          </span>
          <button
            type="button"
            aria-label="Year after"
            disabled={at >= years.length - 1}
            onClick={() => onYear(years[at + 1])}
            className="log-chip disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>
      <ul aria-label="What the colors mean" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-(--log-muted)">
        {KINDS.map(({ kind, plural }) => (
          <li key={kind} className={`log-kind-${kind} inline-flex items-center gap-1.5`}>
            <span className="log-mark" aria-hidden="true" />
            {plural}
          </li>
        ))}
        <li className="log-kind-event log-horizon inline-flex items-center gap-1.5">
          <span className="log-mark" aria-hidden="true" />
          Ahead
        </li>
      </ul>

      <ol className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-6 lg:grid-cols-4 xl:grid-cols-6">
        {MONTHS.map((name, month) => {
          const days = new Date(year, month + 1, 0).getDate()
          // weeks start on Monday
          const lead = (new Date(year, month, 1).getDay() + 6) % 7
          const inMonth = inYear.filter((e) => e.month === month)
          const loose = inMonth.filter((e) => !e.precise)
          return (
            <li key={name}>
              <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-(--log-muted)">
                {name}
                {loose.map((e) => (
                  <Link
                    key={e.slug}
                    to={`/log/${e.slug}`}
                    aria-label={label([e])}
                    title={label([e])}
                    className={`log-kind-${e.kind} ${e.upcoming ? "log-horizon" : ""} inline-flex`}
                  >
                    <span className="log-mark" />
                  </Link>
                ))}
              </p>
              <div aria-hidden="true" className="log-days mt-2 font-mono text-[0.55rem] text-(--log-muted)">
                {WEEKDAYS.map((d, i) => (
                  <span key={i} className="text-center">
                    {d}
                  </span>
                ))}
              </div>
              <div className="log-days mt-1">
                {Array.from({ length: lead }, (_, i) => (
                  <span key={`blank-${i}`} className="log-day" data-blank="" />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const day = i + 1
                  const here = inMonth.filter((e) => e.precise && e.day === day)
                  const today =
                    year === now.getFullYear() && month === now.getMonth() && day === now.getDate()
                  if (!here.length) {
                    return (
                      <span
                        key={day}
                        className="log-day"
                        data-today={today ? "" : undefined}
                        title={today ? "Today" : undefined}
                      />
                    )
                  }
                  const first = here[0]
                  return (
                    <Link
                      key={day}
                      to={`/log/${first.slug}`}
                      aria-label={label(here)}
                      title={label(here)}
                      data-horizon={first.upcoming ? "" : undefined}
                      data-today={today ? "" : undefined}
                      className={`log-day log-kind-${first.kind}`}
                    />
                  )
                })}
              </div>
            </li>
          )
        })}
      </ol>
      {inYear.length ? null : (
        <p className="mt-5 font-mono text-sm text-(--log-muted)">Nothing logged in {year} yet.</p>
      )}
    </section>
  )
}
