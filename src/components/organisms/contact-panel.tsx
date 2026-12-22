import ButtonLink from "@/components/atoms/button-link"
import { CONTACT } from "@/data"

export default function ContactPanel() {
  return (
    <div className="px-box bg-[#10203a] p-8 text-[#f1f3f4] sm:p-14">
      <h2 className="max-w-xl font-display text-3xl font-extrabold sm:text-5xl">
        Let&apos;s build something{" "}
        <span className="text-g-yellow">worth shipping.</span>
      </h2>
      <p className="mt-4 max-w-md text-[#f1f3f4]/70">
        Open to roles in software engineering, QA automation, and cloud. Reach
        out anytime.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <ButtonLink variant="highlight" href={`mailto:${CONTACT.email}`}>
          {CONTACT.email}
        </ButtonLink>
        <ButtonLink variant="inverse" href={CONTACT.github} external>
          GitHub
        </ButtonLink>
        <ButtonLink variant="inverse" href={CONTACT.linkedin} external>
          LinkedIn
        </ButtonLink>
        <ButtonLink
          variant="inverse"
          href={CONTACT.cv}
          download={CONTACT.cvFile}
        >
          Download CV
        </ButtonLink>
      </div>
    </div>
  )
}
