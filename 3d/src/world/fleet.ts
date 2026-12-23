import * as THREE from "three"
import { CERTS, STACK } from "@/data"
import { PRINT } from "~/story/poster"
import { CARGO, PAINT } from "~/world/cargo"
import { curveAt, hash, mix, rgb, type Points, type RGB } from "~/world/pixels"
import { glowMaterial, voxelMaterial } from "~/world/shaders"
import { LAMP, Voxels } from "~/world/voxels"

/** Everything that floats: the whale, its cargo, crates, badges, and drums. */

const INK = rgb("#0e1c33")
const SUNLIT = rgb("#fff4dc")
const CREAM = rgb("#e4e2d4")
const dark = (c: RGB, t = 0.35) => mix(c, INK, t)
const light = (c: RGB, t = 0.3) => mix(c, SUNLIT, t)

// ------------------------------------------------------------------ whale

/** Cube size of the whale. */
const W = 0.5

// The hull in the Docker logo's units: x forward, y down, deck at 11.8.
const TOP: Points = [
  [3.9, 10.5], [5.2, 10.9], [6.6, 11.7], [7.6, 11.8], [23.2, 11.8], [23.8, 12.1], [24, 13],
]
const BOTTOM: Points = [
  [3.9, 12.3], [4.3, 13], [5.1, 15.1], [6.1, 16.8], [7.3, 18], [8.8, 19.1],
  [10.6, 20], [12.7, 20.6], [15.6, 20.9], [18.6, 20.6], [20.9, 19.8],
  [22.3, 18.6], [23.3, 16.7], [23.9, 14.6], [24, 13.4],
]
const WIDTH: Points = [
  [3.9, 0.9], [5.2, 1.3], [6.6, 2.2], [8.4, 3.6], [11, 4.5], [15, 4.8], [19, 4.7],
  [21.5, 4.1], [23, 3.1], [23.8, 1.9], [24, 1],
]

const SKIN = rgb("#1f74b4")
const SKIN_DARK = rgb("#15558a")
const SKIN_DEEP = rgb("#0f426e")
const SKIN_LIGHT = rgb("#4f9bd4")

/** Lit from above: tones step down the flank, mixing cube by cube. */
function flank(depth: number, i: number, j: number, k: number): RGB {
  const tone = depth + (hash(i * 5 + k * 17, j) - 0.5) * 0.3
  return tone < 0.42 ? SKIN : tone < 0.82 ? SKIN_DARK : SKIN_DEEP
}

function hull(): THREE.BufferGeometry {
  const v = new Voxels()
  for (let i = -17; i < 25; i++) {
    const x = (i + 0.5) * W + 12
    if (x < 3.9 || x > 24) continue
    const top = 11.8 - curveAt(TOP, x)
    const bottom = 11.8 - curveAt(BOTTOM, x)
    const mid = (top + bottom) / 2
    const half = (top - bottom) / 2
    const width = curveAt(WIDTH, x)
    for (let j = -20; j < 4; j++) {
      const y = (j + 0.5) * W
      const dy = (y - mid) / half
      if (Math.abs(dy) > 1) continue
      const shoulder = dy > 0 && x > 7 ? 5 : 2.5
      const reach = width * (1 - Math.abs(dy) ** shoulder) ** (1 / 2.8)
      for (let k = -10; k < 10; k++) {
        const z = Math.abs((k + 0.5) * W)
        if (z > reach) continue
        const depth = (top - y) / (top - Math.max(bottom, -7.5))
        const colour = y > top - W ? SKIN_LIGHT : flank(depth, i, j, k)
        v.set(i, j, k, colour)
      }
    }
  }
  // side fins
  for (const side of [1, -1]) {
    for (let n = 0; n < 4; n++) {
      v.box(6 - n, -9 - Math.floor(n / 2), side > 0 ? 9 + Math.floor(n / 2) : -10 - Math.floor(n / 2), 4, 2, 1, SKIN_DARK)
    }
  }
  return v.build(W)
}

/** Flukes caught mid-turn: a lobe back, a lobe up, as in the logo. */
function flukes(): THREE.BufferGeometry {
  const v = new Voxels()
  const root = new THREE.Vector3(0, 0, 0)
  const near = new THREE.Vector3(-5.4, 2.5, 3.8)
  const far = new THREE.Vector3(-1, 5.6, -3.8)
  const normal = near.clone().cross(far).normalize()
  for (const tip of [near, far]) {
    const bend = tip.clone().multiplyScalar(0.55).add(new THREE.Vector3(1.1, -0.45, 0))
    const path = new THREE.QuadraticBezierCurve3(root, bend, tip)
    for (let s = 0; s <= 60; s++) {
      const t = s / 60
      const at = path.getPoint(t)
      const across = normal.clone().cross(path.getTangent(t)).normalize()
      const reach = curveAt([[0, 0.8], [0.25, 1.3], [0.55, 1.5], [0.85, 0.8], [1, 0.2]], t)
      for (let c = -reach; c <= reach; c += 0.2) {
        for (let n = -0.35; n <= 0.35; n += 0.35) {
          const p = at.clone().addScaledVector(across, c).addScaledVector(normal, n)
          const y = Math.floor(p.y / W)
          v.set(Math.floor(p.x / W), y, Math.floor(p.z / W), t > 0.72 ? SKIN_LIGHT : SKIN)
        }
      }
    }
  }
  return v.build(W)
}

