import Manifest from "@/components/atoms/manifest"
import TerminalWindow from "@/components/atoms/terminal-window"
import ContactForm from "@/components/molecules/contact-form"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { asset } from "@/asset"
import { CONTACT } from "@/data"
import { CLOUD } from "@/story/stages"

/** The resume as a mounted volume, and contact as an exposed port. */
export default function CloudScene() {
  return (
    <Scene stage={CLOUD}>
      <Panel show={[-0.1, 2]} className="max-w-md space-y-4">
        <Manifest title="VOLUME /data" stamp="MOUNTED">
          <a
            href={CONTACT.cv}
            download={CONTACT.cvFile}
            className="flex items-center justify-between gap-3 px-4 py-3 font-mono text-sm transition hover:bg-dock/20"
          >
            /data/resume.pdf
            <span className="font-bold underline underline-offset-4">Download</span>
          </a>
        </Manifest>
        <TerminalWindow title="EXPOSE 3000">
          <div className="p-4">
            <h2 className="font-display text-3xl leading-none">
              Let&apos;s build something worth shipping.
            </h2>
            <div className="mt-3">
              <ContactForm />
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-[#9dd3ff]">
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
        </TerminalWindow>
        <p className="sky-text font-mono text-xs">
          Designed &amp; built by Karl Lacap, 2026 ·{" "}
          <a href={asset("classic/")} className="underline underline-offset-4">
            Earlier version
          </a>
        </p>
      </Panel>
    </Scene>
  )
}
