import Dot from "@/components/atoms/dot"
import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import TerminalWindow from "@/components/atoms/terminal-window"
import PortScene from "@/components/organisms/port-scene"
import { CERT_PICTURES, CERTS } from "@/data"
import { beat } from "@/story/route"
import { openAlbum, pointAtBadge } from "@/story/signals"

/** The register behind the badges hanging over the ship. */
export default function CertificatesScene() {
  return (
    <PortScene path="/certifications">
      <Slot>
        <Float beat={beat("badges")}>
          <TerminalWindow title="docker trust inspect karl">
            <p className="px-4 pb-2 pt-4 text-sm text-[#a9bfd9]">
              Pick a badge or a line to open the certificate.
            </p>
            <ul className="pb-2">
              {CERTS.map((cert, i) => (
                <li key={cert.name}>
                  <button
                    type="button"
                    onPointerEnter={() => pointAtBadge(i)}
                    onPointerLeave={() => pointAtBadge(-1)}
                    onFocus={() => pointAtBadge(i)}
                    onBlur={() => pointAtBadge(-1)}
                    onClick={() => openAlbum({ pictures: CERT_PICTURES, index: i })}
                    className="flex w-full cursor-pointer items-baseline gap-2.5 px-4 py-1.5 text-left text-sm leading-snug transition hover:bg-[#1b2c4a]"
                  >
                    <Dot accent={cert.accent} size="sm" />
                    <span className="min-w-0 flex-1">{cert.name}</span>
                    <span className="shrink-0 font-mono text-xs text-[#a9bfd9]">{cert.badge}</span>
                  </button>
                </li>
              ))}
            </ul>
          </TerminalWindow>
        </Float>
      </Slot>
    </PortScene>
  )
}
