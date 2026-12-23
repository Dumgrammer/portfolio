import { asset } from "@/asset"

/**
 * The captain's log: dated entries of milestones, events, notes, and things
 * shipped. Each is a Markdown file in `content/log/`, named for its address,
 * with a few fields at the top (see `content/log/_template.md`). Files whose
 * names start with `_` are left out.
 */

export type LogKind = "milestone" | "event" | "note" | "shipped"

export type LogEntry = {
  /** The file's name, which is also its address: /log/<slug>. */
  slug: string
  title: string
  /** As written: a day (2026-10-14) or only a month (2026-10). */
  date: string
  /** False when only the month is known. */
  precise: boolean
  year: number
  /** 0 to 11. */
  month: number
  /** 1 to 31; 1 when only the month is known. */
  day: number
  kind: LogKind
  tags: string[]
  place: string
  photos: string[]
  /** A drawing for the page when there are no photos; see `doodle.tsx`. */
  doodle: string
  summary: string
  body: string
  /** Dated after today: shown as on the horizon. */
  upcoming: boolean
}

export const KINDS: { kind: LogKind; name: string; plural: string }[] = [
  { kind: "milestone", name: "Milestone", plural: "Milestones" },
  { kind: "event", name: "Event", plural: "Events" },
  { kind: "note", name: "Note", plural: "Notes" },
  { kind: "shipped", name: "Shipped", plural: "Shipped" },
]

const FILES = import.meta.glob<string>("/content/log/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
})

type Fields = Record<string, string | string[]>

/** The fields between the two `---` lines at the top, and the text after. */
function split(text: string): { fields: Fields; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text)
  if (!match) return { fields: {}, body: text }
  const fields: Fields = {}
  let list: string | null = null
  for (const line of match[1].split(/\r?\n/)) {
    const item = /^\s+-\s+(.*)$/.exec(line)
    if (item && list) {
      ;(fields[list] as string[]).push(unquote(item[1]))
      continue
    }
    const pair = /^([A-Za-z]+):\s*(.*)$/.exec(line)
    if (!pair) continue
    const [, key, raw] = pair
    list = null
    if (raw === "") {
      fields[key] = []
      list = key
    } else if (/^\[.*\]$/.test(raw)) {
      fields[key] = raw
        .slice(1, -1)
        .split(",")
        .map((v) => unquote(v.trim()))
        .filter(Boolean)
    } else {
      fields[key] = unquote(raw)
    }
  }
  return { fields, body: match[2].trim() }
}

const unquote = (v: string) => v.replace(/^(["'])(.*)\1$/, "$2")
const text = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(", ") : (v ?? ""))
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])

function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function read(path: string, raw: string): LogEntry | null {
  const slug = path.split("/").pop()!.replace(/\.md$/, "")
  if (slug.startsWith("_")) return null
  const { fields, body } = split(raw)
  const date = text(fields.date)
  const parts = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(date)
  if (!parts) {
    console.warn(`log: ${slug} needs a date like 2026-10-14 or 2026-10`)
    return null
  }
  const kind = (KINDS.find((k) => k.kind === text(fields.kind))?.kind ?? "note") as LogKind
  const precise = parts[3] !== undefined
  // a month counts as upcoming only once all of it is ahead
  const upcoming = (precise ? date : `${date}-31`) > today()
  return {
    slug,
    title: text(fields.title) || slug,
    date,
    precise,
    year: Number(parts[1]),
    month: Number(parts[2]) - 1,
    day: precise ? Number(parts[3]) : 1,
    kind,
    tags: many(fields.tags),
    place: text(fields.place),
    photos: many(fields.photos).map((p) => (/^https?:/.test(p) ? p : asset(p))),
    doodle: text(fields.doodle),
    summary: text(fields.summary) || firstParagraph(body),
    body,
    upcoming,
  }
}

function firstParagraph(body: string): string {
  const para = body.split(/\n\s*\n/).find((p) => p.trim() && !/^(#|!\[|>|-|\*|\d+\.)/.test(p.trim()))
  return (para ?? "").replace(/[*_`[\]]|\(.*?\)/g, "").trim()
}

/** Newest first. */
export const LOG: LogEntry[] = Object.entries(FILES)
  .map(([path, raw]) => read(path, raw))
  .filter((e): e is LogEntry => e !== null)
  .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1))

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

/** "14 Oct 2026", or "Oct 2026" when only the month is known. */
export function when(entry: LogEntry): string {
  const month = `${MONTHS[entry.month]} ${entry.year}`
  return entry.precise ? `${entry.day} ${month}` : month
}
