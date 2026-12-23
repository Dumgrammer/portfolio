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
const paint = () => cel({ patches: 0, side: THREE.DoubleSide })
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
  return s.build(paint(), 0)
}

/** Ivy hanging down along lines. */
export function vines(lines: P3[][], size: number, seed: number) {
  const roll = dice(seed)
  const s = new Sculpt()
  const one = leaf()
  for (const points of lines) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    s.tube(points, 0.012, C.leafDark, 5)
    const n = Math.round(curve.getLength() / (size * 0.42))
    for (let i = 0; i <= n; i++) {
      const p = curve.getPoint(i / n)
      const k = size * (0.75 + roll() * 0.5)
      s.add(one, GREENS[Math.floor(roll() * 4)], [p.x, p.y, p.z + 0.02], [Math.PI - 0.35 - roll() * 0.4, (roll() - 0.5) * 1.6, (i % 2 ? 1 : -1) * (0.5 + roll() * 0.5)], [k, k, k])
    }
  }
  return s.build(paint(), 0)
}
