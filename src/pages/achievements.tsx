import CardGrid from "@/components/atoms/card-grid"
import Dot from "@/components/atoms/dot"
import MediaCard from "@/components/molecules/media-card"
import WinCard from "@/components/molecules/win-card"
import ListingTemplate from "@/components/templates/listing-template"
import { ACHIEVEMENT_PHOTOS, WINS } from "@/data"

export default function AchievementsPage() {
  return (
    <ListingTemplate
      title="All achievements"
      command="docker history wins"
      accent="red"
      intro="Competition placements, academic honors, leadership, and moments from the road — click any photo to open it full size."
    >
      <CardGrid className="mb-12">
        {WINS.map((win) => (
          <WinCard key={win.label + win.stat} win={win} />
        ))}
      </CardGrid>

      <h2 className="mb-6 font-display text-2xl font-bold">Gallery</h2>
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
    </ListingTemplate>
  )
}
