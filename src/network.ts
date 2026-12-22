import { PROJECTS } from "@/data"

/** Vendors whose services count as one shared technology. */
const family = (tech: string) => (tech.startsWith("AWS") ? "AWS" : tech)

const users = new Map<string, number[]>()
PROJECTS.forEach((project, i) => {
  for (const tech of new Set(project.stack.map(family))) {
    users.set(tech, [...(users.get(tech) ?? []), i])
  }
})

/** Technologies used by more than one project, most connected first. */
export const SHARED_TECH = [...users]
  .filter(([, projects]) => projects.length > 1)
  .sort((a, b) => b[1].length - a[1].length)
  .map(([tech, projects]) => ({ tech, projects }))

export type Link = { from: number; to: number; tech: string[] }

/** One link per pair of projects, carrying everything they share. */
export const LINKS: Link[] = SHARED_TECH.reduce<Link[]>(
  (links, { tech, projects }) => {
    projects.forEach((from, i) => {
      for (const to of projects.slice(i + 1)) {
        const link = links.find((l) => l.from === from && l.to === to)
        if (link) link.tech.push(tech)
        else links.push({ from, to, tech: [tech] })
      }
    })
    return links
  },
  [],
)
