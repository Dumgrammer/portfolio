import { PORTS } from "@/ports"
import { BERTHS, type Pose } from "@/story/course"
import type { Coast, Placed } from "@/world/coast"
import type { Palette } from "@/world/palette"
import {
  clamp,
  css,
  dither,
  fbm,
  hash,
  mix,
  paint,
  ramp,
  smooth,
  wrap,
  type Ctx,
} from "@/world/pixels"
import { buildLandmark, LM_H, LM_W, type LandmarkSprite } from "@/world/profile/landmarks"
import { PropBox } from "@/world/profile/props"
import { WaterView } from "@/world/profile/view"
import { viewAt } from "@/world/turn"

/** How far inland the landmarks stand, and their size there. */
const LANDMARK_SIDE = -760
const LANDMARK_SIZE = (260 - LANDMARK_SIDE) / 260

/** Fields of wave crests: small and dense nearby, wide and sparse far off. */
const WAVES = [
  { size: 460, count: 150, from: 0.62, to: 9, length: 1 },
  { size: 1400, count: 340, from: 0.2, to: 0.85, length: 1.5 },
  { size: 4600, count: 420, from: 0.045, to: 0.32, length: 3.2 },
]

/** Where each port's landmark stands along the route. */
const LANDMARKS = PORTS.map((port, i) => {
  const { from, to } = BERTHS[i]
  // ports seen with the bow ahead have it further up the coast
  if (port.path === "/about") return to + 420
  if (port.path === "/achievements") return to - 120
  return (from + to) / 2 + 30
})

/** What the side-on world needs to know about the frame being drawn. */
export type Frame = {
  t: number
  pose: Pose
  course: number
  /** Where the viewer leans, -0.5..0.5, eased. */
  lean: number
  tip: number
  tall: boolean
  ripples: { x: number; y: number; age: number }[]
  things: Placed[]
}

/**
 * The world seen side-on, as it is while the ship lies in port: a sky with the
 * sun or moon, a horizon with the port's landmark on it, and the coast and the
 * buoys in perspective. Under way the engine draws the same places from above
 * instead, and fades from one to the other while the ship turns.
 */
export class ProfileWorld {
  private w = 0
  private h = 0
  private p!: Palette
  private above!: HTMLCanvasElement
  private aboveCtx!: Ctx
  private sky!: HTMLCanvasElement
  private clouds!: HTMLCanvasElement
  private ridge!: HTMLCanvasElement
  private sea!: HTMLCanvasElement
  private props!: PropBox
  private landmarks = new Map<number, LandmarkSprite>()
  private view = new WaterView()
  /** Where the sun or moon was drawn last, in canvas pixels. */
  orb = { x: 0, y: 0, r: 0 }

  constructor(private coast: Coast) {}

  build(w: number, h: number, p: Palette, tall: boolean) {
    this.w = w
    this.h = h
    this.p = p
    this.above = paint(w, h, () => null)
    this.aboveCtx = this.above.getContext("2d")!
    const skyH = Math.ceil(h * 0.75)
    this.sky = paint(w, skyH, (x, y) => ramp(p.sky, y / skyH, 26, x, y))
    if (p.night) {
      const ctx = this.sky.getContext("2d")!
      for (let i = 0; i < w * 0.7; i++) {
        const y = hash(i, 71) ** 1.5 * skyH * 0.85
        const x = Math.floor(hash(i, 70) * w)
        // fainter behind the text, where a star can read as punctuation
        const strength = tall || x < w * 0.55 ? 0.3 : 1
        ctx.fillStyle = css([214, 224, 240], (0.25 + hash(i, 72) * 0.65) * strength)
        ctx.fillRect(x, Math.floor(y), 1, 1)
      }
    }

    // Tiled horizontally, so noise is blended across the seam.
    const cw = Math.max(512, w)
    const ch = Math.ceil(h * 0.42)
    const cloud = (x: number, y: number) => fbm(x * 0.013, y * 0.055 + 4)
    this.clouds = paint(cw, ch, (x, y) => {
      const s = x / cw
      const n = cloud(x, y) * (1 - s) + cloud(x - cw, y) * s
      const edge = Math.sin((y / ch) * Math.PI)
      const v = (n - 0.53) * 5 * edge + dither(x, y) * 0.55
      if (v < 0.12) return null
      return v > 0.5 ? p.cloud : mix(p.cloud, p.sky[1][1], 0.55)
    })

    const rw = 720
    this.ridge = paint(rw, 40, (x, y) => {
      const a = (x / rw) * Math.PI * 2
      const wave =
        fbm(Math.cos(a) * 3.2 + 9, Math.sin(a) * 3.2 + 9) * 46 +
        fbm(Math.cos(a) * 16 + 30, Math.sin(a) * 16 + 30) * 12 -
        20
      if (40 - y > wave) return null
      return mix(p.sky[3][1], p.far, 0.5 + dither(x, y) * 0.12)
    })

    this.sea = paint(w, h, (x, y) => ramp(p.sea, clamp(y / (h * 0.55)), 18, x, y))
    this.props = new PropBox(p)
    this.landmarks.clear()
  }

