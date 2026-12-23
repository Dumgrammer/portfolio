import * as THREE from "three"

type Joint = { bone: THREE.Object3D; at: THREE.Vector3; place: THREE.Vector3; turn: THREE.Quaternion; rest: THREE.Quaternion; back: THREE.Quaternion }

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
  constructor(model: THREE.Object3D, settle: Record<string, number> = {}) {
    this.learn(model)
    for (const name in settle) this.turn(name, 0, 0, settle[name])
    this.learn(model)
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

  /** Where a joint is while standing still, in the model. */
  where(name: string) {
    return this.joint(name).place.clone()
  }

  /** Shifts a bone that has no parent. */
  move(name: string, x: number, y: number, z: number) {
    const { bone, at } = this.joint(name)
    bone.position.set(at.x + x, at.y + y, at.z + z)
  }

  /** Flattens what hangs on a bone that points forward, as an eyelid does. */
  squash(name: string, k: number) {
    const { bone, back } = this.joint(name)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(back)
    bone.scale.set(1 - Math.abs(up.x) * (1 - k), 1 - Math.abs(up.y) * (1 - k), 1 - Math.abs(up.z) * (1 - k))
  }
}
