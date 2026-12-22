import Dot from "@/components/atoms/dot"
import Manifest from "@/components/atoms/manifest"
import TerminalWindow from "@/components/atoms/terminal-window"
import Panel from "@/components/molecules/panel"
import Scene from "@/components/molecules/scene"
import { EXPERIENCE } from "@/data"
import { SHARED_TECH } from "@/story/network"
import { highlightTech } from "@/story/signals"
import { NETWORK } from "@/story/stages"

/** Progress over which the jobs are shown, one after another. */
const JOBS = { start: 0.07, each: 0.24 }

/** Experience as a run of manifests, then the technology projects share. */
export default function NetworkScene() {
  return (
    <Scene stage={NETWORK} label="Experience">
      {EXPERIENCE.map((job, i) => {
        const from = JOBS.start + i * JOBS.each
        return (
          <Panel
            key={job.role + job.org}
            show={[from, from + JOBS.each - 0.08]}
            className="max-w-lg"
          >
            <Manifest
              title="docker logs experience"
              stamp={`${i + 1} OF ${EXPERIENCE.length}`}
            >
              <div className="p-5">
                {i === 0 ? <h2 className="sr-only">Experience</h2> : null}
                <p className="font-mono text-xs">
                  {job.when}
                  {job.where ? ` · ${job.where}` : ""}
                </p>
                <h3 className="mt-1.5 font-display text-3xl leading-none sm:text-4xl">
                  {job.role}
                </h3>
                <p className="mt-2 font-semibold">{job.org}</p>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed">
                  {job.points.map((point) => (
                    <li key={point} className="flex gap-2.5">
                      <Dot accent={job.accent} className="mt-2" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Manifest>
          </Panel>
        )
      })}
      <Panel show={[JOBS.start + EXPERIENCE.length * JOBS.each, 0.93]}>
        <TerminalWindow title="docker network inspect projects">
          <div className="p-5">
            <h2 className="font-display text-4xl leading-none">Everything connects</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              Each glowing line on the whale is technology two projects share.
              Pick one to trace it.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SHARED_TECH.map(({ tech, projects }) => (
                <button
                  key={tech}
                  type="button"
                  onPointerEnter={() => highlightTech(tech)}
                  onPointerLeave={() => highlightTech(null)}
                  onFocus={() => highlightTech(tech)}
                  onBlur={() => highlightTech(null)}
                  onClick={() => highlightTech(tech)}
                  className="cursor-pointer bg-rim px-3 py-1.5 font-mono text-sm transition hover:bg-dock hover:text-hull"
                >
                  {tech} ×{projects.length}
                </button>
              ))}
            </div>
          </div>
        </TerminalWindow>
      </Panel>
    </Scene>
  )
}
