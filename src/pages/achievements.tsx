import CardGrid from "@/components/atoms/card-grid"
import Dot from "@/components/atoms/dot"
import MediaCard from "@/components/molecules/media-card"
import WinCard from "@/components/molecules/win-card"
import PortTemplate from "@/components/templates/port-template"
import { ACHIEVEMENT_PHOTOS, WINS } from "@/data"

export default function AchievementsPage() {
  return (
    <PortTemplate>
      <CardGrid className="mb-12">
        {WINS.map((win) => (
          <WinCard key={win.label + win.stat} win={win} />
        ))}
      </CardGrid>

      <h2 className="mb-6 font-display text-3xl text-[#eef4f8]">Gallery</h2>
      <CardGrid>
        {ACHIEVEMENT_PHOTOS.map((photo) => (
          <MediaCard
            key={photo.image}
            image={photo.image}
            title={photo.title}
            note={photo.note}
            marker={<Dot accent={photo.accent} />}
          />
        ))}
      </CardGrid>
    </PortTemplate>
  )
}
