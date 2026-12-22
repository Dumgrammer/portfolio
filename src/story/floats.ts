import type { Moment } from "@/story/journey"
import { FADE, liftedAt } from "@/story/route"
import { clamp, smooth } from "@/world/pixels"
import type { Box } from "@/world/engine"

/**
 * Moves page content with the scene. A `data-show` element drifts the way the
 * world does: in from the right and out to the left while the ship lies
 * side-on, and down from the horizon and past the viewer while it sails ahead.
 */

type Float = { el: HTMLElement; from: number; to: number; pace: number; off: boolean }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function setOff(el: HTMLElement, off: boolean) {
  // stays focusable while hidden, so tabbing can bring it into view
  el.toggleAttribute("data-off", off)
}

export class Floats {
  private floats: Float[]
  private posters: HTMLElement[]
  private strip: HTMLElement | null

  constructor(root: HTMLElement) {
    this.floats = [...root.querySelectorAll<HTMLElement>("[data-show]")].map((el) => {
      const [from, to] = el.dataset.show!.split(",").map(Number)
      return { el, from, to, pace: Number(el.dataset.pace ?? 1), off: false }
    })
    this.posters = [...root.querySelectorAll<HTMLElement>("[data-poster]")]
    this.strip = root.querySelector("[data-strip]")
  }

  place({ at, pose, content }: Moment, still: boolean, crateBox: (index: number) => Box) {
    const [vw, vh] = [window.innerWidth / 100, window.innerHeight / 100]
    const a = pose.turn
    for (const float of this.floats) {
      const { el, from, to, pace } = float
      const coming = clamp((at - from) / FADE)
      const going = clamp((at - to) / FADE)
      const shown = smooth(0, 1, coming) * (1 - smooth(0, 1, going)) * content
      const off = shown < 0.004
      if (off && float.off) continue
      float.off = off
      el.style.opacity = shown.toFixed(3)
      setOff(el, shown < 0.5)
      if (still || off) continue
      const i = (1 - coming) ** 2
      const o = going ** 2
      const x = vw * pace * ((1 - a) * (46 * i - 52 * o) + a * (15 * i - 12 * o))
      const y = vh * (a * pace * (-19 * i + 44 * o) + (1 - content) * 3)
      const scale = 1 + a * (-0.6 * i + 0.4 * o)
      el.style.transform =
        Math.abs(x) + Math.abs(y) < 0.1 && scale === 1
          ? ""
          : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`
    }
    this.placePosters(at, content, still, crateBox)
    this.placeStrip(at)
  }

  /** A poster starts as the container on the ship and grows as it comes over. */
  private placePosters(at: number, content: number, still: boolean, crateBox: (index: number) => Box) {
    const { project, out } = liftedAt(at, content)
    this.posters.forEach((el, i) => {
      const seen = i === project && out > 0.01
      if (!seen) {
        if (el.style.opacity !== "0") el.style.opacity = "0"
        setOff(el, true)
        return
      }
      el.style.opacity = "1"
      setOff(el, out < 0.6)
      if (still || out === 1) {
        el.style.transform = ""
        el.style.setProperty("--face", "0")
        return
      }
      const crate = crateBox(i)
      const rest = el.parentElement!.getBoundingClientRect()
      const lift = Math.sin(out * Math.PI) * window.innerHeight * 0.07
      const x = lerp(crate.x, rest.x, out) - rest.x
      const y = lerp(crate.y, rest.y, out) - rest.y - lift
      const [w, h] = [lerp(crate.w, rest.width, out), lerp(crate.h, rest.height, out)]
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${w / rest.width}, ${h / rest.height})`
      el.style.setProperty("--face", (1 - smooth(0.35, 0.85, out)).toFixed(3))
    })
  }

  /** The line of photos is towed past: one screenful per stop. */
  private placeStrip(at: number) {
    const { strip } = this
    if (!strip) return
    const [first, last] = strip.dataset.strip!.split(",").map(Number)
    const each = (last - first) / 2
    const pulled = clamp((at - first) / each, -0.6, 2.6)
    // lingers at each stop
    const near = Math.round(pulled)
    const rest = near + Math.sign(pulled - near) * smooth(0.12, 0.5, Math.abs(pulled - near)) * 0.5
    const gap = parseFloat(getComputedStyle(strip).columnGap) || 0
    strip.style.transform = `translate3d(${-rest * (strip.clientWidth + gap)}px, 0, 0)`
  }
}
