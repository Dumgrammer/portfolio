import { Link } from "react-router-dom"
import { when, type LogEntry } from "@/log/entries"

type Props = {
  entries: LogEntry[]
  /** The number at the foot of an entry's first page. */
  pageOf: (entry: LogEntry) => number
}

function Rows({ entries, pageOf }: Props) {
  return (
    <ol>
      {entries.map((entry) => (
        <li key={entry.slug} className={`log-row log-kind-${entry.kind}`}>
          <Link to={`/log/${entry.slug}`}>
            <span className="log-row-title">{entry.title}</span>
            <span aria-hidden="true" className="log-leader" />
            <span className="log-row-page">
              <span className="sr-only">page </span>
              {pageOf(entry)}
            </span>
          </Link>
          <time dateTime={entry.date}>{when(entry)}</time>
        </li>
      ))}
    </ol>
  )
}

/** The contents page: what is still ahead, then everything so far, newest first. */
export default function LogContents({ entries, pageOf }: Props) {
  const ahead = entries.filter((e) => e.upcoming).reverse()
  const past = entries.filter((e) => !e.upcoming)
  return (
    <>
      {ahead.length ? (
        <section aria-label="On the horizon">
          <h2 className="log-heading">On the horizon</h2>
          <Rows entries={ahead} pageOf={pageOf} />
        </section>
      ) : null}
      <section aria-label="Written so far" className={ahead.length ? "mt-8" : ""}>
        <h2 className="log-heading">Written so far</h2>
        {past.length ? <Rows entries={past} pageOf={pageOf} /> : <p className="log-faint">Nothing yet.</p>}
      </section>
    </>
  )
}
