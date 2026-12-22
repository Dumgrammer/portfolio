import type { CSSProperties } from "react"
import { Link } from "react-router-dom"
import GlassPanel from "@/components/atoms/glass-panel"
import Scene from "@/components/molecules/scene"
import { STACK } from "@/data"

type Step = { keyword: string; text: string; note?: string }

const STEPS: Step[] = [
  { keyword: "FROM", text: "gordon-college/bsit:cum-laude" },
  { keyword: "LABEL", text: 'role="Aspiring DevOps & Cloud engineer"' },
  ...STACK.map((group) => ({
    keyword: "RUN",
    text: `install ${group.items.join(" ")}`,
    note: group.group,
  })),
  { keyword: "CMD", text: '["ship", "reliable", "systems"]' },
]

/** Progress through the stage while the image is building. */
const START = 0.2
const LENGTH = 0.5

/** About and tech stack, written as the Dockerfile that builds the ship. */
export default function BuildScene() {
  return (
    <Scene stage={1} show={[0.08, 0.68]}>
      <GlassPanel title="Dockerfile" className="max-w-lg">
        <h2 className="sr-only">About me and my tech stack</h2>
        <ol className="space-y-1.5 p-3 font-mono text-[0.7rem] leading-relaxed sm:p-4 sm:text-xs">
          {STEPS.map((step, i) => (
            <li
              key={step.keyword + step.text}
              className="build-step flex gap-2 px-2 py-0.5"
              style={
                {
                  "--from": START + (LENGTH * i) / STEPS.length,
                } as CSSProperties
              }
            >
              <span aria-hidden="true" className="w-4 shrink-0 text-right text-[#7f9bb8]">
                {i + 1}
              </span>
              <span>
                {step.note ? (
                  <span className="block text-[#8fa9c4]"># {step.note}</span>
                ) : null}
                <span className="font-bold text-[#58b1f5]">{step.keyword}</span>{" "}
                <span className="text-[#e4f0fb]">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="border-t border-[#2496ed]/30 px-4 py-2.5">
          <div aria-hidden="true" className="h-1 bg-[#2496ed]/20">
            <div
              className="build-bar h-full bg-[#2496ed]"
              style={{ "--from": START, "--length": LENGTH } as CSSProperties}
            />
          </div>
          <Link
            to="/about"
            className="mt-2 inline-block font-mono text-xs text-[#8ccbfb] hover:text-white"
          >
            More about me →
          </Link>
        </div>
      </GlassPanel>
    </Scene>
  )
}