export class Whale {
  group = new THREE.Group()
  private tail = new THREE.Group()

  constructor() {
    const skin = voxelMaterial({ submerged: true })
    const mirror = voxelMaterial({ reflection: true })
    const add = (parent: THREE.Group, geometry: THREE.BufferGeometry) => {
      const twin = new THREE.Mesh(geometry, mirror)
      twin.renderOrder = -1
      parent.add(new THREE.Mesh(geometry, skin), twin)
    }
    add(this.group, hull())
    add(this.tail, flukes())
    this.tail.position.set(-7.4, 0.35, 0)
    this.group.add(this.tail)
  }

  /** `effort` 0..1: how hard it is swimming. */
  update(time: number, bob: number, effort: number) {
    this.group.position.y = bob
    this.tail.rotation.z = Math.sin(time * 1.6) * (0.05 + effort * 0.09)
  }
}

// ------------------------------------------------------------- containers

/** Container size: width along the whale, height, and length across it. */
export const BOX = { w: 2.8, h: 2.2, d: 6 }

/** The logo's 5-3-1 stack. */
export const SLOTS: THREE.Vector3[] = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [1, 2],
].map(
  ([col, row]) =>
    new THREE.Vector3(-2.75 + col * 2.95, BOX.h / 2 + 0.06 + row * 2.28, 0),
)

function containerGeometry(paint: RGB): THREE.BufferGeometry {
  const [nx, ny, nz] = [14, 11, 30]
  const frame = dark(paint, 0.42)
  const groove = dark(paint, 0.2)
  const ridge = light(paint, 0.12)
  const v = new Voxels()
  v.box(0, 0, 0, nx, ny, nz, (x, y, z) => {
    const ex = x === 0 || x === nx - 1
    const ey = y === 0 || y === ny - 1
    const ez = z === 0 || z === nz - 1
    if (Number(ex) + Number(ey) + Number(ez) >= 2) {
      const corner = ex && ey && ez
      return corner ? dark(paint, 0.7) : frame
    }
    // corrugation: every third column of the skin is cut away
    if (ex) return z % 3 === 0 ? null : ridge
    if (ey) return z % 3 === 0 ? null : paint
    if (z === nz - 1) {
      if (x === 6 || x === 7) return frame
      if (x === 3 || x === 10) return light(paint, 0.55)
      return y === 5 && (x === 4 || x === 9) ? light(paint, 0.55) : paint
    }
    if (ez) return x % 3 === 0 ? null : paint
    return groove
  })
  return v.build(0.2, [-1.4, -1.1, -3])
}

/** A shipping container that can leave the stack to show its poster. */
export class Container {
  group = new THREE.Group()
  mesh: THREE.Mesh
  twin: THREE.Mesh
  /** 0 on the stack, 1 held up in front of the camera. */
  out = 0
  /** 0 end-on, 1 with its long side to the camera. */
  turn = 0
  hover = 0
  private skin = voxelMaterial()

  constructor(index: number) {
    const geometry = containerGeometry(PAINT[CARGO[index].paint])
    this.mesh = new THREE.Mesh(geometry, this.skin)
    this.mesh.userData.hit = { kind: "container", index } satisfies Hit
    this.twin = new THREE.Mesh(geometry, voxelMaterial({ reflection: true }))
    this.twin.renderOrder = -1
    this.group.add(this.mesh)
  }

  glow(amount: number) {
    this.skin.uniforms.uGlow.value = amount
  }

  /** Corners of the printed area, clockwise from top left as the viewer sees it. */
  printCorners(): THREE.Vector3[] {
    this.group.updateMatrixWorld()
    const y = PRINT.h / 2
    const z = PRINT.w / 2
    return [[y, z], [y, -z], [-y, -z], [-y, z]].map(([cy, cz]) =>
      this.group.localToWorld(new THREE.Vector3(BOX.w / 2 + 0.03, cy, cz)),
    )
  }
}

// ------------------------------------------------------------ tech crates

/** Something in the harbor that can be pointed at. */
export type Hit = { kind: "container" | "crate" | "badge"; index: number }

