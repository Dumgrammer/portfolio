import ButtonLink from "@/components/atoms/button-link"
import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import { asset } from "@/asset"
import { CONTACT } from "@/data"

/** Open water: the headline shares the screen with the ocean and nothing else. */
export default function Home() {
  return (
    <div className="flex min-h-[calc(100svh-7rem)] flex-col justify-between pb-24">
      <div className="max-w-xl">
        <Chip
          variant="tag"
          accent="blue"
          className="inline-flex items-center gap-2"
        >
          <Dot accent="green" size="sm" className="animate-pulse" />
          Open to new roles
        </Chip>
        <h1 className="sky-text sky-title mt-5 font-display text-4xl leading-[1.05] sm:text-6xl short:mt-3 short:max-w-sm short:text-4xl">
          Hi, I&apos;m Karl Lacap. I&apos;m an aspiring DevOps &amp; Cloud
          engineer.
        </h1>
        <div className="mt-7 flex short:mt-4 flex-wrap gap-4">
          <ButtonLink variant="primary" to="/about">
            Set sail
          </ButtonLink>
          <ButtonLink variant="secondary" to="/projects">
            View projects
          </ButtonLink>
          <ButtonLink
            variant="secondary"
            href={CONTACT.cv}
            download={CONTACT.cvFile}
          >
            Download CV
          </ButtonLink>
        </div>
      </div>
      <p className="text-center font-mono text-xs text-[#e6eef5]">
        Every container leads somewhere. Pick one.{" "}
        <a
          href={asset("3d/")}
          className="whitespace-nowrap underline underline-offset-4 hover:text-white"
        >
          3D version
        </a>
      </p>
    </div>
  )
}
