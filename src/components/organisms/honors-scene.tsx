import Dot from "@/components/atoms/dot"
import Manifest from "@/components/atoms/manifest"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { ACHIEVEMENT_PHOTOS, WINS } from "@/data"
import { showPicture } from "@/story/signals"
import { HONORS } from "@/story/stages"

/** Awards and photos, on shipping paper. */
export default function HonorsScene() {
  return (
    <Scene stage={HONORS} label="Achievements">
      <Panel show={[0.1, 0.78]} side="right" className="max-w-lg">
        <Manifest title="docker history wins" stamp="HONORS">
          <h2 className="px-4 pt-4 font-display text-4xl leading-none">Achievements</h2>
          <ul className="grid gap-x-5 gap-y-3 px-4 py-4 sm:grid-cols-2">
            {WINS.map((win) => (
              <li key={win.label + win.stat} className="flex gap-2.5">
                <Dot accent={win.accent} className="mt-2" />
                <div>
                  <h3 className="font-display text-xl leading-tight">{win.stat}</h3>
                  <p className="text-sm leading-snug">{win.label}</p>
                  <p className="mt-0.5 text-xs text-ink/75">{win.note}</p>
                </div>
              </li>
            ))}
          </ul>
          <ul className="grid grid-cols-6 gap-1.5 border-t-2 border-dashed border-ink/35 p-4">
            {ACHIEVEMENT_PHOTOS.map((photo) => (
              <li key={photo.image}>
                <button
                  type="button"
                  title={photo.title}
                  onClick={() => showPicture(photo)}
                  className="block aspect-square w-full cursor-pointer overflow-hidden outline-2 outline-ink transition hover:outline-4 hover:outline-dock"
                >
                  <img
                    src={photo.image}
                    alt={photo.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Manifest>
      </Panel>
    </Scene>
  )
}
