import { Link } from "react-router-dom"
import GlassPanel from "@/components/atoms/glass-panel"
import Scene from "@/components/molecules/scene"
import { EXPERIENCE } from "@/data"
import { SHARED_TECH } from "@/story/network"
import { highlightTech } from "@/story/signals"
import { NETWORK_STAGE } from "@/story/stages"

/** Experience, plus the technologies that link the projects together. */
export default function NetworkScene() {
  return (
    <Scene stage={NETWORK_STAGE} show={[0.1, 0.56]}>
      <GlassPanel title="docker network inspect experience" className="max-w-md">
        <div className="p-4">
          <h2 className="font-display text-3xl text-white">Everything connects</h2>
          <p className="mt-1 text-sm text-[#b9cee2]">
            Each glowing line is technology two projects share. Pick one to
            trace it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SHARED_TECH.map(({ tech, projects }) => (
              <button
                key={tech}
                type="button"
                onPointerEnter={() => highlightTech(tech)}
                onPointerLeave={() => highlightTech(null)}
                onFocus={() => highlightTech(tech)}
                onBlur={() => highlightTech(null)}
                className="cursor-pointer border border-[#2496ed]/60 bg-[#2496ed]/15 px-2.5 py-1 font-mono text-xs text-[#e4f0fb] transition hover:bg-[#2496ed]/45"
              >
                {tech} <span className="text-[#8ccbfb]">×{projects.length}</span>
              </button>
            ))}
          </div>
        </div>
        <ul className="border-t border-[#2496ed]/30">
          {EXPERIENCE.map((job) => (
            <li
              key={job.role + job.org}
              className="border-b border-[#2496ed]/15 px-4 py-2.5 last:border-0"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="text-sm font-semibold text-white">{job.role}</h3>
                <span className="font-mono text-[0.7rem] text-[#8fa9c4]">
                  {job.when}
                </span>
              </div>
              <p className="text-sm text-[#b9cee2]">{job.org}</p>
            </li>
          ))}
        </ul>
        <Link
          to="/experience"
          className="block border-t border-[#2496ed]/30 px-4 py-2.5 font-mono text-xs text-[#8ccbfb] hover:text-white"
        >
          Full experience →
        </Link>
      </GlassPanel>
    </Scene>
  )
}
