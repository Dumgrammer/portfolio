import TerminalWindow from "@/components/atoms/terminal-window"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { ABOUT, STATS } from "@/data"
import { ABOUT as STAGE } from "@/story/stages"

/** Who I am, read while the camera looks down on the cargo. */
export default function AboutScene() {
  return (
    <Scene stage={STAGE} label="About me">
      <Panel show={[0.1, 0.74]}>
        <TerminalWindow title="docker inspect karl">
          <div className="p-5">
            <h2 className="font-display text-4xl leading-none">About me</h2>
            <p className="mt-3 text-sm leading-relaxed text-mist">{ABOUT.text}</p>
            <dl className="mt-4 grid grid-cols-2 gap-2">
              {STATS.map((stat) => (
                <div key={stat.v} className="flex flex-col-reverse justify-end bg-rim/60 px-3 py-2">
                  <dt className="text-xs text-mist">{stat.v}</dt>
                  <dd className="font-display text-xl leading-tight">{stat.k}</dd>
                </div>
              ))}
            </dl>
          </div>
        </TerminalWindow>
      </Panel>
    </Scene>
  )
}
