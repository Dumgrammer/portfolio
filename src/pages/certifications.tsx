import CardGrid from "@/components/atoms/card-grid"
import Chip from "@/components/atoms/chip"
import MediaCard from "@/components/molecules/media-card"
import ListingTemplate from "@/components/templates/listing-template"
import { CERTS } from "@/data"

export default function CertificationsPage() {
  return (
    <ListingTemplate
      title="All certifications"
      command="docker inspect certs"
      accent="yellow"
      intro="AWS, Cisco Networking Academy, and DICT Python credentials — click any card to open the full certificate."
    >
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
    </ListingTemplate>
  )
}
