import { PORTS } from "@/ports"
import { BERTHS, poseAt, type Pose } from "@/story/course"
import type { Moment } from "@/story/journey"
import { beat, LENGTH, liftedAt } from "@/story/route"
import { Badges } from "@/world/badges"
import { drawCables } from "@/world/cables"
import { CARGO } from "@/world/cargo"
import { Coast, type Placed } from "@/world/coast"
import {
  buildLandmark,
  LM_H,
  LM_W,
  type LandmarkSprite,
} from "@/world/landmarks"
import { DAY, NIGHT, type Palette } from "@/world/palette"
import {
  clamp,
  css,
  dither,
  fbm,
  hash,
  makeCanvas,
  mix,
  paint,
  ramp,
  smooth,
  wrap,
  type Ctx,
} from "@/world/pixels"
import { PropBox } from "@/world/props"
import {
  BLOWHOLE,
  buildShip,
  CRATES,
  DECK,
  SHIP_H,
  SHIP_W,
  SHIP_WATERLINE,
  TAIL_END,
} from "@/world/ship"
import { onWater, ShipTurn, viewAt, waterBeam } from "@/world/turn"
import { WaterView } from "@/world/view"
import { Yard } from "@/world/yard"

const DRAW_MS = 1000 / 30

/** How far inland the landmarks stand, and their size there. */
const LANDMARK_SIDE = -760
const LANDMARK_SIZE = (260 - LANDMARK_SIDE) / 260

/** Fields of wave crests: small and dense nearby, wide and sparse far off. */
const WAVES = [
  { size: 460, count: 150, from: 0.62, to: 9, length: 1 },
  { size: 1400, count: 340, from: 0.2, to: 0.85, length: 1.5 },
  { size: 4600, count: 420, from: 0.045, to: 0.32, length: 3.2 },
]

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  gravity: number
}
type Ripple = { x: number; y: number; age: number }

/** What the pointer is over; coordinates are CSS pixels. */
export type Hit =
  | { kind: "crate" | "tool" | "badge"; index: number; x: number; y: number }
  | { kind: "whale" }
  | { kind: "water" }

export type Box = { x: number; y: number; w: number; h: number }

const BADGES = beat("badges")
const BUILD = beat("build")
const NETWORKS = beat("networks")
/** Position along the route of the pier, and of the last anchorage. */
const PIER = poseAt(BUILD.at).sailed
const ANCHORAGE = poseAt(LENGTH).sailed

/** Drums floating beside the ship where the voyage ends. */
const DRUMS: Placed[] = [
  [-88, 74, 0],
  [-52, 92, 1],
  [70, 82, 2],
].map(([along, side, seed]) => ({ kind: "barrel", along, side, seed, size: 0.75 }))

/** Where each port's landmark stands along the route. */
const LANDMARKS = PORTS.map((port, i) => {
  const { from, to } = BERTHS[i]
  // ports seen with the bow ahead have it further up the coast
  if (port.path === "/about") return to + 420
  if (port.path === "/achievements") return to - 120
  return (from + to) / 2 + 30
})

/**
 * Draws the ocean behind the site at low resolution and scales it up.
 *
 * The ship is always in the same spot, and the world moves past it. Everything
 * on the water and the shore has a position there, and `WaterView` says where it
 * appears, so all of it moves together as the ship sails and as it turns: side-on
 * in port, bow ahead and seen from above on the way.
 *
 * Everything is flat pixels.
 */
export class OceanEngine {
  private ctx: Ctx
  private above!: HTMLCanvasElement
  private aboveCtx!: Ctx
  private w = 0
  private h = 0
  private scale = 3
  private palette: Palette = DAY
  private sky!: HTMLCanvasElement
  private clouds!: HTMLCanvasElement
  private ridge!: HTMLCanvasElement
  private sea!: HTMLCanvasElement
  /** The ship side-on; by the container that is missing, -1 for none. */
  private ships = new Map<number, HTMLCanvasElement>()
  private turning!: ShipTurn
  private puff!: HTMLCanvasElement
  private landmarks = new Map<number, LandmarkSprite>()
  private props!: PropBox
  private yard!: Yard
  private badges!: Badges
  private coast = new Coast()
  private view = new WaterView()

