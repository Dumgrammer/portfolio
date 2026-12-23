import { Link } from "react-router-dom"
import { KINDS, when, type LogEntry } from "@/log/entries"

/** One entry in the log: what kind, when, and a line about it. */
export default function LogCard({ entry }: { entry: LogEntry }) {
  const kind = KINDS.find((k) => k.kind === entry.kind)!
  return (
    <article id={entry.slug} className="log-sheet scroll-mt-24 p-5 sm:p-6">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-(--log-muted)">
        <span className="inline-flex items-center gap-2 uppercase tracking-wider">
          <span className="log-mark" aria-hidden="true" />
          {entry.upcoming ? `${kind.name}, ahead` : kind.name}
        </span>
        <time dateTime={entry.date}>{when(entry)}</time>
        {entry.place ? <span>@ {entry.place}</span> : null}
      </p>
      <h3 className="mt-3 font-display text-3xl leading-none">
        <Link to={`/log/${entry.slug}`} className="hover:text-(--log-event)">
          {entry.title}
        </Link>
      </h3>
      {entry.summary ? <p className="mt-3 leading-relaxed text-(--log-muted)">{entry.summary}</p> : null}
      {entry.photos.length ? (
        <Link to={`/log/${entry.slug}`} tabIndex={-1} aria-hidden="true" className="mt-4 grid grid-cols-4 gap-2">
          {entry.photos.slice(0, 4).map((photo) => (
            <img
              key={photo}
              src={photo}
              alt=""
              loading="lazy"
              className="aspect-square w-full border-2 border-(--log-line) object-cover"
            />
          ))}
        </Link>
      ) : null}
      {entry.tags.length ? (
        <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <li key={tag} className="log-chip">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  )
}
