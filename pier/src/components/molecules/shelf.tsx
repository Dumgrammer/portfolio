import type { ReactNode } from "react"

/** The books on the lowest board: how wide and tall, and their color. */
const BOOKS = [
  [1.7, 88, "#5595bd"],
  [2.2, 76, "#83688a"],
  [1.6, 96, "#e3b04b"],
  [2, 84, "#5c9c74"],
  [1.5, 90, "#c9604c"],
  [2.4, 80, "#f2efe3"],
  [1.7, 94, "#3b8186"],
  [2.1, 78, "#3f6f96"],
  [1.6, 86, "#e3b04b"],
  [1.9, 92, "#5c9c74"],
] as const

/** Ivy over the corner, like on the shelf in the room: where a leaf hangs, and which way. */
const LEAVES = [
  [16, 8, 20], [38, 6, -30], [60, 10, 15], [82, 7, -20], [8, 26, 35], [28, 24, -15], [50, 27, 30], [14, 46, -25], [34, 44, 20],
  [8, 66, 15], [27, 64, -30], [15, 85, 25], [30, 83, -10], [12, 105, -20], [26, 104, 30], [17, 124, 10],
] as const

/** The bookshelf. Its children are list items that each stand on a board. */
export default function Shelf({ title, close, hint, children }: { title: ReactNode; close: ReactNode; hint?: string; children: ReactNode }) {
  return (
    <div className="thing shelf">
      <svg className="ivy" viewBox="0 0 100 140" aria-hidden="true">
        {LEAVES.map(([x, y, turn], i) => (
          <path key={`${x} ${y}`} d="M0-10 8-2 5 9-4 11-8 0Z" transform={`translate(${x} ${y}) rotate(${turn})`} data-tone={i % 3} />
        ))}
      </svg>
      <div className="shelf-top">
        <div className="min-w-0">
          {title}
          <p className="thing-hint">$ {hint}</p>
        </div>
        {close}
      </div>
      <div className="shelf-inside" data-scroll="">
        <ul>{children}</ul>
        <div className="books" aria-hidden="true">
          {BOOKS.map(([w, h, color], i) => (
            <span key={i} style={{ width: `${w}rem`, height: `${h}%`, background: color }} />
          ))}
        </div>
        <div className="board" />
      </div>
    </div>
  )
}