  /** Places the view the same way the engine places the ship. */
  aim(f: Frame, x: number, waterline: number) {
    const { turn, rise } = f.pose
    const mixed = (a: number, b: number, t: number) => a + (b - a) * t
    const level = f.tall ? mixed(0.53, 0.28, rise) : 0.5
    const above = f.tall ? 0.1 : 0.2
    const horizon = Math.round(this.h * mixed(level, above, turn) - f.tip * 6)
    this.view.aim(viewAt(turn), turn, x, waterline, horizon)
  }

  /** Everything behind the ship. Returns what lies in front of it. */
  drawBack(ctx: Ctx, f: Frame): Placed[] {
    const { view } = this
    this.drawSky(f)
    this.drawWater(ctx, f)
    this.drawLand(ctx, f.course)
    const things = f.things
      .map((thing) => ({ thing, spot: view.spot(thing.along, thing.side) }))
      .filter(({ spot }) => spot && spot.zoom > 0.07)
      .sort((a, b) => a.spot!.zoom - b.spot!.zoom)
    const beside = things.findIndex(({ spot }) => spot!.zoom > 1)
    const split = beside < 0 ? things.length : beside
    for (const { thing } of things.slice(0, split)) this.drawThing(ctx, f, thing, 1)
    return things.slice(split).map(({ thing }) => thing)
  }

  /** What passes between the ship and the viewer. */
  drawFront(ctx: Ctx, f: Frame, things: Placed[], fade: number) {
    for (const thing of things) this.drawThing(ctx, f, thing, fade)
  }

  private landmark(port: number): LandmarkSprite {
    let sprite = this.landmarks.get(port)
    if (!sprite) {
      sprite = buildLandmark(PORTS[port].landmark, this.p)
      this.landmarks.set(port, sprite)
    }
    return sprite
  }

