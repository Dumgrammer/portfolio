import Dot from "@/components/atoms/dot"
import TerminalWindow from "@/components/atoms/terminal-window"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { CERTS } from "@/data"
import { hoverBadge, showPicture } from "@/story/signals"
import { CERTIFIED } from "@/story/stages"

/** The register behind the badges floating over the ship. */
export default function CertifiedScene() {
  return (
    <Scene stage={CERTIFIED} label="Certifications">
      <Panel show={[0.12, 0.86]}>
        <TerminalWindow title="docker trust inspect karl">
          <h2 className="px-4 pt-4 font-display text-4xl leading-none">Certifications</h2>
          <p className="px-4 pb-2 pt-2 text-sm text-mist">
            Pick a badge or a line to open the certificate.
          </p>
          <ul className="pb-2">
            {CERTS.map((cert, i) => (
              <li key={cert.name}>
                <button
                  type="button"
                  onPointerEnter={() => hoverBadge(i)}
                  onPointerLeave={() => hoverBadge(-1)}
                  onFocus={() => hoverBadge(i)}
                  onBlur={() => hoverBadge(-1)}
                  onClick={() =>
                    showPicture({ image: cert.image, title: cert.name, note: cert.issuer })
                  }
                  className="flex w-full cursor-pointer items-baseline gap-2.5 px-4 py-1.5 text-left text-sm leading-snug transition hover:bg-dock/30"
                >
                  <Dot accent={cert.accent} />
                  <span className="min-w-0 flex-1">{cert.name}</span>
                  <span className="shrink-0 font-mono text-xs text-mist">{cert.badge}</span>
                </button>
              </li>
            ))}
          </ul>
        </TerminalWindow>
      </Panel>
    </Scene>
  )
}
