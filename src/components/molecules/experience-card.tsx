import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import type { Job } from "@/data"

export default function ExperienceCard({ job }: { job: Job }) {
  return (
    <article className="px-box bg-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Chip variant="tag" accent={job.accent}>
            {job.org}
          </Chip>
          <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">
            {job.role}
          </h3>
        </div>
        <div className="text-right font-mono text-sm text-faint">
          <div>{job.when}</div>
          {job.where ? <div>{job.where}</div> : null}
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
        {job.points.map((point) => (
          <li key={point} className="flex gap-2">
            <Dot accent={job.accent} size="sm" className="mt-1.5" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}
