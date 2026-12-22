import type { ACHIEVEMENT_PHOTOS } from "@/data"

/** A photo pegged to a line. Opens the picture viewer. */
export default function PhotoCard({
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
      className="photo-card px-box px-lift px-tilt cursor-pointer bg-surface text-left text-ink"
    >
      <img src={photo.image} alt="" loading="lazy" className="photo-shot" />
      <span className="block px-3 py-2">
        <span className="block truncate font-display text-lg leading-tight">{photo.title}</span>
        <span className="block truncate text-xs text-muted max-sm:hidden">{photo.note}</span>
      </span>
    </button>
  )
}
