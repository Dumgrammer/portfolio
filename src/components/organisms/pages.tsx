import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"

/** Between a page and what goes on beside it; the same as `.sheet-flow` in pages.css. */
const GAP = 64
/** How long a sheet takes to turn, two pages at a time and one; the same as `.sheet-leaf`. */
const TURN_MS = { 2: 850, 1: 600 }
/** How far a finger goes to turn a page. */
const SWIPE = 45

const NARROW = "(max-width: 899px)"
const listen = (query: string) => (heard: () => void) => {
  const list = window.matchMedia(query)
  list.addEventListener("change", heard)
  return () => list.removeEventListener("change", heard)
}
const onNarrow = listen(NARROW)
/** Whether there is only room for one page at a time. */
export const useNarrow = () => useSyncExternalStore(onNarrow, () => window.matchMedia(NARROW).matches)
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A sheet: which part is on it, and how far into that part it is. */
type Sheet = { part: number; col: number }
type Way = "on" | "back"

type Props = {
  /** What is in the notebook. Each part starts on a new page, and takes as many as it needs. */
  parts: ReactNode[]
  /** How many parts belong together, starting on the left. */
  group: number
  /** The group it is open at. */
  at?: number
  /** The reader turned to another group. */
  onTurn?: (group: number) => void
  /** Told the page number each group starts at, whenever that changes. */
  onBound?: (starts: number[]) => void
  /** The class of a page. */
  paper: string
}

