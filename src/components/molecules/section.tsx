import type { ReactNode } from "react"
import ContainerIcon from "@/components/atoms/container-icon"
import MonoLink from "@/components/atoms/mono-link"
import type { Accent } from "@/data"

/** Anchored home page section with its heading and optional "see all" link. */
export default function Section({
  id,
  title,
  command,
  accent,
  more,
  children,
}: {
  id: string
  title: string
  /** Terminal command that prints the same content. */
  command: string
  accent: Accent
  more?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <section id={id} className="mt-24 scroll-mt-28">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ContainerIcon accent={accent} className="h-4 w-8 shrink-0" />
          <h2 className="font-display text-3xl font-bold sm:text-4xl">
            {title}
          </h2>
          <code className="hidden font-mono text-xs text-faint sm:inline">
            $ {command}
          </code>
        </div>
        {more ? <MonoLink to={more.to}>{more.label} →</MonoLink> : null}
      </div>
      {children}
    </section>
  )
}
