import * as THREE from "three"
import { cel } from "./paint"
import { Gait } from "./gait"
import { Rig } from "./rig"

const ease = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number) => Math.min(1, Math.max(0, x))
/** How long a wave takes. */
const WAVE = 2.8
/** The arms are modeled held out by this much (`SPREAD` in `art/karl.py`). */
const SPREAD = 0.6

/**
 * A hand that is on something: where the wrist goes, how much (0 to 1), how far the palm is turned down, and how far the fingers close.
 * Round a thing, it also points `along` and the palm `faces` some way, and the elbow goes towards `elbow`.
 */
export type Hand = { at: THREE.Vector3; w: number; palm: number; grip?: number; along?: THREE.Vector3; faces?: THREE.Vector3; elbow?: THREE.Vector3 }
/**
 * What else the body does, each from 0 to 1: how far it has sat down on something `high`, is crouching, or is down
 * on the right knee. `back` walks backward, in short steps. It leans forward and looks down by an angle. Then the right hand and the left.
 */
export type Pose = { sit: number; high: number; crouch: number; kneel: number; lean: number; nod: number; shuffle: number; back: boolean; hands: [Hand | null, Hand | null] }
export const STANDING: Pose = { sit: 0, high: 0.5, crouch: 0, kneel: 0, lean: 0, nod: 0, shuffle: 0, back: false, hands: [null, null] }
/** Where the hips and the ankles go, from where they are while standing: up, and ahead. */
/** How long a step backward is, next to one ahead. */
const SHORT = 0.45
const CROUCH = { hips: [-0.32, -0.12] }
const KNEEL = { hips: [-0.447, -0.115], ankles: [[0.07, -0.59], [0, 0.17]], toes: 1.25 }
/** From the top of a seat to the hip on it. */
const CUSHION = 0.085

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Karl: the model from `art/karl.py`, and how it moves. Faces +z, stands on y = 0. */
export class Karl {
  group = new THREE.Group()
  private rig: Rig
  private gait: Gait
  /** How a leg hangs at rest: how high the hip is, and which way the thigh and the shin lean. */
  private rest: { hip: number; thigh: number; shin: number }
  private heading = 0
  private bank = 0
  /** Where in the stride: 0 to 1, from one landing of the right foot to the next. */
  private stride = 0
  private pace = 0
  private speed = 0
  private wave = 0
  private legs: [number, number]

