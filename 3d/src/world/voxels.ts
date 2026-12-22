import * as THREE from "three"
import { hash, rgb, type RGB } from "~/world/pixels"

/** Cubes given exactly this colour are windows and lamps: they shine at night. */
export const LAMP: RGB = rgb("#e3b566")

const key = (x: number, y: number, z: number) =>
  (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512)

/** Ambient light left in a corner with 0..3 open neighbours. */
const CORNER_LIGHT = [0.58, 0.74, 0.88, 1]

/** 3 × 5 pixel letters, one bit per pixel from the top left. */
const FONT: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011",
  D: "110101101101110", E: "111100110100111", F: "111100110100100",
  G: "011100101101011", H: "101101111101101", I: "111010010010111",
  J: "001001001101010", K: "101101110101101", L: "100100100100111",
  M: "101111111101101", N: "110101101101101", O: "010101101101010",
  P: "110101110100100", Q: "010101101111011", R: "110101110101101",
  S: "011100010001110", T: "111010010010010", U: "101101101101111",
  V: "101101101101010", W: "101101111111101", X: "101101010101101",
  Y: "101101010010010", Z: "111001010100111", "2": "110001010100111",
  "3": "110001010001110", "+": "000010111010000", "/": "001001010100100",
}

/** Sparse grid of coloured cubes that turns into a single mesh. */
export class Voxels {
  private cells = new Map<number, { p: [number, number, number]; c: RGB }>()

  set(x: number, y: number, z: number, c: RGB): this {
    this.cells.set(key(x, y, z), { p: [x, y, z], c })
    return this
  }

  /** Fills a box; `c` may choose a colour per cell, or null to leave a gap. */
  box(
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    c: RGB | ((x: number, y: number, z: number) => RGB | null),
  ): this {
    for (let i = x; i < x + w; i++) {
      for (let j = y; j < y + h; j++) {
        for (let k = z; k < z + d; k++) {
          const colour = typeof c === "function" ? c(i, j, k) : c
          if (colour) this.set(i, j, k, colour)
        }
      }
    }
    return this
  }

  /** Stepped line between two cells. */
  line(a: [number, number, number], b: [number, number, number], c: RGB): this {
    const n = Math.max(...a.map((v, i) => Math.abs(b[i] - v)), 1)
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = a.map((v, k) => Math.round(v + ((b[k] - v) * i) / n))
      this.set(x, y, z, c)
    }
    return this
  }

  /** Writes on a face that looks towards +z, centred on `cx`. */
  text(text: string, cx: number, top: number, z: number, c: RGB): this {
    const left = Math.round(cx - (text.length * 4 - 1) / 2)
    ;[...text].forEach((ch, n) => {
      const bits = FONT[ch]
      if (!bits) return
      for (let i = 0; i < 15; i++) {
        if (bits[i] === "1") {
          this.set(left + n * 4 + (i % 3), top - Math.floor(i / 3), z, c)
        }
      }
    })
    return this
  }

  /** Mesh of every exposed face, with soft shading where cubes meet. */
  build(size: number, origin: [number, number, number] = [0, 0, 0]) {
    const solid = (p: number[]) => this.cells.has(key(p[0], p[1], p[2]))
    const position: number[] = []
    const normal: number[] = []
    const tint: number[] = []
    const uv: number[] = []
    const index: number[] = []
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]]

    for (const { p, c } of this.cells.values()) {
      const grain = (0.95 + 0.1 * hash(p[0] * 7 + p[2] * 131, p[1])) / 255
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3
        const v = (axis + 2) % 3
        for (const side of [1, -1]) {
          const out = [...p]
          out[axis] += side
          if (solid(out)) continue
          const first = position.length / 3
          const open = corners.map(([cu, cv]) => {
            const near = (du: number, dv: number) => {
              const q = [...out]
              q[u] += du
              q[v] += dv
              return solid(q) ? 1 : 0
            }
            const a = near(cu * 2 - 1, 0)
            const b = near(0, cv * 2 - 1)
            return a && b ? 0 : 3 - a - b - near(cu * 2 - 1, cv * 2 - 1)
          })
          corners.forEach(([cu, cv], n) => {
            const at = [...p]
            at[axis] += side > 0 ? 1 : 0
            at[u] += cu
            at[v] += cv
            position.push(
              at[0] * size + origin[0],
              at[1] * size + origin[1],
              at[2] * size + origin[2],
            )
            normal.push(...[0, 1, 2].map((k) => (k === axis ? side : 0)))
            const l = CORNER_LIGHT[open[n]] * grain
            tint.push(c[0] * l, c[1] * l, c[2] * l, c === LAMP ? 1 : 0)
            uv.push(cu, cv)
          })
          const quad =
            open[0] + open[2] > open[1] + open[3]
              ? [0, 1, 2, 0, 2, 3]
              : [1, 2, 3, 1, 3, 0]
          if (side < 0) quad.reverse()
          index.push(...quad.map((n) => first + n))
        }
      }
    }

    const geometry = new THREE.BufferGeometry()
    const attribute = (name: string, data: number[], n: number) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, n))
    attribute("position", position, 3)
    attribute("normal", normal, 3)
    attribute("tint", tint, 4)
    attribute("uv", uv, 2)
    geometry.setIndex(index)
    return geometry
  }
}
