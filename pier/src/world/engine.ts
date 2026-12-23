import * as THREE from "three"
import { prefersReducedMotion } from "@/motion"
import { Air } from "./air"
import { harbor } from "./harbor"
import { Ink } from "./ink"
import { Karl } from "./karl"
import { Breach } from "./breach"
import { canStep, CARGO, DECK, findPath, heightAt, PLACES, placeOf, ROOM, zoneOf, type PlaceId, type Zone } from "./layout"
import { loadModels, type Models } from "./models"
import { room } from "./room"
import { Ship } from "./ship"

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

/** How fast Karl goes, in units a second. */
const WALK = 1.5
const JOG = 2.9

type Shot = { eye: THREE.Vector3; look: THREE.Vector3 }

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
  private held = new Set<string>()
  private path: [number, number][] = []
  private errand: PlaceId | null = null
  private near: PlaceId | null = null
  private zone: Zone = "room"
  private spot: [number, number] = [0.75, 0.6]
  private facing = 0
  private speed = 0
  private jogs = false
  private shot: Shot
  private night: number
  private nightGoal: number
  private closed = 0
  private aside = 0
  private talking = false
  private reading = false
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

  static async create(canvas: HTMLCanvasElement, night: boolean, events: WorldEvents) {
    return new World(canvas, night, events, await loadModels())
  }

  private constructor(private canvas: HTMLCanvasElement, night: boolean, private events: WorldEvents, models: Models) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.ink = new Ink(this.renderer)
    this.night = this.nightGoal = night ? 1 : 0
    this.karl = new Karl(models.karl)
    this.ship = new Ship(this.air.glowing("#3b6170", "#ffc873"), this.air.glowing("#fbeec4", "#ffd07a"))
    this.room = room(models.room, this.air)
    this.breach = new Breach(models.whale)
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

  /** Walks up to a place and does what is done there. */
  goTo(id: PlaceId) {
    const place = placeOf(id)
    this.events.onWalk()
    if (this.still) {
      this.put(id)
      this.events.onReach(id)
      return
    }
    this.path = findPath(this.spot, place.stand)
    this.errand = id
  }
  /** Is simply there. */
  put(id: PlaceId) {
    const { stand, look } = placeOf(id)
    this.path = []
    this.errand = null
    this.spot = [...stand]
    this.facing = Math.atan2(look[0] - stand[0], look[1] - stand[1])
    this.shot = this.frame()
  }
  isAt(id: PlaceId) {
    const { stand } = placeOf(id)
    return Math.hypot(stand[0] - this.spot[0], stand[1] - this.spot[1]) < 1.2
  }

  private onKey = (e: KeyboardEvent) => {
    if (this.reading || e.metaKey || e.ctrlKey || e.altKey) return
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

  private onTap = (e: MouseEvent) => {
    if (this.reading) return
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
    this.errand = null
    this.path = findPath(this.spot, [goal.x, goal.z])
    if (this.still && this.path.length) this.spot = this.path[this.path.length - 1]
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

  /** Where the camera belongs right now. */
  private frame(): Shot {
    const [x, z] = this.spot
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
      const fx = tall ? x : 0.3 + x * 0.3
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
      const dt = Math.min(0.05, (now - this.last) / 1000)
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
      this.path = []
      this.errand = null
      const n = Math.hypot(dx, dz)
      pace = this.gather(JOG, dt)
      const [sx, sz] = [(dx / n) * pace * dt, (dz / n) * pace * dt]
      const [x, z] = this.spot
      if (canStep(x, z, x + sx, z + sz)) this.spot = [x + sx, z + sz]
      // along the wall rather than stuck to it
      else if (sx && canStep(x, z, x + sx, z)) this.spot = [x + sx, z]
      else if (sz && canStep(x, z, x, z + sz)) this.spot = [x, z + sz]
      else pace = 0
      this.turn(dx, dz, dt)
    } else if (this.path.length) {
      const total = this.path.reduce((sum, p, i) => sum + Math.hypot(p[0] - (i ? this.path[i - 1] : this.spot)[0], p[1] - (i ? this.path[i - 1] : this.spot)[1]), 0)
      // far off is a jog, close by a walk, and the last steps are slower
      this.jogs = this.jogs ? total > 0.9 : total > 2.6
      pace = Math.min(this.gather(this.jogs ? JOG + Math.min(0.5, total * 0.05) : WALK, dt), 0.5 + Math.sqrt(total * 9))
      let left = pace * dt
      while (left > 0 && this.path.length) {
        const [nx, nz] = this.path[0]
        const [x, z] = this.spot
        const d = Math.hypot(nx - x, nz - z)
        if (d > 0.001) this.turn(nx - x, nz - z, dt)
        if (d <= left) {
          this.spot = [nx, nz]
          this.path.shift()
        } else this.spot = [x + ((nx - x) / d) * left, z + ((nz - z) / d) * left]
        left -= d
      }
    } else if (this.errand) {
      const { look } = placeOf(this.errand)
      const [x, z] = this.spot
      if (this.turn(look[0] - x, look[1] - z, dt) < 0.12) {
        const id = this.errand
        this.errand = null
        this.events.onReach(id)
      }
    } else if (this.talking) this.turn(0.12, 1, dt)
    this.speed = pace
  }

  /** Picks up speed, or slows down. */
  private gather(goal: number, dt: number) {
    return this.speed + Math.max(-9 * dt, Math.min(8 * dt, goal - this.speed))
  }

  /** Turns towards a direction; returns how far there is still to go. */
  private turn(dx: number, dz: number, dt: number) {
    const off = ((Math.atan2(dx, dz) - this.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    this.facing += off * Math.min(1, dt * 11)
    return Math.abs(off)
  }

  private draw(dt: number) {
    this.time += dt
    this.walk(dt)
    const [x, z] = this.spot
    const zone = zoneOf(x, z)
    if (zone !== this.zone) {
      this.zone = zone
      this.events.onZone(zone)
    }

    this.karl.group.position.set(x, heightAt(x, z) + 0.02, z)
    this.karl.group.rotation.y = this.facing
    this.karl.update(this.time, dt, this.speed, this.talking ? 0.16 : 0)

    // the house closes behind whoever leaves it
    const goal = zone === "room" ? 0 : 1
    this.closed += (goal - this.closed) * (this.still ? 1 : 1 - Math.exp(-dt * 7))
    const { front } = this.room
    front.visible = this.closed > 0.02
    front.scale.y = Math.max(0.01, this.closed)

    const want = this.frame()
    const ease = this.still ? 1 : 1 - Math.exp(-dt * 2.6)
    this.shot.eye.lerp(want.eye, ease)
    this.shot.look.lerp(want.look, ease)
    // the camera leans a little after the pointer
    const depth = this.shot.eye.distanceTo(this.shot.look)
    const slow = 1 - Math.exp(-dt * 3.5)
    this.drift = this.drift.map((d, i) => d + (this.pointer[i] - d) * slow)
    this.camera.position.copy(this.shot.eye)
    this.camera.position.x += this.drift[0] * depth * 0.035
    this.camera.position.y -= this.drift[1] * depth * 0.02
    this.camera.lookAt(this.shot.look)
    const [w, h] = this.size
    this.aside += ((this.reading && w > 1000 ? Math.min(336, w * 0.24) : 0) - this.aside) * ease
    if (this.aside > 0.5) this.camera.setViewOffset(w, h, this.aside, 0, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateMatrixWorld()

    this.air.update(this.still ? 0 : this.time, this.night, new THREE.Vector3(x + (zone === "room" ? 0 : 4), 0, zone === "room" ? 0 : -5))
    this.ship.update(this.still ? 3 : this.time, this.night)
    this.room.update(this.still ? 3 : this.time)
    if (!this.still) this.breach.update(dt, () => this.beyond())

    this.name(zone)
    this.ink.render(this.scene, this.camera, this.still ? 0 : Math.floor(this.time * 2.5) % 3)
  }

  /** Puts the name tags over their places, and finds the nearest. */
  private name(zone: Zone) {
    let near: PlaceId | null = null
    let least = 1.6
    const at = new THREE.Vector3()
    const [w, h] = this.size
    for (const place of PLACES) {
      const tag = this.tags.get(place.id)
      const shown = place.zone === zone && !this.talking
      if (shown) {
        const from = place.id === "aboard" ? [13.05, -1.6] : place.id === "ashore" ? [13.05, -6.2] : place.id === "out" ? [4.4, -0.75] : place.id === "in" ? [6, -0.75] : place.stand
        const d = Math.hypot(from[0] - this.spot[0], from[1] - this.spot[1])
        if (d < least) {
          least = d
          near = place.id
        }
      }
      if (!tag) continue
      at.set(...place.mark)
      // over Karl's head rather than across it
      if (this.near === place.id) at.y = Math.max(at.y, heightAt(...this.spot) + 2.35)
      at.project(this.camera)
      let sx = ((at.x + 1) / 2) * w
      let sy = ((1 - at.y) / 2) * h
      // these wait at the edge of the screen, over the floor, while they are out of view
      const beyond = shown && PINNED.has(place.id) && (sx < 0 || sx > w)
      const edge = beyond ? (sx < 0 ? "left" : "right") : ""
      if (tag.dataset.edge !== edge) tag.dataset.edge = edge
      if (beyond) sy = h * 0.74
      const seen = shown && (beyond || (sx > 0 && sx < w && sy > 0 && sy < h))
      if (seen) {
        const half = tag.offsetWidth / 2 + 6
        sx = Math.min(w - half, Math.max(half, sx))
        sy = Math.max(sy, tag.offsetHeight + 4)
      }
      tag.style.visibility = seen ? "visible" : "hidden"
      if (seen) tag.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`
    }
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
