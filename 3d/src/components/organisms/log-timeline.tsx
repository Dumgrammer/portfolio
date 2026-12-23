import LogCard from "~/components/molecules/log-card"
import { MONTHS, type LogEntry } from "@/log/entries"

/** Entries down a mooring line, grouped by month, newest first. */
export default function LogTimeline({ entries }: { entries: LogEntry[] }) {
  const months: { key: string; name: string; entries: LogEntry[] }[] = []
  for (const entry of entries) {
    const key = `${entry.year}-${entry.month}`
    const last = months[months.length - 1]
    if (last?.key === key) last.entries.push(entry)
    else months.push({ key, name: `${MONTHS[entry.month]} ${entry.year}`, entries: [entry] })
  }

  return (
    <div className="space-y-10">
      {months.map((month) => (
        <section key={month.key} aria-label={month.name}>
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-(--log-muted)">{month.name}</h3>
          <ol className="log-line mt-4 space-y-5">
            {month.entries.map((entry) => (
              <li key={entry.slug} className={`log-kind-${entry.kind} relative`}>
                <span className="log-pin" aria-hidden="true" />
                <LogCard entry={entry} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
