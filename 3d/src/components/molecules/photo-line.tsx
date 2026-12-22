import type { CSSProperties } from "react"
import { ACHIEVEMENT_PHOTOS } from "@/data"
import { showPicture } from "~/story/signals"
import { PHOTO_STOPS } from "~/story/stages"

/** Photos on screen at each stop; matches the columns and rows in index.css. */
const AT_ONCE = 4

/** Photos pegged to a rope over the ship, towed past as the page scrolls. */
export default function PhotoLine() {
  const [first, second] = PHOTO_STOPS
  return (
    <ul
      aria-label="Photos"
      className="photo-line"
      style={{ "--first": first, "--each": second - first } as CSSProperties}
    >
      {ACHIEVEMENT_PHOTOS.map((photo, i) => (
        <li key={photo.image} data-place={PHOTO_STOPS[Math.floor(i / AT_ONCE)]}>
          <button
            type="button"
            onClick={() => showPicture(photo)}
            className="photo-card frame bg-sheet text-foam"
          >
            <img src={photo.image} alt="" loading="lazy" />
            <span className="block px-3 py-2">
              <span className="block truncate font-display text-lg leading-tight">
                {photo.title}
              </span>
              <span className="wide-only truncate text-xs text-mist">{photo.note}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
