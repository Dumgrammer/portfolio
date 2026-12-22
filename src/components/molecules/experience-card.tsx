import type { Job } from "@/data"
import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"

/** A job as a shipping manifest. */
export default function ExperienceCard({
  job,
  number,
  total,
}: {
  job: Job
  number: number
  total: number
}) {
  return (
    <article data-stop={job.org} className="px-box px-tilt px-tilt-wide bg-surface">
      <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-line px-6 py-3 font-mono text-xs text-faint sm:px-8">
        <span>Manifest</span>
        <span className="border border-current px-2 py-0.5 text-t-blue">
          {number} of {total}
        </span>
      </div>
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Chip variant="tag" accent={job.accent}>
              {job.org}
            </Chip>
            <h2 className="mt-3 font-display text-2xl font-bold sm:text-4xl">
              {job.role}
            </h2>
          </div>
          <div className="font-mono text-sm text-faint sm:text-right">
            <div>{job.when}</div>
            {job.where ? <div>{job.where}</div> : null}
          </div>
        </div>
        <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-muted sm:text-base">
          {job.points.map((point) => (
            <li key={point} className="flex gap-2.5">
              <Dot accent={job.accent} size="sm" className="mt-2" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
