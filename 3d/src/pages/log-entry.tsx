import { useEffect } from "react"
import { Link, useParams } from "react-router-dom"
import { asset } from "@/asset"
import { KINDS, LOG, when, type LogEntry } from "@/log/entries"
import { markdown } from "@/log/markdown"

const resolve = (path: string) => (/^https?:/.test(path) ? path : asset(path))

function Neighbor({ entry, side }: { entry: LogEntry | undefined; side: "older" | "newer" }) {
  if (!entry) return <span />
  return (
    <Link
      to={`/log/${entry.slug}`}
      className={`log-sheet log-kind-${entry.kind} block p-4 hover:border-(--log-ink) ${side === "newer" ? "text-right" : ""}`}
    >
      <span className="font-mono text-xs uppercase tracking-wider text-(--log-muted)">
        {side === "older" ? "← Older" : "Newer →"} · {when(entry)}
      </span>
      <span className="mt-1 block font-display text-2xl leading-none">{entry.title}</span>
    </Link>
  )
}

/** One entry of the log, in full. */
export default function LogEntryPage() {
  const { slug } = useParams()
  const index = LOG.findIndex((e) => e.slug === slug)
  const entry = LOG[index]

  useEffect(() => {
    document.title = entry ? `${entry.title} — Captain's log` : "Not in the log — Karl Lacap"
  }, [entry])

  if (!entry) {
    return (
      <section>
        <h1 className="font-display text-6xl leading-none">Not in the log</h1>
        <p className="mt-4 text-(--log-muted)">There is no entry at this address.</p>
        <Link to="/log" className="log-chip mt-6 inline-block">
          ← All entries
        </Link>
      </section>
    )
  }

  const kind = KINDS.find((k) => k.kind === entry.kind)!
  const [cover, ...more] = entry.photos

  return (
    <article className={`log-kind-${entry.kind} ${entry.upcoming ? "log-horizon" : ""}`}>
      <Link to="/log" className="font-mono text-sm text-(--log-muted) hover:text-(--log-ink)">
        ← All entries
      </Link>
      <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-(--log-muted)">
        <span className="inline-flex items-center gap-2 uppercase tracking-wider">
          <span className="log-mark" aria-hidden="true" />
          {entry.upcoming ? `${kind.name}, ahead` : kind.name}
        </span>
        <time dateTime={entry.date}>{when(entry)}</time>
        {entry.place ? <span>@ {entry.place}</span> : null}
      </p>
      <h1 className="mt-3 max-w-3xl font-display text-5xl leading-none sm:text-7xl">{entry.title}</h1>
      {entry.tags.length ? (
        <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <li key={tag} className="log-chip">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}

      {cover ? (
        <figure className="mt-8">
          <a href={cover} target="_blank" rel="noreferrer">
            <img src={cover} alt="" className="max-h-[70vh] w-full border-2 border-(--log-line) object-cover" />
          </a>
          {more.length ? (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {more.map((photo) => (
                <a key={photo} href={photo} target="_blank" rel="noreferrer">
                  <img
                    src={photo}
                    alt=""
                    loading="lazy"
                    className="aspect-square w-full border-2 border-(--log-line) object-cover"
                  />
                </a>
              ))}
            </div>
          ) : null}
        </figure>
      ) : null}

      <div
        className="log-sheet log-prose mt-8 max-w-3xl p-6 sm:p-8"
        dangerouslySetInnerHTML={{ __html: markdown(entry.body || entry.summary, resolve) }}
      />

      <nav aria-label="More entries" className="mt-12 grid gap-4 sm:grid-cols-2">
        <Neighbor entry={LOG[index + 1]} side="older" />
        <Neighbor entry={LOG[index - 1]} side="newer" />
      </nav>
    </article>
  )
}
