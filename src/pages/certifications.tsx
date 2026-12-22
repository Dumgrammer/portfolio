import CardGrid from "@/components/atoms/card-grid"
import Chip from "@/components/atoms/chip"
import MediaCard from "@/components/molecules/media-card"
import PortTemplate from "@/components/templates/port-template"
import { CERTS } from "@/data"

export default function CertificationsPage() {
  return (
    <PortTemplate>
      <CardGrid>
        {CERTS.map((cert) => (
          <MediaCard
            key={cert.name}
            image={cert.image}
            title={cert.name}
            note={cert.issuer}
            crop="top"
            marker={
              <Chip variant="badge" accent={cert.accent}>
                {cert.badge}
              </Chip>
            }
          />
        ))}
      </CardGrid>
    </PortTemplate>
  )
}