/** The pages of an open notebook. They are turned, by the foot of the page, a swipe, or the arrow keys, and never scrolled. */
export default function Pages({ parts, group, at = 0, onTurn, onBound, paper }: Props) {
  const view = useNarrow() ? 1 : 2
  const root = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLDivElement>(null)
  const [counts, setCounts] = useState<number[]>([])
  const [open, setOpen] = useState<{ to: Sheet; from: Sheet | null }>({ to: { part: at * group, col: 0 }, from: null })
  const byKey = useRef<Way | null>(null)

  const measure = useCallback(() => {
    const flows = [...(ruler.current?.querySelectorAll<HTMLElement>(".sheet-flow") ?? [])]
    const next = flows.map((f) => Math.max(1, Math.round((f.scrollWidth + GAP) / (f.clientWidth + GAP))))
    setCounts((now) => (now.join() === next.join() ? now : next))
  }, [])
  useLayoutEffect(measure)
  useEffect(() => {
    const el = root.current!
    const sizes = new ResizeObserver(measure)
    sizes.observe(el)
    el.addEventListener("load", measure, true)
    // handwriting takes more or less room once its font is there
    document.fonts.addEventListener("loadingdone", measure)
    document.fonts.ready.then(measure)
    return () => {
      sizes.disconnect()
      document.fonts.removeEventListener("loadingdone", measure)
      el.removeEventListener("load", measure, true)
    }
  }, [measure])

  /** Every sheet in order, with an empty one where the next group has to start on the left. */
  const { sheets, starts } = useMemo(() => {
    const sheets: (Sheet | null)[] = []
    const starts: number[] = []
    for (let part = 0; part < parts.length; part++) {
      if (part % group === 0) {
        if (view === 2 && sheets.length % 2) sheets.push(null)
        starts.push(sheets.length)
      }
      for (let col = 0; col < (counts[part] ?? 1); col++) sheets.push({ part, col })
    }
    if (view === 2 && sheets.length % 2) sheets.push(null)
    return { sheets, starts }
  }, [parts.length, group, view, counts])
  const bound = starts.map((s) => s + 1).join()
  useEffect(() => onBound?.(bound.split(",").map(Number)), [bound, onBound])

  const place = (s: Sheet) => {
    const i = sheets.findIndex((x) => x?.part === s.part && x.col === Math.min(s.col, (counts[s.part] ?? 1) - 1))
    return i - (i % view)
  }
  const to = place(open.to)
  const from = open.from ? place(open.from) : to
  const turning = from !== to
  const way: Way = to > from ? "on" : "back"

  const turn = (sheet: Sheet) => setOpen((now) => ({ to: sheet, from: still() ? null : now.to }))
  useEffect(() => {
    if (!open.from) return
    const timer = setTimeout(() => setOpen((now) => ({ ...now, from: null })), TURN_MS[view])
    return () => clearTimeout(timer)
  }, [open, view])

  // opened somewhere else from outside
  useLayoutEffect(() => {
    if (Math.floor(open.to.part / group) !== at) turn({ part: at * group, col: 0 })
    // only when `at` changes: the reader is ahead of it for a moment after turning a page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])

  const go = (way: Way) => {
    const sheet = sheets[to + (way === "on" ? view : -view)]
    if (!sheet) return
    turn(sheet)
    const next = Math.floor(sheet.part / group)
    if (next !== Math.floor(open.to.part / group)) onTurn?.(next)
  }
  const goes = useRef(go)
  goes.current = go

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === "ArrowRight") goes.current("on")
      else if (e.key === "ArrowLeft") goes.current("back")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    const el = root.current!
    let start: Touch | null = null
    const onStart = (e: TouchEvent) => (start = e.touches.length === 1 ? e.touches[0] : null)
    const onEnd = (e: TouchEvent) => {
      if (!start) return
      const [dx, dy] = [e.changedTouches[0].clientX - start.clientX, e.changedTouches[0].clientY - start.clientY]
      start = null
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) goes.current(dx < 0 ? "on" : "back")
    }
    el.addEventListener("touchstart", onStart, { passive: true })
    el.addEventListener("touchend", onEnd, { passive: true })
    return () => {
      el.removeEventListener("touchstart", onStart)
      el.removeEventListener("touchend", onEnd)
    }
  }, [])

  // a sheet has the whole of its part on it; what is on another sheet is out of reach here
  useLayoutEffect(() => {
    const flows = ruler.current!.querySelectorAll(".sheet-flow")
    for (const el of root.current!.querySelectorAll<HTMLElement>(":scope > .sheet .sheet-flow")) {
      const flow = flows[Number(el.dataset.part)]
      const box = flow.getBoundingClientRect()
      const left = box.left + Number(el.dataset.col) * (box.width + GAP)
      const same = flow.querySelectorAll("*")
      el.querySelectorAll("*").forEach((e, i) => {
        const r = same[i]?.getBoundingClientRect()
        if (e instanceof HTMLElement && r) e.inert = r.width > 0 && (r.right <= left || r.left >= left + box.width)
      })
    }
    // turned with the keyboard: on to the same corner of the new page, once it lies there
    if (byKey.current && !turning) {
      const corner = (w: Way) => root.current!.querySelector<HTMLElement>(`:scope > .sheet [data-way="${w}"]`)
      ;(corner(byKey.current) ?? corner(byKey.current === "on" ? "back" : "on"))?.focus({ preventScroll: true })
      byKey.current = null
    }
  })

  const corner = (way: Way, label: string) => (
    <button
      type="button"
      data-way={way}
      onClick={(e) => {
        if (e.detail === 0) byKey.current = way
        go(way)
      }}
    >
      {label}
    </button>
  )

  const sheet = (i: number) => {
    const s = sheets[i]
    const side = view === 1 ? "only" : i % 2 ? "right" : "left"
    return (
      <div key={s ? `${s.part}.${s.col}` : `blank${i}`} className={`sheet ${paper}`} data-side={side}>
        <div className="sheet-body">
          {s ? (
            <div className="sheet-flow" data-part={s.part} data-col={s.col} style={{ transform: s.col ? `translateX(calc(${-s.col} * (100% + ${GAP}px)))` : undefined }}>
              {parts[s.part]}
            </div>
          ) : null}
        </div>
        <div className="sheet-foot">
          {side !== "right" && i > 0 ? corner("back", "← Turn back") : <span />}
          <span>{i + 1}</span>
          {side === "left" ? <span /> : i + 1 < sheets.length ? corner("on", "Next page →") : <span>To be continued</span>}
        </div>
      </div>
    )
  }

  // while a sheet turns, the pages it lies over or uncovers are the old ones on one side and the new ones on the other
  const resting = view === 1 ? [turning && way === "back" ? from : to] : [turning && way === "on" ? from : to, (turning && way === "back" ? from : to) + 1]
  const leaf = view === 1 ? [way === "on" ? from : to] : way === "on" ? [from + 1, to] : [from, to + 1]

  return (
    <div ref={root} className="sheets" data-view={view}>
      {resting.map(sheet)}
      {turning ? (
        <div key={`${from}-${to}`} className="sheet-leaf" data-way={way} aria-hidden="true" inert>
          {leaf.map(sheet)}
        </div>
      ) : null}
      <div ref={ruler} className="sheet-ruler sheets" data-view={view} aria-hidden="true" inert>
        <div className={`sheet ${paper}`} data-side={view === 1 ? "only" : "left"}>
          <div className="sheet-body">
            {parts.map((part, i) => (
              <div key={i} className="sheet-flow">
                {part}
              </div>
            ))}
          </div>
          <div className="sheet-foot">
            <button type="button">0</button>
          </div>
        </div>
      </div>
    </div>
  )
}
