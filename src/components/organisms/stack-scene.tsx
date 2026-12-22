import Dot from "@/components/atoms/dot"
import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import TerminalWindow from "@/components/atoms/terminal-window"
import PortScene from "@/components/organisms/port-scene"
import { STACK } from "@/data"
import { useJourney } from "@/story/journey"
import { beat } from "@/story/route"

/** The Dockerfile whose RUN lines the crane on the pier is carrying out. */
export default function StackScene() {
  const { layers } = useJourney()
  return (
    <PortScene path="/stack">
      <Slot place="pier" className="landscape:max-w-[min(28rem,41vw)]">
        <Float beat={beat("build")}>
          <TerminalWindow title="Dockerfile">
            <p className="px-4 pt-4 text-sm leading-relaxed text-[#a9bfd9]">
              One lift of the crane per layer. Point at a crate to see what is in
              it.
            </p>
            <ol className="p-2 font-mono text-xs leading-relaxed">
              {STACK.map((group, i) => (
                <li
                  key={group.group}
                  className={`px-2 py-1.5 transition-colors duration-500 ${
                    i === layers - 1 ? "bg-[#1b2c4a]" : ""
                  }`}
                >
                  <span className="flex items-center gap-2 text-[#a9bfd9]">
                    <Dot
                      accent={group.accent}
                      size="sm"
                      className={i < layers ? "" : "opacity-30"}
                    />
                    {group.group}
                  </span>
                  <span className="font-bold text-[#7cc4ff]">RUN</span>{" "}
                  {group.items.join(", ")}
                </li>
              ))}
            </ol>
          </TerminalWindow>
        </Float>
      </Slot>
    </PortScene>
  )
}
