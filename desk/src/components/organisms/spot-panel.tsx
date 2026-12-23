import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { asset } from "@/asset"
import { ABOUT, ACHIEVEMENT_PHOTOS, CERTS, CONTACT, EXPERIENCE, PROJECTS, STACK, STATS, WINS } from "@/data"
import { KINDS, LOG, when } from "@/log/entries"
import { CONTAINERS } from "../../scene/paint"
import { SPOTS, type SpotId } from "../../spots"

const ACCENT = { blue: "#5b8fc7", red: "#bf6b4f", green: "#6f9a7c", yellow: "#d9a549" } as const

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item} className="desk-chip">
          {item}
        </li>
      ))}
    </ul>
  )
}

function About() {
  return (
    <>
      <div className="flex items-center gap-4">
        <img src={asset("Karl.png")} alt="" className="h-20 w-20 rounded-full border-4 border-[#2496ed] object-cover" />
        <div>
          <p className="font-display text-4xl leading-none">Karl Lacap</p>
          <p className="mt-1 text-[#6b5a4b]">{ABOUT.role}</p>
        </div>
      </div>
      <p className="mt-5 text-lg leading-relaxed">{ABOUT.text}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {STATS.map((s) => (
          <div key={s.v} className="desk-card p-3">
            <dt className="font-display text-2xl leading-none">{s.k}</dt>
            <dd className="mt-1 text-sm text-[#6b5a4b]">{s.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={CONTACT.cv} download={CONTACT.cvFile} className="desk-button">
          Download CV
        </a>
        <Link to="/contact" className="desk-button desk-button-quiet">
          Grab a coffee chat
        </Link>
      </div>
    </>
  )
}

function Projects() {
  return (
    <>
      <p className="font-mono text-sm text-[#6b5a4b]">$ docker ps --all</p>
      <ul className="mt-4 space-y-5">
        {PROJECTS.map((p) => (
          <li key={p.name} className="desk-card overflow-hidden">
            {p.preview ? <img src={p.preview} alt="" loading="lazy" className="aspect-[16/8] w-full object-cover" /> : null}
            <div className="p-4">
              <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#6b5a4b]">
                <span className="inline-block h-2.5 w-2.5" style={{ background: ACCENT[p.accent] }} />
                {p.tag} · <span className="text-[#3f7a5a]">Up</span>
              </p>
              <p className="mt-2 font-display text-3xl leading-none">{p.name}</p>
              <p className="mt-2 leading-relaxed">{p.blurb}</p>
              <div className="mt-3">
                <Chips items={p.stack} />
              </div>
              {p.href ? (
                <a href={p.href} target="_blank" rel="noreferrer" className="desk-link mt-3 inline-block">
                  Open it ↗
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function Experience() {
  return (
    <>
      <p className="font-mono text-sm text-[#6b5a4b]">$ kubectl get jobs --sort-by=start</p>
      <ol className="mt-4 space-y-4">
        {EXPERIENCE.map((job) => {
          const running = job.when.includes("Present")
          return (
            <li key={job.org + job.role} className="desk-card p-4">
              <p className="flex flex-wrap items-center gap-x-3 font-mono text-xs text-[#6b5a4b]">
                <span className={`inline-flex items-center gap-1.5 ${running ? "text-[#3f7a5a]" : ""}`}>
                  <span className={`inline-block h-2 w-2 rounded-full ${running ? "led-on bg-[#5ea86c]" : "bg-[#b9ab99]"}`} />
                  {running ? "Running" : "Completed"}
                </span>
                <span>{job.when}</span>
                {job.where ? <span>@ {job.where}</span> : null}
              </p>
              <p className="mt-2 font-display text-3xl leading-none">{job.role}</p>
              <p className="text-[#6b5a4b]">{job.org}</p>
              <ul className="mt-3 list-[square] space-y-1.5 pl-5 leading-relaxed">
                {job.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>
    </>
  )
}

function Stack() {
  return (
    <>
      <p className="font-mono text-sm text-[#6b5a4b]">$ docker images</p>
      <ul className="mt-4 space-y-4">
        {STACK.map((group, i) => (
          <li key={group.group} className="desk-card overflow-hidden">
            <p
              className="desk-container px-4 py-2 font-mono text-sm font-medium text-white"
              style={{ background: CONTAINERS[i % CONTAINERS.length] }}
            >
              {group.group}
            </p>
            <div className="p-4">
              <Chips items={group.items} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function Certifications() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {CERTS.map((cert) => (
        <li key={cert.name} className="desk-card overflow-hidden">
          <a href={cert.image} target="_blank" rel="noreferrer" className="block">
            <img src={cert.image} alt={`${cert.name} certificate`} loading="lazy" className="aspect-[4/3] w-full bg-white object-contain" />
            <div className="p-3">
              <p className="font-medium leading-snug">{cert.name}</p>
              <p className="mt-1 text-sm text-[#6b5a4b]">{cert.issuer}</p>
            </div>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Achievements() {
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {WINS.map((win) => (
          <li key={win.stat} className="desk-card p-4" style={{ borderTop: `5px solid ${ACCENT[win.accent]}` }}>
            <p className="font-display text-3xl leading-none">{win.stat}</p>
            <p className="mt-2 font-medium">{win.label}</p>
            <p className="mt-1 text-sm text-[#6b5a4b]">{win.note}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8 font-display text-3xl leading-none">On the string lights</p>
      <ul className="mt-4 grid grid-cols-2 gap-4">
        {ACHIEVEMENT_PHOTOS.map((photo, i) => (
          <li key={photo.title} className="desk-polaroid" style={{ rotate: `${((i * 7) % 5) - 2}deg` }}>
            <a href={photo.image} target="_blank" rel="noreferrer">
              <img src={photo.image} alt={photo.title} loading="lazy" className="aspect-square w-full object-cover" />
            </a>
            <p className="mt-2 font-hand text-xl leading-tight">{photo.title}</p>
            <p className="text-xs text-[#6b5a4b]">{photo.note}</p>
          </li>
        ))}
      </ul>
    </>
  )
}

function Log() {
  return (
    <>
      <p className="leading-relaxed">
        Milestones, events, and notes, written down as they happen. The marked days on the calendar
        are in here.
      </p>
      <ol className="mt-5 space-y-3">
        {LOG.slice(0, 6).map((entry) => (
          <li key={entry.slug}>
            <a href={asset(`log/${entry.slug}`)} className="desk-card block p-4 hover:-translate-y-0.5">
              <p className="font-mono text-xs uppercase tracking-wider text-[#6b5a4b]">
                {KINDS.find((k) => k.kind === entry.kind)?.name}
                {entry.upcoming ? ", ahead" : ""} · {when(entry)}
              </p>
              <p className="mt-1 font-display text-2xl leading-none">{entry.title}</p>
              {entry.summary ? <p className="mt-1 text-sm text-[#6b5a4b]">{entry.summary}</p> : null}
            </a>
          </li>
        ))}
      </ol>
      <a href={asset("log")} className="desk-button mt-6 inline-block">
        Open the captain&apos;s log
      </a>
    </>
  )
}

function Contact() {
  const links = [
    { name: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { name: "LinkedIn", value: "karl-bastian-lacap", href: CONTACT.linkedin },
    { name: "GitHub", value: "Dumgrammer", href: CONTACT.github },
  ]
  return (
    <>
      <p className="text-lg leading-relaxed">
        The coffee is still warm. If you are hiring for DevOps or cloud work, or just want to talk
        shop, send a message.
      </p>
      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.name}>
            <a
              href={link.href}
              target={link.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="desk-card flex items-baseline justify-between gap-4 p-4 hover:-translate-y-0.5"
            >
              <span className="font-display text-2xl leading-none">{link.name}</span>
              <span className="truncate font-mono text-sm text-[#6b5a4b]">{link.value}</span>
            </a>
          </li>
        ))}
      </ul>
      <a href={CONTACT.cv} download={CONTACT.cvFile} className="desk-button mt-6 inline-block">
        Download CV
      </a>
    </>
  )
}

const BODIES: Record<SpotId, () => ReactNode> = {
  about: About,
  projects: Projects,
  experience: Experience,
  stack: Stack,
  certifications: Certifications,
  achievements: Achievements,
  log: Log,
  contact: Contact,
}

/** A sheet of paper that slides over the room with a section on it. */
export default function SpotPanel({ spot, onClose }: { spot: SpotId; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const { name, hint } = SPOTS.find((s) => s.id === spot)!
  const Body = BODIES[spot]

  useEffect(() => {
    heading.current?.focus()
    sheet.current?.scrollTo({ top: 0 })
  }, [spot])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button type="button" aria-label="Back to the room" tabIndex={-1} onClick={onClose} className="desk-backdrop absolute inset-0" />
      <div ref={sheet} role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="desk-sheet relative h-full w-full max-w-xl overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b-2 border-dashed border-[#e0d2bd] bg-[#fbf6ee]/95 px-6 py-4 backdrop-blur">
          <div>
            <p className="font-hand text-xl leading-none text-[#8c7a68]">{hint}</p>
            <h2 id="sheet-title" ref={heading} tabIndex={-1} className="font-display text-5xl leading-none outline-none">
              {name}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="desk-close">
            ✕
          </button>
        </div>
        <div className="px-6 pb-16 pt-6">
          <Body />
        </div>
      </div>
    </div>
  )
}
