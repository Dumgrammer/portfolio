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
  private glance = 0

  constructor(model: THREE.Group) {
    const plain = cel({ vertexColors: true, side: THREE.DoubleSide })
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
    this.rest = { hip: hip.y, thigh: Math.atan2(knee.z - hip.z, hip.y - knee.y), shin: Math.atan2(ankle.z - knee.z, knee.y - ankle.y) }
    this.group.add(model)
  }

  /** Raises a hand for a moment. */
  greet() {
    this.wave = WAVE
  }

  /** `speed` is in units a second; `glance` turns the head. */
  update(time: number, dt: number, speed: number, glance = 0) {
    const { rig, gait, rest } = this
    const going = speed > 0.05
    // the first step starts with the feet side by side, as they are
    if (going && this.pace < 0.02) this.stride = 0.24
    this.pace += ((going ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * (going ? 9 : 7)))
    if (going) this.speed += (speed - this.speed) * (1 - Math.exp(-dt * 12))
    const p = this.pace
    // either a walk or a jog; what lies between is only passed through
    const run = ease(clamp((this.speed - 1.75) / 0.8))
    if (going) for (let i = 0; i < 3; i++) this.stride = (this.stride + (dt * speed) / 3 / gait.length(this.stride, run)) % 1
    const turn = this.stride * Math.PI * 2
    const breath = Math.sin(time * 1.9)
    const still = 1 - p
    // weight shifts from one foot to the other while standing
    const lean = Math.sin(time * 0.55) * still

    this.wave = Math.max(0, this.wave - dt)
    const up = this.wave > 0 ? ease(clamp(this.wave * 2.6)) * ease(clamp((WAVE - this.wave) * 2.6)) * still : 0

    // leans into a turn
    const m = this.group.matrixWorld.elements
    const heading = Math.atan2(m[8], m[10])
    const rate = dt > 0 ? (((heading - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / dt : 0
    this.heading = heading
    this.bank += (Math.max(-0.13, Math.min(0.13, rate * this.speed * 0.045)) * p - this.bank) * (1 - Math.exp(-dt * 6))
    this.group.rotation.z = -this.bank

    const rise = (gait.height(this.stride, run) - rest.hip) * p + breath * 0.0015
    // the hips go over the foot that stands, drop a little on the other side, and turn with the legs
    const over = Math.sin(turn)
    const twist = Math.cos(turn) * mix(0.11, 0.14, run) * p
    const drop = -over * mix(0.045, 0.055, run) * p
    const shift = -over * mix(0.02, 0.008, run) * p
    const tilt = mix(0.035, 0.13, run) * p
    rig.move("hips", lean * 0.008 + shift, rise, 0)
    rig.turn("hips", tilt * 0.5, twist, drop + lean * 0.012)
    // the shoulders go the other way, and a moment later
    const late = (by: number) => Math.cos(turn - by)
    const nod = Math.cos(2 * turn - 0.6)
    const counter = mix(0.13, 0.22, run) * p
    rig.turn("spine", tilt * 0.3 + breath * 0.006 * still, -twist - late(0.12) * counter * 0.4, -drop * 0.75 - lean * 0.012)
    rig.turn("chest", breath * 0.014 * still + tilt * 0.2 + nod * mix(0.008, 0.018, run) * p, -late(0.22) * counter * 0.6, -drop * 0.6 - up * 0.03)
    this.glance += (glance - this.glance) * (1 - Math.exp(-dt * 4))
    // the head stays level and looks ahead, and into the turn
    const ahead = this.glance + this.bank * 1.6
    rig.turn("neck", -tilt * 0.45 - nod * 0.005 * p, ahead * 0.35 + late(0.18) * counter * 0.45, drop * 0.2)
    rig.turn("head", -tilt * 0.45 - Math.cos(2 * turn - 1.4) * mix(0.008, 0.02, run) * p - breath * 0.01 * still, ahead * 0.65 + late(0.3) * counter * 0.45, drop * 0.15 + this.bank * 0.5 + lean * 0.02 + up * 0.045)

    ;(["R", "L"] as const).forEach((k, i) => {
      const sign = i ? 1 : -1
      const t = this.stride + i * 0.5
      const step = gait.pose(t, run)
      const thigh = mix(rest.thigh, step.thigh, p)
      const shin = mix(rest.shin, step.thigh - step.knee, p)
      // the feet point ahead and come down nearly in one line, whatever the hips do
      rig.turn(`leg${k}`, -(thigh - rest.thigh) - tilt * 0.5, -twist, -drop - shift - sign * 0.022 * p - lean * 0.012)
      rig.turn(`shin${k}`, thigh - rest.thigh - (shin - rest.shin), 0, 0)
      rig.turn(`foot${k}`, shin - rest.shin - step.foot * p, 0, 0)

      // arms swing from the shoulder against the legs; elbows and hands trail behind
      const swing = (by: number) => -Math.cos(t * Math.PI * 2 - by)
      const raised = i ? 0 : up
      const free = 1 - raised
      const arm = mix(0.02 + swing(0.15) * 0.36, -0.3 + swing(0.1) * 0.58, run)
      const elbow = mix(0.2 + swing(0.6) * 0.13, 1.25 + swing(0.45) * 0.22, run)
      rig.turn(`arm${k}`, -arm * p * free - raised * 0.16, 0, sign * (0.02 + breath * 0.008 + mix(0.03, 0.09, run) * p) * free - raised * 0.3)
      // a small wave: elbow by the side, forearm folded up, the palm turned to whoever is looking, and only the hand moves
      const to = Math.sin(time * 7.5)
      const fold = ease(clamp(raised * 1.7))
      rig.turn(`fore${k}`, mix(-0.12, -elbow, p) * free, -sign * mix(0.08, 0.34, run) * p * free - fold * 0.75, -fold * (2.5 + raised * to * 0.035), "ZYX")
      rig.turn(`hand${k}`, -swing(1.1) * mix(0.14, 0.08, run) * p * free, -raised * 0.8, raised * (0.16 - Math.sin(time * 7.5 - 0.5) * 0.17), "ZYX")
      rig.turn(`fingers${k}`, 0, 0, -sign * (0.3 + 0.4 * run * p) * free)
    })
    // a blink now and then, sometimes two
    const t = time % 4.3
    rig.squash("eyes", t < 0.11 || (t > 0.24 && t < 0.33 && time % 8.6 > 4.3) ? 0.08 : 1)
  }
}
