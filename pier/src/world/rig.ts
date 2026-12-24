import * as THREE from "three"

type Joint = { bone: THREE.Object3D; at: THREE.Vector3; place: THREE.Vector3; turn: THREE.Quaternion; rest: THREE.Quaternion; back: THREE.Quaternion }

/** Which way a hand points and which way its palm faces, in the world. */
export type Hold = { fingers: string; along: THREE.Vector3; palm: THREE.Vector3 }
/** The turn that takes x to `along` and y towards `palm`. */
function frame(along: THREE.Vector3, palm: THREE.Vector3) {
  const x = along.clone().normalize()
  const y = palm.clone().addScaledVector(x, -palm.dot(x)).normalize()
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)))
}

/**
 * Moves the bones of a model from Blender. Turns are about the axes of the
 * model rather than each bone's own, so x always nods, y looks around, and z
 * leans, whichever way the bone lies.
 */
export class Rig {
  private joints = new Map<string, Joint>()
  private q = new THREE.Quaternion()
  private e = new THREE.Euler()

  /** `settle` turns bones once, to stand differently from how they were modeled. */
  constructor(private root: THREE.Object3D, settle: Record<string, number> = {}) {
    this.learn(root)
    for (const name in settle) this.turn(name, 0, 0, settle[name])
    this.learn(root)
  }

  private learn(model: THREE.Object3D) {
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return
      const rest = o.getWorldQuaternion(new THREE.Quaternion())
      this.joints.set(o.name, { bone: o, at: o.position.clone(), place: o.getWorldPosition(new THREE.Vector3()), turn: o.quaternion.clone(), rest, back: rest.clone().invert() })
    })
  }

  private joint(name: string) {
    const j = this.joints.get(name)
    if (!j) throw new Error(`The model has no bone ${name}`)
    return j
  }

  turn(name: string, x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") {
    const { bone, turn, rest, back } = this.joint(name)
    bone.quaternion.copy(turn).multiply(back).multiply(this.q.setFromEuler(this.e.set(x, y, z, order))).multiply(rest)
  }

  bone(name: string) {
    return this.joint(name).bone
  }

  /** A point near a joint, given from it in the model at rest, in the world now. */
  near(name: string, x: number, y: number, z: number) {
    const { bone, back } = this.joint(name)
    const now = bone.getWorldQuaternion(new THREE.Quaternion()).multiply(back)
    return bone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(x, y, z).applyQuaternion(now))
  }

  /** Where a joint is while standing still, in the model. */
  where(name: string) {
    return this.joint(name).place.clone()
  }

  /**
   * Puts a hand where it should be, as far as the arm is long: `w` from 0, as the arm was, to 1. The elbow
   * hangs to the side of `out`. `palm` turns the hand over about the forearm. Everything is in the world.
   */
  reach([upper, fore, hand]: [string, string, string], goal: THREE.Vector3, out: THREE.Vector3, palm: number, w: number, hold?: Hold) {
    const [a, b, c] = [this.joint(upper), this.joint(fore), this.joint(hand)]
    a.bone.updateWorldMatrix(true, true)
    const from = a.bone.getWorldPosition(new THREE.Vector3())
    const model = this.root.getWorldQuaternion(new THREE.Quaternion())
    const [m, n] = [a.place.distanceTo(b.place), b.place.distanceTo(c.place)]
    const way = goal.clone().sub(from)
    const far = Math.min(way.length(), (m + n) * 0.995)
    way.normalize()
    const side = out.clone().addScaledVector(way, -out.dot(way)).normalize()
    const bend = Math.acos(Math.min(1, Math.max(-1, (m * m + far * far - n * n) / (2 * m * far))))
    const elbow = from.clone().addScaledVector(way, Math.cos(bend) * m).addScaledVector(side, Math.sin(bend) * m)
    const wrist = from.clone().addScaledVector(way, far)
    const swing = (j: Joint, rest: THREE.Vector3, to: THREE.Vector3, roll = 0) => {
      const q = new THREE.Quaternion().setFromUnitVectors(rest.applyQuaternion(model).normalize(), to.normalize())
      if (roll) q.premultiply(new THREE.Quaternion().setFromAxisAngle(to, roll))
      const parent = j.bone.parent!.getWorldQuaternion(new THREE.Quaternion())
      j.bone.quaternion.slerp(parent.invert().multiply(q).multiply(model).multiply(j.rest), w)
      j.bone.updateWorldMatrix(false, true)
    }
    swing(a, b.place.clone().sub(a.place), elbow.clone().sub(from))
    swing(b, c.place.clone().sub(b.place), wrist.sub(elbow), palm * 0.5)
    // the hand goes on straight from the forearm
    this.turn(hand, 0, 0, 0)
    c.bone.updateWorldMatrix(false, true)
    if (hold) {
      // the hand has a direction of its own: turned from how it hangs, fingers down and the palm to the body
      const down = this.joint(hold.fingers).place.clone().sub(c.place).normalize()
      const inner = new THREE.Vector3(-Math.sign(c.place.x), 0, 0)
      const parent = c.bone.parent!.getWorldQuaternion(new THREE.Quaternion())
      const to = frame(hold.along, hold.palm).multiply(frame(down, inner).invert())
      c.bone.quaternion.slerp(parent.invert().multiply(to).multiply(c.rest), w)
    } else if (palm) {
      const along = c.bone.getWorldPosition(new THREE.Vector3()).sub(b.bone.getWorldPosition(new THREE.Vector3())).normalize()
      const parent = c.bone.parent!.getWorldQuaternion(new THREE.Quaternion())
      const now = c.bone.getWorldQuaternion(new THREE.Quaternion())
      const rolled = new THREE.Quaternion().setFromAxisAngle(along, palm * 0.5).multiply(now)
      c.bone.quaternion.slerp(parent.invert().multiply(rolled), w)
    }
  }

  /** Shifts a bone that has no parent. */
  move(name: string, x: number, y: number, z: number) {
    const { bone, at } = this.joint(name)
    bone.position.set(at.x + x, at.y + y, at.z + z)
  }
}
