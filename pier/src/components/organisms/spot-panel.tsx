import { useEffect, useRef, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { asset } from "@/asset"
import { ABOUT, ACHIEVEMENT_PHOTOS, CERTS, CONTACT, EXPERIENCE, PROJECTS, STACK, STATS, WINS } from "@/data"
import { KINDS, LOG, when } from "@/log/entries"
import { spotOf, type SpotId } from "../../spots"
import type { BoxPaint } from "../../world/paint"
import CafeTable from "../molecules/cafe-table"
import Chart from "../molecules/chart"
import ChartMap from "../molecules/chart-map"
import Crate from "../molecules/crate"
import Shelf from "../molecules/shelf"
import Notebook from "./notebook"

/** What every section puts on the thing it opens as: its name, and the way out. */
type Parts = { title: ReactNode; close: ReactNode; hint?: string; paint?: BoxPaint }

/** The paints of small containers, in the order they have on the shelf in the room. */
const LAYERS: BoxPaint[] = ["blue", "red", "green", "yellow", "teal", "cream"]

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="chips">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function About({ title, close }: Parts) {
  return (
    <Chart title={title} close={close}>
      <p className="mt-3">
        <span className="thing-title">Karl Lacap</span>
        <span className="block font-talk text-xl">{ABOUT.role}</span>
      </p>
      <p className="mt-2">{ABOUT.text}</p>
      <ChartMap stops={STATS} goal="Next: DevOps & cloud" />
      <div className="flex flex-wrap gap-4">
        <a href={CONTACT.cv} download={CONTACT.cvFile} className="push push-first">
          Download CV
        </a>
        <Link to="/contact" className="push">
          Grab a coffee chat
        </Link>
      </div>
    </Chart>
  )
}

function Projects({ title, close, hint }: Parts) {
  return (
    <Shelf title={title} close={close} hint={hint}>
      {PROJECTS.map((p, i) => (
        <li key={p.name}>
          <div data-paint={LAYERS[i % LAYERS.length]} className="box">
            <div className="ribbed box-head">
              <p className="stencil">{p.name}</p>
              <span className="status" data-on="">
                Up
              </span>
            </div>
            <div className="box-label">
              {p.preview ? <img src={p.preview} alt="" loading="lazy" className="plate-picture aspect-[16/8] object-cover object-top" /> : null}
              <div className="px-4 pb-4 pt-3">
                <p className="plate-meta">{p.tag}</p>
                <p className="mb-4 mt-1">{p.blurb}</p>
                <Chips items={p.stack} />
                {p.href ? (
                  <a href={p.href} target="_blank" rel="noreferrer" className="push push-first mt-5">
                    Open it<span className="sr-only">: {p.name}</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>
          <div className="board" />
        </li>
      ))}
    </Shelf>
  )
}

function Experience(parts: Parts) {
  return (
    <Crate {...parts}>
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
              <p className="thing-title mt-3">{job.role}</p>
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
    </Crate>
  )
}

function Stack(parts: Parts) {
  return (
    <Crate {...parts}>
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
    </Crate>
  )
}

function Certifications(parts: Parts) {
  return (
    <Crate {...parts}>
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
    </Crate>
  )
}

function Achievements(parts: Parts) {
  return (
    <Crate {...parts}>
      <ul className="grid gap-6 sm:grid-cols-2">
        {WINS.map((win) => (
          <li key={win.stat} data-paint={win.accent} className="plate">
            <div className="ribbed plate-strip" />
            <div className="px-4 pb-4 pt-3">
              <p className="thing-title">{win.stat}</p>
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
    </Crate>
  )
}

function Log({ title, close }: Parts) {
  return (
    <Notebook
      title={title}
      name={spotOf("log")!.name}
      close={close}
      first={
        <>
          <p>Milestones, events, and notes, written down as they happen.</p>
          <p className="notebook-more">
            <a href={asset("log")}>Open the whole log</a>
          </p>
        </>
      }
    >
      <ol>
        {LOG.slice(0, 12).map((entry) => (
          <li key={entry.slug}>
            <p className="notebook-date">
              {when(entry)}, {KINDS.find((k) => k.kind === entry.kind)?.name.toLowerCase()}
              {entry.upcoming ? ", ahead" : ""}
            </p>
            <p className="notebook-entry">
              <a href={asset(`log/${entry.slug}`)}>{entry.title}</a>
            </p>
            {entry.summary ? <p>{entry.summary}</p> : null}
          </li>
        ))}
      </ol>
    </Notebook>
  )
}

function Contact({ title, close }: Parts) {
  const links = [
    { name: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { name: "LinkedIn", value: "karl-bastian-lacap", href: CONTACT.linkedin },
    { name: "GitHub", value: "Dumgrammer", href: CONTACT.github },
  ]
  return (
    <CafeTable title={title} close={close}>
      <p className="napkin">
        The coffee is still warm. If you are hiring for DevOps or cloud work, or just want to talk
        shop, send a message.
      </p>
      <div className="slip">
        <ul>
          {links.map((link) => (
            <li key={link.name}>
              <a href={link.href} target={link.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                <span className="thing-title">{link.name}</span>
                <span className="slip-value">{link.value}</span>
              </a>
            </li>
          ))}
        </ul>
        <a href={CONTACT.cv} download={CONTACT.cvFile} className="push push-first mt-5">
          Download CV
        </a>
      </div>
    </CafeTable>
  )
}

/** What each section opens as is what it is in the world: a chart, a shelf, containers, a notebook, a table. */
const BODIES: Record<SpotId, (parts: Parts) => ReactNode> = {
  about: About,
  projects: Projects,
  experience: Experience,
  stack: Stack,
  certifications: Certifications,
  achievements: Achievements,
  log: Log,
  contact: Contact,
}

/** The thing Karl walked up to, held up close, with a section on it. */
export default function SpotPanel({ spot, onClose }: { spot: SpotId; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { name, hint, paint } = spotOf(spot)!
  const Body = BODIES[spot]

  useEffect(() => heading.current?.focus({ preventScroll: true }), [spot])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const title = (
    <h2 id="sheet-title" ref={heading} tabIndex={-1} className="thing-name">
      {name}
    </h2>
  )
  const close = (
    <button type="button" onClick={onClose} className="slab">
      <span className="sr-only">Close</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5.6 2.8 12 9.2l6.4-6.4 2.8 2.8L14.8 12l6.4 6.4-2.8 2.8L12 14.8l-6.4 6.4-2.8-2.8L9.2 12 2.8 5.6z" />
      </svg>
    </button>
  )

  return (
    <div className="fixed inset-0 z-40 overflow-clip">
      <button type="button" aria-label="Back to the pier" tabIndex={-1} onClick={onClose} className="pier-backdrop absolute inset-0" />
      <div role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <Body title={title} close={close} hint={hint} paint={paint} />
      </div>
    </div>
  )
}