/** Short marks stencilled on the crates. */
const MARKS: Record<string, string> = {
  TypeScript: "TS", JavaScript: "JS", "Node.js": "ND", Python: "PY", PHP: "PHP", SQL: "SQL",
  React: "RE", "Next.js": "NX", Angular: "NG", HTML: "HT", CSS: "CSS", Tailwind: "TW",
  "Express.js": "EX", "REST APIs": "API", JWT: "JWT", Auth: "AU", PostgreSQL: "PG", MongoDB: "MG",
  AWS: "AWS", Docker: "DK", "GitHub Actions": "GH", Jenkins: "JK", Nginx: "NGX", CloudFormation: "CF",
  Jest: "JST", Unit: "UN", Integration: "IN", "API Testing": "API", E2E: "E2E", Regression: "RG",
  S3: "S3", Lambda: "LM", DynamoDB: "DB", SQS: "SQS", EventBridge: "EB", EC2: "EC2", IAM: "IAM", CloudWatch: "CW",
  "Material UI": "MUI", NestJS: "NST", Redis: "RDS", Turborepo: "TRB", Vitest: "VT", Playwright: "PW", "WCAG 2.2": "WC", "Claude Code": "AI", Cognito: "COG",
}

const CRATE = 1.95

function crateGeometry(mark: string, paint: RGB): THREE.BufferGeometry {
  const n = 13
  const v = new Voxels()
  v.box(0, 0, 0, n, n, n, (x, y, z) => {
    const edges = [x, y, z].filter((a) => a === 0 || a === n - 1).length
    if (edges >= 2) return dark(paint, 0.35)
    if (edges === 0) return dark(paint, 0.5)
    return (y + (x === 0 || x === n - 1 ? 1 : 0)) % 4 === 0 ? dark(paint, 0.14) : paint
  })
  v.text(mark, (n - 1) / 2 + 0.5, 8, n - 1, CREAM)
  return v.build(CRATE / n, [-CRATE / 2, 0, -CRATE / 2])
}

/** One RUN layer: the group's crates stacked two wide on a pallet. */
export class Pallet {
  group = new THREE.Group()
  crates: THREE.Mesh[] = []
  height: number

  constructor(index: number, firstTool: number) {
    const { items, accent } = STACK[index]
    const wood = rgb("#a9794a")
    const base = new Voxels().box(0, 0, 0, 14, 2, 7, (x, y) =>
      y === 0 && x % 6 > 1 ? null : x % 2 ? wood : dark(wood, 0.12),
    )
    this.group.add(new THREE.Mesh(base.build(0.3, [-2.1, 0, -1.05]), voxelMaterial()))
    items.forEach((name, i) => {
      const mesh = new THREE.Mesh(crateGeometry(MARKS[name] ?? name.slice(0, 2).toUpperCase(), PAINT[accent]), voxelMaterial())
      mesh.position.set(((i % 2) - 0.5) * (CRATE + 0.06), 0.6 + Math.floor(i / 2) * CRATE, 0)
      mesh.userData.hit = { kind: "crate", index: firstTool + i } satisfies Hit
      this.crates.push(mesh)
      this.group.add(mesh)
    })
    this.height = 0.6 + Math.ceil(items.length / 2) * CRATE
  }
}

// ----------------------------------------------------------------- badges

function badgeGeometry(text: string, paint: RGB): THREE.BufferGeometry {
  const n = 21
  const gold = rgb("#d9a549")
  const v = new Voxels()
  // ribbon tails first, so the seal covers their tops
  for (const [x, c] of [[5, paint], [12, dark(paint, 0.2)]] as [number, RGB][]) {
    v.box(x, -6, 0, 4, 9, 1, (i, j) => (j === -6 && (i === x + 1 || i === x + 2) ? null : c))
  }
  v.box(0, 0, 0, n, n, 3, (x, y, z) => {
    const cx = Math.abs(x - 10)
    const cy = Math.abs(y - 10)
    const r = Math.max(cx, cy, Math.ceil((cx + cy) * 0.7))
    if (r > 10) return null
    if (r === 10) return z === 1 ? ((x + y) % 2 ? gold : dark(gold, 0.15)) : null
    if (r === 9) return z === 0 ? dark(gold, 0.3) : gold
    return z === 2 ? null : z === 1 ? dark(paint, 0.12) : dark(paint, 0.4)
  })
  v.text(text, 10.5, 12, 2, CREAM)
  return v.build(0.18, [-(n * 0.18) / 2, -(n * 0.18) / 2, -0.3])
}

/** A sealed certification floating over the ship. */
export class Badge {
  group = new THREE.Group()
  mesh: THREE.Mesh
  hover = 0
  private skin = voxelMaterial({ lamp: true })
  private halo = glowMaterial("#d9a549")
  private rest: THREE.Vector3

