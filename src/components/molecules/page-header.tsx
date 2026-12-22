import ContainerIcon from "@/components/atoms/container-icon"
import type { Port } from "@/ports"

export default function PageHeader({ port }: { port: Port }) {
  return (
    <div className="sky-text sky-calm max-w-md">
      <div className="flex items-center gap-3">
        <ContainerIcon accent={port.accent} className="h-4 w-8 shrink-0" />
        <code className="font-mono text-xs">$ {port.command}</code>
      </div>
      <h2 className="sky-title mt-3 font-display text-5xl sm:text-6xl">{port.title}</h2>
      <p className="mt-3 leading-relaxed">{port.intro}</p>
    </div>
  )
}
