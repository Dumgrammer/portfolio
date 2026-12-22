import type { Cargo } from "~/world/cargo"

/** Image metadata shown over a container on the ship. */
export default function CrateLabel({ cargo }: { cargo: Cargo }) {
  return (
    <div className="px-chip bg-surface px-3 py-2 font-mono text-xs text-ink">
      <div className="font-semibold">{cargo.tag}</div>
      <div className="mt-1 flex gap-3 text-[0.7rem] text-muted">
        {cargo.meta.map(([key, value]) => (
          <span key={key}>
            {key}: {value}
          </span>
        ))}
      </div>
    </div>
  )
}
