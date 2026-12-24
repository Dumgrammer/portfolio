import type { CSSProperties, ReactNode } from "react"
import { Link } from "react-router-dom"
import Panel from "~/components/molecules/panel"
import Scene from "~/components/molecules/scene"
import { ABOUT, CONTACT } from "@/data"
import { LOG, when } from "@/log/entries"
import { HARBOR } from "~/story/stages"

/** Slides away as the camera draws level; nearer layers slide faster. */
function Drift({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div className="drift" style={{ "--depth": `${depth}px` } as CSSProperties}>
      {children}
    </div>
  )
}

/** Name, role, and tagline drifting past beside the whale. */
/** The newest entry already written, not one still ahead. */
const LATEST = LOG.find((entry) => !entry.upcoming)

export default function IntroScene() {
  return (
    <Scene stage={0}>
      <Panel show={[-1, 0.3]} className="max-w-xl lg:-mt-20">
        <Drift depth={720}>
          <h1 className="sky-text font-display text-6xl leading-none lg:text-8xl">
            Karl Lacap
          </h1>
        </Drift>
        <Drift depth={480}>
          <p className="sky-text mt-3 font-display text-2xl sm:text-3xl">{ABOUT.role}</p>
        </Drift>
        <Drift depth={360}>
          <p className="tall-only sky-text mt-3 max-w-md leading-relaxed">
            I build web apps, pack them into containers, and ship them to the
            cloud. Scroll, or press Next, to sail
            through the harbor.
          </p>
        </Drift>
        <Drift depth={300}>
          <div className="mt-6 flex flex-wrap gap-4">
            <Link to={`${HARBOR}/images`} className="key-blue">
              View projects
            </Link>
            <a href={CONTACT.cv} download={CONTACT.cvFile} className="key-dark">
              Download CV
            </a>
          </div>
        </Drift>
        {LATEST ? (
          <Drift depth={240}>
            <Link
              to={`/log/${LATEST.slug}`}
              className="sky-text mt-5 inline-flex max-w-full items-center gap-2 font-mono text-xs hover:underline"
            >
              <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rotate-45 border-2 border-brass" />
              <span className="truncate">
                Latest in the log: {LATEST.title} · {when(LATEST)}
              </span>
            </Link>
          </Drift>
        ) : null}
      </Panel>
    </Scene>
  )
}
