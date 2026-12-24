import type { ReactNode } from "react"
import Pages from "@/components/organisms/pages"

type Props = {
  /** The spread it is open at. */
  at: number
  /** The left and the right page of every spread, in order. */
  parts: ReactNode[]
  onTurn: (spread: number) => void
  onBound: (starts: number[]) => void
  /** What sticks out from between the pages: index tabs and the ribbon. */
  children?: ReactNode
}

/** An open notebook, as large as the desk has room for: two pages, or one on a phone. */
export default function Notebook({ at, parts, onTurn, onBound, children }: Props) {
  return (
    <div className="log-book">
      {children}
      <Pages parts={parts} group={2} at={at} onTurn={onTurn} onBound={onBound} paper="log-paper" />
    </div>
  )
}
