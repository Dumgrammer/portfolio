import type { CSSProperties } from "react"
import Dot from "@/components/atoms/dot"
import TerminalWindow from "@/components/atoms/terminal-window"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { STACK } from "@/data"
import { BUILD, LIFT } from "@/story/stages"

/** The Dockerfile whose RUN lines the crane is carrying out. */
export default function BuildScene() {
  return (
    <Scene stage={BUILD} label="Tech stack">
      <Panel show={[0.04, 0.88]}>
        <TerminalWindow title="Dockerfile">
          <h2 className="px-4 pt-4 font-display text-4xl leading-none">Tech stack</h2>
          <p className="px-4 pb-1 pt-2 text-sm text-mist">
            One crane lift per layer. Point at a crate to see what is in it.
          </p>
          <ol className="p-2 font-mono text-xs leading-relaxed">
            {STACK.map((group, i) => (
              <li
                key={group.group}
                className="build-step px-2 py-1.5"
                style={
                  {
                    "--from": LIFT.start + (i + 0.5) * LIFT.each,
                  } as CSSProperties
                }
              >
                <span className="flex items-center gap-2 text-mist">
                  <Dot accent={group.accent} />
                  {group.group}
                </span>
                <span className="font-bold text-[#7cc4ff]">RUN</span>{" "}
                {group.items.join(", ")}
              </li>
            ))}
          </ol>
        </TerminalWindow>
      </Panel>
    </Scene>
  )
}
