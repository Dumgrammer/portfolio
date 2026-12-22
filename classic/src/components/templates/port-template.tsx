import type { ReactNode } from "react"
import { useLocation } from "react-router-dom"
import ButtonLink from "~/components/atoms/button-link"
import Colophon from "~/components/molecules/colophon"
import PageHeader from "~/components/molecules/page-header"
import { PORTS, portIndex } from "~/ports"

/** A page docked at a port: heading in the sky, content below the surface. */
export default function PortTemplate({ children }: { children: ReactNode }) {
  const index = portIndex(useLocation().pathname)
  const port = PORTS[index]
  const next = PORTS[(index + 1) % PORTS.length]

  return (
    <>
      <div className="min-h-[66svh] sm:min-h-[70svh]">
        <PageHeader port={port} />
      </div>
      <div className="pb-28">
        {children}
        <div className="mt-16 flex justify-center">
          <ButtonLink variant="inverse" to={next.path}>
            Set sail for {next.label} →
          </ButtonLink>
        </div>
        <div className="mt-12">
          <Colophon />
        </div>
      </div>
    </>
  )
}
