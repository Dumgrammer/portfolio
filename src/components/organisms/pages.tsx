import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { flushSync } from "react-dom"

/** Between a page and what goes on beside it; the same as `.sheet-flow` in pages.css. */
const GAP = 64
/** How long a sheet takes to turn, two pages at a time and one; the same as `.sheet-leaf`. */
const TURN_MS = { 2: 850, 1: 600 }
/** How far a page is pulled before it lifts, and how fast it is let go for it to go over by itself, in pixels a millisecond. */
const LIFT = 7
const FLICK = 0.25
/** A pull this short, in milliseconds, and at least this long, in pixels, is a flick too, however fast it seemed: a slow phone may skip a few frames. */
const SWIPE = { within: 350, far: 35 }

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
/** A page being pulled: where it was taken hold of, how far over it is in radians, and how fast it goes. */
type Pull = { id: number; x: number; y: number; way: Way | null; angle: number; last: number; time: number; speed: number; since: number }

/** How a sheet that is `angle` over lies. */
const turned = (way: Way, view: number, angle: number) => `rotateY(${(way === "on" || view === 1 ? -angle : angle).toFixed(4)}rad)`

/** How far over a sheet is for the spot it was taken by to stay under the pointer. */
function over(way: Way, view: number, start: number, x: number, book: DOMRect) {
  const wide = book.width / view
  const pulled = way === "on" ? start - x : x - start
  // one page at a time: it comes back in from beyond the left edge
  if (view === 1 && way === "back") return Math.acos(Math.min(1, Math.max(-1, pulled / (wide * 0.9) - 0.15)))
  const spine = view === 1 ? book.left : book.left + wide
  const held = Math.max(way === "on" ? start - spine : spine - start, wide / 2)
  return Math.acos(Math.min(1, Math.max(-1, 1 - pulled / held)))
}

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

