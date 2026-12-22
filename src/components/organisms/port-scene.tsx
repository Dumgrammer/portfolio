import type { ReactNode } from "react"
import Float from "@/components/atoms/float"
import Slot from "@/components/atoms/slot"
import PageHeader from "@/components/molecules/page-header"
import { PORTS, portIndex } from "@/ports"
import { STAGES } from "@/story/route"

/** One port: its heading, passed on the way in, and then what it has to show. */
export default function PortScene({ path, children }: { path: string; children: ReactNode }) {
  const index = portIndex(path)
  const port = PORTS[index]
  return (
    <section id={path.slice(1)} aria-label={port.title} tabIndex={-1}>
      <Slot>
        <Float beat={STAGES[index].heading!}>
          <PageHeader port={port} />
        </Float>
      </Slot>
      {children}
    </section>
  )
}