  private drawSky(f: Frame) {
    const { aboveCtx: ctx, w, p, view } = this
    const { t } = f
    const hz = view.horizon
    const { turn, sailed } = f.pose
    // looking the other way moves the whole sky across
    const pan = turn * w * 0.45
    ctx.fillStyle = css(p.sky[0][1])
    ctx.fillRect(0, 0, w, this.h)
    ctx.drawImage(this.sky, 0, hz - this.sky.height)

    // sun or moon
    const ox = Math.round(w * (f.tall ? 0.8 : 0.9) - f.lean * 4 - pan * 0.6)
    const oy = Math.round(
      hz - this.h * (p.night ? 0.36 : 0.17) * (f.tall && f.pose.rise > 0.5 ? 0.6 : 1) + f.tip * 4,
    )
    const r = p.night ? 9 : 11
    this.orb = { x: ox, y: oy, r }
    for (const [grow, alpha] of [
      [16, 0.07],
      [9, 0.11],
      [4, 0.18],
    ]) {
      ctx.fillStyle = css(p.orb, alpha)
      disc(ctx, ox, oy, r + grow)
    }
    // on phones it hangs behind the heading, so it is kept faint there
    ctx.fillStyle = css(f.tall && p.night ? mix(p.orb, p.sky[1][1], 0.6) : p.orb)
    disc(ctx, ox, oy, r)
    if (p.night) {
      ctx.fillStyle = css(mix(p.orb, p.sky[1][1], 0.3))
      disc(ctx, ox - 3, oy - 2, 2)
      disc(ctx, ox + 3, oy + 3, 1)
      disc(ctx, ox + 2, oy - 5, 1)
    }

    this.tile(ctx, this.clouds, sailed * 0.03 + pan + t * 1.6 + f.lean * 7, hz - this.clouds.height - 14)
    this.tile(ctx, this.ridge, sailed * 0.05 + pan + f.lean * 9, hz - 40)

    LANDMARKS.map((at, port) => ({ port, spot: view.spot(at - sailed, LANDMARK_SIDE) }))
      .filter(({ spot }) => spot && spot.zoom > 0.045)
      .sort((a, b) => a.spot!.zoom - b.spot!.zoom)
      .forEach(({ port, spot }) => {
        const size = spot!.zoom * LANDMARK_SIZE
        const zoom = Math.abs(size - 1) < 0.02 ? 1 : size
        const x = Math.round(spot!.x - (LM_W / 2) * zoom)
        if (x > w || x + LM_W * zoom < 0) return
        const top = hz - LM_H * zoom + 1
        const { image, beacons } = this.landmark(port)
        ctx.globalAlpha = clamp((spot!.zoom - 0.045) * 30)
        ctx.drawImage(image, x, Math.round(top), Math.round(LM_W * zoom), Math.ceil(LM_H * zoom))
        if (zoom > 0.4) {
          for (const b of beacons) this.drawBeacon(ctx, b, x, top, t, zoom)
        }
        ctx.globalAlpha = 1
      })
    this.drawMist(ctx, hz)
    this.drawGulls(ctx, f, hz)
  }

