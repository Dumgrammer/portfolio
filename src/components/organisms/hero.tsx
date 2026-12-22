import ButtonLink from "@/components/atoms/button-link"
import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import StatCard from "@/components/molecules/stat-card"
import HarborScene from "@/components/organisms/harbor-scene"
import { CONTACT, STATS } from "@/data"

export default function Hero() {
  return (
    <div className="px-box bg-surface">
      <div className="p-6 sm:p-10">
        <Chip
          variant="tag"
          accent="blue"
          className="inline-flex items-center gap-2"
        >
          <Dot accent="green" size="sm" className="animate-pulse" />
          Open to new roles
        </Chip>

        <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] sm:text-6xl">
          Hi, I&apos;m Karl Lacap.
          <br />
          I&apos;m an aspiring{" "}
          <span className="text-t-blue">DevOps</span> &amp;{" "}
          <span className="text-t-red">Cloud</span> engineer.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          I build modern web apps and ship them with CI/CD, containers, and AWS.
          These days I&apos;m focused on reliable cloud infrastructure — turning
          rough ideas into systems people can actually depend on.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <ButtonLink variant="primary" to="/projects">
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

      <div className="border-y-[3px] border-line">
        <HarborScene />
      </div>

      <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4 sm:px-10">
        {STATS.map((stat) => (
          <StatCard key={stat.v} stat={stat} />
        ))}
      </div>
    </div>
  )
}
