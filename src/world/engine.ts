import { PORTS } from "@/ports"
import { BERTHS, poseAt, type Pose } from "@/story/course"
import type { Moment } from "@/story/journey"
import { beat, LENGTH, liftedAt, STAGES } from "@/story/route"
import { Badges } from "@/world/badges"
import { drawCables } from "@/world/cables"
import { CARGO } from "@/world/cargo"
import { Coast, type Placed } from "@/world/coast"
import { buildLandmark, type LandmarkSprite } from "@/world/landmarks"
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
  smooth,
  wrap,
  type Ctx,
} from "@/world/pixels"
import type { Orb } from "@/components/molecules/sky-orb"
import { ProfileWorld, type Frame } from "@/world/profile/world"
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

/** Wave crests per screen pixel. */
const CRESTS = 1 / 260
/** Size of the patch of sea the crests are scattered over, and that repeats. */
const SEA_PATCH = 1600
/** Tiles of sea texture and cloud, in screen pixels. */
const SEA_TILE = 192
const CLOUD_TILE = 320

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

/**
 * Where each port's landmark stands along the route: a little ahead of where
 * the ship is when the port's first words appear, so it shows above the text
 * rather than behind it, and passes by as the visitor reads on.
 */
const LANDMARKS = PORTS.map((_, i) => {
  const stage = STAGES.find(({ port }) => port === i)
  const first = stage?.heading ?? stage?.beats[0]
  return (first ? poseAt(first.at).sailed : BERTHS[i].from) + 250
})

/**
 * Draws the ocean behind the site at low resolution and scales it up.
 *
 * The ship is always in the same spot, and the world moves past it. Everything
 * on the water and the shore has a position there, and `WaterView` says where it
 * appears, so all of it moves together as the ship sails and as it turns. The
 * world is seen from straight above, like a map; only the ship is shown side-on
 * while it is in port.
 *
 * Everything is flat pixels.
 */
export class OceanEngine {
  private ctx: Ctx
  private w = 0
  private h = 0
  private scale = 3
  private palette: Palette = DAY
  private sea!: HTMLCanvasElement
  private clouds!: HTMLCanvasElement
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
  /** The world side-on, as it is seen in port, and a layer to fade it on. */
  private profile = new ProfileWorld(this.coast)
  private side!: HTMLCanvasElement
  private orbSeen = true
  private sideCtx!: Ctx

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

  /** Where the sun or moon is on screen; under way the sky is out of view. */
  orb(): Orb {
    const { x, y, r } = this.profile.orb
    const s = this.scale
    return { x: x * s, y: y * s, radius: (r + 4) * s, ahead: this.orbSeen }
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
    // resizing a canvas resets this; scenery is scaled without blurring
    this.ctx.imageSmoothingEnabled = false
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
    return { kind: "water" }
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
    const p = this.palette
    // sea that repeats seamlessly: deeper and shallower patches of the same blue
    // pale by day, so dark headings still read on it; deep by night
    const base = p.night ? p.sea[2][1] : mix(p.sea[1][1], p.sea[0][1], 0.3)
    const seaTones = [mix(base, p.deep[2][1], 0.12), base, mix(base, p.sea[0][1], 0.12)]
    this.sea = paint(SEA_TILE, SEA_TILE, (x, y) => {
      const v = seamless(SEA_TILE, x, y, 2, 11) + dither(x, y) * 0.08
      return seaTones[v < 0.4 ? 0 : v < 0.62 ? 1 : 2]
    })
    // clouds, seen from above as soft patches drifting over the water
    this.clouds = paint(CLOUD_TILE, CLOUD_TILE, (x, y) => {
      const v = seamless(CLOUD_TILE, x, y, 4, 40) + dither(x, y) * 0.03
      return v > 0.6 ? (p.night ? p.cloud : [0, 0, 0]) : null
    })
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
    this.yard.layOut(this.w, this.h, this.tall())
    this.landmarks.clear()
    this.profile.build(this.w, this.h, p, this.tall())
    ;[this.side, this.sideCtx] = makeCanvas(this.w, this.h)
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
    const water = tall ? mixed(0.66, 0.41, rise) : 0.655
    this.view.aim(
      viewAt(turn).yaw,
      Math.round(w * (tall ? 0.5 : mixed(across, 0.69, turn)) - this.lean * 18),
      Math.round(h * mixed(water, water + 0.01, turn) - this.tip * 14),
      // close enough that the coast shows, whichever way the screen is turned
      Math.min(0.6, Math.max(0.3, Math.min(h / 600, w / 560))),
    )
  }

