import type { Cert } from "@/data"
import Seal from "@/components/atoms/seal"

/** A certificate, sealed. Opens the real document. */
export default function SealCard({
  cert,
  onOpen,
}: {
  cert: Cert
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="seal-card group flex w-full cursor-pointer flex-col items-center px-box bg-surface px-4 pb-5 pt-6 text-center px-lift px-tilt"
    >
      <span className="seal-glow">
        <Seal accent={cert.accent} className="px-float h-[76px] w-[60px]" />
      </span>
      <span className="mt-3 font-mono text-[0.65rem] font-semibold text-faint">
        {cert.badge}
      </span>
      <span className="mt-1.5 font-display text-xl leading-[1.05]">{cert.name}</span>
      <span className="mt-2 text-xs text-muted">{cert.issuer}</span>
    </button>
  )
}
