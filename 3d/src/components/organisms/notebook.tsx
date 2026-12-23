import { useEffect, useState, type ReactNode } from "react"

/** How long a page takes to turn; the same as `log-turn` in index.css. */
const TURN_MS = 850

const flat = () =>
  window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 899px)").matches

type Props = {
  /** The spread it is open at. */
  at: number
  left: (spread: number) => ReactNode
  right: (spread: number) => ReactNode
  /** What sticks out from between the pages: index tabs and the ribbon. */
  children?: ReactNode
}

/**
 * An open notebook. When `at` changes, a page turns: it has the old spread on
 * its front and the new one on its back, and lies over whichever pages are not
 * in motion. On phones, where the pages are stacked, it just changes.
 */
export default function Notebook({ at, left, right, children }: Props) {
  const [resting, setResting] = useState(at)
  const turning = at !== resting && !flat()
  const forward = at > resting

  useEffect(() => {
    if (at === resting) return
    const timer = setTimeout(() => setResting(at), flat() ? 0 : TURN_MS)
    return () => clearTimeout(timer)
  }, [at, resting])

  const onLeft = turning && forward ? resting : at
  const onRight = turning && !forward ? resting : at

  return (
    <div className="log-book">
      {children}
      <div className="log-spread">
        <div key={`l${onLeft}`} className="log-paper log-paper-left">
          {left(onLeft)}
        </div>
        <div key={`r${onRight}`} className="log-paper log-paper-right">
          {right(onRight)}
        </div>
        {turning ? (
          <div key={`${resting}-${at}`} className="log-leaf" data-way={forward ? "on" : "back"} aria-hidden="true" inert>
            <div className={`log-paper log-face ${forward ? "log-paper-right" : "log-paper-left"}`}>
              {forward ? right(resting) : left(resting)}
            </div>
            <div className={`log-paper log-face log-face-back ${forward ? "log-paper-left" : "log-paper-right"}`}>
              {forward ? left(at) : right(at)}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
