import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

export type P3 = [number, number, number]

/** Smooth noise in -1..1, the same for the same place every time. */
export function noise(x: number, y: number, z: number): number {
  const f = [x, y, z].map(Math.floor)
  const t = [x - f[0], y - f[1], z - f[2]].map((v) => v * v * (3 - 2 * v))
  let sum = 0
  for (let i = 0; i < 8; i++) {
    const c = [i & 1, (i >> 1) & 1, (i >> 2) & 1]
    const s = Math.sin((f[0] + c[0]) * 127.1 + (f[1] + c[1]) * 311.7 + (f[2] + c[2]) * 74.7) * 43758.5453
    sum += (s - Math.floor(s)) * c.reduce((w, on, k) => w * (on ? t[k] : 1 - t[k]), 1)
  }
  return sum * 2 - 1
}

/** A repeatable stream of numbers in 0..1. */
export function dice(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Collects simple shapes, each in one flat color, and turns them into a single
 * mesh. Every corner is nudged a little on the way, so nothing is quite
 * straight, as if drawn by hand.
 */
export class Sculpt {
  private parts: THREE.BufferGeometry[] = []

  add(geometry: THREE.BufferGeometry, color: string, at: P3 = [0, 0, 0], turn: P3 = [0, 0, 0], scale: P3 = [1, 1, 1]): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
        new THREE.Vector3(...scale),
      ),
    )
    const c = new THREE.Color(color)
    const n = g.attributes.position.count
    const tint = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) tint.set([c.r, c.g, c.b], i * 3)
    const plain = new THREE.BufferGeometry()
    plain.setAttribute("position", g.attributes.position)
    plain.setAttribute("normal", g.attributes.normal)
    plain.setAttribute("color", new THREE.BufferAttribute(tint, 3))
    this.parts.push(plain)
    return this
  }

  /** A box by its middle. */
  box(size: P3, at: P3, color: string, turn?: P3): this {
    return this.add(new THREE.BoxGeometry(...size), color, at, turn)
  }

  /** A box standing on `at`. */
  block(size: P3, at: P3, color: string, turn?: P3): this {
    return this.box(size, [at[0], at[1] + size[1] / 2, at[2]], color, turn)
  }

  cyl(top: number, bottom: number, height: number, at: P3, color: string, turn?: P3, sides = 18): this {
    return this.add(new THREE.CylinderGeometry(top, bottom, height, sides), color, at, turn)
  }

  ball(size: P3 | number, at: P3, color: string, turn?: P3): this {
    const s: P3 = typeof size === "number" ? [size, size, size] : size
    return this.add(new THREE.SphereGeometry(1, 20, 14), color, at, turn, s)
  }

  tube(points: P3[], radius: number, color: string, sides = 7): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return this.add(new THREE.TubeGeometry(curve, Math.max(6, points.length * 4), radius, sides), color)
  }

  /** Straight bars from point to point. */
  bars(points: P3[], radius: number, color: string): this {
    for (let i = 1; i < points.length; i++) {
      const a = new THREE.Vector3(...points[i - 1])
      const b = new THREE.Vector3(...points[i])
      const g = new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 8)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
      this.add(g, color, a.add(b).multiplyScalar(0.5).toArray() as P3)
    }
    return this
  }

  lathe(profile: [number, number][], at: P3, color: string, sides = 24): this {
    return this.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides), color, at)
  }

  /** Flat-shaded skin between rows of points; `both` shows it from behind too. */
  skin(rows: P3[][], color: string | ((row: number, i: number) => string), both = false): this {
    const byColor = new Map<string, number[]>()
    for (let r = 1; r < rows.length; r++) {
      for (let i = 1; i < rows[r].length; i++) {
        const [a, b, c, d] = [rows[r - 1][i - 1], rows[r - 1][i], rows[r][i], rows[r][i - 1]]
        const paint = typeof color === "string" ? color : color(r - 1, i - 1)
        const out = byColor.get(paint) ?? []
        out.push(...a, ...c, ...b, ...a, ...d, ...c)
        if (both) out.push(...a, ...b, ...c, ...a, ...c, ...d)
        byColor.set(paint, out)
      }
    }
    for (const [paint, positions] of byColor) {
      const g = new THREE.BufferGeometry()
      g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
      g.computeVertexNormals()
      this.add(g, paint)
    }
    return this
  }

  build(material: THREE.Material, wonk = 0.02): THREE.Mesh {
    const g = mergeGeometries(this.parts)!
    const p = g.attributes.position as THREE.BufferAttribute
    if (wonk) {
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
        p.setXYZ(
          i,
          x + noise(x * 1.3, y * 1.3, z * 1.3 + 9) * wonk,
          y + noise(x * 1.3 + 31, y * 1.3, z * 1.3) * wonk,
          z + noise(x * 1.3, y * 1.3 + 57, z * 1.3) * wonk,
        )
      }
    }
    const mesh = new THREE.Mesh(g, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }
}
