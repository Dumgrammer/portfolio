import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import Scene from "@/components/molecules/scene"
import { CONTACT } from "@/data"
import { goToStage, IMAGES_STAGE } from "@/story/stages"

/** Name, role, and tagline drift past at different depths. */
export default function IntroScene() {
  return (
    <Scene stage={0} show={[-1, 0.3]}>
      <div className="max-w-xl sm:-mt-28">
        <div className="drift" style={{ "--depth": "260px" } as React.CSSProperties}>
          <Chip variant="tag" accent="blue" className="inline-flex items-center gap-2">
            <Dot accent="green" size="sm" className="animate-pulse" />
            Open to new roles
          </Chip>
        </div>
        <h1
          className="drift sky-text mt-4 font-display text-6xl leading-none sm:text-8xl"
          style={{ "--depth": "720px" } as React.CSSProperties}
        >
          Karl Lacap
        </h1>
        <p
          className="drift sky-text mt-3 font-display text-2xl sm:text-3xl"
          style={{ "--depth": "480px" } as React.CSSProperties}
        >
          Aspiring DevOps &amp; Cloud engineer
        </p>
        <p
          className="drift sky-text mt-3 max-w-md leading-relaxed"
          style={{ "--depth": "360px" } as React.CSSProperties}
        >
          I build web apps, pack them into containers, and ship them to the
          cloud. This whole page is one running host. Scroll to look around.
        </p>
        <div
          className="drift mt-6 flex flex-wrap gap-4"
          style={{ "--depth": "300px" } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={() => goToStage(IMAGES_STAGE)}
            className="px-btn cursor-pointer bg-[#2496ed] text-[#04101f]"
          >
            View projects
          </button>
          <a
            href={CONTACT.cv}
            download={CONTACT.cvFile}
            className="px-btn bg-surface hover:bg-paper"
          >
            Download CV
          </a>
        </div>
      </div>
    </Scene>
  )
}
