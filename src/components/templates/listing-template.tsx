import type { ReactNode } from "react"
import PageHeader from "@/components/molecules/page-header"
import SiteShell from "@/components/templates/site-shell"
import type { Accent } from "@/data"

/** Shared layout for the "all projects / certifications / achievements" pages. */
export default function ListingTemplate({
  title,
  command,
  accent,
  intro,
  children,
}: {
  title: string
  command: string
  accent: Accent
  intro: string
  children: ReactNode
}) {
  return (
    <SiteShell>
      <PageHeader command={command} title={title} accent={accent} />
      <p className="mb-10 max-w-2xl text-muted">{intro}</p>
      {children}
    </SiteShell>
  )
}