  private moment: Moment
  private pose: Pose
  /** Distance the ship keeps sailing while nobody scrolls. */
  private drift = 0
  /** Distance sailed through the water. */
  private course = 0
  /** How fast, where 1 is full speed ahead. */
  private speed = 0
  private idle = 0

  private raf = 0
  private last = 0
  private drawn = 0
  private pointer = { x: 0, y: 0 }
  /** Where the viewer stands, eased: -0.5..0.5 across, and up and down. */
  private lean = 0
  private tip = 0
  private particles: Particle[] = []
  private ripples: Ripple[] = []
  private hovered = { crate: -1, tool: -1, badge: -1 }
  private tech: string | null = null

  constructor(
    private canvas: HTMLCanvasElement,
    night: boolean,
    private still: boolean,
    /** Says what to show, once per frame. */
    private helm: (now: number, dt: number) => Moment,
    /** Runs after every frame, to move what is attached to the scene. */
    private onFrame: (moment: Moment) => void,
  ) {
    this.ctx = canvas.getContext("2d")!
    this.palette = night ? NIGHT : DAY
    this.moment = helm(0, 0)
    this.pose = this.moment.pose
    this.resize()
  }

  start() {
    if (this.still) return this.refresh()
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop)
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.step(now, dt)
      // the scene is drawn at half the pace of the page
      if (now - this.drawn > DRAW_MS - 3) {
        this.drawn = now
        this.draw(now)
      }
      this.onFrame(this.moment)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
  }

  /** Redraws at once; the only way frames appear with reduced motion. */
  refresh() {
    if (!this.still) return
    this.moment = this.helm(0, 0)
    this.pose = this.moment.pose
    this.course = this.pose.sailed
    this.coast.clear()
    this.draw(0)
    this.onFrame(this.moment)
  }

  setNight(night: boolean) {
    this.palette = night ? NIGHT : DAY
    this.build()
    this.draw(this.last)
  }

  resize() {
    const { innerWidth, innerHeight } = window
    this.scale = innerWidth < 640 ? 2 : Math.max(2, Math.round(innerHeight / 290))
    const w = Math.ceil(innerWidth / this.scale)
    const h = Math.ceil(innerHeight / this.scale)
    if (w === this.w && h === this.h) return
    this.w = this.canvas.width = w
    this.h = this.canvas.height = h
    this.canvas.style.width = `${w * this.scale}px`
    this.canvas.style.height = `${h * this.scale}px`
    ;[this.above, this.aboveCtx] = makeCanvas(w, h)
    // resizing a canvas resets this; scenery is scaled without blurring
    this.ctx.imageSmoothingEnabled = false
    this.aboveCtx.imageSmoothingEnabled = false
    this.build()
    this.draw(this.last)
  }

  hit(clientX: number, clientY: number): Hit | null {
    if (this.pose.turn > 0 || this.moment.content < 1) return null
    const x = clientX / this.scale
    const y = clientY / this.scale
    const at = (kind: "crate" | "tool" | "badge", index: number, px: number, py: number): Hit => ({
      kind,
      index,
      x: px * this.scale,
      y: py * this.scale,
    })

    const badge = this.badges.hit(x, y)
    if (badge >= 0) {
      const spot = this.badges.spot(badge)
      return at("badge", badge, spot.x, spot.y - 13)
    }
    if (this.yardShift() !== null) {
      const tool = this.yard.hit(x, y)
      const box = this.yard.box(tool)
      if (box) return at("tool", tool, box.x + box.w / 2, box.y)
    }
    const ship = this.shipBox(this.last)
    const { project } = liftedAt(this.moment.at, this.moment.content)
    for (let i = CARGO.length - 1; i >= 0; i--) {
      const c = CRATES[i]
      if (i === project) continue
      const cx = ship.x + c.x
      const cy = ship.y + c.y
      if (x >= cx && x < cx + c.w && y >= cy && y < cy + c.h) {
        return at("crate", i, cx + c.w / 2, cy)
      }
    }
    const t = (x - ship.x - 8) / (SHIP_W - 16)
    if (t > 0 && t < 1 && y > ship.y + 48 && y < ship.y + SHIP_WATERLINE + 8) {
      return { kind: "whale" }
    }
    return y > this.view.horizon ? { kind: "water" } : null
  }

  /** Lights up one thing in the scene; leave out the index to clear it. */
  hover(kind: "crate" | "tool" | "badge" | null, index = -1) {
    this.hovered = { crate: -1, tool: -1, badge: -1 }
    if (kind) this.hovered[kind] = index
    if (this.still) this.refresh()
  }

  /** Picks out the cables that carry a technology; null shows them all. */
  setTech(tech: string | null) {
    this.tech = tech
    if (this.still) this.refresh()
  }

  /** Where a container is on the page, in CSS pixels. */
  crateBox(index: number): Box {
    const ship = this.shipBox(this.last)
    const { x, y, w, h } = CRATES[index]
    const s = this.scale
    return { x: (ship.x + x) * s, y: (ship.y + y) * s, w: w * s, h: h * s }
  }

  point(clientX: number, clientY: number) {
    this.pointer.x = clientX / window.innerWidth - 0.5
    this.pointer.y = clientY / window.innerHeight - 0.5
  }

  ripple(clientX: number, clientY: number) {
    this.ripples.push({
      x: clientX / this.scale,
      y: clientY / this.scale,
      age: 0,
    })
    if (this.ripples.length > 24) this.ripples.shift()
  }

  spout() {
    const ship = this.shipBox(this.last)
    for (let i = 0; i < 90; i++) {
      this.particles.push({
        x: ship.x + BLOWHOLE.x + Math.random() * 2,
        y: ship.y + BLOWHOLE.y,
        vx: (Math.random() - 0.55) * 16,
        vy: -50 - Math.random() * 50,
        life: 0.7 + Math.random() * 0.9,
        gravity: 85,
      })
    }
  }

  // ---------------------------------------------------------------- setup

  private build() {
    const { w, h, palette: p } = this
    const skyH = Math.ceil(h * 0.75)
    this.sky = paint(w, skyH, (x, y) => ramp(p.sky, y / skyH, 26, x, y))
    if (p.night) {
      const ctx = this.sky.getContext("2d")!
      for (let i = 0; i < w * 0.7; i++) {
        const y = hash(i, 71) ** 1.5 * skyH * 0.85
        const x = Math.floor(hash(i, 70) * w)
        // fainter behind the text, where a star can read as punctuation
        const strength = this.tall() || x < w * 0.55 ? 0.3 : 1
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
        fbm(Math.cos(a) * 16 + 30, Math.sin(a) * 16 + 30) * 12 - 20
      if (40 - y > wave) return null
      return mix(p.sky[3][1], p.far, 0.5 + dither(x, y) * 0.12)
    })

    const seaH = h
    this.sea = paint(w, seaH, (x, y) =>
      ramp(p.sea, clamp(y / (h * 0.55)), 18, x, y),
    )
    this.ships.clear()
    this.turning = new ShipTurn(p.shipLight)
    this.idle = 0
    this.puff = paint(90, 34, (x, y) => {
      const dx = (x - 45) / 45
      const dy = (y - 17) / 17
      const v = 1 - Math.hypot(dx, dy) + (fbm(x * 0.09, y * 0.16) - 0.5) * 0.9
      return v + dither(x, y) * 0.7 > 0.45 ? p.cloud : null
    })
    this.props = new PropBox(p)
    this.badges = new Badges(p)
    this.yard = new Yard(p)
    this.yard.layOut(w, h, this.tall())
    this.landmarks.clear()
    this.aim()
  }

  private landmark(port: number): LandmarkSprite {
    let sprite = this.landmarks.get(port)
    if (!sprite) {
      sprite = buildLandmark(PORTS[port].landmark, this.palette)
      this.landmarks.set(port, sprite)
    }
    return sprite
  }

  /** The ship as it is now, with a gap where a container is out. */
  private shipNow(): HTMLCanvasElement {
    const { project, out } = liftedAt(this.moment.at, this.moment.content)
    const missing = out > 0.01 ? project : -1
    let ship = this.ships.get(missing)
    if (!ship) {
      ship = buildShip(this.palette.shipLight, missing)
      this.ships.set(missing, ship)
    }
    return ship
  }

  // --------------------------------------------------------------- layout

  /** Screens with room for content below the ship rather than beside it. */
  private tall() {
    return this.h > this.w * 1.1
  }

  private aim() {
    const { turn, rise, across } = this.pose
    const { h, w } = this
    const mixed = (a: number, b: number, t: number) => a + (b - a) * t
    const tall = this.tall()
    const level = tall ? mixed(0.53, 0.28, rise) : 0.5
    const water = tall ? mixed(0.66, 0.41, rise) : 0.655
    const above = tall ? 0.1 : 0.2
    this.view.aim(
      viewAt(turn),
      turn,
      Math.round(w * (tall ? 0.5 : mixed(across, 0.69, turn)) - this.lean * 18),
      Math.round(h * mixed(water, water + 0.01, turn) - this.tip * 14),
      Math.round(h * mixed(level, above, turn) - this.tip * 6),
    )
  }

  private shipBox(now: number) {
    const t = now / 1000
    const bob = this.still ? 0 : Math.sin(t * 1.1) * 1.6 + Math.sin(t * 0.47) * 1.1
    return {
      x: Math.round(this.view.x - SHIP_W / 2),
      y: Math.round(this.view.waterline - SHIP_WATERLINE + bob),
    }
  }

  /** How far to the side the pier is, or null when it is out of sight. */
  private yardShift(): number | null {
    const { sailed, turn } = this.pose
    const shift = (PIER - sailed) * 1.35
    return Math.abs(shift) > this.w || turn > 0.5 ? null : shift + turn * this.w * Math.sign(shift || 1)
  }

  // ----------------------------------------------------------------- tick

  private step(now: number, dt: number) {
    this.moment = this.helm(now, dt)
    this.pose = this.moment.pose
    this.drift += this.pose.cruise * dt
    const course = this.pose.sailed + this.drift
    const moved = course - this.course
    this.course = course
    if (Math.abs(moved) > 90) {
      // came out of the fog somewhere else
      this.coast.clear()
    } else {
      const target = clamp(Math.abs(moved) / Math.max(dt, 0.001) / 150, 0, 1.2)
      this.speed += (target - this.speed) * (1 - Math.exp(-dt * 6))
    }
    const { turn } = this.pose
    // spread out, and only once the page has settled
    if (!turn && ++this.idle > 40 && this.idle % 5 === 0) this.turning.prepare()

    // drifts a little by itself, so there is depth without a pointer too
    const t = now / 1000
    const ease = 1 - Math.exp(-dt * 2)
    this.lean += (this.pointer.x + Math.sin(t * 0.27) * 0.16 - this.lean) * ease
    this.tip += (this.pointer.y + Math.sin(t * 0.19 + 1) * 0.12 - this.tip) * ease
    this.aim()

    const ship = this.shipBox(now)
    if (turn > 0) {
      this.particles = []
    } else if (this.speed > 0.16) {
      for (let i = Math.random(); i < this.speed * 3; i++) {
        this.particles.push({
          x: ship.x + SHIP_W - 8 - Math.random() * 6,
          y: ship.y + SHIP_WATERLINE,
          vx: -this.speed * 120 * (0.4 + Math.random()),
          vy: -this.speed * 34 * Math.random(),
          life: 0.35 + Math.random() * 0.5,
          gravity: 90,
        })
      }
    } else if (Math.random() < dt / 9) {
      this.spout()
    }
    for (const p of this.particles) {
      p.vy += p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const r of this.ripples) r.age += dt
    this.ripples = this.ripples.filter((r) => r.age < 1.6)
  }

  // ----------------------------------------------------------------- draw

  private draw(now: number) {
    const { ctx, view, palette, w, h } = this
    const { at, content, fog } = this.moment
    const { turn } = this.pose
    this.aim()
    this.coast.update(this.course, this.pose.sailed)
    const things = [
      ...this.coast.things(this.course),
      ...DRUMS.map((drum) => ({ ...drum, along: drum.along + ANCHORAGE - this.pose.sailed })),
    ]
      .map((thing) => ({ thing, spot: view.spot(thing.along, thing.side) }))
      .filter(({ spot }) => spot && spot.zoom > 0.07)
      .sort((a, b) => a.spot!.zoom - b.spot!.zoom)

    this.drawSky(now)
    this.drawWater(now)
    this.coast.drawLand(ctx, view, palette, w, h, this.course)
    const beside = things.findIndex(({ spot }) => spot!.zoom > 1)
    const split = beside < 0 ? things.length : beside
    for (const { thing } of things.slice(0, split)) this.drawThing(now, thing)
    this.drawShip(now)
    if (!turn) this.drawExtras(now, at, content)
    for (const { thing } of things.slice(split)) this.drawThing(now, thing)

    const shift = this.yardShift()
    if (shift !== null) this.yard.draw(ctx, at, shift, this.hovered.tool)
    if (fog > 0) this.drawFog(now, fog)
  }

  /** What hangs on or over the ship: cables between containers, and badges. */
  private drawExtras(now: number, at: number, content: number) {
    const { ctx } = this
    const t = now / 1000
    const ship = this.shipBox(now)
    const near = (from: number, to: number) =>
      smooth(from, from + 0.5, at) * (1 - smooth(to, to + 0.4, at)) * content
    const cables = near(NETWORKS.from, NETWORKS.to)
    if (cables > 0.01) drawCables(ctx, ship.x, ship.y, cables, this.tech, t)

    const rising =
      clamp((at - BADGES.from) / (BADGES.at - BADGES.from - 0.1)) *
      (1 - smooth(BADGES.to, BADGES.to + 0.4, at)) *
      content
    if (rising > 0) {
      const top = this.tall() ? Math.max(44, this.h * 0.105) : Math.max(40, ship.y + DECK - 118)
      const gap = Math.min(34, (this.w - 34) / 5)
      this.badges.draw(ctx, rising, this.view.x + 8, ship.y + DECK - 30, top, gap, t, this.hovered.badge)
    } else {
      this.badges.draw(ctx, 0, 0, 0, 0, 0, 0, -1)
    }
  }

  private drawSky(now: number) {
    const { aboveCtx: ctx, w, palette: p, view } = this
    const t = now / 1000
    const hz = view.horizon
    const { turn, sailed } = this.pose
    // looking the other way moves the whole sky across
    const pan = turn * w * 0.45
    ctx.fillStyle = css(p.sky[0][1])
    ctx.fillRect(0, 0, w, this.h)
    ctx.drawImage(this.sky, 0, hz - this.sky.height)

    // sun or moon
    const tall = this.tall()
    const ox = Math.round(w * (tall ? 0.8 : 0.9) - this.lean * 4 - pan * 0.6)
    const oy = Math.round(hz - this.h * (p.night ? 0.36 : 0.17) * (tall && this.pose.rise > 0.5 ? 0.6 : 1) + this.tip * 4)
    const r = p.night ? 9 : 11
    for (const [grow, alpha] of [[16, 0.07], [9, 0.11], [4, 0.18]]) {
      ctx.fillStyle = css(p.orb, alpha)
      disc(ctx, ox, oy, r + grow)
    }
    // on phones it hangs behind the heading, so it is kept faint there
    ctx.fillStyle = css(tall && p.night ? mix(p.orb, p.sky[1][1], 0.6) : p.orb)
    disc(ctx, ox, oy, r)
    if (p.night) {
      ctx.fillStyle = css(mix(p.orb, p.sky[1][1], 0.3))
      disc(ctx, ox - 3, oy - 2, 2)
      disc(ctx, ox + 3, oy + 3, 1)
      disc(ctx, ox + 2, oy - 5, 1)
    }

    this.tile(this.clouds, sailed * 0.03 + pan + t * 1.6 + this.lean * 7, hz - this.clouds.height - 14, ctx)
    this.tile(this.ridge, sailed * 0.05 + pan + this.lean * 9, hz - 40, ctx)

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
    this.drawGulls(ctx, t, hz)
  }

  private drawBeacon(
    ctx: Ctx,
    b: { x: number; y: number; kind: string; size?: number },
    ox: number,
    oy: number,
    t: number,
    zoom: number,
  ) {
    const p = this.palette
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
          ctx.fillRect(
            Math.round(x + Math.cos(a) * d),
            Math.round(y + Math.sin(a) * d),
            wide,
            1,
          )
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
    const haze = this.palette.sky[3][1]
    for (let d = 0; d < 22; d++) {
      ctx.fillStyle = css(haze, 0.5 * (1 - d / 22) ** 1.6)
      ctx.fillRect(0, hz - 1 - d, this.w, 1)
    }
  }

  private drawGulls(ctx: Ctx, t: number, hz: number) {
    if (this.palette.night) return
    ctx.fillStyle = css(this.palette.near)
    for (let i = 0; i < 6; i++) {
      const range = this.w + 60
      const x =
        ((((hash(i, 80) * range + t * (5 + hash(i, 81) * 5) - this.course * 0.12) %
          range) +
          range) %
          range) -
        30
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

  private drawWater(now: number) {
    const { ctx, w, h, palette: p, view } = this
    const t = now / 1000
    const hz = view.horizon
    ctx.drawImage(this.above, 0, 0)
    ctx.drawImage(this.sea, 0, hz)

    // mirrored sky and coast, broken up more the closer it gets
    for (let d = 0; d < Math.min(hz - 1, h - hz); d++) {
      const alpha = 0.55 - d * 0.0042
      if (alpha <= 0.03) break
      const shift =
        Math.sin(d * 0.55 + t * 1.7) * (0.6 + d * 0.035) +
        Math.sin(d * 0.21 - t) * d * 0.02
      ctx.globalAlpha = alpha
      // stretched past both edges so the ripple never exposes a gap
      ctx.drawImage(this.above, 0, hz - 1 - d, w, 1, Math.round(shift) - 14, hz + d, w + 28, 1)
    }
    ctx.globalAlpha = 1

    // wave crests: short strokes that lie on the water and are sailed past
    const orb = w * (this.tall() ? 0.8 : 0.9) - this.pose.turn * w * 0.27
    WAVES.forEach(({ size, count, from, to, length }, field) => {
      const middle = view.ahead(size * 0.36)
      for (let i = 0; i < count; i++) {
        const seed = hash(i, field + 200)
        const along =
          middle.along + wrap(hash(i, field + 210) * size - this.course - middle.along, size) - size / 2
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

    for (const r of this.ripples) {
      const size = 2 + r.age * 26
      ctx.fillStyle = css(p.foam, 0.65 * (1 - r.age / 1.6))
      ring(ctx, r.x, r.y, size, size * 0.3)
      if (r.age > 0.25) ring(ctx, r.x, r.y, size * 0.55, size * 0.17)
    }
  }

  /** Anything with a place on the shore or the water, except the ship. */
  private drawThing(now: number, thing: Placed) {
    const { ctx, palette: p, view, w, h } = this
    const t = now / 1000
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
    const clear = thing.kind === "buoyGreen" ? smooth(0.2, 0.7, this.pose.turn) : 1
    if (!clear) return
    ctx.globalAlpha = view.nearness(spot.zoom) * clamp((spot.zoom - 0.07) * 14) * clear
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

  /** Under way: the ship from above, foam along its sides and a wake astern. */
  private drawShipAhead(now: number) {
    const { ctx, palette: p } = this
    const t = now / 1000
    const { turn } = this.pose
    const view = viewAt(turn)
    const x = this.view.x + Math.sin(t * 1.3) * 2 * turn
    const y = this.view.waterline + Math.sin(t * 2.1) * 1.5 * turn
    const dot = (along: number, side: number, size: number, alpha: number) => {
      const at = onWater(view, along, side)
      ctx.fillStyle = css(p.foam, alpha)
      ctx.fillRect(Math.round(x + at.x), Math.round(y + at.y), size, 1)
    }

    this.drawReflection(now, clamp(1 - turn * 4))

    // shade the hull throws on the water
    for (let along = -84; along < 84; along += 1) {
      if (!waterBeam(along)) continue
      const from = onWater(view, along, -waterBeam(along) - 7)
      const to = onWater(view, along, waterBeam(along) + 7)
      ctx.fillStyle = css(p.sea[2][1], 0.32)
      const left = Math.min(from.x, to.x)
      ctx.fillRect(
        Math.round(x + left),
        Math.round(y + Math.min(from.y, to.y) + 3),
        Math.max(2, Math.round(Math.abs(to.x - from.x))),
        Math.max(1, Math.round(Math.abs(to.y - from.y))),
      )
    }

    // churned water straight astern, then the two arms of the wake
    const power = clamp(this.speed * 1.5) * clamp(turn * 1.6)
    for (let i = 0; i < 420; i++) {
      const back = ((hash(i, 90) * 260 + t * 210) % 260) * 1
      const fade = power * (1 - back / 265)
      const seed = hash(i, 91)
      if (i % 3) {
        const spread = (6 + back * 0.12) * (seed * 2 - 1)
        dot(-66 - back, spread, 2 + Math.round(hash(i, 92) * 4), fade * 0.5)
      } else {
        const arm = (18 + back * 0.42 + seed * 5) * (i % 2 ? 1 : -1)
        dot(-20 - back, arm, 3 + Math.round(hash(i, 92) * 5), fade * 0.7)
      }
    }
    // bow wave and foam along the waterline
    for (let i = 0; i < 190; i++) {
      const along = 84 - hash(i, 94) * 168
      if (!waterBeam(along)) continue
      const churn = hash(i, Math.floor(t * 9))
      const side = waterBeam(along) + 1 + churn * (2 + power * (5 + (84 - along) * 0.05))
      dot(along, i % 2 ? side : -side, 1 + Math.round(churn * 3), 0.3 + churn * 0.45)
    }

    this.turning.draw(ctx, turn, x, y)
  }

  /** The ship mirrored below the waterline, broken up by the ripples. */
  private drawReflection(now: number, strength: number) {
    if (strength <= 0) return
    const { ctx } = this
    const t = now / 1000
    const box = this.shipBox(now)
    const wl = this.view.waterline
    for (let d = 0; d < SHIP_WATERLINE; d++) {
      const src = SHIP_WATERLINE - 1 - d
      ctx.globalAlpha = 0.42 * Math.max(0, 1 - d / 82) * strength
      const shift = Math.sin(d * 0.6 + t * 2.2) * (0.8 + d * 0.05)
      ctx.drawImage(this.shipNow(), 0, src, SHIP_W, 1, Math.round(box.x + shift), wl + d, SHIP_W, 1)
    }
    ctx.globalAlpha = 1
  }

  private drawShip(now: number) {
    if (this.pose.turn > 0) return this.drawShipAhead(now)
    const { ctx, palette: p } = this
    const t = now / 1000
    const box = this.shipBox(now)
    const ship = this.shipNow()
    const wl = this.view.waterline

    this.drawReflection(now, 1)

    // the hull showing through the surface
    for (let d = 0; d < SHIP_H - SHIP_WATERLINE; d++) {
      ctx.globalAlpha = 0.62 * (1 - d / 42)
      const shift = Math.sin(d * 0.7 + t * 2) * 1.2
      ctx.drawImage(
        ship, 0, SHIP_WATERLINE + d, SHIP_W, 1,
        Math.round(box.x + shift), wl + d, SHIP_W, 1,
      )
    }
    ctx.globalAlpha = 1

    // above water, drawn in slices so it pitches with the swell
    const pitch = this.still ? 0 : Math.sin(t * 0.9) * 0.9 - this.speed * 1.6
    for (let x = 0; x < SHIP_W; x += 6) {
      // the stack stays rigid; only the tail flexes
      const lift = Math.round((Math.min(0, x - TAIL_END) / 22) * pitch)
      const y = box.y + lift
      const rows = Math.min(SHIP_H, wl - y)
      ctx.drawImage(ship, x, 0, 6, rows, box.x + x, y, 6, rows)
    }

    const crate = this.hovered.crate >= 0 && CRATES[this.hovered.crate]
    if (crate) {
      ctx.fillStyle = "rgba(255,240,210,0.28)"
      ctx.fillRect(box.x + crate.x, box.y + crate.y, crate.w, crate.h)
    }

    // foam along the hull and the wake behind it
    for (let x = 40; x < SHIP_W - 6; x += 2) {
      const n = hash(x, Math.floor(t * 5))
      if (n > 0.45 - this.speed * 0.3) {
        ctx.fillStyle = css(p.foam, 0.25 + n * 0.45)
        ctx.fillRect(box.x + x, wl + (n > 0.8 ? 1 : 0), 2 + Math.round(n * 2), 1)
      }
    }
    if (this.speed > 0.03) {
      for (let i = 0; i < 90; i++) {
        const back = ((hash(i, 90) * 240 + t * 170) % 240) * clamp(this.speed * 1.6)
        const spread = back * 0.075
        ctx.fillStyle = css(p.foam, clamp(this.speed) * 0.6 * (1 - back / 260))
        ctx.fillRect(
          Math.round(box.x + 44 - back),
          Math.round(wl + 1 + (hash(i, 91) - 0.25) * (spread + 3)),
          2 + Math.round(hash(i, 92) * 5),
          1,
        )
      }
    }
    for (const s of this.particles) {
      if (s.y > wl + 3) continue
      ctx.fillStyle = css(p.foam, clamp(s.life * 1.3) * 0.75)
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1)
    }
  }

  /** Banks of fog closing in from both sides, and parting again. */
  private drawFog(now: number, amount: number) {
    const { ctx, w, h, palette: p } = this
    const t = now / 1000
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1
      const size = 3.4 + hash(i, 301) * 2.6
      const reach = (1 - amount) * (w * 0.75 + hash(i, 302) * w * 0.35)
      const x = w / 2 + side * (hash(i, 303) * w * 0.55 + reach) + Math.sin(t * 0.5 + i) * 6
      const y = hash(i, 304) * h
      ctx.globalAlpha = clamp(amount * 1.4) * 0.8
      ctx.drawImage(this.puff, Math.round(x - 45 * size), Math.round(y - 17 * size), Math.round(90 * size), Math.round(34 * size))
    }
    ctx.globalAlpha = smooth(0.35, 0.95, amount)
    ctx.fillStyle = css(p.cloud)
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
  }

  private tile(image: HTMLCanvasElement, offset: number, y: number, ctx: Ctx) {
    let x = -Math.round(((offset % image.width) + image.width) % image.width)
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
