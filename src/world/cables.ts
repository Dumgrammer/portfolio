import { LINKS } from "@/network"
import { css, rgb, type Ctx } from "@/world/pixels"
import { CRATES } from "@/world/ship"

const CABLE = rgb("#2496ed")
const PULSE = rgb("#dcefff")

/**
 * Cables between project containers that share technology. They hang over the
 * whale's side, with light running along them. `tech` picks out one technology.
 */
export function drawCables(ctx: Ctx, x: number, y: number, shown: number, tech: string | null, t: number) {
  LINKS.forEach((link, i) => {
    const lit = !tech || link.tech.includes(tech)
    const [a, b] = [CRATES[link.from], CRATES[link.to]]
    const from = a.x + a.w / 2 - 4 + ((i * 3) % 9)
    const to = b.x + b.w / 2 - 4 + ((i * 5) % 9)
    const top = a.y + a.h - 3
    const sag = 7 + Math.abs(link.to - link.from) * 7
    const length = Math.round((to - from) * 1.15)
    for (let n = 0; n <= length * shown; n++) {
      const s = n / length
      const px = Math.round(x + from + (to - from) * s)
      const py = Math.round(y + top + sag * 4 * s * (1 - s))
      const run = (s * 2.2 - t * 0.35 + i * 0.37) % 1
      const bright = lit && (run + 1) % 1 > 0.88
      ctx.fillStyle = css(bright ? PULSE : CABLE, lit ? (bright ? 0.95 : 0.8) : 0.14)
      ctx.fillRect(px, py, lit && tech ? 2 : 1, lit ? 2 : 1)
    }
    for (const plug of [from, to]) {
      ctx.fillStyle = css(PULSE, lit ? 0.9 * shown : 0.15)
      ctx.fillRect(Math.round(x + plug - 1), Math.round(y + top - 1), 3, 3)
    }
  })
}
