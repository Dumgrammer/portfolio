import ContainerIcon from "@/components/atoms/container-icon"
import MonoLink from "@/components/atoms/mono-link"
import type { Accent } from "@/data"

export default function PageHeader({
  command,
  title,
  accent,
}: {
  command: string
  title: string
  accent: Accent
}) {
  return (
    <div className="mb-10">
      <MonoLink to="/" className="mb-6 inline-flex">
        ← BACK HOME
      </MonoLink>
      <div className="flex items-center gap-3">
        <ContainerIcon accent={accent} className="h-4 w-8 shrink-0" />
        <code className="font-mono text-xs text-faint">$ {command}</code>
      </div>
      <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
        {title}
      </h1>
    </div>
  )
}
