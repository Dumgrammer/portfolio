import * as THREE from "three"
import { CUP, findPath, isFree, SEATS, seatSpots, SITS, type PlaceId, type SeatId, type Sit } from "./layout"
import { STANDING, type Hand, type Pose } from "./karl"

type Spot = [number, number]
/** What Karl is, for whoever moves Karl. */
export type Walker = {
  spot: Spot
  facing: number
  path: Spot[]
}
type Seat = { thing: THREE.Object3D; at: Spot; facing: number; lift: number }
/**
 * What Karl is doing, in this order: walks to the seat, takes hold of it, brings it along, lets it slide under,
 * sits down, moves in, and is there. Then back out, and up.
 */
type Act = "none" | "fetch" | "grab" | "bring" | "place" | "down" | "in" | "there" | "out" | "up"
const LONG: Partial<Record<Act, number>> = { grab: 0.4, place: 0.5, down: 0.55, in: 0.75, out: 0.55, up: 0.45 }
/** How far to the side Karl faces while getting on the chair, so the face is seen. */
const OPEN = 0.95

const ease = (t: number) => t * t * (3 - 2 * t)
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** The short way round from one direction to another. */
const round = (from: number, to: number) => ((((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
const ahead = ([x, z]: Spot, facing: number, by: number): Spot => [x + Math.sin(facing) * by, z + Math.cos(facing) * by]
const apart = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Sitting down to the computer, the log, and coffee, on a seat that Karl brings along. */
export class Sitting {
  /** What Karl sits at, or is about to. */
  place: PlaceId | null = null
  private act: Act = "none"
  private t = 0
  private seats: Record<SeatId, Seat>
  private seat: Seat
  private id: SeatId = "chair"
  private sit!: Sit
  /** Which way Karl faces while getting on and off. */
  private exit = 0
  /** Where the seat, or Karl, was when this act began. */
  private from = { at: [0, 0] as Spot, facing: 0, spot: [0, 0] as Spot, look: 0, down: 0 }
  private down = 0
  private busy = 0
  private clock = 0
  private hold = new THREE.Vector3()
  private held = 0
  /** The hand it is held with, the one on the side of whoever is watching: 0 is the right one. */
  private side: 0 | 1 = 0
  private cupAt = new THREE.Vector3(...CUP)
  private pose: Pose = { ...STANDING, hands: [null, null] }

  constructor(private me: Walker, private back: (high: number) => number, things: Record<SeatId, THREE.Object3D>, private cup: THREE.Object3D) {
    const make = (id: SeatId): Seat => ({ thing: things[id], at: [...SEATS[id].home], facing: SEATS[id].facing, lift: 0 })
    this.seats = { chair: make("chair"), stool: make("stool") }
    this.seat = this.seats.chair
    this.show()
  }

  /** Whether Karl is moved from here rather than by keys and paths. */
  get active() {
    return this.act !== "none"
  }
  get fetching() {
    return this.act === "fetch"
  }
  /** Off the feet, or on the way there or back. */
  get seated() {
    return this.act === "down" || this.act === "in" || this.act === "there" || this.act === "out" || this.act === "up"
  }
  isAt(id: PlaceId) {
    return this.place === id && this.act === "there"
  }

  private begin(act: Act) {
    this.act = act
    this.t = 0
    this.from = { at: [...this.seat.at], facing: this.seat.facing, spot: [...this.me.spot], look: this.me.facing, down: this.down }
    // nothing walks into a seat that stands, and Karl can walk through the one in hand
    seatSpots[this.id] = act === "grab" || act === "bring" || act === "place" || this.seated ? null : [...this.seat.at]
  }

  private pick(id: PlaceId) {
    const sit = SITS[id]!
    this.place = id
    this.sit = sit
    this.id = sit.seat
    this.seat = this.seats[sit.seat]
  }
  private get final() {
    const { at } = this.sit
    const [x, z] = LOOKS[this.place!]!
    return Math.atan2(x - at[0], z - at[1])
  }
  private get reach() {
    return this.back(SEATS[this.id].high)
  }

  /** Goes to sit at a place. */
  go(id: PlaceId) {
    const { me } = this
    // from one end of the desk to the other on the chair
    if (this.act === "there" && SITS[id]!.seat === this.id) {
      this.pick(id)
      this.begin("in")
      return
    }
    this.pick(id)
    const { out, facing, via } = this.sit
    const { at } = this.seat
    this.exit = facing ?? (at[0] <= out[0] + 0.05 ? OPEN : -OPEN)
    const near = apart(at, out) < 0.25
    if (near) me.path = findPath(me.spot, ahead(out, this.exit, this.reach))
    else {
      // take hold of it on the side it is brought to
      const [gx, gz] = via ?? ahead(out, this.exit, this.reach)
      const way = Math.atan2(gx - at[0], gz - at[1])
      const turns = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI]
      const spots = turns.map((a) => ahead(at, way + a, SEATS[this.id].trail))
      me.path = findPath(me.spot, spots.find((s) => isFree(...s)) ?? spots[0])
    }
    this.begin("fetch")
  }

  /** Is simply sitting there. */
  put(id: PlaceId) {
    if (this.place !== id) this.clear()
    this.pick(id)
    this.exit = this.sit.facing ?? OPEN
    this.seat.at = [...this.sit.at]
    this.seat.facing = this.me.facing = this.final
    this.seat.lift = 0
    this.down = this.busy = 1
    this.begin("there")
    this.settle()
    this.show()
  }

  /** Is simply not sitting any more; the seat stands where Karl would have left it. */
  clear() {
    if (this.act === "none") return
    if (this.seated) this.seat.at = [...this.sit.out]
    this.stop()
    this.down = this.busy = this.held = 0
    this.show()
  }

  /** Gets up, or lets go; `active` stays true until that is done. */
  leave() {
    const { act } = this
    if (act === "none" || act === "out" || act === "up") return
    if (act === "in" || act === "there") this.begin("out")
    else if (act === "down") this.begin("up")
    else this.stop()
  }
  private stop() {
    this.act = "none"
    this.place = null
    seatSpots[this.id] = [...this.seat.at]
  }

  /** The feet go where the seat goes. */
  private settle() {
    this.me.spot = ahead(this.seat.at, this.me.facing, this.reach)
  }

  /** One step; true when Karl has just sat down to it. */
  step(dt: number): boolean {
    const { me, seat } = this
    this.clock += dt
    const long = LONG[this.act]
    if (long) this.t = Math.min(1, this.t + dt / long)
    const k = ease(this.t)
    const done = this.t === 1
    const { from } = this
    let there = false
    switch (this.act) {
      case "none":
        break
      case "fetch":
        if (me.path.length) break
        this.begin(apart(seat.at, this.sit.out) < 0.25 ? "place" : "grab")
        break
      case "grab": {
        this.side = this.sit.out[0] > seat.at[0] ? 0 : 1
        // turns to it; its back comes round to the hand
        const to = Math.atan2(seat.at[0] - me.spot[0], seat.at[1] - me.spot[1])
        me.facing = from.look + round(from.look, to) * k
        seat.facing = from.facing + round(from.facing, to) * k
        this.held = k
        if (!done) break
        this.begin("bring")
        const goal = ahead(this.sit.out, this.exit, this.reach)
        const { via } = this.sit
        me.path = via ? [...findPath(me.spot, via), ...findPath(via, goal)] : findPath(me.spot, goal)
        break
      }
      case "bring": {
        const far = apart(me.spot, seat.at)
        const { trail } = SEATS[this.id]
        const way = Math.atan2(seat.at[0] - me.spot[0], seat.at[1] - me.spot[1])
        if (far > trail) seat.at = ahead(me.spot, way, trail)
        seat.facing += round(seat.facing, way) * Math.min(1, dt * 10)
        if (!me.path.length) this.begin("place")
        break
      }
      case "place": {
        const { out } = this.sit
        me.facing = from.look + round(from.look, this.exit) * k
        const goal = ahead(out, this.exit, this.reach)
        me.spot = [mix(from.spot[0], goal[0], k), mix(from.spot[1], goal[1], k)]
        // round behind Karl, never through
        const start = Math.atan2(from.at[0] - goal[0], from.at[1] - goal[1])
        const way = start + round(start, this.exit + Math.PI) * k
        seat.at = ahead(goal, way, mix(apart(from.at, goal), this.reach, k))
        seat.facing = from.facing + round(from.facing, this.exit) * k
        this.held = Math.min(this.held, 1 - ease(clamp(this.t * 1.8)))
        if (done) this.begin("down")
        break
      }
      case "down":
        this.down = mix(from.down, 1, k)
        if (done) this.begin("in")
        break
      case "in": {
        const { at } = this.sit
        // along the desk it goes a little way out and back in
        const slide = apart(from.at, at) > 0.9 ? Math.sin(Math.PI * k) * 0.22 : 0
        seat.at = [mix(from.at[0], at[0], k), mix(from.at[1], at[1], k) + slide]
        seat.facing = me.facing = from.look + round(from.look, this.final) * k
        this.settle()
        if (done) {
          this.begin("there")
          this.clock = 0
          there = true
        }
        break
      }
      case "there":
        break
      case "out": {
        const { out } = this.sit
        seat.at = [mix(from.at[0], out[0], k), mix(from.at[1], out[1], k)]
        seat.facing = me.facing = from.look + round(from.look, this.exit) * k
        this.settle()
        if (done) this.begin("up")
        break
      }
      case "up":
        this.down = from.down * (1 - k)
        if (done) this.stop()
        break
    }
    // what is carried is off the floor
    const up = this.id === "stool" && (this.act === "grab" || this.act === "bring") ? 0.2 * this.held : 0
    for (const s of Object.values(this.seats)) s.lift += ((s === seat ? up : 0) - s.lift) * (1 - Math.exp(-dt * 12))
    if (this.act !== "grab" && this.act !== "bring" && this.act !== "place") this.held = Math.max(0, this.held - dt * 4)
    this.busy = clamp(this.busy + (this.act === "there" ? dt * 2.5 : -dt * 5))
    this.show()
    return there
  }

  private show() {
    for (const { thing, at, facing, lift } of Object.values(this.seats)) {
      thing.position.set(at[0], 0.02 + lift, at[1])
      // modeled facing away from the viewer
      thing.rotation.y = facing + Math.PI
    }
  }

  /** How Karl holds the body; `mouth` is where the cup goes. */
  hands(mouth: THREE.Vector3): Pose {
    const { pose, down, busy, clock, me } = this
    pose.sit = down
    pose.high = SEATS[this.id].high
    pose.lean = pose.nod = 0
    pose.shuffle = (this.act === "in" || this.act === "out") ? Math.sin(Math.PI * this.t) : 0
    pose.hands = [null, null]
    const put = (side: 0 | 1, at: THREE.Vector3, w: number, palm = 0) => (pose.hands[side] = { at, w, palm } satisfies Hand)
    if (this.held > 0) {
      // the back of the chair, or the edge of the stool
      const [x, z] = this.seat.at
      const way = Math.atan2(me.spot[0] - x, me.spot[1] - z)
      const [hx, hz] = ahead([x, z], way, this.id === "chair" ? 0.33 : 0.2)
      this.hold.set(hx, this.id === "chair" ? 1.04 : 0.6 + this.seat.lift, hz)
      put(this.side, this.hold, this.held * ease(clamp((apart(me.spot, [hx, hz]) - 0.16) / 0.14)))
    }
    const w = ease(busy)
    let sip = 0
    if (w > 0 && this.place) {
      if (this.place === "computer") {
        const tap = (by: number) => Math.max(0, Math.sin(clock * 11 + by)) * 0.022
        put(0, new THREE.Vector3(-0.05, 0.93 + tap(0), -2.52), w, 1)
        put(1, new THREE.Vector3(-0.33, 0.93 + tap(2.2), -2.5), w, 1)
        pose.lean = 0.12 * w
      } else if (this.place === "log") {
        // writing along a line, and back to the start of the next
        const line = (clock * 0.45) % 1
        const along = line < 0.85 ? line / 0.85 : 1 - (line - 0.85) / 0.15
        put(0, new THREE.Vector3(1.17 + along * 0.13, 0.94 + Math.sin(clock * 19) * 0.004, -2.55 + Math.sin(clock * 23) * 0.004), w, 0.6)
        put(1, new THREE.Vector3(0.9, 0.93, -2.52), w, 1)
        pose.lean = 0.16 * w
        pose.nod = 0.3 * w
      } else {
        // a sip now and then
        const t = clock % 6.5
        sip = ease(clamp((t - 1.1) / 0.9)) * (1 - ease(clamp((t - 3.1) / 0.9))) * w
        const by = ahead([0, 0], me.facing, -0.075)
        const hand = this.cupAt.clone().add(new THREE.Vector3(by[0], 0.055, by[1] + 0.045))
        put(1, hand, w * ease(clamp(t / 0.7)) * (1 - ease(clamp((t - 4.4) / 0.8))))
        pose.nod = -0.1 * sip
      }
    }
    this.cupAt.set(...CUP).lerp(mouth, sip)
    this.cupAt.y += Math.sin(Math.PI * sip) * 0.06
    this.cup.position.copy(this.cupAt)
    this.cup.rotation.set(0, 0, 0)
    this.cup.rotateOnAxis(new THREE.Vector3(Math.cos(me.facing), 0, -Math.sin(me.facing)), -0.55 * clamp(sip * 2 - 1))
    return pose
  }
}

/** What is looked at from each seat. */
const LOOKS: Partial<Record<PlaceId, Spot>> = { computer: [-0.22, -2.97], log: [1.1, -2.74], contact: [-3.55, 0.65] }