  private shipBox(now: number) {
    const t = now / 1000
    const bob = this.still ? 0 : Math.sin(t * 1.1) * 1.6 + Math.sin(t * 0.47) * 1.1
    return {
      x: Math.round(this.view.x - SHIP_W / 2),
      y: Math.round(this.view.y - SHIP_WATERLINE + bob),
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
    const { turn, sailed } = this.pose
    const t = now / 1000
    this.aim()
    this.coast.update(this.course, sailed)

    const things = [
      ...this.coast.things(this.course),
      ...DRUMS.map((drum) => ({ ...drum, along: drum.along + ANCHORAGE - sailed })),
    ]
    // side-on in port, from above under way, fading over while the ship turns
    const sideOn = 1 - smooth(0.12, 0.5, turn)
    const frame: Frame = {
      t,
      pose: this.pose,
      course: this.course,
      lean: this.lean,
      tip: this.tip,
      tall: this.tall(),
      ripples: this.ripples,
      things,
    }
    let ahead: Placed[] = []
    if (sideOn < 1) {
      this.drawWater(now)
      this.coast.drawLand(ctx, view, palette, w, h, this.course, t)
      LANDMARKS.forEach((along, port) => this.drawLandmark(t, port, along - sailed))
      for (const thing of things) this.drawThing(now, thing)
    }
    if (sideOn > 0) {
      this.profile.aim(frame, view.x, view.y)
      const layer = sideOn < 1 ? this.sideCtx : ctx
      ahead = this.profile.drawBack(layer, frame)
      if (sideOn < 1) {
        ctx.globalAlpha = sideOn
        ctx.drawImage(this.side, 0, 0)
        ctx.globalAlpha = 1
      }
    }
    this.orbSeen = sideOn > 0.5
    this.drawShip(now)
    if (!turn) this.drawExtras(now, at, content)
    if (sideOn > 0) this.profile.drawFront(ctx, frame, ahead, sideOn)
    if (sideOn < 1) {
      ctx.globalAlpha = 1 - sideOn
      this.drawClouds(t, 1 - sideOn)
      ctx.globalAlpha = 1 - sideOn
      this.drawBirds(t)
      ctx.globalAlpha = 1
    }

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

  /** A port's landmark, standing on the coast beside where the ship berths. */
  private drawLandmark(t: number, port: number, along: number) {
    const { ctx, view, w, h } = this
    const side = -this.coast.edgeAt(along) + 14
    const spot = view.spot(along, side)
    const sprite = this.landmark(port)
    const reach = Math.max(sprite.image.width, sprite.image.height)
    if (spot.x < -reach || spot.x > w + reach || spot.y < -reach || spot.y > h + reach) return
    view.place(ctx, spot.x, spot.y)
    ctx.drawImage(sprite.image, -sprite.x, -sprite.y)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    for (const b of sprite.beacons) {
      const at = this.onSprite(spot, b.x - sprite.x, b.y - sprite.y)
      this.drawBeacon(b.kind, at.x, at.y, t, b.size ?? 12)
    }
  }

  /** Screen position of a pixel of a sprite placed at a spot. */
  private onSprite(spot: { x: number; y: number }, u: number, v: number) {
    const { cos, sin } = this.view
    return { x: Math.round(spot.x + u * cos + v * sin), y: Math.round(spot.y - u * sin + v * cos) }
  }

  private drawBeacon(kind: "beam" | "blink" | "rotor", x: number, y: number, t: number, size: number) {
    const { ctx, palette: p } = this
    if (kind === "rotor") {
      // three blades turning, seen from above
      ctx.fillStyle = css(mix(p.light, p.foam, 0.3))
      for (let blade = 0; blade < 3; blade++) {
        const a = t * 1.3 + x * 0.1 + (blade * Math.PI * 2) / 3
        for (let d = 1; d < size; d++) {
          ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), d < size * 0.4 ? 2 : 1, 1)
        }
      }
      return
    }
    if (kind === "blink") {
      if (Math.sin(t * 2.2 + x) <= 0) return
      ctx.fillStyle = `rgba(226,84,66,${p.night ? 0.25 : 0.12})`
      disc(ctx, x, y, 3)
      ctx.fillStyle = "#e25442"
      ctx.fillRect(x, y, 1, 1)
      return
    }
    if (!p.night) return
    // the lighthouse beam sweeping round over land and sea
    const a = t * 0.8
    for (let d = 4; d < 150; d++) {
      const spread = 1 + d * 0.16
      ctx.fillStyle = css(p.window, 0.22 * (1 - d / 150))
      const cx = x + Math.cos(a) * d
      const cy = y + Math.sin(a) * d
      ctx.fillRect(Math.round(cx - spread / 2), Math.round(cy - spread / 2), Math.ceil(spread), Math.ceil(spread))
    }
    ctx.fillStyle = css(p.window, 0.3)
    disc(ctx, x, y, 6)
  }