  constructor(private index: number) {
    const { badge, accent } = CERTS[index]
    this.mesh = new THREE.Mesh(badgeGeometry(badge, PAINT[accent]), this.skin)
    this.mesh.userData.hit = { kind: "badge", index } satisfies Hit

    // stepped ring of light; uv.x fades it outwards
    const halo = new Voxels()
    halo.box(0, 0, 0, 15, 15, 1, (x, y) => {
      const r = Math.hypot(x - 7, y - 7)
      return r < 7.4 ? SUNLIT : null
    })
    const geometry = halo.build(0.36, [-2.7, -2.7, -0.7])
    const p = geometry.getAttribute("position")
    const uv = geometry.getAttribute("uv")
    for (let i = 0; i < p.count; i++) {
      uv.setX(i, Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / 2.7))
    }
    this.group.add(this.mesh, new THREE.Mesh(geometry, this.halo))

    const col = index % 5
    const row = Math.floor(index / 5)
    this.rest = new THREE.Vector3(
      (col - 2) * 4.6 + 1 + (row ? 0.9 : -0.9),
      16.6 - row * 5.6,
      2 - Math.abs(col - 2) * 0.5,
    )
  }

  /** `shown` 0..1 lifts it out of the cargo, spinning into place. */
  update(shown: number, time: number, night: number) {
    const s = smoothStep(shown)
    this.group.visible = s > 0.002
    this.group.position.set(
      this.rest.x * (0.3 + 0.7 * s),
      5 + (this.rest.y - 5) * s + Math.sin(time * 1.2 + this.index * 1.3) * 0.18 * s,
      this.rest.z + this.hover * 1.4,
    )
    this.group.scale.setScalar(Math.max(0.001, s) * (1 + this.hover * 0.12))
    this.group.rotation.y = (1 - s) * 7 + Math.sin(time * 0.7 + this.index) * 0.16
    this.skin.uniforms.uGlow.value = this.hover * 0.6
    this.halo.uniforms.uOpacity.value =
      s * (0.04 + night * 0.06 + this.hover * 0.3) * (0.85 + 0.15 * Math.sin(time * 2 + this.index))
  }
}

const smoothStep = (t: number) => t * t * (3 - 2 * t)

// ------------------------------------------------------------ small craft

/** Storage drum: a mounted volume. */
export function drumGeometry(): THREE.BufferGeometry {
  const band = rgb("#2a5f8f")
  const steel = rgb("#465b78")
  return new Voxels()
    .box(-6, 0, -6, 12, 9, 12, (x, y, z) =>
      Math.hypot(x + 0.5, z + 0.5) > 6 ? null : y % 3 === 2 ? band : steel,
    )
    .build(0.32)
}

export function buoyGeometry(paint: RGB): THREE.BufferGeometry {
  const v = new Voxels()
  const disc = (y: number, r: number, c: RGB) =>
    v.box(-4, y, -4, 8, 1, 8, (x, _, z) => (Math.hypot(x + 0.5, z + 0.5) > r ? null : c))
  disc(-1, 3.2, dark(paint, 0.3))
  disc(0, 3.8, paint)
  disc(1, 3.8, CREAM)
  ;[2.6, 2.2, 2.2, 1.6, 1.6, 1.6].forEach((r, i) => disc(2 + i, r, i % 3 === 2 ? CREAM : paint))
  v.box(-1, 8, -1, 2, 2, 2, LAMP)
  return v.build(0.34)
}

/** Row of cubes between two container doors; uv.x runs along it. */
export function linkGeometry(from: number, to: number): THREE.BufferGeometry {
  const a = SLOTS[from]
  const b = SLOTS[to]
  const reach = 0.9 + (Math.abs(a.x - b.x) / 2.95) * 1.15
  const z = BOX.d / 2 + 0.2
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(a.x, a.y, z),
    new THREE.Vector3(a.x, a.y - 0.5 - reach * 0.3, z + reach),
    new THREE.Vector3(b.x, b.y - 0.5 - reach * 0.3, z + reach),
    new THREE.Vector3(b.x, b.y, z),
  )
  const v = new Voxels()
  const size = 0.2
  for (let i = 0; i <= 160; i++) {
    const p = curve.getPoint(i / 160).divideScalar(size)
    v.set(Math.round(p.x), Math.round(p.y), Math.round(p.z), CREAM)
  }
  const geometry = v.build(size)
  const p = geometry.getAttribute("position")
  const uv = geometry.getAttribute("uv")
  for (let i = 0; i < p.count; i++) {
    uv.setX(i, (p.getX(i) - a.x) / (b.x - a.x || 1))
  }
  return geometry
}
