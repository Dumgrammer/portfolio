import type { StackGroup } from "@/data"
import Chip from "@/components/atoms/chip"
import { ACCENT } from "@/ports"

/** One layer of the stack, as a labeled crate. */
export default function StackCard({ group }: { group: StackGroup }) {
  return (
    <div className="flex h-full flex-col px-box px-tilt bg-surface">
      <div className={`px-corrugated ${ACCENT[group.accent].dot}`} />
      <div className="p-5">
        <h2 className="mb-3.5 font-display text-2xl leading-none">{group.group}</h2>
        <div className="flex flex-wrap gap-2.5">
          {group.items.map((item) => (
            <Chip key={item} variant="tech">
              {item}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  )
}
