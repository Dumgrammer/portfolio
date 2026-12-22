import Chip from "@/components/atoms/chip"
import Dot from "@/components/atoms/dot"
import type { StackGroup } from "@/data"

export default function StackCard({ group }: { group: StackGroup }) {
  return (
    <div className="px-box bg-surface p-6">
      <div className="mb-4 flex items-center gap-2">
        <Dot accent={group.accent} />
        <h3 className="font-display text-lg font-bold">{group.group}</h3>
      </div>
      <div className="flex flex-wrap gap-2.5">
        {group.items.map((item) => (
          <Chip key={item} variant="tech">
            {item}
          </Chip>
        ))}
      </div>
    </div>
  )
}
