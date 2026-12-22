import type { CSSProperties, ReactNode } from "react"
import { Link } from "react-router-dom"
import Dot from "~/components/atoms/dot"
import Panel from "~/components/molecules/panel"
import Scene from "~/components/molecules/scene"
import { ABOUT, CONTACT } from "@/data"

/** Slides away as the camera draws level; nearer layers slide faster. */
function Drift({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div className="drift" style={{ "--depth": `${depth}px` } as CSSProperties}>
      {children}
    </div>
  )
}

/** Name, role, and tagline drifting past beside the whale. */
export default function IntroScene() {
  return (
    <Scene stage={0}>
      <Panel show={[-1, 0.3]} className="max-w-xl lg:-mt-20">
        <Drift depth={260}>
          <p className="tall-only inline-flex items-center gap-2 bg-hull px-3 py-1.5 font-mono text-xs text-foam">
            <Dot accent="green" className="animate-pulse" />
            Open to new roles
          </p>
        </Drift>
        <Drift depth={720}>
          <h1 className="sky-text mt-4 font-display text-6xl leading-none lg:text-8xl">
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
            <Link to="/images" className="key-blue">
              View projects
            </Link>
            <a href={CONTACT.cv} download={CONTACT.cvFile} className="key-dark">
              Download CV
            </a>
          </div>
        </Drift>
      </Panel>
    </Scene>
  )
}
