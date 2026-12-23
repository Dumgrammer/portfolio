import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { asset } from "@/asset"
import { ABOUT, ACHIEVEMENT_PHOTOS, CERTS, CONTACT, EXPERIENCE, PROJECTS, STACK, STATS, WINS } from "@/data"
import { KINDS, LOG, when } from "@/log/entries"
import { SPOTS, type SpotId } from "../../spots"

/** The paints of the containers in the stack, one per layer. */
const LAYERS = ["blue", "red", "green", "yellow", "teal", "cream"]

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="chips">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function About() {
  return (
    <>
      <div className="plate px-5 pb-5 pt-4">
        <p className="stencil stencil-blue text-2xl">Karl Lacap</p>
        <p className="plate-meta mt-2">{ABOUT.role}</p>
        <p className="mt-3">{ABOUT.text}</p>
      </div>
      <dl className="mt-6 grid gap-5 sm:grid-cols-2">
        {STATS.map((s) => (
          <div key={s.v} className="plate px-4 py-3">
            <dt className="plate-title">{s.k}</dt>
            <dd className="plate-note mt-1">{s.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap gap-4">
        <a href={CONTACT.cv} download={CONTACT.cvFile} className="push push-first">
          Download CV
        </a>
        <Link to="/contact" className="push">
          Grab a coffee chat
        </Link>
      </div>
    </>
  )
}

function Projects() {
  return (
    <ul className="space-y-7">
      {PROJECTS.map((p) => (
        <li key={p.name} data-paint={p.accent} className="plate">
          {p.preview ? <img src={p.preview} alt="" loading="lazy" className="plate-picture aspect-[16/8] object-cover object-top" /> : <div className="ribbed plate-strip" />}
          <div className="px-5 pb-5 pt-4">
            <p className="plate-meta">
              <span className="status" data-on="">
                Up
              </span>
              {p.tag}
            </p>
            <p className="plate-title mt-2">{p.name}</p>
            <p className="mb-4 mt-2">{p.blurb}</p>
            <Chips items={p.stack} />
            {p.href ? (
              <a href={p.href} target="_blank" rel="noreferrer" className="push push-first mt-5">
                Open it<span className="sr-only">: {p.name}</span>
              </a>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

function Experience() {
  return (
    <ol className="space-y-7">
      {EXPERIENCE.map((job) => {
        const running = job.when.includes("Present")
        return (
          <li key={job.org + job.role} className="plate px-5 pb-5 pt-4">
            <p className="plate-meta">
              <span className="status" data-on={running ? "" : undefined}>
                {running ? "Running" : "Completed"}
              </span>
              <span>{job.when}</span>
              {job.where ? <span>{job.where}</span> : null}
            </p>
            <p className="plate-title mt-3">{job.role}</p>
            <p className="plate-note">{job.org}</p>
            <ul className="plate-list mt-3">
              {job.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </li>
        )
      })}
    </ol>
  )
}

function Stack() {
  return (
    <ul className="space-y-6">
      {STACK.map((group, i) => (
        <li key={group.group} data-paint={LAYERS[i % LAYERS.length]} className="plate">
          <div className="ribbed border-b-[3px] border-(--edge) px-4 py-2.5">
            <p className="stencil">{group.group}</p>
          </div>
          <div className="p-4">
            <Chips items={group.items} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Certifications() {
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {CERTS.map((cert) => (
        <li key={cert.name} className="plate">
          <a href={cert.image} target="_blank" rel="noreferrer" className="block">
            <img src={cert.image} alt={`${cert.name} certificate`} loading="lazy" className="plate-picture aspect-[4/3] bg-white object-contain" />
            <span className="block px-4 pb-4 pt-3">
              <span className="block font-talk text-xl leading-tight [-webkit-text-stroke:0.4px]">{cert.name}</span>
              <span className="plate-note mt-1 block">{cert.issuer}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function Achievements() {
  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2">
        {WINS.map((win) => (
          <li key={win.stat} data-paint={win.accent} className="plate">
            <div className="ribbed plate-strip" />
            <div className="px-4 pb-4 pt-3">
              <p className="plate-title">{win.stat}</p>
              <p className="mt-2">{win.label}</p>
              <p className="plate-note mt-1">{win.note}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="stencil mt-9">From the album</p>
      <ul className="mt-5 grid gap-6 sm:grid-cols-2">
        {ACHIEVEMENT_PHOTOS.map((photo) => (
          <li key={photo.title} className="plate">
            <a href={photo.image} target="_blank" rel="noreferrer" className="block">
              <img src={photo.image} alt={photo.title} loading="lazy" className="plate-picture aspect-[4/3] object-cover" />
            </a>
            <div className="px-4 pb-4 pt-3">
              <p className="font-talk text-xl leading-tight [-webkit-text-stroke:0.4px]">{photo.title}</p>
              <p className="plate-note mt-1">{photo.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function Log() {
  return (
    <>
      <p className="plate px-5 py-4">Milestones, events, and notes, written down as they happen.</p>
      <ol className="mt-6 space-y-5">
        {LOG.slice(0, 6).map((entry) => (
          <li key={entry.slug}>
            <a href={asset(`log/${entry.slug}`)} className="plate block px-5 pb-4 pt-3">
              <span className="plate-meta">
                <span className="status">{KINDS.find((k) => k.kind === entry.kind)?.name}</span>
                {when(entry)}
                {entry.upcoming ? ", ahead" : ""}
              </span>
              <span className="plate-title mt-2 block">{entry.title}</span>
              {entry.summary ? <span className="plate-note mt-1 block">{entry.summary}</span> : null}
            </a>
          </li>
        ))}
      </ol>
      <a href={asset("log")} className="push push-first mt-8">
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
      <p className="plate px-5 py-4">
        The coffee is still warm. If you are hiring for DevOps or cloud work, or just want to talk
        shop, send a message.
      </p>
      <ul className="mt-6 space-y-5">
        {links.map((link) => (
          <li key={link.name}>
            <a
              href={link.href}
              target={link.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
              className="plate block px-5 py-3 sm:flex sm:items-baseline sm:justify-between sm:gap-4"
            >
              <span className="plate-title block">{link.name}</span>
              <span className="plate-note min-w-0 [overflow-wrap:anywhere]">{link.value}</span>
            </a>
          </li>
        ))}
      </ul>
      <a href={CONTACT.cv} download={CONTACT.cvFile} className="push push-first mt-8">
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

/** A container that comes in over the pier and opens its doors, with a section inside. */
export default function SpotPanel({ spot, onClose }: { spot: SpotId; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { name, hint, paint } = SPOTS.find((s) => s.id === spot)!
  const Body = BODIES[spot]

  useEffect(() => heading.current?.focus(), [spot])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 overflow-hidden">
      <button type="button" aria-label="Back to the pier" tabIndex={-1} onClick={onClose} className="pier-backdrop absolute inset-0" />
      {/* another section is another container, with its own doors */}
      <div key={spot} role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-paint={paint} className="crate">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className="crate-corner" />
        ))}
        <div className="crate-head">
          <div className="min-w-0">
            <h2 id="sheet-title" ref={heading} tabIndex={-1} className="plate crate-name">
              {name}
            </h2>
            <p className="crate-hint">$ {hint}</p>
          </div>
          <button type="button" onClick={onClose} className="slab">
            <span className="sr-only">Close</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5.6 2.8 12 9.2l6.4-6.4 2.8 2.8L14.8 12l6.4 6.4-2.8 2.8L12 14.8l-6.4 6.4-2.8-2.8L9.2 12 2.8 5.6z" />
            </svg>
          </button>
        </div>
        <div className="crate-hold">
          <div className="crate-inside">
            <Body />
          </div>
          <div className="crate-door" />
          <div className="crate-door" />
        </div>
      </div>
    </div>
  )
}
