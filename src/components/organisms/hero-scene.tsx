import ButtonLink from "@/components/atoms/button-link"
import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import Float from "@/components/atoms/float"
import { asset } from "@/asset"
import { CONTACT } from "@/data"
import { goNext } from "@/story/journey"
import { beat } from "@/story/route"

const HERO = beat("hero")

/** The headline over open water. Nearer lines drift off faster. */
export default function HeroScene() {
  return (
    <section aria-label="Home" id="home" tabIndex={-1}>
      <div className="slot slot-hero">
        <div className="max-w-xl">
          <Float beat={HERO} pace={0.7}>
            <Chip variant="tag" accent="blue" className="inline-flex items-center gap-2">
              <Dot accent="green" size="sm" className="animate-pulse" />
              Open to new roles
            </Chip>
          </Float>
          <Float beat={HERO} pace={1.5}>
            <h1 className="sky-text sky-title mt-5 font-display text-4xl leading-[1.05] sm:text-6xl short:mt-3 short:max-w-sm short:text-4xl">
              Hi, I&apos;m Karl Lacap. I&apos;m an aspiring DevOps &amp; Cloud
              engineer.
            </h1>
          </Float>
          <Float beat={HERO} pace={1.1} className="mt-7 flex flex-wrap gap-4 short:mt-4">
            <button type="button" onClick={goNext} className="px-btn cursor-pointer bg-ink text-paper">
              Set sail
            </button>
            <ButtonLink variant="secondary" to="/projects">
              View projects
            </ButtonLink>
            <ButtonLink variant="secondary" href={CONTACT.cv} download={CONTACT.cvFile}>
              Download CV
            </ButtonLink>
          </Float>
        </div>
      </div>
      <div className="slot slot-foot">
        <Float beat={HERO} pace={0.4} className="mx-auto">
          <p className="text-center font-mono text-xs text-[#e6eef5]">
            Every container leads somewhere. Pick one.{" "}
            <a
              href={asset("3d/")}
              className="whitespace-nowrap underline underline-offset-4 hover:text-white"
            >
              3D version
            </a>
          </p>
        </Float>
      </div>
    </section>
  )
}
