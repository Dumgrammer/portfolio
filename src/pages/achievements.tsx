import { useState } from "react"
import { ACHIEVEMENT_PHOTOS, WINS } from "@/data"
import CardGrid from "@/components/atoms/card-grid"
import MediaCard from "@/components/molecules/media-card"
import WinCard from "@/components/molecules/win-card"
import PictureViewer from "@/components/organisms/picture-viewer"
import PortTemplate from "@/components/templates/port-template"

export default function AchievementsPage() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <PortTemplate>
      <section data-stop="Awards" className="mb-14">
        <CardGrid>
          {WINS.map((win) => (
            <WinCard key={win.label + win.stat} win={win} />
          ))}
        </CardGrid>
      </section>

      <section data-stop="Gallery">
        <h2 className="mb-6 font-display text-3xl text-[#eef4f8]">Gallery</h2>
        <CardGrid className="lg:grid-cols-3">
          {ACHIEVEMENT_PHOTOS.map((photo, i) => (
            <MediaCard key={photo.image} photo={photo} onOpen={() => setOpen(i)} />
          ))}
        </CardGrid>
      </section>
      <PictureViewer pictures={ACHIEVEMENT_PHOTOS} index={open} onChange={setOpen} />
    </PortTemplate>
  )
}
