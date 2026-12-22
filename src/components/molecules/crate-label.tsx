/** Metadata shown over something in the scene. */
export default function CrateLabel({
  tag,
  meta,
}: {
  tag: string
  meta: [key: string, value: string][]
}) {
  return (
    <div className="px-chip bg-surface px-3 py-2 font-mono text-xs text-ink">
      <div className="font-semibold">{tag}</div>
      <div className="mt-1 flex gap-3 text-[0.7rem] text-muted">
        {meta.map(([key, value]) => (
          <span key={key}>
            {key}: {value}
          </span>
        ))}
      </div>
    </div>
  )
}
