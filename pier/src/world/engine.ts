import * as THREE from "three"
import { prefersReducedMotion } from "@/motion"
import { Air } from "./air"
import { harbor } from "./harbor"
import { Ink } from "./ink"
import { Karl } from "./karl"
import { Breach } from "./breach"
import { besides, canStep, CARGO, DECK, findPath, heightAt, PLACES, placeOf, REACH, ROOM, round, SCREEN, SITS, TOUCHES, WAYS, zoneOf, type PlaceId, type Zone } from "./layout"
import { loadModels, loadScreen, type Models } from "./models"
import { room } from "./room"
import { Ship } from "./ship"
import { Sitting, type Walker } from "./sitting"

export type WorldEvents = {
  /** What Karl is standing next to. */
  onNear: (id: PlaceId | null) => void
  /** Karl has walked up to something that was picked. */
  onReach: (id: PlaceId) => void
  onZone: (zone: Zone) => void
  /** Karl set off, on keys or a tap. */
  onWalk: () => void
}

/** What can be tapped besides the name tags: middle and size. */
const HITS: Partial<Record<PlaceId, [[number, number, number], [number, number, number]]>> = {
  about: [[-1.7, 2.16, -3.5], [1.4, 1.1, 0.3]],
  projects: [[-3.25, 1.1, -3.35], [1.4, 2.2, 0.5]],
  log: [[1.12, 0.9, -2.7], [0.8, 0.25, 0.6]],
  contact: [[-3.55, 0.6, 0.65], [1.1, 1.2, 1.1]],
  computer: [[-0.22, 1.2, -3.05], [0.94, 0.72, 0.5]],
  lamp: [[1.92, 1.3, -3.05], [0.6, 0.9, 0.6]],
  out: [[5.1, 1.2, -0.75], [0.4, 2.4, 1.5]],
  lantern: [[10.2, 0.6, 3.3], [0.7, 1.2, 0.7]],
  ...Object.fromEntries(
    (["experience", "stack", "certifications", "achievements"] as const).map((id, i) => [
      id,
      [[CARGO.x + CARGO.length * (i + 0.5), DECK + CARGO.height / 2, CARGO.z], [CARGO.length, CARGO.height, CARGO.depth]],
    ]),
  ),
}

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
}

/** Always within reach: the ways to somewhere else, and what people come for. */
const PINNED = new Set<PlaceId>(["out", "in", "aboard", "ashore", "projects"])

/** A name tag on screen: the middle of its lower edge, its size, and who gives way to whom. */
type Tag = { id: PlaceId; tag: HTMLElement; x: number; y: number; wide: number; high: number; rank: number }
/** Between two tags, with the slate side of each. */
const TAG_GAP = 13

/** How fast Karl walks, in units a second. */
const EASY = 1.45
/** Backward, with the stool in hand. */
const DRAG = 0.85
const BRISK = 1.9
/** Which way Karl faces while saying hello: three quarters to the camera, with the waving arm in front. */
const HELLO = 0.6
/** Seconds it takes to go into the screen of the computer, or back out of it. */
const DIVE = 1.5

type Shot = { eye: THREE.Vector3; look: THREE.Vector3 }