  private drawBeacon(
    ctx: Ctx,
    b: { x: number; y: number; kind: string; size?: number },
    ox: number,
    oy: number,
    t: number,
    zoom: number,
  ) {
    const { p } = this
    const x = Math.round(ox + b.x * zoom)
    const y = Math.round(oy + b.y * zoom)
    if (b.kind === "rotor") {
      const full = b.size ?? 20
      const size = full * zoom
      ctx.fillStyle = css(full > 35 ? p.near : full > 25 ? p.mid : p.far)
      for (let blade = 0; blade < 3; blade++) {
        const a = t * (1.5 - full * 0.018) + b.x + (blade * Math.PI * 2) / 3
        for (let d = 0; d < size; d++) {
          const wide = d > 2 && d < size * 0.45 ? 2 : 1
          ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), wide, 1)
        }
      }
      return
    }
    if (!p.night) return
    if (b.kind === "blink") {
      if (Math.sin(t * 2.2 + b.x) > 0) {
        ctx.fillStyle = "rgba(226,84,66,0.25)"
        disc(ctx, x, y, 3)
        ctx.fillStyle = "#e25442"
        ctx.fillRect(x, y, 1, 1)
      }
      return
    }
    // lighthouse beam sweeping towards and away from the viewer
    const sweep = Math.cos(t * 0.7)
    const reach = sweep * 230
    const dir = Math.sign(sweep) || 1
    for (let d = 5; d < Math.abs(reach); d++) {
      const spread = 1 + d * 0.085
      ctx.fillStyle = css(p.window, 0.24 * (1 - d / 235))
      ctx.fillRect(x + d * dir, Math.round(y - spread / 2), 1, Math.ceil(spread))
    }
    ctx.fillStyle = css(p.window, 0.25)
    disc(ctx, x, y, 7)
  }

  /** Haze lying on the horizon, which sets the coast back behind the ship. */
  private drawMist(ctx: Ctx, hz: number) {
    const haze = this.p.sky[3][1]
    for (let d = 0; d < 22; d++) {
      ctx.fillStyle = css(haze, 0.5 * (1 - d / 22) ** 1.6)
      ctx.fillRect(0, hz - 1 - d, this.w, 1)
    }
  }

  private drawGulls(ctx: Ctx, f: Frame, hz: number) {
    if (this.p.night) return
    const { t } = f
    ctx.fillStyle = css(this.p.near)
    for (let i = 0; i < 6; i++) {
      const range = this.w + 60
      const x = wrap(hash(i, 80) * range + t * (5 + hash(i, 81) * 5) - f.course * 0.12, range) - 30
      const y = hz - 14 - hash(i, 82) * this.h * 0.13 + Math.sin(t * 0.6 + i) * 4
      const up = Math.sin(t * 7 + i * 2) > 0 && Math.sin(t * 0.8 + i) > -0.2
      const X = Math.round(x)
      const Y = Math.round(y)
      ctx.fillRect(X, Y, 1, 1)
      ctx.fillRect(X - 2, Y - (up ? 1 : 0), 2, 1)
      ctx.fillRect(X + 1, Y - (up ? 1 : 0), 2, 1)
      ctx.fillRect(X - 3, Y - (up ? 2 : -1), 1, 1)
      ctx.fillRect(X + 3, Y - (up ? 2 : -1), 1, 1)
    }
  }

  private drawWater(ctx: Ctx, f: Frame) {
    const { w, h, p, view } = this
    const { t } = f
    const hz = view.horizon
    ctx.drawImage(this.above, 0, 0)
    ctx.drawImage(this.sea, 0, hz)

    // mirrored sky and coast, broken up more the closer it gets
    for (let d = 0; d < Math.min(hz - 1, h - hz); d++) {
      const alpha = 0.55 - d * 0.0042
      if (alpha <= 0.03) break
      const shift = Math.sin(d * 0.55 + t * 1.7) * (0.6 + d * 0.035) + Math.sin(d * 0.21 - t) * d * 0.02
      ctx.globalAlpha = alpha
      // stretched past both edges so the ripple never exposes a gap
      ctx.drawImage(this.above, 0, hz - 1 - d, w, 1, Math.round(shift) - 14, hz + d, w + 28, 1)
    }
    ctx.globalAlpha = 1

    // wave crests: short strokes that lie on the water and are sailed past
    const orb = w * (f.tall ? 0.8 : 0.9) - f.pose.turn * w * 0.27
    WAVES.forEach(({ size, count, from, to, length }, field) => {
      const middle = view.ahead(size * 0.36)
      for (let i = 0; i < count; i++) {
        const seed = hash(i, field + 200)
        const along = middle.along + wrap(hash(i, field + 210) * size - f.course - middle.along, size) - size / 2
        const side = middle.side + wrap(hash(i, field + 220) * size - middle.side, size) - size / 2
        const spot = view.spot(along, side)
        if (!spot || spot.zoom < from || spot.zoom > to || spot.y > h) continue
        const pulse = Math.sin(t * (0.8 + seed) + seed * 40)
        if (pulse < -0.35) continue
        const near = clamp(spot.zoom)
        const long = Math.max(1, (3 + seed * 9) * spot.zoom * length)
        const toOrb = Math.max(0, 1 - Math.abs(spot.x - orb) / (16 + near * 60))
        ctx.fillStyle =
          seed > 0.72
            ? css(p.sea[2][1], 0.16 + near * 0.3)
            : css(p.glint, 0.07 + near * 0.12 + toOrb * 0.5)
        ctx.fillRect(Math.round(spot.x - long / 2), Math.round(spot.y), Math.ceil(long), spot.zoom > 1.6 ? 2 : 1)
      }
    })

    for (const r of f.ripples) {
      const size = 2 + r.age * 26
      ctx.fillStyle = css(p.foam, 0.65 * (1 - r.age / 1.6))
      ring(ctx, r.x, r.y, size, size * 0.3)
      if (r.age > 0.25) ring(ctx, r.x, r.y, size * 0.55, size * 0.17)
    }
  }

  /** Fills in the land, row by row from the horizon down. */
  private drawLand(ctx: Ctx, course: number) {
    const { view, p, w, h } = this
    const haze = p.sky[2][1]
    const ground = [p.light, mix(p.mid, p.near, 0.35), mix(p.mid, p.near, 0.75)]
    const step = 3
    for (let y = view.horizon + 1; y < h; y++) {
      const { zoom, at } = view.under(y)
      if (zoom < 0.06) continue
      const near = at(0)
      const far = at(w)
      // rows with nothing but water, as most of the lower ones are
      if (Math.min(near.side, far.side) > -200) continue
      const faint = clamp(0.62 - zoom * 0.95)
      const tones = ground.map((c) => css(mix(c, haze, faint)))
      const [da, ds] = [(far.along - near.along) / w, (far.side - near.side) / w]
      let run = 0
      let tone = -1
      for (let x = 0; x <= w; x += step) {
        const along = near.along + da * x
        const inland = -(near.side + ds * x) - this.coast.edgeAt(along)
        const next =
          x >= w || inland < 0
            ? -1
            : inland < 9
              ? 0
              : hash(Math.floor((along + course) / 34), Math.floor(inland / 26)) > 0.5
                ? 1
                : 2
        if (next === tone) continue
        if (tone >= 0) {
          ctx.fillStyle = tones[tone]
          ctx.fillRect(run, y, x - run, 1)
        }
        run = x
        tone = next
      }
      if (tone >= 0) {
        ctx.fillStyle = tones[tone]
        ctx.fillRect(run, y, w - run, 1)
      }
    }
  }

  /** Anything with a place on the shore or the water, except the ship. */
  private drawThing(ctx: Ctx, f: Frame, thing: Placed, fade: number) {
    const { p, view, w, h } = this
    const { t } = f
    const floats = thing.side > -300 && thing.kind !== "islet"
    const spot = view.spot(thing.along, thing.side)
    if (!spot) return
    const zoom = spot.zoom * thing.size
    const prop = this.props.get(thing.kind, thing.seed)
    const width = Math.max(1, Math.round(prop.w * zoom))
    const height = Math.max(1, Math.round(prop.h * zoom))
    const left = Math.round(spot.x - width / 2)
    const bob = floats ? Math.sin(t * 1.4 + thing.seed) * 1.2 * spot.zoom : 0
    const base = Math.round(spot.y + bob)
    if (left > w || left + width < 0 || base - height > h) return
    // side-on, the near row of markers would pass right in front of the whale
    const clear = thing.kind === "buoyGreen" ? smooth(0.2, 0.7, f.pose.turn) : 1
    if (!clear) return
    ctx.globalAlpha = view.nearness(spot.zoom) * clamp((spot.zoom - 0.07) * 14) * clear * fade
    const tone = spot.zoom < 0.3 ? 2 : spot.zoom < 0.52 ? 1 : 0
    ctx.drawImage(prop.tones[tone], left, base - height + (floats ? Math.round(2 * zoom) : 0), width, height)
    if (floats) {
      ctx.fillStyle = css(p.foam, 0.45)
      ctx.fillRect(left - 1, base, width + 2, Math.max(1, Math.round(spot.zoom)))
      // broken reflection
      ctx.fillStyle = css(p.sea[2][1], 0.35)
      for (let d = 2; d < height * 0.5; d += 2) {
        const sway = Math.sin(d * 0.8 + t * 2.2) * (0.5 + d * 0.05)
        ctx.fillRect(Math.round(left + width * 0.15 + sway), base + d, Math.ceil(width * 0.7 * (1 - d / height)), 1)
      }
    }
    if (p.night && prop.lamp) {
      const lit = 0.65 + 0.35 * Math.sin(t * 1.1 + thing.seed * 2)
      const x = Math.round(left + prop.lamp.x * zoom)
      const y = Math.round(base - height + prop.lamp.y * zoom)
      const size = Math.max(1, Math.round(zoom * 2))
      ctx.fillStyle = css(p.window, 0.13 * lit)
      disc(ctx, x, y, Math.round(2 + zoom * 4))
      ctx.fillStyle = css(p.window, 0.9 * lit)
      ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size)
      if (floats) {
        for (let d = 2; d < 20 * zoom; d += 2) {
          ctx.fillStyle = css(p.window, 0.28 * lit * (1 - d / (20 * zoom)))
          const wave = Math.sin(d * 0.8 + t * 2.5) * (0.5 + d * 0.06)
          ctx.fillRect(Math.round(x + wave - size / 2), base + 1 + d, size + 1, 1)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  private tile(ctx: Ctx, image: HTMLCanvasElement, offset: number, y: number) {
    let x = -Math.round(wrap(offset, image.width))
    for (; x < this.w; x += image.width) ctx.drawImage(image, x, Math.round(y))
  }
}

function disc(ctx: Ctx, cx: number, cy: number, r: number) {
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y + r * 0.6))
    ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1)
  }
}

function ring(ctx: Ctx, cx: number, cy: number, rx: number, ry: number) {
  const steps = Math.ceil(rx * 4)
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1)
  }
}
