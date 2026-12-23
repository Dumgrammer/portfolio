import { asset } from "@/asset"
import Doodle, { drawingFor } from "~/components/atoms/doodle"
import { KINDS, type LogEntry } from "@/log/entries"
import { markdown } from "@/log/markdown"

const resolve = (path: string) => (/^https?:/.test(path) ? path : asset(path))

function longDate(entry: LogEntry): string {
  const date = new Date(entry.year, entry.month, entry.day)
  return date.toLocaleDateString("en-US", {
    ...(entry.precise ? { weekday: "long", day: "numeric" } : {}),
    month: "long",
    year: "numeric",
  })
}

/** The left page of an entry: when it was, what it was, and pictures taped in. */
export function EntryOpening({ entry }: { entry: LogEntry }) {
  const kind = KINDS.find((k) => k.kind === entry.kind)!
  return (
    <header className={`log-kind-${entry.kind}`}>
      <p className="log-stamp">{entry.upcoming ? "Ahead" : kind.name}</p>
      <p className="log-when">
        <time dateTime={entry.date}>{longDate(entry)}</time>
        {entry.place ? <>, {entry.place}</> : null}
      </p>
      <h1 className="log-title">{entry.title}</h1>
      {entry.photos.length ? (
        <ul className="log-photos" data-many={entry.photos.length > 1 ? "" : undefined}>
          {entry.photos.map((photo, i) => (
            <li key={photo}>
              <a href={photo} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 1} of ${entry.photos.length}`}>
                <img src={photo} alt="" loading="lazy" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <Doodle of={drawingFor(entry)} className="mx-auto mt-8 w-4/5 max-w-80" />
      )}
      {entry.tags.length ? (
        <ul aria-label="Tags" className="log-tags">
          {entry.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
    </header>
  )
}

/** The right page: the entry, as written. */
export function EntryText({ entry }: { entry: LogEntry }) {
  return (
    <>
      <div
        className="log-prose"
        dangerouslySetInnerHTML={{ __html: markdown(entry.body || entry.summary, resolve) }}
      />
      <p className="log-signed">Karl</p>
    </>
  )
}
