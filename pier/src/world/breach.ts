import * as THREE from "three"
import { SEA } from "./air"
import { cel } from "./paint"
import { Rig } from "./rig"
import { dice } from "./sculpt"

/** Seconds from one leap to the next, and how long a leap takes. */
const EVERY = 9
const LEAP = 3
/** How far the bow gets on a leap, and how high above the sea. */
const REACH = 7.6
const HEIGHT = 4.6
const JOINTS = 6
const DROPS = 54

type Drop = { side: 0 | 1; x: number; z: number; vx: number; vy: number; vz: number; size: number; wait: number; flat: boolean }

/** A small whale of steel that leaps out at sea, from `art/whale.py`. */
export class Breach {
  group = new THREE.Group()
  private body = new THREE.Group()
  private rig: Rig
  private drops: Drop[]
  private spray: THREE.InstancedMesh
  private clock = EVERY - 0.9
  private m = new THREE.Matrix4()

  constructor(model: THREE.Group) {
    const paint = cel({ vertexColors: true, side: THREE.DoubleSide })
    model.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh
      if (!mesh.isMesh) return
      mesh.material = paint
      mesh.frustumCulled = false
      mesh.receiveShadow = false
    })
    this.rig = new Rig(model)
    this.body.add(model)
    this.spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), cel({ color: "#f4f8f0" }), DROPS)
    this.spray.frustumCulled = false
    const roll = dice(4)
    this.drops = Array.from({ length: DROPS }, (_, i) => {
      const flat = i % 5 === 0
      const a = roll() * Math.PI * 2
      const out = 0.5 + roll() * 1.5
      return {
        side: (i % 2) as 0 | 1,
        x: Math.cos(a) * 0.6,
        z: Math.sin(a) * 0.6,
        vx: Math.cos(a) * out + 0.6,
        vy: 3.8 + roll() * 3.8,
        vz: Math.sin(a) * out,
        size: flat ? 0.7 + roll() * 0.7 : 0.13 + roll() * 0.24,
        wait: roll() * 0.4,
        flat,
      }
    })
    this.group.add(this.body, this.spray)
    // until the first leap; with reduced motion there is none
    this.body.visible = this.spray.visible = false
  }

  /** Where the bow is, `t` from 0 to 1 through the leap, and which way it points. */
  private at(t: number) {
    const x = (t - 0.5) * REACH
    const y = HEIGHT * (1 - (2 * t - 1) ** 2) * 1.35 - HEIGHT * 0.35 - 0.4
    const slope = Math.atan2((-4 * (2 * t - 1) * HEIGHT * 1.35) / REACH, 1)
    return { x, y, slope: slope * 0.86 }
  }

  /** `aim` is asked where the next leap should be, once, just before it. */
  update(dt: number, aim: () => [number, number]) {
    this.clock += dt
    this.spray.visible = true
    if (this.clock >= EVERY) {
      this.clock -= EVERY
      const [x, z] = aim()
      this.group.position.set(x, SEA, z)
    }
    const t = this.clock / LEAP
    this.body.visible = t < 1.45
    if (this.body.visible) {
      const bow = this.at(t)
      this.body.position.set(bow.x - 2.3 * Math.cos(bow.slope), bow.y - 2.3 * Math.sin(bow.slope), 0)
      // the bow leads and the rest of the body comes after it over the same arc
      let before = 0
      for (let i = 0; i < JOINTS; i++) {
        const turn = this.at(t - i * 0.055).slope + (i > 3 ? Math.sin(this.clock * 7 - i) * 0.12 : 0)
        this.rig.turn(`s${i}`, i ? 0 : 0.12 * Math.sin(t * 2.4), 0, turn - before)
        before = turn
      }
    }
    // up out of the sea at one end, and back into it at the other
    this.drops.forEach((d, i) => {
      const s = this.clock - (d.side ? LEAP * 0.87 : LEAP * 0.1) - d.wait * (d.side ? 1 : 0.7)
      const life = d.flat ? 2.2 : (2 * d.vy) / 9
      const u = s / life
      const x = (d.side ? 0.4 : -0.42) * REACH
      if (u <= 0 || u >= 1) this.m.makeScale(0, 0, 0)
      else if (d.flat) {
        const k = d.size * (0.4 + 1.6 * Math.sqrt(u))
        this.m.makeScale(k * 1.5, 0.07 * (1 - u), k).setPosition(x + d.x * (1 + u * 2), 0.02, d.z * (1 + u * 2))
      } else {
        const k = d.size * (1 - u * u * 0.7)
        this.m.makeScale(k, k * 1.35, k).setPosition(x + d.x + d.vx * s, d.vy * s - 4.5 * s * s, d.z + d.vz * s)
      }
      this.spray.setMatrixAt(i, this.m)
    })
    this.spray.instanceMatrix.needsUpdate = true
  }
}
