import { STACK } from "@/data"
import { LAYER } from "@/story/route"
import { ACCENT_PAINT } from "@/world/cargo"
import { textWidth, write } from "@/world/glyphs"
import type { Palette } from "@/world/palette"
import { clamp, css, makeCanvas, mix, rgb, smooth, type Ctx, type RGB } from "@/world/pixels"

/** Short marks stencilled on the crates. */
const MARKS: Record<string, string> = {
  TypeScript: "TS", JavaScript: "JS", "Node.js": "ND", Python: "PY", PHP: "PHP", SQL: "SQL",
  React: "RE", "Next.js": "NX", Angular: "NG", HTML: "HT", CSS: "CSS", Tailwind: "TW",
  "Express.js": "EX", "REST APIs": "API", JWT: "JWT", Auth: "AU", PostgreSQL: "PG", MongoDB: "MG",
  AWS: "AWS", Docker: "DK", "GitHub Actions": "GH", Jenkins: "JK", Nginx: "NGX", CloudFormation: "CF",
  Jest: "JST", Unit: "UN", Integration: "IN", "API Testing": "API", E2E: "E2E", Regression: "RG",
  S3: "S3", Lambda: "LM", DynamoDB: "DB", SQS: "SQS", EventBridge: "EB", EC2: "EC2", IAM: "IAM",
  CloudWatch: "CW",
  "Material UI": "MUI", NestJS: "NST", Redis: "RDS", Turborepo: "TRB", Vitest: "VT", Playwright: "PW", "WCAG 2.2": "WC", "Claude Code": "AI", Cognito: "COG",
}

/** Every tool on the pier, in the order of the stack. */
export const TOOLS = STACK.flatMap((group, layer) =>
  group.items.map((name, slot) => ({ name, group: group.group, layer, slot })),
)

type Box = { x: number; y: number; w: number; h: number }

/**
 * The pier in front of the ship, where a gantry crane sets down the tech stack:
 * one pallet per layer. Drawn flat, close to the viewer.
 */
export class Yard {
  private crate = 13
  private middle = 0
  private pier = 0
  private beam = 0
  private left = 0
  private right = 0
  private sprites: HTMLCanvasElement[] = []
  /** Where each crate was last drawn. */
  private boxes: (Box | null)[] = []

  constructor(private palette: Palette) {}

  layOut(w: number, h: number, tall: boolean) {
    this.crate = w < 400 ? 11 : 13
    const half = (this.pitch * STACK.length) / 2
    this.middle = tall ? w / 2 : Math.min(w * 0.73, w - half - 6)
    this.pier = Math.round(h * (tall ? 0.52 : 0.875))
    this.beam = Math.round(h * (tall ? 0.13 : 0.16))
    this.left = this.middle - half - 12
    this.right = this.middle + half + (tall ? 3 : 8)
    this.sprites = TOOLS.map(({ name, layer }) =>
      this.stencil(MARKS[name] ?? name.slice(0, 2).toUpperCase(), ACCENT_PAINT[STACK[layer].accent]),
    )
  }

  private get pitch() {
    return this.crate * 2 + (this.crate > 12 ? 7 : 5)
  }

  private lit = (c: RGB): RGB => {
    const [r, g, b] = this.palette.shipLight
    return [c[0] * r, c[1] * g, c[2] * b]
  }

