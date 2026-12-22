import ContactForm from "@/components/molecules/contact-form"
import { CONTACT } from "@/data"

const LINK = "underline underline-offset-4 hover:text-white"

/** Contact as an exposed port, with the resume mounted as a volume. */
export default function ContactPanel() {
  return (
    <div className="px-box room bg-[#14222f] text-[#f1f3f4]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-dashed border-[#3b516a] px-5 py-2.5 font-mono text-xs text-[#a9bfd9]">
        <span>0.0.0.0:3000 → 3000/tcp</span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 bg-g-green" />
          Listening
        </span>
      </div>
      <div className="p-5">
        <h3 className="font-display text-3xl leading-none">
          Let&apos;s build something <span className="text-g-yellow">worth shipping.</span>
        </h3>
        <div className="mt-4">
          <ContactForm />
        </div>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs text-[#c9d8e4]">
          <a href={`mailto:${CONTACT.email}`} className={LINK}>
            {CONTACT.email}
          </a>
          <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className={LINK}>
            GitHub
          </a>
          <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className={LINK}>
            LinkedIn
          </a>
        </p>
      </div>
      <a
        href={CONTACT.cv}
        download={CONTACT.cvFile}
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t-2 border-dashed border-[#3b516a] bg-[#0b1424] px-5 py-3 font-mono text-xs transition hover:bg-[#1b2c4a]"
      >
        <span>
          <span className="text-[#a9bfd9]">Volume</span> /data/resume.pdf
        </span>
        <span className="font-bold underline underline-offset-4">Download CV</span>
      </a>
    </div>
  )
}
