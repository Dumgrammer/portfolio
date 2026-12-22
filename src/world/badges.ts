import { CERTS } from "@/data"
import { ACCENT_PAINT } from "@/world/cargo"
import { textWidth, write } from "@/world/glyphs"
import type { Palette } from "@/world/palette"
import { css, makeCanvas, mix, rgb, smooth, type Ctx, type RGB } from "@/world/pixels"

const SIZE = 21
const HEIGHT = 28
const COLUMNS = 5

/** Sealed certifications that rise out of the cargo and hang over the ship. */
export class Badges {
  private sprites: HTMLCanvasElement[]
  private spots: { x: number; y: number }[] = []

  constructor(private palette: Palette) {
    const { shipLight, night } = palette
    // a little brighter than the ship, since they are what to look at
    const lift = night ? 1.35 : 1
    const lit = (c: RGB): RGB => [
      Math.min(255, c[0] * shipLight[0] * lift),
      Math.min(255, c[1] * shipLight[1] * lift),
      Math.min(255, c[2] * shipLight[2] * lift),
    ]
    this.sprites = CERTS.map(({ badge, accent }) => {
      const paint = ACCENT_PAINT[accent]
      const gold = rgb("#d9a549")
      const ink: RGB = [8, 18, 30]
      const [canvas, ctx] = makeCanvas(SIZE, HEIGHT)
      const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
        ctx.fillStyle = css(lit(c))
        ctx.fillRect(x, y, w, h)
      }
      for (const [x, c] of [[4, paint], [13, mix(paint, ink, 0.25)]] as [number, RGB][]) {
        rect(x, 17, 4, 11, c)
        ctx.clearRect(x + 1, 27, 2, 1)
      }
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const cx = Math.abs(x - 10)
          const cy = Math.abs(y - 10)
          const r = Math.max(cx, cy, Math.ceil((cx + cy) * 0.7))
          if (r > 10) continue
          const c =
            r === 10
              ? (x + y) % 2 ? gold : mix(gold, ink, 0.3)
              : r === 9
                ? mix(gold, [255, 244, 214], y < 9 ? 0.4 : 0)
                : r === 8
                  ? mix(paint, ink, 0.45)
                  : mix(paint, ink, y > 12 ? 0.16 : 0)
          rect(x, y, 1, 1, c)
        }
      }
      ctx.fillStyle = css(lit([250, 246, 232]))
      write(ctx, textWidth(badge) <= 15 ? badge : badge.slice(0, 4), 10.5, 8)
      return canvas
    })
  }

  /**
   * `shown` runs from 0 to 1 while they rise one by one from `deck` to the sky
   * between `top` and the ship.
   */
  draw(ctx: Ctx, shown: number, x: number, deck: number, top: number, gap: number, t: number, hovered: number) {
    this.spots = []
    CERTS.forEach((_, i) => {
      const own = smooth(0, 1, (shown * 1.9 - i * 0.1) / 0.9)
      if (own <= 0.01) return
      const column = i % COLUMNS
      const row = Math.floor(i / COLUMNS)
      const restX = x + (column - 2) * gap + (row ? 6 : -6)
      const restY = top + row * (HEIGHT + 4) + Math.abs(column - 2) * 2
      const px = x + (restX - x) * own
      const py = deck + (restY - deck) * own + Math.sin(t * 1.2 + i * 1.3) * 1.4 * own
      // turns on its axis on the way up, drawn as a change of width
      const face = Math.cos((1 - own) * 9)
      const lifted = i === hovered ? 1.25 : 1
      const wide = Math.max(1, Math.round(SIZE * Math.abs(face) * lifted * (0.4 + 0.6 * own)))
      const high = Math.round(HEIGHT * lifted * (0.4 + 0.6 * own))
      if (this.palette.night || i === hovered) {
        ctx.fillStyle = css(this.palette.window, i === hovered ? 0.2 : 0.06 * own)
        for (const r of [13, 17]) {
          ctx.fillRect(Math.round(px - r), Math.round(py - r * 0.6), r * 2, Math.round(r * 1.2))
          ctx.fillRect(Math.round(px - r * 0.6), Math.round(py - r), Math.round(r * 1.2), r * 2)
        }
      }
      ctx.drawImage(this.sprites[i], Math.round(px - wide / 2), Math.round(py - high * 0.38), wide, high)
      if (own > 0.9) this.spots[i] = { x: px, y: py }
    })
  }

  hit(x: number, y: number): number {
    return this.spots.findIndex(
      (spot) => spot && Math.abs(x - spot.x) < 12 && y > spot.y - 12 && y < spot.y + 18,
    )
  }

  spot = (index: number) => this.spots[index]
}
