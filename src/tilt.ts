import { prefersReducedMotion } from "@/motion"

/** Anything with this class leans towards the pointer; see index.css. */
const TILT = ".px-tilt"

/**
 * Tells the card under the pointer where the pointer is, from -1 to 1 each way.
 * Returns a function that stops it.
 */
export function followPointer(): () => void {
  if (prefersReducedMotion()) return () => {}
  let card: HTMLElement | null = null

  const settle = () => {
    card?.style.removeProperty("--hx")
    card?.style.removeProperty("--hy")
    card = null
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    const over = (e.target as Element).closest?.<HTMLElement>(TILT) ?? null
    if (over !== card) settle()
    if (!over) return
    card = over
    const box = over.getBoundingClientRect()
    const at = (v: number, from: number, size: number) =>
      Math.max(-1, Math.min(1, ((v - from) / size) * 2 - 1)).toFixed(2)
    over.style.setProperty("--hx", at(e.clientX, box.left, box.width))
    over.style.setProperty("--hy", at(e.clientY, box.top, box.height))
  }
  window.addEventListener("pointermove", onMove)
  document.addEventListener("pointerleave", settle)
  return () => {
    settle()
    window.removeEventListener("pointermove", onMove)
    document.removeEventListener("pointerleave", settle)
  }
}
