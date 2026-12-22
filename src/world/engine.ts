import { PORTS } from "@/ports"
import { CARGO } from "@/world/cargo"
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
  rgb,
  type Ctx,
  type RGB,
} from "@/world/pixels"
import {
  BLOWHOLE,
  buildShip,
  CRATES,
  SHIP_H,
  SHIP_W,
  SHIP_WATERLINE,
  TAIL_END,
} from "@/world/ship"
import { onWater, ShipTurn, viewAt, waterBeam } from "@/world/turn"

const FRAME_MS = 1000 / 30

/** Time the ship takes to swing its bow ahead, and to come back side-on. */
const TURN_MS = 750

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2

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
  | { kind: "crate"; index: number; x: number; y: number }
  | { kind: "whale" }
  | { kind: "water" }
  | null

/**
 * Draws the ocean behind the site at low resolution and scales it up.
 *
 * The camera flies forward along a line of slots: the coast it leaves swells
 * and slips past, and the next one grows out of the horizon. Every voyage goes
 * exactly one slot ahead, whichever port it is bound for, so all trips take
 * the same time.
 *
 * In port the ship lies side-on. To sail, it swings its bow ahead while the view
 * rises above it, so it is seen from astern and above, heading up the screen.
 *
 * Everything is flat pixels. Depth comes from how far each layer shifts when the
 * viewer moves the pointer: the moon barely, the ship the most.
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
  private deep!: HTMLCanvasElement
  private ship!: HTMLCanvasElement
  private turning!: ShipTurn
  private puff!: HTMLCanvasElement
  private buoys!: HTMLCanvasElement[]
  private landmarks = new Map<number, LandmarkSprite>()

  private slots = new Map<number, number>()
  private position = 0
  private voyage: { from: number; to: number; start: number; ms: number } | null =
    null
  private speed = 0
  /** 0 side-on in port, 1 seen from above with the bow ahead. */
  private turned = 0
  /** Frames spent in port. */
  private idle = 0

  private raf = 0
  private last = 0
  private scroll = 0
  private pointer = { x: 0, y: 0 }
  /** Where the viewer stands, eased: -0.5..0.5 across, and up and down. */
  private lean = 0
  private tip = 0
  private particles: Particle[] = []
  private ripples: Ripple[] = []
  private hovered = -1

  constructor(
    private canvas: HTMLCanvasElement,
    port: number,
    night: boolean,
    private still: boolean,
  ) {
    this.ctx = canvas.getContext("2d")!
    this.slots.set(0, port)
    this.palette = night ? NIGHT : DAY
    this.scroll = window.scrollY
    this.resize()
  }

  start() {
    if (this.still) return
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop)
      if (now - this.last < FRAME_MS - 2) return
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.step(now, dt)
      this.draw(now)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
  }

  /** Redraws at once; the only way frames appear with reduced motion. */
  refresh() {
    if (!this.still) return
    this.scroll = window.scrollY
    this.draw(0)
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

  sailTo(port: number, ms: number) {
    if (ms === 0) {
      this.voyage = null
      this.position = Math.round(this.position) + 1
      this.slots.set(this.position, port)
      this.draw(this.last)
      return
    }
    const now = performance.now()
    const to = Math.floor(this.position + 0.001) + (this.voyage ? 2 : 1)
    this.slots.set(to, port)
    this.voyage = { from: this.position, to, start: now, ms }
  }

  /** Ends the voyage early. */
  arrive() {
    if (!this.voyage) return
    this.position = this.voyage.to
    this.voyage = null
  }

  hit(clientX: number, clientY: number): Hit {
    const x = clientX / this.scale
    const y = clientY / this.scale
    if (y > this.surface() || this.turned > 0) return null
    const ship = this.shipBox(this.last)
    for (let i = CRATES.length - 1; i >= 0; i--) {
      const c = CRATES[i]
      if (i >= CARGO.length) continue
      const cx = ship.x + c.x
      const cy = ship.y + c.y
      if (x >= cx && x < cx + c.w && y >= cy && y < cy + c.h) {
        return {
          kind: "crate",
          index: i,
          x: (cx + c.w / 2) * this.scale,
          y: cy * this.scale,
        }
      }
    }
    const t = (x - ship.x - 8) / (SHIP_W - 16)
    if (t > 0 && t < 1 && y > ship.y + 48 && y < ship.y + SHIP_WATERLINE + 8) {
      return { kind: "whale" }
    }
    return y > this.horizon() ? { kind: "water" } : null
  }

  hover(index: number) {
    this.hovered = index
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
        // fainter behind the heading, where a star can read as punctuation
        const strength = this.narrow() || x < w * 0.55 ? 0.3 : 1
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
    const deepH = Math.ceil(h * 3)
    this.deep = paint(8, deepH, (x, y) => ramp(p.deep, y / deepH, 34, x, y))

    this.ship = buildShip(p.shipLight)
    this.turning = new ShipTurn(p.shipLight)
    this.puff = paint(90, 34, (x, y) => {
      const dx = (x - 45) / 45
      const dy = (y - 17) / 17
      const v = 1 - Math.hypot(dx, dy) + (fbm(x * 0.09, y * 0.16) - 0.5) * 0.9
      return v + dither(x, y) * 0.7 > 0.45 ? p.cloud : null
    })
    this.buoys = (["#a34c3d", "#4d7d62"] as const).map((hex) => {
      const c = rgb(hex)
      const tone = (k: number): RGB => [
        c[0] * p.shipLight[0] * k,
        c[1] * p.shipLight[1] * k,
        c[2] * p.shipLight[2] * k,
      ]
      const [canvas, ctx] = makeCanvas(17, 32)
      const rect = (x: number, y: number, w: number, h: number, k: number) => {
        ctx.fillStyle = css(tone(k))
        ctx.fillRect(x, y, w, h)
      }
      rect(7, 0, 3, 3, 1.7)
      for (let y = 3; y < 22; y++) {
        const half = 1 + Math.floor(y / 5)
        rect(8 - half, y, 1, 1, 0.8)
        rect(8 + half, y, 1, 1, 0.55)
        if (y % 6 === 3) rect(8 - half, y, half * 2, 1, 0.7)
      }
      rect(6, 7, 5, 6, 1.1)
      rect(1, 22, 15, 7, 1)
      rect(1, 22, 15, 1, 1.45)
      rect(11, 23, 5, 6, 0.65)
      rect(3, 29, 11, 3, 0.5)
      return canvas
    })
    this.landmarks.clear()
  }

  private landmark(port: number): LandmarkSprite {
    let sprite = this.landmarks.get(port)
    if (!sprite) {
      sprite = buildLandmark(PORTS[port].landmark, this.palette)
      this.landmarks.set(port, sprite)
    }
    return sprite
  }

  // --------------------------------------------------------------- layout

  private narrow() {
    return this.w < 320
  }

  /** How far into the turn, with a soft start and end. */
  private turn() {
    const t = this.turned
    return t * t * (3 - 2 * t)
  }

  private horizon() {
    // looking down from above pushes the horizon up the screen
    const level = this.narrow() ? 0.53 : 0.5
    return Math.round(
      this.h * (level + (0.13 - level) * this.turn()) - this.scrolled() * 0.35 - this.tip * 6,
    )
  }

  private waterline() {
    return Math.round(
      this.h * (this.narrow() ? 0.66 : 0.655) - this.scrolled() * 0.6 - this.tip * 16,
    )
  }

  private scrolled() {
    return this.scroll / this.scale
  }

  /** Screen row of the water surface the camera sinks through. */
  private surface() {
    return this.h + 6 - this.scrolled()
  }

  private shipBox(now: number) {
    const t = now / 1000
    const bob = this.still ? 0 : Math.sin(t * 1.1) * 1.6 + Math.sin(t * 0.47) * 1.1
    const centre = this.w * (this.narrow() ? 0.5 : 0.68)
    return {
      x: Math.round(
        centre - SHIP_W / 2 + this.speed * this.w * 0.02 - this.lean * 18,
      ),
      y: Math.round(this.waterline() - SHIP_WATERLINE + bob),
    }
  }

  /** Middle of the ship across the screen; it sails from the centre. */
  private shipMiddle(now: number) {
    const moored = this.shipBox(now).x + SHIP_W / 2
    return moored + (this.w / 2 - moored) * this.turn()
  }

  // ----------------------------------------------------------------- tick

  /** Pushes in while the ship is at speed. */
  private moveCamera() {
    const v = this.speed
    this.canvas.style.transform =
      v < 0.01 ? "" : `scale(${1 + v * 0.06})`
  }

  private step(now: number, dt: number) {
    const before = this.position
    if (this.voyage) {
      const t = clamp((now - this.voyage.start) / this.voyage.ms)
      this.position =
        this.voyage.from + (this.voyage.to - this.voyage.from) * ease(t)
      if (t >= 1) this.arrive()
    }
    const target = clamp((this.position - before) / Math.max(dt, 0.001), 0, 1.4)
    this.speed += (target - this.speed) * 0.25
    const turnBack = this.voyage
      ? now > this.voyage.start + this.voyage.ms - TURN_MS
      : true
    this.turned = clamp(this.turned + ((turnBack ? -1 : 1) * dt * 1000) / TURN_MS)
    // spread out, and only once the page has settled
    if (!this.turned && ++this.idle > 20 && this.idle % 3 === 0) this.turning.prepare()
    this.moveCamera()
    this.scroll += (window.scrollY - this.scroll) * 0.35
    if (Math.abs(window.scrollY - this.scroll) < 0.5) this.scroll = window.scrollY
    // drifts a little by itself, so there is depth without a pointer too
    const t = now / 1000
    this.lean += (this.pointer.x + Math.sin(t * 0.27) * 0.16 - this.lean) * 0.06
    this.tip += (this.pointer.y + Math.sin(t * 0.19 + 1) * 0.12 - this.tip) * 0.06

    const ship = this.shipBox(now)
    if (this.turned > 0) {
      this.particles = []
    } else if (this.speed > 0.08) {
      for (let i = 0; i < this.speed * 7; i++) {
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
    const surface = this.surface()
    if (surface > 0) {
      this.drawSky(now)
      this.drawWater(now)
      this.drawShip(now)
    }
    if (surface < this.h + 5) this.drawDeep(now, surface)
  }

  private drawSky(now: number) {
    const { aboveCtx: ctx, w, palette: p } = this
    const t = now / 1000
    const hz = this.horizon()
    ctx.fillStyle = css(p.sky[0][1])
    ctx.fillRect(0, 0, w, this.h)
    ctx.drawImage(this.sky, 0, hz - this.sky.height)

    // sun or moon
    const ox = Math.round(w * (this.narrow() ? 0.8 : 0.9) - this.lean * 4)
    const oy = Math.round(hz - this.h * (p.night ? 0.36 : 0.17) + this.tip * 4)
    const r = p.night ? 9 : 11
    for (const [grow, alpha] of [[16, 0.07], [9, 0.11], [4, 0.18]]) {
      ctx.fillStyle = css(p.orb, alpha)
      disc(ctx, ox, oy, r + grow)
    }
    // on phones it hangs behind the heading, so it is kept faint there
    ctx.fillStyle = css(this.narrow() && p.night ? mix(p.orb, p.sky[1][1], 0.6) : p.orb)
    disc(ctx, ox, oy, r)
    if (p.night) {
      ctx.fillStyle = css(mix(p.orb, p.sky[1][1], 0.3))
      disc(ctx, ox - 3, oy - 2, 2)
      disc(ctx, ox + 3, oy + 3, 1)
      disc(ctx, ox + 2, oy - 5, 1)
    }

    this.tile(this.clouds, this.position * 40 + t * 1.6 + this.lean * 7, hz - this.clouds.height - 14, ctx)
    this.tile(this.ridge, this.position * 60 + this.lean * 9, hz - 40, ctx)

    // further right on small laptops, clear of the heading
    const centre = w * (this.narrow() ? 0.55 : w < 430 ? 0.92 : 0.75)
    const here = Math.floor(this.position)
    // furthest first, so the coast being left passes in front
    for (const slot of [here + 1, here]) {
      const port = this.slots.get(slot)
      if (port === undefined) continue
      const ahead = slot - this.position
      const zoom = ahead > 0 ? 1 / (1 + ahead * 9) : 1 / (1 + ahead * 0.72)
      const alpha = ahead > 0 ? clamp((1 - ahead) * 3) : clamp(1 + (ahead + 0.3) * 2.6)
      if (alpha <= 0) continue
      const eye = w / 2
      const x = Math.round(
        eye +
          (centre - eye) * zoom -
          (LM_W / 2) * zoom +
          (ahead < 0 ? ahead * ahead * w * 2.2 : 0) -
          this.lean * 15,
      )
      const top = hz - LM_H * zoom
      const { image, beacons } = this.landmark(port)
      ctx.globalAlpha = alpha
      ctx.drawImage(image, x, Math.round(top), Math.round(LM_W * zoom), Math.ceil(LM_H * zoom))
      if (zoom > 0.5) {
        for (const b of beacons) this.drawBeacon(ctx, b, x, top, t, zoom)
      }
      ctx.globalAlpha = 1
    }
    this.drawMist(ctx, hz)
    this.drawPuffs(ctx, hz)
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

  /** Clouds the camera flies between; only there while under way. */
  private drawPuffs(ctx: Ctx, hz: number) {
    if (this.speed < 0.02) return
    for (let i = 0; i < 9; i++) {
      const depth = this.approach(i, 9)
      const zoom = 0.16 / depth
      if (zoom > 7) continue
      const side = i % 2 ? 1 : -1
      const x = this.w / 2 + side * (70 + hash(i, 101) * 120) * zoom
      const y = hz - (26 + hash(i, 102) * 50) * zoom
      ctx.globalAlpha = clamp(this.speed * 1.6) * clamp((1 - depth) * 4) * 0.7
      ctx.drawImage(this.puff, x - 45 * zoom, y - 17 * zoom, 90 * zoom, 34 * zoom)
    }
    ctx.globalAlpha = 1
  }

  /** Distance (0..1) to the i-th of n objects strung out along the course. */
  private approach(i: number, n: number) {
    const d = (i / n + hash(i, 100) * (0.4 / n) - this.position * 1.6) % 1
    return Math.max(0.015, d < 0 ? d + 1 : d)
  }

  /**
   * Channel markers: red to the left, green to the right. In port they mark the
   * way out to the horizon; under way the ship passes between them.
   */
  private drawBuoys(now: number, front: boolean) {
    const { ctx, palette: p } = this
    const hz = this.horizon()
    const wl = this.waterline()
    const docked = 1 - clamp(this.speed * 3)
    const turn = this.turn()
    for (let i = 9; i >= 0; i--) {
      const depth = this.approach(Math.floor(i / 2), 5)
      const zoom = 0.13 / depth
      const y = hz + 30 * (1 + turn * 1.5) * zoom
      if (y > wl !== front || y > this.h + 60) continue
      const side = i % 2 ? 1 : -1
      // moored to the left of the ship, where the water is open
      const x =
        this.w / 2 + (side * (92 - docked * 34 - turn * 26) - docked * 78 - this.lean * 24) * zoom
      // one drifting across the ship would show through it as it fades
      if (front && turn > 0 && Math.abs(x - this.shipMiddle(now)) < 88) continue
      const bob = Math.sin(now / (260 + docked * 500) + i) * zoom
      const width = 17 * zoom
      const height = 32 * zoom * (1 - turn * 0.3)
      const near = clamp(this.speed * 2) + docked * clamp((depth - 0.1) * 30)
      ctx.globalAlpha = clamp(near) * clamp((1 - depth) * 3)
      const top = y - height + bob
      ctx.drawImage(
        this.buoys[i % 2],
        Math.round(x - width / 2),
        Math.round(top),
        Math.max(2, Math.round(width)),
        Math.max(3, Math.round(height)),
      )
      ctx.fillStyle = css(p.foam, 0.5)
      ctx.fillRect(Math.round(x - width * 0.7), Math.round(y + bob), Math.round(width * 1.4), Math.max(1, Math.round(zoom)))
      if (p.night) {
        // lamp, its glow, and its light on the water
        const lit = 0.65 + 0.35 * Math.sin(now / 900 + i * 2)
        const size = Math.max(1, Math.round(zoom * 2))
        ctx.fillStyle = css(p.window, 0.13 * lit)
        disc(ctx, Math.round(x), Math.round(top), Math.round(2 + zoom * 5))
        ctx.fillStyle = css(p.window, 0.9 * lit)
        ctx.fillRect(Math.round(x - size / 2), Math.round(top - size / 2), size, size)
        for (let d = 2; d < 20 * zoom; d += 2) {
          ctx.fillStyle = css(p.window, 0.28 * lit * (1 - d / (20 * zoom)))
          const wave = Math.sin(d * 0.8 + now / 400) * (0.5 + d * 0.06)
          ctx.fillRect(Math.round(x + wave - size / 2), Math.round(y + 1 + d), size + 1, 1)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  /** Water rushing out from the vanishing point. */
  private drawRush(hz: number) {
    if (this.speed < 0.02) return
    const { ctx, w, h, palette: p } = this
    const drop = 5 + this.turn() * 9
    for (let i = 0; i < 170; i++) {
      const depth = Math.max(0.02, (hash(i, 111) - this.position * 2.4) % 1 + 1) % 1
      if (depth < 0.02) continue
      const across = (hash(i, 110) - 0.5) * w * 0.9
      const tail = Math.min(1, depth * (1 + this.speed * 0.22))
      const x0 = w / 2 + (across * 0.16) / depth
      const y0 = hz + drop / depth
      const x1 = w / 2 + (across * 0.16) / tail
      const y1 = hz + drop / tail
      if (y1 > h || x1 < 0 || x1 > w) continue
      const steps = Math.min(40, Math.max(1, Math.ceil(Math.max(Math.abs(x0 - x1), y0 - y1))))
      ctx.fillStyle = css(p.foam, clamp(this.speed) * (0.12 + 0.35 * (1 - depth)))
      const wide = depth < 0.1 ? 2 : 1
      for (let s = 0; s <= steps; s++) {
        ctx.fillRect(
          Math.round(x0 + ((x1 - x0) * s) / steps),
          Math.round(y0 + ((y1 - y0) * s) / steps),
          wide,
          1,
        )
      }
    }
  }

  private drawGulls(ctx: Ctx, t: number, hz: number) {
    if (this.palette.night) return
    ctx.fillStyle = css(this.palette.near)
    for (let i = 0; i < 6; i++) {
      const range = this.w + 60
      const x =
        ((((hash(i, 80) * range + t * (5 + hash(i, 81) * 5) - this.position * 200) %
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
    const { ctx, w, h, palette: p } = this
    const t = now / 1000
    const hz = this.horizon()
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

    // chop: short strokes that move faster towards the viewer
    const orb = w * (this.narrow() ? 0.8 : 0.9)
    for (let y = hz + 1; y < h; y += 2) {
      const near = (y - hz) / (h - hz)
      const travel = this.position * w * (0.25 + near * 0.35) + this.lean * (6 + near * 40)
      const cell = 14 + near * 46
      const count = Math.ceil(w / cell) + 2
      const offset = travel + t * (3 + near * 7) * (y % 4 === 1 ? 1 : -0.6)
      const first = Math.floor(offset / cell)
      for (let i = first; i < first + count; i++) {
        const seed = hash(i, y)
        if (seed < 0.35) continue
        const x = i * cell + seed * cell - offset
        const pulse = Math.sin(t * (1 + seed) + seed * 40)
        if (pulse < -0.2) continue
        const len = (2 + seed * 10) * (0.35 + near) * (1 + this.speed * 2.2)
        const toOrb = Math.max(0, 1 - Math.abs(x - orb) / (16 + near * 60))
        ctx.fillStyle =
          seed > 0.72
            ? css(p.sea[2][1], 0.16 + near * 0.3)
            : css(p.glint, 0.05 + near * 0.08 + toOrb * 0.6)
        ctx.fillRect(Math.round(x), y, Math.ceil(len), 1)
      }
    }

    this.drawRush(hz)
    this.drawBuoys(now, false)

    for (const r of this.ripples) {
      const size = 2 + r.age * 26
      ctx.fillStyle = css(p.foam, 0.65 * (1 - r.age / 1.6))
      ring(ctx, r.x, r.y, size, size * 0.3)
      if (r.age > 0.25) ring(ctx, r.x, r.y, size * 0.55, size * 0.17)
    }
  }

  /** Under way: the ship from above, foam along its sides and a wake astern. */
  private drawShipAhead(now: number) {
    const { ctx, palette: p } = this
    const t = now / 1000
    const turn = this.turn()
    const view = viewAt(turn)
    const mixed = (a: number, b: number) => a + (b - a) * turn
    const x = this.shipMiddle(now) + Math.sin(t * 1.3) * 3 * turn
    const y =
      mixed(this.waterline(), this.h * (this.narrow() ? 0.6 : 0.66)) +
      Math.sin(t * 2.1) * 1.5 * turn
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
    this.drawBuoys(now, true)
  }

  /** The ship mirrored below the waterline, broken up by the ripples. */
  private drawReflection(now: number, strength: number) {
    if (strength <= 0) return
    const { ctx } = this
    const t = now / 1000
    const box = this.shipBox(now)
    const wl = this.waterline()
    for (let d = 0; d < SHIP_WATERLINE; d++) {
      const src = SHIP_WATERLINE - 1 - d
      ctx.globalAlpha = 0.42 * Math.max(0, 1 - d / 82) * strength
      const shift = Math.sin(d * 0.6 + t * 2.2) * (0.8 + d * 0.05)
      ctx.drawImage(this.ship, 0, src, SHIP_W, 1, Math.round(box.x + shift), wl + d, SHIP_W, 1)
    }
    ctx.globalAlpha = 1
  }

  private drawShip(now: number) {
    if (this.turned > 0) return this.drawShipAhead(now)
    const { ctx, palette: p } = this
    const t = now / 1000
    const box = this.shipBox(now)
    const wl = this.waterline()

    this.drawReflection(now, 1)

    // the hull showing through the surface
    for (let d = 0; d < SHIP_H - SHIP_WATERLINE; d++) {
      ctx.globalAlpha = 0.62 * (1 - d / 42)
      const shift = Math.sin(d * 0.7 + t * 2) * 1.2
      ctx.drawImage(
        this.ship, 0, SHIP_WATERLINE + d, SHIP_W, 1,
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
      ctx.drawImage(this.ship, x, 0, 6, rows, box.x + x, y, 6, rows)
    }

    const crate = CRATES[this.hovered]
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
    this.drawBuoys(now, true)
  }

  private drawDeep(now: number, surface: number) {
    const { ctx, w, h, palette: p } = this
    const t = now / 1000
    const wave = (x: number) =>
      Math.round(
        surface + Math.sin(x * 0.045 + t * 1.5) * 2.2 + Math.sin(x * 0.11 - t * 2) * 1.1,
      )
    const max = this.deep.height
    for (let x = 0; x < w; x += 4) {
      const top = wave(x)
      const from = Math.max(0, top)
      const src = Math.min(max - 1, from - top)
      const rows = Math.min(h - from, max - src)
      if (rows <= 0) continue
      ctx.drawImage(this.deep, x & 4, src, 4, rows, x, from, 4, rows)
      if (from + rows < h) {
        ctx.fillStyle = css(p.deep[2][1])
        ctx.fillRect(x, from + rows, 4, h - from - rows)
      }
      if (top >= 0) {
        ctx.fillStyle = css(p.foam, 0.7)
        ctx.fillRect(x, top, 4, 1)
      }
    }

    // light falling from the surface
    const fade = clamp(1 + surface / (h * 1.6))
    if (fade > 0) {
      for (let i = 0; i < 6; i++) {
        const x0 = hash(i, 60) * w * 1.2 + Math.sin(t * 0.25 + i) * 14
        const width = 10 + hash(i, 61) * 26
        const from = Math.max(0, Math.ceil(surface))
        ctx.fillStyle = css(p.glint, 0.055 * fade)
        for (let y = from; y < h; y += 2) {
          const d = y - surface
          ctx.fillRect(Math.round(x0 - d * 0.42), y, width + d * 0.12, 2)
        }
      }
    }

    for (let i = 0; i < 70; i++) {
      const depth = 0.4 + hash(i, 52) * 0.6
      const y =
        ((((hash(i, 51) * h - this.scrolled() * depth + t * 2 * depth) % h) + h) % h)
      if (y < surface + 4) continue
      const x = (hash(i, 50) * w + Math.sin(t * 0.4 + i) * 6 + w) % w
      ctx.fillStyle = css(p.foam, 0.12 + depth * 0.25)
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
    }

    // a school of fish crossing behind the page
    ctx.fillStyle = css(mix(p.deep[0][1], p.foam, 0.3), 0.8)
    const lead = ((t * 13) % (w + 160)) - 40
    for (let i = 0; i < 26; i++) {
      const y = surface + h * 0.42 + hash(i, 41) * 46 + Math.sin(t * 1.3 + i) * 3
      if (y < surface + 5) continue
      const x = Math.round(lead - hash(i, 40) * 90)
      const Y = Math.round(y)
      ctx.fillRect(x, Y, 4, 1)
      ctx.fillRect(x + 1, Y + 1, 2, 1)
      ctx.fillRect(x - 1, Y + (Math.sin(t * 9 + i) > 0 ? 1 : -1), 1, 1)
    }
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