/** A way that ends `by` earlier. */
function short(from: [number, number], path: [number, number][], by: number): [number, number][] {
  const out = [...path]
  let left = by
  while (out.length) {
    const [x, z] = out[out.length - 1]
    const [px, pz] = out[out.length - 2] ?? from
    const d = Math.hypot(x - px, z - pz)
    if (d > left) {
      out[out.length - 1] = [x + ((px - x) / d) * left, z + ((pz - z) / d) * left]
      break
    }
    left -= d
    out.pop()
  }
  return out
}

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** The room, the pier, and the ship, with Karl walking around in them. */
export class World {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(34, 1, 0.3, 400)
  private ink: Ink
  private air = new Air()
  private karl: Karl
  private ship: Ship
  private breach: Breach
  private room: ReturnType<typeof room>
  private tags = new Map<PlaceId, HTMLElement>()
  /** How far each tag is from where it would be, to leave room for the others. */
  private moved = new Map<PlaceId, number>()
  private held = new Set<string>()
  private errand: PlaceId | null = null
  private near: PlaceId | null = null
  private zone: Zone = "room"
  private me: Walker = { spot: [0.75, 0.6], facing: HELLO, path: [] }
  private sitting: Sitting
  /** Where to go once Karl is up again. */
  private next: (() => void) | null = null
  /** A lamp Karl is about to switch, and for how long that has been done. */
  private touch: { id: PlaceId; done: number } | null = null
  /** The lamp Karl has a hand near, how far down or over Karl is for it, and how far the hand is on it. */
  private bend: { id: PlaceId; low: number; hand: number } = { id: "lamp", low: 0, hand: 0 }
  private speed = 0
  private shot: Shot
  private night: number
  private nightGoal: number
  private closed = 0
  private aside = 0
  private talking = false
  private reading = false
  /** On the way into the computer (1) or out of it (-1), how far, and where it started. */
  private dive: { way: 1 | -1; t: number; from: Shot } | null = null
  private over = false
  private left = false
  private size = [1, 1]
  /** Where the pointer is, -1 to 1 each way, and how far the camera has followed. */
  private pointer = [0, 0]
  private drift = [0, 0]
  private lag = 16
  private sharp = 1.75
  private time = 0
  private last = 0
  private raf = 0
  private still = prefersReducedMotion()
  private stop = new AbortController()

  /** `harborDark`: whether the 3D harbor will open at night, for the computer that shows it. */
  static async create(canvas: HTMLCanvasElement, night: boolean, harborDark: boolean, events: WorldEvents) {
    const [models, shown] = await Promise.all([loadModels(), loadScreen(harborDark)])
    return new World(canvas, night, shown, events, models)
  }

  private constructor(private canvas: HTMLCanvasElement, night: boolean, shown: THREE.Texture, private events: WorldEvents, models: Models) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.ink = new Ink(this.renderer)
    this.night = this.nightGoal = night ? 1 : 0
    this.karl = new Karl(models.karl)
    this.ship = new Ship(this.air.glowing("#3b6170", "#ffc873"), this.air.glowing("#fbeec4", "#ffd07a"))
    this.room = room(models.room, this.air, shown)
    this.breach = new Breach(models.whale)
    this.sitting = new Sitting(this.me, (high) => this.karl.ahead(high), this.room.things, this.room.cup)
    this.scene.add(this.air.group, harbor(this.air), this.ship.group, this.breach.group, this.room.group, this.karl.group)
    this.resize()
    this.shot = this.frame()