  /** Shadows of clouds by day, and pale wisps of them by night. */
  private drawClouds(t: number, fade: number) {
    const { ctx, view, w, h, palette: p } = this
    const pattern = ctx.createPattern(this.clouds, "repeat")
    if (!pattern) return
    const drift = wrap(this.course * view.scale * 0.6 + t * 2.5, CLOUD_TILE)
    pattern.setTransform(new DOMMatrix([view.cos, -view.sin, view.sin, view.cos, view.x - drift * view.cos, view.y + drift * view.sin]))
    // by night they are paler than the sea, so they read as mist, not shadow
    ctx.globalAlpha = (p.night ? 0.22 : 0.13) * fade
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
  }

  /** Gulls gliding over by day, each with its shadow on the water below. */
  private drawBirds(t: number) {
    const { ctx, palette: p, w, h } = this
    if (p.night) return
    for (let i = 0; i < 5; i++) {
      const range = w + 80
      const x = wrap(hash(i, 80) * range + t * (6 + hash(i, 81) * 6) - this.course * 0.2 * this.view.sin, range) - 40
      const y = wrap(hash(i, 82) * (h + 80) + this.course * 0.2 * this.view.cos + Math.sin(t * 0.4 + i) * 6, h + 80) - 40
      const up = Math.sin(t * 6 + i * 2) > 0.3
      for (const [dx, dy, color] of [[7, 9, "rgba(0,0,0,0.16)"], [0, 0, css(p.foam)]] as const) {
        const X = Math.round(x + dx)
        const Y = Math.round(y + dy)
        ctx.fillStyle = color
        ctx.fillRect(X - 1, Y, 3, 1)
        ctx.fillRect(X - 3, Y + (up ? -1 : 1), 2, 1)
        ctx.fillRect(X + 2, Y + (up ? -1 : 1), 2, 1)
      }
    }
  }

  private drawWater(now: number) {
    const { ctx, w, h, palette: p, view } = this
    const t = now / 1000
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const pattern = ctx.createPattern(this.sea, "repeat")
    if (pattern) {
      // anchored to the water, so it slides past as the ship moves through it
      const drift = wrap(this.course * view.scale, SEA_TILE)
      pattern.setTransform(new DOMMatrix([view.cos, -view.sin, view.sin, view.cos, view.x - drift * view.cos, view.y + drift * view.sin]))
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, w, h)
    }

    // wave crests: short strokes lying on the water, sailed past
    const middle = view.under(w / 2, h / 2)
    const patch = SEA_PATCH
    // where the sun or moon is mirrored, seen from above
    const glade = { x: w * 0.78, y: h * 0.28, r: Math.min(w, h) * 0.35 }
    const count = Math.round(w * h * CRESTS * ((patch * view.scale) ** 2 / (w * h)))
    for (let i = 0; i < count; i++) {
      const seed = hash(i, 200)
      const along = middle.along + wrap(hash(i, 210) * patch - this.course - middle.along, patch) - patch / 2
      const side = middle.side + wrap(hash(i, 220) * patch - middle.side, patch) - patch / 2
      const spot = view.spot(along, side)
      if (spot.x < -6 || spot.x > w + 6 || spot.y < 0 || spot.y > h) continue
      const pulse = Math.sin(t * (0.8 + seed) + seed * 40)
      if (pulse < -0.3) continue
      const lit = Math.max(0, 1 - Math.hypot(spot.x - glade.x, (spot.y - glade.y) * 1.6) / glade.r)
      const long = 2 + Math.round(seed * 4 + lit * 3)
      ctx.fillStyle =
        seed > 0.75 && !lit
          ? css(p.sea[1][1], 0.35)
          : css(p.glint, 0.1 + (pulse + 0.3) * 0.1 + lit * 0.55)
      ctx.fillRect(Math.round(spot.x - long / 2), Math.round(spot.y), long, 1)
    }

