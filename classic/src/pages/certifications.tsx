import { useState } from "react"
import { CERTS } from "@/data"
import SealCard from "~/components/molecules/seal-card"
import PictureViewer from "~/components/organisms/picture-viewer"
import PortTemplate from "~/components/templates/port-template"

const PICTURES = CERTS.map((cert) => ({
  image: cert.image,
  title: cert.name,
  note: cert.issuer,
}))

export default function CertificationsPage() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <PortTemplate>
      <ul
        data-stop="Certificates"
        className="depth-in grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-5"
      >
        {CERTS.map((cert, i) => (
          <li key={cert.name} className="flex">
            <SealCard cert={cert} onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      <PictureViewer pictures={PICTURES} index={open} onChange={setOpen} />
    </PortTemplate>
  )
}