    const { signal } = this.stop
    window.addEventListener("resize", this.resize, { signal })
    window.addEventListener("keydown", this.onKey, { signal })
    window.addEventListener("keyup", (e) => this.held.delete(e.code), { signal })
    window.addEventListener("blur", () => this.held.clear(), { signal })
    if (!this.still) {
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "mouse") this.pointer = [(e.clientX / this.size[0]) * 2 - 1, (e.clientY / this.size[1]) * 2 - 1]
      }
      window.addEventListener("pointermove", onMove, { signal })
    }
    window.addEventListener("pointermove", this.onOver, { signal })
    canvas.addEventListener("click", this.onTap, { signal })
    document.addEventListener("visibilitychange", () => (document.hidden ? this.pause() : this.play()), { signal })
    this.play()
  }

  /** The element that names a place; it is kept over the place on screen. */
  setTag(id: PlaceId, el: HTMLElement | null) {
    if (el) this.tags.set(id, el)
    else this.tags.delete(id)
  }
  setNight(night: boolean) {
    this.nightGoal = night ? 1 : 0
    // a view transition is already fading between the two
    this.night = this.nightGoal
    this.draw(0)
  }
  /** Close up on Karl, who says hello. */
  setTalking(on: boolean) {
    if (on && !this.talking) {
      this.karl.greet()
      this.talking = true
      this.shot = this.frame()
    }
    this.talking = on
  }
  /** A page lies over the right of the screen. */
  setReading(on: boolean) {
    this.reading = on
    this.held.clear()
  }

  /** Goes to a place and does what is done there. Whatever is within reach is done from where Karl stands. */
  goTo(id: PlaceId) {
    if (this.dive) return
    this.events.onWalk()
    // asked again on the way: no more waiting
    if (this.still || (this.errand === id && this.sitting.active)) {
      this.put(id)
      this.arrive(id)
      return
    }
    if (this.sitting.isAt(id)) return this.arrive(id)
    const sits = SITS[id]
    if (this.sitting.active && !(sits && this.sitting.isAt(this.sitting.place!) && SITS[this.sitting.place!]!.seat === sits.seat)) {
      this.getUp(() => this.goTo(id))
      return
    }
    this.errand = id
    this.touch = null
    if (sits) return this.sitting.go(id)
    const { stand } = placeOf(id)
    const touch = TOUCHES[id]
    // near enough to put a hand on it
    if (touch) this.me.path = findPath(this.me.spot, besides(touch, this.me.spot))
    else if (!WAYS.has(id) && this.isAt(id)) this.me.path = []
    else this.me.path = WAYS.has(id) ? findPath(this.me.spot, stand) : short(this.me.spot, findPath(this.me.spot, stand), 0.6)
  }
  /** Off the seat first, if Karl is on one, and then on. */
  private getUp(next: () => void) {
    this.errand = null
    this.me.path = []
    this.sitting.leave()
    this.next = next
  }
  private arrive(id: PlaceId) {
    if (id === "computer" && !this.still) {
      this.dive = { way: 1, t: 0, from: { eye: this.shot.eye.clone(), look: this.shot.look.clone() } }
      this.over = false
    } else this.events.onReach(id)
  }
  /** Is simply there. */
  put(id: PlaceId) {
    const { stand, look } = placeOf(id)
    this.me.path = []
    this.errand = this.next = this.touch = null
    this.bend.low = this.bend.hand = 0
    if (SITS[id]) {
      this.sitting.put(id)
      this.shot = this.frame()
      return
    }
    this.sitting.clear()
    this.me.spot = [...stand]
    this.me.facing = Math.atan2(look[0] - stand[0], look[1] - stand[1])
    this.shot = this.frame()
  }
  /** At the desk, coming back out of the computer. */
  leaveScreen() {
    this.put("computer")
    this.left = false
    this.aside = 0
    this.dive = this.still ? null : { way: -1, t: 0, from: this.frame() }
    this.draw(0)
  }
  isAt(id: PlaceId) {
    if (SITS[id]) return this.sitting.isAt(id)
    const { stand } = placeOf(id)
    return Math.hypot(stand[0] - this.me.spot[0], stand[1] - this.me.spot[1]) <= REACH
  }

  private onKey = (e: KeyboardEvent) => {
    if (this.reading || this.dive || e.metaKey || e.ctrlKey || e.altKey) return
    const on = e.target as HTMLElement
    if (KEYS[e.code]) {
      e.preventDefault()
      this.held.add(e.code)
      this.events.onWalk()
    } else if (this.near && !e.repeat && (e.code === "KeyE" || ((e.code === "Enter" || e.code === "Space") && !on.closest("a, button")))) {
      e.preventDefault()
      this.goTo(this.near)
    }
  }

  /** What is under the pointer, and the ray that found it. */
  private pick(e: MouseEvent) {
    const r = this.canvas.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera)
    const hit = new THREE.Vector3()
    let picked: PlaceId | null = null
    let least = Infinity
    for (const [id, [mid, size]] of Object.entries(HITS) as [PlaceId, [[number, number, number], [number, number, number]]][]) {
      const zone = placeOf(id).zone
      if ((zone === "room") !== (this.zone === "room")) continue
      const box = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...mid), new THREE.Vector3(...size))
      if (ray.ray.intersectBox(box, hit) && hit.distanceTo(ray.ray.origin) < least) {
        least = hit.distanceTo(ray.ray.origin)
        picked = id
      }
    }
    return { picked, ray }
  }

  /** The computer lights up under a mouse, since it is the one thing here that leads out of the world. */
  private onOver = (e: PointerEvent) => {
    const free = e.pointerType === "mouse" && this.zone === "room" && !this.reading && !this.dive
    const tag = this.tags.get("computer")
    this.over = free && (e.target === this.canvas ? this.pick(e).picked === "computer" : !!tag?.contains(e.target as Node))
    this.canvas.style.cursor = this.over ? "pointer" : ""
    tag?.toggleAttribute("data-over", this.over)
  }

  private onTap = (e: MouseEvent) => {
    if (this.reading || this.dive) return
    const { picked, ray } = this.pick(e)
    if (picked) return this.goTo(picked)
    // the floor: the deck if it is in front, else the planks
    const plane = (y: number) => ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3())
    const deck = plane(DECK)
    const low = plane(0)
    const goal = deck && deck.z < -5.2 && deck.z > -8 && deck.x > 11 && deck.x < 26.5 ? deck : low
    if (!goal || (goal === low && low.z < -5)) return
    if (this.zone === "room") {
      goal.x = Math.min(goal.x, 7)
      goal.z = Math.min(ROOM.z1 - 0.4, goal.z)
    }
    this.events.onWalk()
    const walk = () => {
      this.errand = this.touch = null
      this.me.path = findPath(this.me.spot, [goal.x, goal.z])
      if (this.still && this.me.path.length) this.me.spot = this.me.path[this.me.path.length - 1]
    }
    if (this.sitting.active) this.getUp(walk)
    else walk()
  }

  /** Draws fewer pixels where the full number is too slow. */
  private pacing(ms: number) {
    this.lag += (Math.min(ms, 100) - this.lag) * 0.04
    if (this.lag < 30 || this.sharp <= 1) return
    this.sharp = Math.max(1, this.sharp - 0.25)
    this.lag = 16
    this.resize()
  }

  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const ratio = Math.min(window.devicePixelRatio || 1, this.sharp, w * h > 2.2e6 ? 1.25 : 1.75)
    this.size = [w, h]
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    this.ink.resize(w, h, ratio)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  /** Right in front of the computer, with nothing but its screen in view. */
  private atScreen(): Shot {
    const { x, y, z, w, h, lean, yaw } = SCREEN
    const look = new THREE.Vector3(x, y, z)
    const half = Math.tan((this.camera.fov * Math.PI) / 360)
    const back = Math.min(h / 2 / half, w / 2 / half / this.camera.aspect) * 0.995
    const out = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(lean, yaw, 0, "YXZ"))
    return { eye: out.multiplyScalar(back).add(look), look }
  }

  /** Where the camera belongs right now. */
  private frame(): Shot {
    const [x, z] = this.me.spot
    const y = heightAt(x, z)
    const aspect = this.size[0] / this.size[1]
    const tall = aspect < 1
    const v = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c)
    if (this.talking) {
      const back = tall ? 4.6 : 3.5
      // low, with the window and the sea beside Karl; on a phone, room for the wave
      return { eye: v(x + 0.55, y + 1.42, z + back), look: v(x + (tall ? -0.08 : 0.4), y + (tall ? 0.98 : 1.03), z) }
    }
    const back = tall ? 1.12 : Math.max(1, 1.45 / aspect)
    const zone = zoneOf(x, z)
    if (zone === "room") {
      // not so far left that it looks along the wall, where the ink breaks up
      const fx = tall ? Math.max(-2.6, x) : 0.3 + x * 0.3
      if (this.errand === "computer") {
        // already on its way there while Karl walks over
        return { eye: v(-0.1, 2.35, 5.2 * back), look: v(-0.2, 1.3, -2.6) }
      }
      return { eye: v(fx, 3.9, 11.9 * back), look: v(fx, tall ? 1.9 : 1.55, -1) }
    }
    if (zone === "deck") {
      const fx = tall ? x : x + (18.4 - x) * 0.2
      return { eye: v(fx, 6.1, 5.6 * back), look: v(fx, 3.75, -8.5) }
    }
    const fx = tall ? x + 0.6 : x + (16.8 - x) * 0.42
    return { eye: v(fx, 6.6, 17 * back + z * 0.3), look: v(fx, 2.75, -5) }
  }

  /** A spot at sea that is seen through the window from here; from outside, one behind the ship. */
  private beyond(): [number, number] {
    if (this.zone !== "room") return [this.zone === "deck" ? 4 : 5, -34]
    const eye = this.shot.eye
    const z = -30
    return [eye.x + ((3.15 - eye.x) * (eye.z - z)) / (eye.z - ROOM.z0) - 0.3, z]
  }

  private play() {
    if (this.raf) return
    this.last = performance.now()
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick)
      // the first frame may be stamped before the clock was read
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000))
      this.pacing(now - this.last)
      this.last = now
      this.draw(dt)
    }
    this.raf = requestAnimationFrame(tick)
  }
  private pause() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  /** One step: by the keys if any are down, else along the path. */
  private walk(dt: number) {
    let dx = 0
    let dz = 0
    for (const k of this.held) {
      dx += KEYS[k][0]
      dz += KEYS[k][1]
    }
    let pace = 0
    if (dx || dz) {
      this.me.path = []
      this.errand = this.next = this.touch = null
      this.sitting.leave()
    }
    if (this.bend.low > 0.05 && (dx || dz || this.me.path.length)) {
      // up first
    } else if ((dx || dz) && !this.sitting.active) {
      const n = Math.hypot(dx, dz)
      pace = this.gather(BRISK, dt)
      let past: [number, number] | null = null
      const [sx, sz] = [(dx / n) * pace * dt, (dz / n) * pace * dt]
      const [x, z] = this.me.spot
      if (canStep(x, z, x + sx, z + sz)) this.me.spot = [x + sx, z + sz]
      // round a seat, and along the wall, rather than stuck to it
      else if ((past = round(x, z, sx, sz))) this.me.spot = past
      else if (sx && canStep(x, z, x + sx, z)) this.me.spot = [x + sx, z]
      else if (sz && canStep(x, z, x, z + sz)) this.me.spot = [x, z + sz]
      else pace = 0
      this.turn(dx, dz, dt)
    } else if (this.me.path.length) {
      const total = this.me.path.reduce((sum, p, i) => sum + Math.hypot(p[0] - (i ? this.me.path[i - 1] : this.me.spot)[0], p[1] - (i ? this.me.path[i - 1] : this.me.spot)[1]), 0)
      // brisk when it is far, easy when it is close, and slower for the last steps
      pace = Math.min(this.gather(this.sitting.dragging ? DRAG : this.sitting.active && !this.sitting.fetching ? EASY * 0.8 : total > 2.2 ? BRISK : EASY, dt), 0.5 + Math.sqrt(total * 9))
      let left = pace * dt
      while (left > 0 && this.me.path.length) {
        const [nx, nz] = this.me.path[0]
        const [x, z] = this.me.spot
        const d = Math.hypot(nx - x, nz - z)
        if (d > 0.001) this.turn(nx - x, nz - z, dt)
        if (d <= left) {
          this.me.spot = [nx, nz]
          this.me.path.shift()
        } else this.me.spot = [x + ((nx - x) / d) * left, z + ((nz - z) / d) * left]
        left -= d
      }
    } else if (this.errand && !this.sitting.active) {
      const touch = TOUCHES[this.errand]
      const look = touch ? [touch.at[0], touch.at[2]] : placeOf(this.errand).look
      const [x, z] = this.me.spot
      if (this.turn(look[0] - x, look[1] - z, dt) < 0.12) {
        const id = this.errand
        this.errand = null
        if (TOUCHES[id]) this.touch = { id, done: 0 }
        else this.arrive(id)
      }
    } else if (this.talking) this.turn(Math.sin(HELLO), Math.cos(HELLO), dt)
    this.speed = pace
    if (this.sitting.step(dt)) {
      const id = this.sitting.place!
      this.errand = null
      this.arrive(id)
    }
    if (this.next && !this.sitting.active) {
      const go = this.next
      this.next = null
      go()
    }
    // down to it, then the hand, and back the other way round
    const { touch, bend } = this
    if (touch) bend.id = touch.id
    const to = (v: number, on: boolean, long: number) => Math.min(1, Math.max(0, v + (on ? dt : -dt) / long))
    bend.low = to(bend.low, !!touch || bend.hand > 0.4, 0.5)
    bend.hand = to(bend.hand, !!touch && bend.low > 0.65, 0.35)
    if (touch && bend.hand === 1) {
      if (!touch.done) this.events.onReach(touch.id)
      touch.done += dt
      if (touch.done > 0.3) this.touch = null
    }
  }

  /** Goes on into the computer or out of it; returns how far in the view is, 0 to 1. */
  private plunge(dt: number) {
    if (!this.dive) return 0
    const { way, from } = this.dive
    const t = (this.dive.t = Math.min(1, this.dive.t + dt / DIVE))
    const into = smooth(way > 0 ? t : 1 - t)
    const to = this.atScreen()
    this.shot.eye.lerpVectors(from.eye, to.eye, into)
    this.shot.look.lerpVectors(from.look, to.look, into)
    // over the shoulder of whoever sits there
    const over = Math.sin(Math.PI * into ** 1.6)
    this.shot.eye.x += over * 0.6
    this.shot.eye.y += over * 0.25
    if (t === 1 && way < 0) this.dive = null
    else if (t === 1 && !this.left) {
      this.left = true
      this.events.onReach("computer")
    }
    return into
  }

  /** Picks up speed, or slows down. */
  private gather(goal: number, dt: number) {
    return this.speed + Math.max(-9 * dt, Math.min(8 * dt, goal - this.speed))
  }

  /** Turns towards a direction; returns how far there is still to go. */
  private turn(dx: number, dz: number, dt: number) {
    const off = ((Math.atan2(dx, dz) - this.me.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    this.me.facing += off * Math.min(1, dt * 11)
    return Math.abs(off)
  }

  private draw(dt: number) {
    this.time += dt
    this.walk(dt)
    const [x, z] = this.me.spot
    const zone = zoneOf(x, z)
    if (zone !== this.zone) {
      this.zone = zone
      this.events.onZone(zone)
    }

    this.karl.group.position.set(x, heightAt(x, z) + 0.02, z)
    this.karl.group.rotation.y = this.me.facing
    const pose = this.sitting.hands(this.karl.lips())
    const { id, low, hand } = this.bend
    if (low > 0) {
      const { at, out, kneel, lean } = TOUCHES[id]!
      const down = smooth(low)
      pose.kneel = kneel * down
      pose.lean += lean * down
      pose.nod += 0.15 * down
      // the wrist is a hand's length short of it
      const far = Math.hypot(x - at[0], z - at[2])
      const by = (out + 0.075) / far
      if (hand > 0) pose.hands[0] = { at: new THREE.Vector3(at[0] + (x - at[0]) * by, at[1], at[2] + (z - at[2]) * by), w: smooth(hand), palm: 0.3 }
    }
    this.karl.update(this.time, dt, this.speed, pose)

    // the house closes behind whoever leaves it
    const goal = zone === "room" ? 0 : 1
    this.closed += (goal - this.closed) * (this.still ? 1 : 1 - Math.exp(-dt * 7))
    const { front } = this.room
    front.visible = this.closed > 0.02
    front.scale.y = Math.max(0.01, this.closed)

    const ease = this.still ? 1 : 1 - Math.exp(-dt * 2.6)
    const into = this.plunge(dt)
    if (!this.dive) {
      const want = this.frame()
      this.shot.eye.lerp(want.eye, ease)
      this.shot.look.lerp(want.look, ease)
    }
    // the camera leans a little after the pointer
    const depth = this.shot.eye.distanceTo(this.shot.look)
    const slow = 1 - Math.exp(-dt * 3.5)
    this.drift = this.drift.map((d, i) => d + (this.pointer[i] - d) * slow)
    this.camera.position.copy(this.shot.eye)
    this.camera.position.x += this.drift[0] * depth * 0.035 * (1 - into)
    this.camera.position.y -= this.drift[1] * depth * 0.02 * (1 - into)
    this.camera.lookAt(this.shot.look)
    const [w, h] = this.size
    this.aside += ((this.reading && w > 1000 ? Math.min(336, w * 0.24) : 0) - this.aside) * ease
    if (this.aside > 0.5) this.camera.setViewOffset(w, h, this.aside, 0, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateMatrixWorld()
    // the view ends up where Karl's head is
    this.karl.group.visible = !this.dive || this.camera.position.distanceTo(this.karl.lips()) > 0.62

    this.air.update(this.still ? 0 : this.time, this.night, new THREE.Vector3(x + (zone === "room" ? 0 : 4), 0, zone === "room" ? 0 : -5))
    this.ship.update(this.still ? 3 : this.time, this.night)
    this.room.light(!this.dive && (this.over || this.near === "computer"), into > 0)
    this.room.update(this.still ? 3 : this.time)
    if (!this.still) this.breach.update(dt, () => this.beyond())

    this.name(zone, dt)
    this.ink.render(this.scene, this.camera, this.still ? 0 : Math.floor(this.time * 2.5) % 3)
  }

  /**
   * Keeps the name tags off each other. The one Karl is next to stays, then those over their places, and those that
   * wait at the edge give way first, since they can be at any height.
   */
  private spread(seen: Tag[], h: number, dt: number) {
    const placed: { l: number; r: number; t: number; b: number }[] = []
    for (const { id, tag, x, y, wide, high, rank } of seen.sort((a, b) => a.rank - b.rank)) {
      const now = this.moved.get(id)
      const [l, r] = [x - wide / 2, x + wide / 2]
      const beside = placed.filter((p) => l < p.r + TAG_GAP && r > p.l - TAG_GAP)
      const free = (off: number) => {
        const b = y + off
        return b - high > 4 && b < h - 4 && !beside.some((p) => b - high < p.b + TAG_GAP - 0.5 && b > p.t - TAG_GAP + 0.5)
      }
      const cost = (off: number) => Math.abs(off) * (off > 0 && rank === 1 ? 1.6 : 1) - (now !== undefined && Math.sign(now) === Math.sign(off) ? 12 : 0)
      const goal = [0, ...beside.flatMap((p) => [p.t - TAG_GAP - y, p.b + TAG_GAP + high - y])].filter(free).sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : cost(a) - cost(b)))[0] ?? 0
      const off = now === undefined || this.still ? goal : now + (goal - now) * (1 - Math.exp(-dt * 14))
      this.moved.set(id, off)
      placed.push({ l, r, t: y + goal - high, b: y + goal })
      tag.style.transform = `translate(${x.toFixed(1)}px, ${(y + off).toFixed(1)}px) translate(-50%, -100%)`
    }
  }

  /** Puts the name tags over their places, and finds the nearest. */
  private name(zone: Zone, dt: number) {
    let near: PlaceId | null = null
    let least = REACH
    const at = new THREE.Vector3()
    const [w, h] = this.size
    const seen: Tag[] = []
    for (const place of PLACES) {
      const tag = this.tags.get(place.id)
      const shown = place.zone === zone && !this.talking && !this.dive
      if (shown) {
        const from = place.id === "aboard" ? [13.05, -1.6] : place.id === "ashore" ? [13.05, -6.2] : place.id === "out" ? [4.4, -0.75] : place.id === "in" ? [6, -0.75] : place.stand
        const d = Math.hypot(from[0] - this.me.spot[0], from[1] - this.me.spot[1])
        if (d < least) {
          least = d
          near = place.id
        }
      }
      if (!tag) continue
      at.set(...place.mark)
      // over Karl's head rather than across it
      if (this.near === place.id) at.y = Math.max(at.y, heightAt(...this.me.spot) + 2.35)
      at.project(this.camera)
      let sx = ((at.x + 1) / 2) * w
      let sy = ((1 - at.y) / 2) * h
      // these wait at the edge of the screen, over the floor, while they are out of view
      const beyond = shown && PINNED.has(place.id) && (sx < 0 || sx > w)
      const edge = beyond ? (sx < 0 ? "left" : "right") : ""
      if (tag.dataset.edge !== edge) tag.dataset.edge = edge
      if (beyond) sy = h * 0.74
      const inView = shown && (beyond || (sx > 0 && sx < w && sy > 0 && sy < h))
      tag.style.visibility = inView ? "visible" : "hidden"
      if (!inView) {
        this.moved.delete(place.id)
        continue
      }
      const [wide, high] = [tag.offsetWidth, tag.offsetHeight]
      sx = Math.min(w - wide / 2 - 6, Math.max(wide / 2 + 6, sx))
      seen.push({ id: place.id, tag, x: sx, y: Math.max(sy, high + 4), wide, high, rank: this.near === place.id ? 0 : beyond ? 2 : 1 })
    }
    this.spread(seen, h, dt)
    if (this.sitting.place && this.sitting.isAt(this.sitting.place) && near) near = this.sitting.place
    if (near !== this.near) {
      this.near = near
      this.events.onNear(near)
    }
  }

  dispose() {
    this.pause()
    this.stop.abort()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.geometry.dispose()
      for (const material of [m.material].flat()) {
        ;(material as THREE.MeshToonMaterial).map?.dispose()
        material.dispose()
      }
    })
    this.ink.dispose()
    this.renderer.dispose()
  }
}
