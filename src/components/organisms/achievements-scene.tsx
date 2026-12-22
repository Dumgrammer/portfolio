import Float from "@/components/atoms/float"
import Raft from "@/components/atoms/raft"
import Slot from "@/components/atoms/slot"
import PhotoCard from "@/components/molecules/photo-card"
import PortScene from "@/components/organisms/port-scene"
import { ACHIEVEMENT_PHOTOS, WINS } from "@/data"
import { ACCENT } from "@/ports"
import { beat, type Beat } from "@/story/route"
import { openAlbum } from "@/story/signals"

const FIRST = beat("photos-1")
const LAST = beat("photos-3")
/** The photos stay up from the first stop to the last. */
const PHOTOS: Beat = { ...FIRST, to: LAST.to }

/** Awards float by at sea; the photos hang on a line towed past the ship. */
export default function AchievementsScene() {
  return (
    <PortScene path="/achievements">
      <Slot className="max-w-lg">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-5 short:gap-y-1">
          {WINS.map((win, i) => (
            <li key={win.stat}>
              <Float beat={beat("wins")} turn={i} className="h-full">
                <Raft turn={i}>
                  <div className="p-3.5 sm:p-5 short:p-2.5">
                    <h3 className={`font-display text-xl leading-none sm:text-3xl short:text-xl ${ACCENT[win.accent].text}`}>
                      {win.stat}
                    </h3>
                    <p className="mt-2 text-xs font-semibold leading-snug sm:text-sm short:mt-1 short:text-[0.7rem]">{win.label}</p>
                    <p className="mt-1 text-xs text-muted max-sm:hidden short:hidden">{win.note}</p>
                  </div>
                </Raft>
              </Float>
            </li>
          ))}
        </ul>
      </Slot>
      <Slot place="sky" className="max-w-none">
        <Float beat={PHOTOS}>
          <ul data-strip={`${FIRST.at},${LAST.at}`} className="photo-line">
            {ACHIEVEMENT_PHOTOS.map((photo, i) => (
              <li
                key={photo.image}
                data-at={beat(`photos-${Math.min(3, Math.floor(i / 4) + 1)}`).at}
              >
                <PhotoCard
                  photo={photo}
                  onOpen={() => openAlbum({ pictures: ACHIEVEMENT_PHOTOS, index: i })}
                />
              </li>
            ))}
          </ul>
        </Float>
      </Slot>
    </PortScene>
  )
}
