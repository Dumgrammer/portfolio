import { CONTACT } from "@/data"
import ButtonLink from "@/components/atoms/button-link"
import ContactForm from "@/components/molecules/contact-form"

/** Contact as an exposed port, with the resume mounted beside it. */
export default function ContactPanel() {
  return (
    <div className="px-box bg-[#14222f] text-[#f1f3f4]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-dashed border-[#3b516a] px-6 py-3 font-mono text-xs text-[#a9bfd9] sm:px-10">
        <span>0.0.0.0:3000 → 3000/tcp</span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 bg-g-green" />
          Listening
        </span>
      </div>
      <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-2">
        <div className="flex flex-col items-start">
          <h2 className="font-display text-3xl font-extrabold leading-none sm:text-5xl">
            Let&apos;s build something{" "}
            <span className="text-g-yellow">worth shipping.</span>
          </h2>
          <a
            href={`mailto:${CONTACT.email}`}
            className="mt-5 break-all font-mono text-sm underline underline-offset-4"
          >
            {CONTACT.email}
          </a>
          <div className="mb-9 mt-6 flex flex-wrap gap-4">
            <ButtonLink variant="inverse" href={CONTACT.github} external>
              GitHub
            </ButtonLink>
            <ButtonLink variant="inverse" href={CONTACT.linkedin} external>
              LinkedIn
            </ButtonLink>
          </div>
          <a
            href={CONTACT.cv}
            download={CONTACT.cvFile}
            className="mt-auto block w-full border border-[#3b516a] bg-[#0b1424] p-4 font-mono text-sm transition hover:bg-[#1b2c4a]"
          >
            <span className="flex justify-between gap-3 text-xs text-[#a9bfd9]">
              Volume <span>Mounted</span>
            </span>
            <span className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1">
              /data/resume.pdf
              <span className="font-bold underline underline-offset-4">Download CV</span>
            </span>
          </a>
        </div>
        <ContactForm />
      </div>
    </div>
  )
}
