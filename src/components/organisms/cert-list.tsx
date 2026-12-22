import CertRow from "@/components/molecules/cert-row"
import type { Cert } from "@/data"

export default function CertList({ items }: { items: Cert[] }) {
  return (
    <div className="divide-y-2 divide-line overflow-hidden px-box bg-surface">
      {items.map((cert) => (
        <CertRow key={cert.name} cert={cert} />
      ))}
    </div>
  )
}
