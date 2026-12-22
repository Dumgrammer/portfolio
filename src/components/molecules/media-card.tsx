import type { ACHIEVEMENT_PHOTOS } from "@/data"
import Dot from "@/components/atoms/dot"

/** Photo card that opens the picture viewer. */
export default function MediaCard({
  photo,
  onOpen,
}: {
  photo: (typeof ACHIEVEMENT_PHOTOS)[number]
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="media-card group cursor-pointer overflow-hidden px-box bg-surface text-left px-lift px-tilt"
    >
      <span className="media-card__media block border-b-2 border-line bg-paper">
        <img src={photo.image} alt="" />
      </span>
      <span className="media-card__meta">
        <span className="min-w-0 flex-1">
          <span className="media-card__title font-display text-lg font-bold">
            {photo.title}
          </span>
          <span className="mt-1 block truncate text-sm text-muted">{photo.note}</span>
        </span>
        <Dot accent={photo.accent} />
      </span>
    </button>
  )
}
