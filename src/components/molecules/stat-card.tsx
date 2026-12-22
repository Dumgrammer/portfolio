import type { Stat } from "@/data"

export default function StatCard({ stat }: { stat: Stat }) {
  return (
    <div className="px-chip px-tilt bg-paper px-4 py-3">
      <div className="font-display text-xl font-extrabold sm:text-2xl">
        {stat.k}
      </div>
      <div className="text-xs text-muted">{stat.v}</div>
    </div>
  )
}
