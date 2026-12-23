import * as THREE from "three"
import { C, cel } from "./paint"
import { dice, Sculpt, type P3 } from "./sculpt"

/** One pointed leaf, folded down its middle. */
function leaf() {
  const g = new THREE.BufferGeometry()
  const [a, l, r, m, t]: P3[] = [[0, 0, 0], [-0.32, 0.45, 0.1], [0.32, 0.45, 0.1], [0, 0.5, 0], [0, 1, 0.12]]
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, m, l, l, m, t, a, r, m, m, r, t].flat(), 3))
  g.computeVertexNormals()
  return g
}
const paint = () => cel({ side: THREE.DoubleSide })
const GREENS = [C.leaf, C.leafDark, C.leafLight, C.leaf]

/** A bush of `count` leaves growing out of `at`. */
export function leafy(at: P3, size: number, count: number, seed: number) {
  const roll = dice(seed)
  const s = new Sculpt()
  const one = leaf()
  for (let i = 0; i < count; i++) {
    const a = roll() * Math.PI * 2
    const lean = 0.15 + roll() * 1.35
    const reach = size * roll() * 0.45
    const k = size * (0.38 + roll() * 0.3)
    s.add(
      one,
      GREENS[Math.floor(roll() * 4)],
      [at[0] + Math.sin(a) * Math.sin(lean) * reach, at[1] + Math.cos(lean) * reach, at[2] + Math.cos(a) * Math.sin(lean) * reach],
      new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean)),
      ).toArray().slice(0, 3) as P3,
      [k, k, k],
    )
  }
  const mesh = s.build(paint(), 0)
  // the higher, the more it moves
  const p = mesh.geometry.attributes.position
  const sway = Float32Array.from({ length: p.count }, (_, i) => Math.max(0, p.getY(i) - at[1]) * 0.09)
  mesh.geometry.setAttribute("_sway", new THREE.BufferAttribute(sway, 1))
  return mesh
}
