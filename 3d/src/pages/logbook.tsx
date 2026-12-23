import { useEffect, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import LogCard from "~/components/molecules/log-card"
import LogAlmanac from "~/components/organisms/log-almanac"
import LogTimeline from "~/components/organisms/log-timeline"
import { KINDS, LOG, MONTHS, type LogKind } from "@/log/entries"

/**
 * The captain's log: milestones, events, notes, and things shipped, with a
 * year of them at a glance. What is still ahead is on the horizon.
 */
export default function Logbook() {
  const [params, setParams] = useSearchParams()
  const filter = KINDS.find((k) => k.kind === params.get("kind"))?.kind ?? null
  const shown = filter ? LOG.filter((e) => e.kind === filter) : LOG
  const ahead = shown.filter((e) => e.upcoming).reverse()
  const past = shown.filter((e) => !e.upcoming)

  const years = useMemo(() => {
    const all = new Set([new Date().getFullYear(), ...LOG.map((e) => e.year)])
    return [...all].sort((a, b) => a - b)
  }, [])
  const year = Number(params.get("year")) || new Date().getFullYear()
  const first = LOG[LOG.length - 1]

  useEffect(() => {
    document.title = "Captain's log — Karl Lacap"
  }, [])

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const choose = (kind: LogKind | null) => set("kind", kind)

  return (
    <>
      <section aria-labelledby="log-title">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-(--log-muted)">
          Kept by Karl Lacap{first ? ` since ${MONTHS[first.month]} ${first.year}` : ""}
        </p>
        <h1 id="log-title" className="mt-3 font-display text-6xl leading-none sm:text-8xl">
          Captain&apos;s log
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-(--log-muted)">
          Milestones, events, notes, and things shipped, written down as they happen. Whatever is
          still ahead is on the horizon.
        </p>
      </section>

      <div role="group" aria-label="Show" className="mt-8 flex flex-wrap gap-2 font-mono text-sm">
        <button type="button" aria-pressed={!filter} onClick={() => choose(null)} className="log-chip log-filter">
          All {LOG.length}
        </button>
        {KINDS.map(({ kind, plural }) => {
          const count = LOG.filter((e) => e.kind === kind).length
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={filter === kind}
              disabled={!count}
              onClick={() => choose(filter === kind ? null : kind)}
              className={`log-chip log-filter log-kind-${kind} inline-flex items-center gap-2 disabled:opacity-40`}
            >
              <span className="log-mark" aria-hidden="true" />
              {plural} {count}
            </button>
          )
        })}
      </div>

      <div className="mt-6">
        <LogAlmanac
          entries={shown}
          year={years.includes(year) ? year : years[years.length - 1]}
          years={years}
          onYear={(y) => set("year", String(y))}
        />
      </div>

      {ahead.length ? (
        <section aria-labelledby="horizon" className="mt-14">
          <h2 id="horizon" className="font-display text-4xl leading-none">
            On the horizon
          </h2>
          <p className="mt-2 text-(--log-muted)">Coming up, soonest first.</p>
          <ol className="log-line mt-6 space-y-5">
            {ahead.map((entry) => (
              <li key={entry.slug} className={`log-kind-${entry.kind} log-horizon relative`}>
                <span className="log-pin" aria-hidden="true" />
                <LogCard entry={entry} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="wake" className="mt-14">
        <h2 id="wake" className="font-display text-4xl leading-none">
          In the wake
        </h2>
        <p className="mt-2 text-(--log-muted)">Everything so far, newest first.</p>
        <div className="mt-6">
          {past.length ? (
            <LogTimeline entries={past} />
          ) : (
            <p className="font-mono text-sm text-(--log-muted)">Nothing here yet.</p>
          )}
        </div>
      </section>
    </>
  )
}
