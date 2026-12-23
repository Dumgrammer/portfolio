import * as THREE from "three"
import { cel, drawing } from "./paint"
import { Rig } from "./rig"

/** The hexagons on one half of the haori, each split into three. */
function hexagons() {
  const paints = ["#3f9a68", "#f0b93f", "#df7446", "#3f9a68", "#2f6076", "#f0b93f"]
  const t = drawing(512, 512, (c) => {
    c.scale(2, 2)
    c.fillStyle = paints[0]
    c.fillRect(0, 0, 256, 256)
    const w = 64
    const s = 256 / 6
    c.lineWidth = 3
    c.lineJoin = "round"
    c.strokeStyle = "#1f2a33"
    for (let r = -1; r < 5; r++) {
      for (let q = -1; q < 5; q++) {
        const x = q * w + (r & 1 ? w / 2 : 0) + w / 2
        const y = r * s * 1.5 + s
        const corner = (k: number): [number, number] => [x + Math.sin((k * Math.PI) / 3) * (w / 2), y - Math.cos((k * Math.PI) / 3) * s]
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.moveTo(x, y)
          for (const p of [corner(k * 2), corner(k * 2 + 1), corner(k * 2 + 2)]) c.lineTo(...p)
          c.closePath()
          c.fillStyle = paints[(((q + 4) % 4) + ((r + 4) % 4) * 2 + k * 2) % paints.length]
          c.fill()
          c.stroke()
        }
      }
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

const ease = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number) => Math.min(1, Math.max(0, x))
/** How long a wave takes. */
const WAVE = 2.8

/** Karl: the model from `art/karl.py`, and how it moves. Faces +z, stands on y = 0. */
export class Karl {
  group = new THREE.Group()
  private rig: Rig
  private stride = 0
  private pace = 0
  private wave = 0
  private glance = 0
  private swing = [0, 0]
  private pull = [0, 0]

  constructor(model: THREE.Group) {
    const plain = cel({ vertexColors: true, side: THREE.DoubleSide })
    const pattern = cel({ map: hexagons(), side: THREE.DoubleSide })
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isMesh) return
      m.material = (m.material as THREE.Material).name === "hexagons" ? pattern : plain
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
    })
    this.rig = new Rig(model)
    this.group.add(model)
  }

  /** Raises a hand for a moment. */
  greet() {
    this.wave = WAVE
  }

  /** `speed` is in units a second; `glance` turns the head. */
  update(time: number, dt: number, speed: number, glance = 0) {
    this.pace += (Math.min(1, speed / 3) - this.pace) * Math.min(1, dt * 9)
    const p = this.pace
    this.stride += dt * speed * 2.5
    const { rig, stride } = this
    const breath = Math.sin(time * 1.9)
    const still = 1 - p
    // weight shifts from one foot to the other while standing
    const lean = Math.sin(time * 0.55) * still

    this.wave = Math.max(0, this.wave - dt)
    const up = this.wave > 0 ? ease(clamp(this.wave * 2.6)) * ease(clamp((WAVE - this.wave) * 2.6)) : 0

    const step = Math.sin(stride)
    rig.move("hips", lean * 0.008, Math.abs(Math.cos(stride)) * 0.04 * p - 0.015 * p + breath * 0.0015, 0)
    rig.turn("hips", 0.05 * p, step * 0.12 * p, Math.cos(stride) * 0.035 * p + lean * 0.012)
    rig.turn("spine", 0.05 * p + breath * 0.006 * still, -step * 0.1 * p, -lean * 0.012)
    rig.turn("chest", breath * 0.014 * still, -step * 0.13 * p, -Math.cos(stride) * 0.03 * p - up * 0.03)
    this.glance += (glance - this.glance) * Math.min(1, dt * 4)
    rig.turn("neck", -0.03 * p, this.glance * 0.35, 0)
    rig.turn("head", -0.05 * p - breath * 0.01 * still, this.glance * 0.65 + step * 0.06 * p, lean * 0.02 + up * 0.07)

    ;(["R", "L"] as const).forEach((k, i) => {
      const sign = i ? 1 : -1
      const a = stride + i * Math.PI
      const swing = Math.sin(a)
      const leg = -swing * 0.6 * p
      const knee = (0.12 + Math.max(0, Math.sin(a - 1.75)) * 1.05) * p
      rig.turn(`leg${k}`, leg, 0, -lean * 0.01)
      rig.turn(`shin${k}`, knee, 0, 0)
      // heel down first, then off the toes
      rig.turn(`foot${k}`, -(leg + knee) * 0.55 + Math.max(0, Math.sin(a - 2.6)) * 0.35 * p, 0, 0)

      const raised = i ? 0 : up
      const free = 1 - raised
      rig.turn(`arm${k}`, swing * 0.5 * p * free, 0, sign * (0.03 + breath * 0.008 + 0.05 * p) * free - raised * 1.05)
      rig.turn(`fore${k}`, (-0.12 - (0.4 + 0.22 * Math.sin(a + 0.9)) * p) * free, 0, -raised * (1.5 + Math.sin(time * 8.5) * 0.24))
      rig.turn(`hand${k}`, -0.05 * p, raised * 1.5, -raised * Math.sin(time * 8.5 - 0.8) * 0.22)

      // the coat follows the leg on a spring, so it swings on after a stop
      const goal = leg * 0.75 - 0.05 * p
      this.pull[i] += ((goal - this.swing[i]) * 130 - this.pull[i] * 11) * dt
      this.swing[i] += this.pull[i] * dt
      rig.turn(`coat${k}`, this.swing[i] + 0.1 * p, 0, sign * (0.02 + breath * 0.004 + 0.05 * p))
    })
    // a blink now and then, sometimes two
    const t = time % 4.3
    rig.squash("eyes", t < 0.11 || (t > 0.24 && t < 0.33 && time % 8.6 > 4.3) ? 0.08 : 1)
  }
}