    for (const r of this.ripples) {
      const size = 2 + r.age * 26
      ctx.fillStyle = css(p.foam, 0.65 * (1 - r.age / 1.6))
      ring(ctx, r.x, r.y, size, size)
      if (r.age > 0.25) ring(ctx, r.x, r.y, size * 0.55, size * 0.55)
    }
  }

  /** Anything with a place on the shore or the water, except the ship. */
  private drawThing(now: number, thing: Placed) {
    const { ctx, palette: p, view, w, h } = this
    const t = now / 1000
    const spot = view.spot(thing.along, thing.side)
    if (spot.x < -40 || spot.x > w + 40 || spot.y < -40 || spot.y > h + 40) return
    const prop = this.props.get(thing.kind, thing.seed)
    const { image } = prop

    if (prop.floats) {
      // a ring of foam where it sits in the water
      ctx.fillStyle = css(p.foam, 0.25 + 0.15 * Math.sin(t * 1.6 + thing.seed))
      const r = Math.ceil(Math.max(image.width, image.height) / 2) + 1
      ring(ctx, Math.round(spot.x), Math.round(spot.y), r, Math.max(2, Math.round(r * (image.height / image.width))) + 1)
    }
    // shadow thrown down and to the right, longer for taller things
    const fall = Math.round(prop.tall * 0.45)
    if (fall) {
      ctx.globalAlpha = p.night ? 0.3 : 0.22
      view.place(ctx, spot.x + fall, spot.y + fall)
      ctx.drawImage(prop.shadow, -prop.x, -prop.y)
      ctx.globalAlpha = 1
    }
    view.place(ctx, spot.x, spot.y)
    ctx.drawImage(image, -prop.x, -prop.y)
    ctx.setTransform(1, 0, 0, 1, 0, 0)

    if (p.night) {
      for (const lamp of prop.lamps) {
        const lit = 0.65 + 0.35 * Math.sin(t * 1.1 + thing.seed * 2)
        const { x, y } = this.onSprite(spot, lamp.x - prop.x, lamp.y - prop.y)
        ctx.fillStyle = css(p.window, 0.14 * lit)
        disc(ctx, x, y, prop.floats ? 4 : 5)
        ctx.fillStyle = css(p.window, 0.9 * lit)
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }

  /** Under way: the ship from above, foam along its sides and a wake astern. */
  private drawShipAhead(now: number) {
    const { ctx, palette: p } = this
    const t = now / 1000
    const { turn } = this.pose
    const view = viewAt(turn)
    const x = this.view.x + Math.sin(t * 1.3) * 2 * turn
    const y = this.view.y + Math.sin(t * 2.1) * 1.5 * turn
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
    const wl = this.view.y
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
    const wl = this.view.y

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

/**
 * Layered noise that repeats every `size` pixels in both directions, so a tile
 * of it has no seams. `cells` is how many noise cells span the tile.
 */
function seamless(size: number, x: number, y: number, cells: number, seed: number) {
  const layer = (n: number) => {
    const u = (x / size) * n
    const v = (y / size) * n
    const ix = Math.floor(u)
    const iy = Math.floor(v)
    const at = (i: number, j: number) => hash(((i % n) + n) % n + seed, ((j % n) + n) % n + seed * 3)
    const fx = (u - ix) * (u - ix) * (3 - 2 * (u - ix))
    const fy = (v - iy) * (v - iy) * (3 - 2 * (v - iy))
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx
    const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx
    return top + (low - top) * fy
  }
  return layer(cells) * 0.55 + layer(cells * 2) * 0.3 + layer(cells * 4) * 0.15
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
