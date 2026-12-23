import { useEffect } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import Doodle from "~/components/atoms/doodle"
import LogCalendar from "~/components/organisms/log-calendar"
import LogContents from "~/components/organisms/log-contents"
import { EntryOpening, EntryText } from "~/components/organisms/log-entry"
import Notebook from "~/components/organisms/notebook"
import { KINDS, LOG, MONTHS, type LogEntry } from "@/log/entries"

/** Bound in the order things happened, after the calendar and the contents. */
const BOUND = [...LOG].reverse()
const pageOf = (entry: LogEntry) => BOUND.indexOf(entry) * 2 + 3
const addressOf = (spread: number) => (spread ? `/log/${BOUND[spread - 1].slug}` : "/log")
const NEWEST = LOG.find((e) => !e.upcoming)

/**
 * The captain's log: a notebook that opens at a calendar and its contents, and
 * has a spread for every entry. Its address says where it is open.
 */
export default function Logbook() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const entry = BOUND.find((e) => e.slug === slug)
  const at = entry ? BOUND.indexOf(entry) + 1 : 0
  const lost = Boolean(slug && !entry)

  const kind = KINDS.find((k) => k.kind === params.get("kind"))
  const shown = kind ? LOG.filter((e) => e.kind === kind.kind) : LOG
  const now = new Date()
  const [, y, m] = /^(\d{4})-(\d{2})$/.exec(params.get("month") ?? "") ?? []
  const year = y ? Number(y) : now.getFullYear()
  const month = m ? Number(m) - 1 : now.getMonth()
  const first = BOUND[0]

  useEffect(() => {
    document.title = entry ? `${entry.title} — Captain's log` : "Captain's log — Karl Lacap"
  }, [entry])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const to = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : -1
      if (to >= 0 && to <= BOUND.length) navigate(addressOf(to))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [at, navigate])

  const onMonth = (year: number, month: number) => {
    const next = new URLSearchParams(params)
    next.set("month", `${year}-${String(month + 1).padStart(2, "0")}`)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const left = (spread: number) => (
    <>
      <div className="log-body">
        {spread ? (
          <EntryOpening entry={BOUND[spread - 1]} />
        ) : (
          <>
            <h1 className="log-title log-cover">Captain&apos;s log</h1>
            <p className="log-owner">
              Karl Lacap{first ? `, since ${MONTHS[first.month]} ${first.year}` : ""}
            </p>
            <LogCalendar entries={shown} year={year} month={month} onMonth={onMonth} />
          </>
        )}
      </div>
      <footer className="log-foot">
        {spread ? <Link to={addressOf(spread - 1)}>← {spread === 1 ? "Contents" : "Turn back"}</Link> : <span />}
        <span>{spread * 2 + 1}</span>
      </footer>
    </>
  )

  const right = (spread: number) => (
    <>
      <div className="log-body">
        {spread ? (
          <EntryText entry={BOUND[spread - 1]} />
        ) : (
          <>
            {lost ? <p className="log-lost">The page you were looking for isn&apos;t in here.</p> : null}
            <LogContents entries={shown} pageOf={pageOf} />
            <Doodle of="whale" className="mx-auto mt-auto w-3/5 max-w-60 pt-8" />
          </>
        )}
      </div>
      <footer className="log-foot">
        <span>{spread * 2 + 2}</span>
        {spread < BOUND.length ? <Link to={addressOf(spread + 1)}>Next page →</Link> : <span>To be continued</span>}
      </footer>
    </>
  )

  return (
    <Notebook at={at} left={left} right={right}>
      <nav aria-label="Index tabs" className="log-tabs">
        <Link to="/log" aria-current={at === 0 && !kind ? "page" : undefined} className="log-tab">
          All
        </Link>
        {KINDS.filter((k) => LOG.some((e) => e.kind === k.kind)).map((k) => (
          <Link
            key={k.kind}
            to={`/log?kind=${k.kind}`}
            aria-current={at === 0 && kind === k ? "page" : undefined}
            className={`log-tab log-kind-${k.kind}`}
          >
            {k.plural}
          </Link>
        ))}
      </nav>
      {NEWEST ? (
        <Link to={`/log/${NEWEST.slug}`} className="log-ribbon">
          Newest
        </Link>
      ) : null}
    </Notebook>
  )
}
