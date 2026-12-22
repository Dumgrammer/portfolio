import { Link } from "react-router-dom"
import GlassPanel from "@/components/atoms/glass-panel"
import ContactForm from "@/components/molecules/contact-form"
import Scene from "@/components/molecules/scene"
import { CONTACT } from "@/data"
import { EXPOSE_STAGE } from "@/story/stages"

const ROW =
  "flex items-baseline justify-between gap-3 px-4 py-2 font-mono text-xs text-[#e4f0fb] transition hover:bg-[#2496ed]/25"
const NOTE = "text-[#8fa9c4]"

/** Downloads as mounted volumes, and contact as an exposed port. */
export default function ExposeScene() {
  return (
    <Scene stage={EXPOSE_STAGE} show={[-0.12, 2]}>
      <div className="max-w-md space-y-4">
        <GlassPanel title="docker volume ls">
          <h2 className="sr-only">Downloads and links</h2>
          <a href={CONTACT.cv} download={CONTACT.cvFile} className={ROW}>
            /data/resume.pdf <span className={NOTE}>download</span>
          </a>
          <Link to="/certifications" className={ROW}>
            /data/certifications <span className={NOTE}>open</span>
          </Link>
          <Link to="/achievements" className={ROW}>
            /data/achievements <span className={NOTE}>open</span>
          </Link>
        </GlassPanel>
        <GlassPanel title="EXPOSE 3000">
          <div className="p-4">
            <h2 className="font-display text-3xl text-white">
              Let&apos;s build something worth shipping.
            </h2>
            <div className="mt-3">
              <ContactForm />
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-[#8ccbfb]">
              <a href={`mailto:${CONTACT.email}`} className="hover:text-white">
                {CONTACT.email}
              </a>
              <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                GitHub
              </a>
              <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                LinkedIn
              </a>
            </p>
          </div>
        </GlassPanel>
      </div>
    </Scene>
  )
}
