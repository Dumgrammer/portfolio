import Dot from "~/components/atoms/dot"
import Manifest from "~/components/atoms/manifest"
import Panel from "~/components/molecules/panel"
import PhotoLine from "~/components/molecules/photo-line"
import Scene from "~/components/molecules/scene"
import { WINS } from "@/data"
import { HONORS } from "~/story/stages"

/** Awards on shipping paper, then the photos on a line over the ship. */
export default function HonorsScene() {
  return (
    <Scene stage={HONORS}>
      <Panel show={[0.05, 0.22]} side="right" className="max-w-lg">
        <Manifest title="docker history wins" stamp="HONORS">
          <h2 className="px-4 pt-4 font-display text-4xl leading-none">Achievements</h2>
          <ul className="grid gap-x-5 gap-y-4 px-4 pb-5 pt-4 sm:grid-cols-2">
            {WINS.map((win) => (
              <li key={win.label + win.stat} className="flex gap-2.5">
                <Dot accent={win.accent} className="mt-2" />
                <div>
                  <h3 className="font-display text-xl leading-tight">{win.stat}</h3>
                  <p className="text-sm leading-snug">{win.label}</p>
                  <p className="mt-0.5 text-xs text-mist">{win.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </Manifest>
      </Panel>
      <div data-panel data-show="0.34,0.92" className="story-panel photo-berth">
        <PhotoLine />
      </div>
    </Scene>
  )
}