/** The pages of an open notebook. They are turned, by pulling them over, the foot of the page, the arrow keys, or the space bar, and never scrolled. */
export default function Pages({ parts, group, at = 0, onTurn, onBound, paper }: Props) {
  const view = useNarrow() ? 1 : 2
  const root = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLDivElement>(null)
  const [counts, setCounts] = useState<number[]>([])
  const [open, setOpen] = useState<{ to: Sheet; from: Sheet | null; held?: boolean }>({ to: { part: at * group, col: 0 }, from: null })
  const byKey = useRef<Way | null>(null)
  const leafRef = useRef<HTMLDivElement>(null)
  const pull = useRef<Pull | null>(null)
  /** Puts a page that was let go where it is falling, at once. */
  const land = useRef<(() => void) | null>(null)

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
    if (!open.from || open.held) return
    const timer = setTimeout(() => setOpen((now) => ({ to: now.to, from: null })), TURN_MS[view])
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
  /** Tells which group a page that was pulled over leads to. */
  const settled = () => {
    const next = Math.floor(open.to.part / group)
    if (open.from && next !== Math.floor(open.from.part / group)) onTurn?.(next)
  }
  const live = { go, sheets, to, view, turned: settled }
  const now = useRef(live)
  now.current = live
  /** Turns a page by key or button, once one that was just let go has landed. */
  const flip = useCallback((way: Way) => {
    if (pull.current?.way) return
    flushSync(() => land.current?.())
    now.current.go(way)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === "ArrowRight") flip("on")
      else if (e.key === "ArrowLeft") flip("back")
      else if (e.key === " " && !e.repeat && !(e.target as HTMLElement).closest("a, button")) {
        e.preventDefault()
        flip("on")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [flip])

  // a page is taken hold of anywhere and pulled over, and goes the rest of the way, or back, when let go
  useEffect(() => {
    const el = root.current!
    let pulled = false
    const lean = () => {
      const p = pull.current
      if (p?.way && leafRef.current) leafRef.current.style.transform = turned(p.way, now.current.view, p.angle)
    }
    const onDown = (e: PointerEvent) => {
      pulled = false
      if (!e.isPrimary || e.button !== 0) return (pull.current = null)
      land.current?.()
      pull.current = { id: e.pointerId, x: e.clientX, y: e.clientY, way: null, angle: 0, last: e.clientX, time: e.timeStamp, speed: 0, since: e.timeStamp }
    }
    const onMove = (e: PointerEvent) => {
      const p = pull.current
      if (!p || e.pointerId !== p.id) return
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y]
      const { view, sheets, to } = now.current
      if (!p.way) {
        if (Math.hypot(dx, dy) < LIFT) return
        const way: Way = dx < 0 ? "on" : "back"
        const sheet = sheets[to + (way === "on" ? view : -view)]
        const from = sheets[to]
        if (Math.abs(dx) < Math.abs(dy) || !sheet || !from) return (pull.current = null)
        p.way = way
        pulled = true
        el.setPointerCapture(p.id)
        if (!still()) setOpen({ to: sheet, from, held: true })
      }
      const span = Math.max(1, e.timeStamp - p.time)
      p.speed += ((e.clientX - p.last) / span - p.speed) * Math.min(1, span / 40)
      ;[p.last, p.time] = [e.clientX, e.timeStamp]
      p.angle = over(p.way, view, p.x, e.clientX, el.getBoundingClientRect())
      lean()
    }
    const onUp = (e: PointerEvent) => {
      const p = pull.current
      if (!p || e.pointerId !== p.id) return
      pull.current = null
      if (!p.way) return
      const { way } = p
      const { view } = now.current
      // held still before it was let go
      const speed = e.timeStamp - p.time > 120 ? 0 : p.speed * (way === "on" ? -1 : 1)
      const far = view === 2 ? p.angle > Math.PI / 2 : way === "on" ? p.angle > 1.15 : p.angle < 1.25
      const swiped = e.timeStamp - p.since < SWIPE.within && (e.clientX - p.x) * (way === "on" ? -1 : 1) > SWIPE.far
      const goes = e.type === "pointerup" && (speed > FLICK || ((far || swiped) && speed > -FLICK))
      if (still()) return goes ? now.current.go(way) : undefined
      const inwards = view === 1 && way === "back"
      const end = goes !== inwards ? Math.PI : 0
      const ms = 160 + (440 * Math.abs(end - p.angle)) / Math.PI
      const leaf = leafRef.current
      if (leaf) {
        leaf.style.transition = `transform ${ms}ms cubic-bezier(0.3, 0.3, 0.3, 1)`
        leaf.style.transform = turned(way, view, end)
      }
      const timer = setTimeout(() => land.current?.(), ms)
      land.current = () => {
        clearTimeout(timer)
        land.current = null
        setOpen((o) => ({ to: goes || !o.from ? o.to : o.from, from: null }))
      }
      if (goes) now.current.turned()
    }
    // letting go of a page is not a click on what is written there
    const onClick = (e: MouseEvent) => {
      if (!pulled) return
      pulled = false
      e.preventDefault()
      e.stopPropagation()
    }
    const keep = (e: Event) => e.preventDefault()
    // a double click still selects a word
    const onSelect = (e: Event) => pull.current && e.preventDefault()
    const { signal, abort } = ((c) => ({ signal: c.signal, abort: () => c.abort() }))(new AbortController())
    el.addEventListener("pointerdown", onDown, { signal })
    el.addEventListener("pointermove", onMove, { signal })
    el.addEventListener("pointerup", onUp, { signal })
    el.addEventListener("pointercancel", onUp, { signal })
    el.addEventListener("click", onClick, { signal, capture: true })
    el.addEventListener("dragstart", keep, { signal })
    el.addEventListener("selectstart", onSelect, { signal })
    return abort
  }, [])
  // the page has only just been lifted
  useLayoutEffect(() => {
    const p = pull.current
    if (open.held && p?.way && leafRef.current) leafRef.current.style.transform = turned(p.way, view, p.angle)
  }, [open, view])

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
        flip(way)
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
        <div ref={leafRef} key={`${from}-${to}`} className="sheet-leaf" data-way={way} data-held={open.held ? "" : undefined} aria-hidden="true" inert>
          {leaf.map(sheet)}
          {view === 1 ? <div className={`sheet ${paper}`} data-side="only" /> : null}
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