  constructor(model: THREE.Group) {
    const plain = cel({ vertexColors: true, side: THREE.DoubleSide })
    plain.defines = { ...plain.defines, CLEAR_FACE: "" }
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isMesh) return
      m.material = plain
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
    })
    this.rig = new Rig(model, { armR: SPREAD, armL: -SPREAD })
    const [hip, knee, ankle] = ["legR", "shinR", "footR"].map((n) => this.rig.where(n))
    this.gait = new Gait(Math.hypot(knee.y - hip.y, knee.z - hip.z), Math.hypot(ankle.y - knee.y, ankle.z - knee.z))
    this.legs = [Math.hypot(knee.y - hip.y, knee.z - hip.z), Math.hypot(ankle.y - knee.y, ankle.z - knee.z)]
    this.rest = { hip: hip.y, thigh: Math.atan2(knee.z - hip.z, hip.y - knee.y), shin: Math.atan2(ankle.z - knee.z, knee.y - ankle.y) }
    this.group.add(model)
  }

  /** Raises a hand for a moment. */
  greet() {
    this.wave = WAVE
  }

  /** How the legs are on a seat this high, and how far the hips are behind and under where they are standing. */
  private folded(high: number) {
    const [a, b] = this.legs
    const { hip, thigh, shin } = this.rest
    const ankle = hip - a * Math.cos(thigh) - b * Math.cos(shin)
    const back = -0.06
    const up = Math.acos(clamp((high + CUSHION - ankle - b * Math.cos(back)) / a))
    return { thigh: up, shin: back }
  }
  private behind(thigh: number, shin: number) {
    const [a, b] = this.legs
    const { rest } = this
    return {
      z: a * (Math.sin(rest.thigh) - Math.sin(thigh)) + b * (Math.sin(rest.shin) - Math.sin(shin)),
      y: a * (Math.cos(thigh) - Math.cos(rest.thigh)) + b * (Math.cos(shin) - Math.cos(rest.shin)),
    }
  }
  /** How far the feet are ahead of the middle of a seat this high. */
  ahead(high: number) {
    const { thigh, shin } = this.folded(high)
    return -this.behind(thigh, shin).z - 0.03
  }
  /** The thigh and the shin for hips and an ankle that have moved this far from standing, up and ahead; the knee goes ahead. */
  private leg([hy, hz]: number[], [fy, fz]: number[], from: { thigh: number; shin: number } = this.rest) {
    const [a, b] = this.legs
    const down = a * Math.cos(from.thigh) + b * Math.cos(from.shin) + hy - fy
    const ahead = a * Math.sin(from.thigh) + b * Math.sin(from.shin) + fz - hz
    const d = Math.min(a + b - 1e-6, Math.hypot(down, ahead))
    const thigh = Math.atan2(ahead, down) + Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))))
    return { thigh, shin: Math.atan2(ahead - a * Math.sin(thigh), down - a * Math.cos(thigh)) }
  }
  private sink(leg: { thigh: number; shin: number }, crouch: number) {
    return this.leg(CROUCH.hips.map((v) => v * crouch), [0, 0], leg)
  }
  /** The middle of the lips. */
  lips() {
    return this.rig.near("head", 0, -0.014, 0.112)
  }

  /** `speed` is in units a second. */
  update(time: number, dt: number, speed: number, pose: Pose = STANDING) {
    const { rig, gait, rest } = this
    const going = speed > 0.05
    // the first step starts with the feet side by side, as they are
    if (going && this.pace < 0.02) this.stride = 0.24
    this.pace += ((going ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * (going ? 9 : 7)))
    if (going) this.speed += (speed - this.speed) * (1 - Math.exp(-dt * 12))
    const p = this.pace
    if (going) for (let i = 0; i < 3; i++) this.stride = (this.stride + (pose.back ? -1 / SHORT : 1) * (dt * speed) / 3 / gait.length(this.stride) + 1) % 1
    const turn = this.stride * Math.PI * 2
    const breath = Math.sin(time * 1.9)
    const still = 1 - p
    // doing something else lets the hand down, from as high as it is
    if (going || pose.sit || pose.hands[0] || pose.hands[1]) this.wave = Math.min(this.wave, WAVE - this.wave, 0.385)
    // weight shifts from one foot to the other while standing
    const { sit } = pose
    const [crouch, kneel] = [pose.crouch * (1 - sit), pose.kneel * (1 - sit)]
    const lean = Math.sin(time * 0.55) * still * (1 - Math.max(sit, crouch, kneel))
    const seat = this.folded(pose.high)
    const seated = this.behind(mix(rest.thigh, seat.thigh, sit), mix(rest.shin, seat.shin, sit))
    const low = {
      y: seated.y + CROUCH.hips[0] * crouch + KNEEL.hips[0] * kneel,
      z: seated.z + CROUCH.hips[1] * crouch + KNEEL.hips[1] * kneel,
    }
    // forward on the way down and up, for balance
    const bow = Math.sin(Math.PI * sit) * 0.42 + pose.lean

    this.wave = Math.max(0, this.wave - dt)
    const up = this.wave > 0 ? ease(clamp(this.wave * 2.6)) * ease(clamp((WAVE - this.wave) * 2.6)) * still * (1 - pose.sit) : 0

    // leans into a turn
    const m = this.group.matrixWorld.elements
    const heading = Math.atan2(m[8], m[10])
    const rate = dt > 0 ? (((heading - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / dt : 0
    this.heading = heading
    this.bank += (Math.max(-0.13, Math.min(0.13, rate * this.speed * 0.045)) * p - this.bank) * (1 - Math.exp(-dt * 6))
    this.group.rotation.z = -this.bank

    const rise = (gait.height(this.stride) - rest.hip) * (pose.back ? p * SHORT : p) + breath * 0.0015
    // the hips go over the foot that stands, drop a little on the other side, and turn with the legs
    const over = Math.sin(turn)
    const twist = Math.cos(turn) * 0.11 * p
    const drop = -over * 0.045 * p
    const shift = -over * 0.02 * p
    const tilt = 0.035 * p
    rig.move("hips", lean * 0.008 + shift, rise + low.y, low.z)
    rig.turn("hips", tilt * 0.5, twist, drop + lean * 0.012)
    // the shoulders go the other way, and a moment later
    const late = (by: number) => Math.cos(turn - by)
    const nod = Math.cos(2 * turn - 0.6)
    const counter = 0.13 * p
    rig.turn("spine", bow * 0.6 + tilt * 0.3 + breath * 0.006 * still, -twist - late(0.12) * counter * 0.4, -drop * 0.75 - lean * 0.012)
    rig.turn("chest", bow * 0.4 + breath * 0.014 * still + tilt * 0.2 + nod * 0.008 * p, -late(0.22) * counter * 0.6, -drop * 0.6 - up * 0.03)
    // the head stays level and looks ahead, and into the turn
    const ahead = this.bank * 1.6
    rig.turn("neck", pose.nod * 0.4 - bow * 0.35 - tilt * 0.45 - nod * 0.005 * p, ahead * 0.35 + late(0.18) * counter * 0.45, drop * 0.2)
    rig.turn("head", pose.nod * 0.6 - bow * 0.35 - tilt * 0.45 - Math.cos(2 * turn - 1.4) * 0.008 * p - breath * 0.01 * still, ahead * 0.65 + late(0.3) * counter * 0.45, drop * 0.15 + this.bank * 0.5 + lean * 0.02 + up * 0.045)

    ;(["R", "L"] as const).forEach((k, i) => {
      const sign = i ? 1 : -1
      const t = this.stride + i * 0.5
      const step = gait.pose(t)
      // the feet shuffle while the seat is pulled in
      const shuffle = pose.shuffle * Math.sin(time * 13 + i * Math.PI)
      // one foot goes back and the other ahead on the way down to a knee, each lifted a little
      const [fy, fz] = KNEEL.ankles[i]
      const bent = this.leg([low.y - CROUCH.hips[0] * crouch, low.z - CROUCH.hips[1] * crouch], [fy * kneel + Math.sin(Math.PI * kneel) * 0.04, fz * kneel])
      const by = pose.back ? p * SHORT : p
      const hung = { thigh: mix(bent.thigh, step.thigh, by), shin: mix(bent.shin, step.thigh - step.knee, by) }
      // crouching bends the knees over feet that stay where they are, walking or not
      const held = crouch ? this.sink(hung, crouch) : hung
      const thigh = held.thigh + shuffle * 0.04
      const shin = held.shin + shuffle * 0.16
      // the feet point ahead and come down nearly in one line, whatever the hips do
      rig.turn(`leg${k}`, -(thigh - rest.thigh) - tilt * 0.5, -twist, -drop - shift - sign * 0.022 * p - lean * 0.012)
      rig.turn(`shin${k}`, thigh - rest.thigh - (shin - rest.shin), 0, 0)
      rig.turn(`foot${k}`, shin - rest.shin - step.foot * by + (i ? 0 : KNEEL.toes * kneel), 0, 0)

      // arms swing from the shoulder against the legs; elbows and hands trail behind
      const swing = (by: number) => -Math.cos(t * Math.PI * 2 - by)
      const raised = i ? 0 : up
      const free = 1 - raised
      const arm = 0.02 + swing(0.15) * 0.36
      const elbow = 0.24 + swing(0.6) * 0.14
      rig.turn(`arm${k}`, (0.13 * still - arm * p) * free - raised * 0.16, 0, sign * (0.02 + breath * 0.008 + 0.03 * p) * free - raised * 0.3)
      // a small wave: elbow by the side, forearm folded up, the palm turned to whoever is looking, and only the hand moves
      const to = Math.sin(time * 7.5)
      const fold = ease(clamp(raised * 1.7))
      rig.turn(`fore${k}`, mix(-0.36, -elbow, p) * free, -sign * 0.08 * p * free - fold * 0.75, -fold * (2.5 + raised * to * 0.035), "ZYX")
      rig.turn(`hand${k}`, -swing(1.1) * 0.14 * p * free, -raised * 0.8, raised * (0.16 - Math.sin(time * 7.5 - 0.5) * 0.17), "ZYX")
      rig.turn(`fingers${k}`, 0, 0, -sign * mix(0.3 * free, 1.15, (pose.hands[i]?.grip ?? 0) * (pose.hands[i]?.w ?? 0)))
    })
    if (!sit && !pose.hands[0] && !pose.hands[1]) return
    this.group.updateMatrixWorld(true)
    pose.hands.forEach((hand, i) => {
      const k = i ? "L" : "R"
      const out = new THREE.Vector3(i ? 0.6 : -0.6, -1, -0.25).applyQuaternion(this.group.quaternion)
      const reach = ({ at, w, palm, along, faces, elbow }: Hand) =>
        rig.reach([`arm${k}`, `fore${k}`, `hand${k}`], at, elbow ?? out, (i ? 1 : -1) * palm * (Math.PI / 2), w, along && faces && { fingers: `fingers${k}`, along, palm: faces })
      // on a seat the hands rest on the thighs, unless there is something to do
      if (sit) {
        const [hip, knee] = [`leg${k}`, `shin${k}`].map((n) => rig.bone(n).getWorldPosition(new THREE.Vector3()))
        reach({ at: hip.lerp(knee, 0.52).setY(hip.y + 0.12), w: sit * sit, palm: 1 })
      }
      if (hand?.w) reach(hand)
    })
  }
}
