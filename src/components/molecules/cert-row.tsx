import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import type { Cert } from "@/data"

export default function CertRow({ cert }: { cert: Cert }) {
  return (
    <div className="flex items-center gap-4 px-6 py-5 transition hover:bg-paper">
      <Chip variant="square" accent={cert.accent}>
        {cert.badge}
      </Chip>
      <div className="min-w-0 flex-1">
        <div className="font-display text-base font-bold sm:text-lg">
          {cert.name}
        </div>
        <div className="text-sm text-muted">{cert.issuer}</div>
      </div>
      <Dot accent={cert.accent} />
    </div>
  )
}
