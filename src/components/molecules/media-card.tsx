import type { ReactNode } from "react"

/** Image card that opens the full-size file. */
export default function MediaCard({
  image,
  title,
  note,
  crop = "center",
  marker,
}: {
  image: string
  title: string
  note: string
  /** "top" keeps the header of a certificate in frame. */
  crop?: "top" | "center"
  marker: ReactNode
}) {
  return (
    <a
      href={image}
      target="_blank"
      rel="noopener noreferrer"
      className={`media-card media-card--${crop} group overflow-hidden px-box bg-surface px-lift`}
    >
      <div className="media-card__media border-b-2 border-line bg-paper">
        <img src={image} alt={title} />
      </div>
      <div className="media-card__meta">
        <div className="min-w-0 flex-1">
          <div className="media-card__title font-display text-lg font-bold">
            {title}
          </div>
          <div className="mt-1 truncate text-sm text-muted">{note}</div>
        </div>
        {marker}
      </div>
    </a>
  )
}