  private stencil(mark: string, paint: RGB): HTMLCanvasElement {
    const n = this.crate
    const [canvas, ctx] = makeCanvas(n, n)
    const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
      ctx.fillStyle = css(this.lit(c))
      ctx.fillRect(x, y, w, h)
    }
    const ink: RGB = [8, 18, 30]
    rect(0, 0, n, n, mix(paint, ink, 0.62))
    rect(1, 1, n - 2, n - 2, paint)
    rect(1, 1, n - 2, 1, mix(paint, [255, 246, 226], 0.45))
    rect(1, n - 2, n - 2, 1, mix(paint, ink, 0.35))
    const fits = textWidth(mark) <= n - 2 ? mark : mark.slice(0, 2)
    ctx.fillStyle = css(this.lit([246, 243, 230]))
    write(ctx, fits, n / 2, Math.floor((n - 5) / 2))
    return canvas
  }

  /** How many layers have been set down at a position along the route. */
  static landed(at: number) {
    return Math.floor(clamp((at - LAYER.start) / LAYER.each - 0.62 + 1, 0, STACK.length))
  }

  /** `shift` slides the whole yard sideways as the ship pulls in and leaves. */
  draw(ctx: Ctx, at: number, shift: number, hovered: number) {
    const { palette: p, pier, beam, crate } = this
    const ox = Math.round(shift)
    const rect = (x: number, y: number, w: number, h: number, c: RGB) => {
      ctx.fillStyle = css(c)
      ctx.fillRect(Math.round(x) + ox, Math.round(y), Math.round(w), Math.round(h))
    }
    const steel = mix(p.near, this.lit(rgb("#c4923f")), 0.42)
    const bright = mix(steel, p.light, 0.45)
    const { left, right } = this

    // portal frame: legs either side of the pallets, and the beam over them
    for (const x of [left, right]) {
      rect(x, beam, 5, pier - beam, steel)
      rect(x + 4, beam, 1, pier - beam, bright)
      for (let y = beam + 14; y < pier - 6; y += 12) rect(x, y, 5, 2, mix(steel, p.near, 0.6))
    }
    rect(left - 8, beam - 8, right - left + 21, 8, steel)
    rect(left - 8, beam - 8, right - left + 21, 1, bright)
    for (let x = left - 4; x < right + 8; x += 8) {
      rect(x, beam - 6, 4, 4, mix(steel, p.near, 0.7))
    }

    // pier: planks on piles
    const wood = this.lit(rgb("#8a6a4a"))
    rect(left - 14, pier, right - left + 34, 5, wood)
    rect(left - 14, pier, right - left + 34, 1, mix(wood, p.light, 0.5))
    for (let x = left - 14; x < right + 20; x += 9) rect(x, pier + 1, 1, 4, mix(wood, p.near, 0.6))
    for (let x = left - 8; x < right + 14; x += 26) rect(x, pier + 5, 5, 16, mix(wood, p.near, 0.6))
    if (p.night) {
      for (const x of [left + 2, right + 2]) {
        ctx.fillStyle = css(p.window, 0.16)
        ctx.fillRect(x - 5 + ox, beam - 17, 11, 11)
        rect(x - 1, beam - 13, 3, 4, p.window)
      }
    }

    const step = clamp((at - LAYER.start) / LAYER.each, 0, STACK.length - 0.001)
    const now = Math.floor(step)
    const part = at < LAYER.start ? 0 : step - now
    const column = (i: number) => this.middle + (i - (STACK.length - 1) / 2) * this.pitch
    const tallness = (i: number) => Math.ceil(STACK[i].items.length / 2) * crate + 4
    const lowered = smooth(0.34, 0.68, part)
    const top = beam + 14

    this.boxes = []
    STACK.forEach((group, i) => {
      // the next pallet is brought in from the shore end of the beam
      const carried = i === now ? smooth(0, 0.32, part) : 1
      const x = i > now ? right + 60 : right + 60 + (column(i) - right - 60) * carried
      const rest = pier - tallness(i)
      const y = i < now ? rest : top + (rest - top) * lowered
      const seen = i < now || (i === now && at > LAYER.start)
      if (seen) {
        rect(x - crate, y + tallness(i) - 3, crate * 2 + 1, 2, mix(wood, p.near, 0.2))
        rect(x - crate, y + tallness(i) - 1, 3, 1, wood)
        rect(x + crate - 2, y + tallness(i) - 1, 3, 1, wood)
      }
      group.items.forEach((_, slot) => {
        const rows = Math.ceil(group.items.length / 2)
        const box = {
          x: Math.round(x - crate + (slot % 2) * (crate + 1)) + ox,
          y: Math.round(y + (rows - 1 - Math.floor(slot / 2)) * crate),
          w: crate,
          h: crate,
        }
        const tool = this.boxes.length
        this.boxes.push(seen ? box : null)
        if (!seen) return
        ctx.drawImage(this.sprites[tool], box.x, box.y)
        if (tool === hovered) {
          ctx.fillStyle = "rgba(255,240,210,0.32)"
          ctx.fillRect(box.x, box.y, box.w, box.h)
        }
      })
    })

    // name of the layer that was set down last
    const landed = Yard.landed(at) - 1
    if (landed >= 0) {
      const name = STACK[landed].group.toUpperCase()
      const half = textWidth(name) / 2 + 4
      const middle = clamp(column(landed), left + half, right - half + 5)
      const y = pier - tallness(landed) - 14
      rect(middle - half, y, half * 2, 11, mix(p.near, [8, 14, 26], 0.5))
      rect(middle - half, y + 10, half * 2, 1, bright)
      ctx.fillStyle = css(p.night ? p.foam : p.light)
      write(ctx, name, middle + ox, y + 3)
    }

    // trolley, cables, and spreader
    const back = smooth(0.74, 1, part)
    const cab =
      at < LAYER.start
        ? right - 6
        : right + 60 + (column(now) - right - 60) * smooth(0, 0.32, part) * (1 - back)
    const hook =
      top + (pier - tallness(now) - top) * lowered * (1 - smooth(0.7, 0.84, part)) - 3
    if (cab < right + 30) {
      rect(cab - 9, beam - 3, 18, 7, mix(steel, p.near, 0.3))
      rect(cab - 9, beam - 3, 18, 1, bright)
      rect(cab + 2, beam - 1, 5, 3, p.window)
      rect(cab - 7, beam + 4, 1, hook - beam - 4, p.light)
      rect(cab + 6, beam + 4, 1, hook - beam - 4, p.light)
      rect(cab - crate + 1, hook, crate * 2 - 1, 3, bright)
    }
  }

  /** Tool under a pixel, or -1. */
  hit(x: number, y: number): number {
    return this.boxes.findIndex(
      (box) => box && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h,
    )
  }

  box = (tool: number) => this.boxes[tool]
}
