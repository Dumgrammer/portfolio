import * as THREE from "three"
import { ACCENT_PAINT, CARGO } from "@/world/cargo"
import { css, mix, type RGB } from "@/world/pixels"
import { glowMaterial, solidMaterial } from "@/world/deck/shaders"

/** Container size: width along the whale, height, and length across it. */
export const BOX = { w: 2.8, h: 2.25, d: 6 }

/** Whale space: x forward, deck at y = 0, waterline at y = -6.4. */
export const HULL_OFFSET = { x: -12, deck: 11.8 }

/** Same 5-3-1 stack as the side view. */
export const SLOTS: THREE.Vector3[] = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [1, 2],
].map(
  ([col, row]) =>
    new THREE.Vector3(-2.75 + col * 2.95, BOX.h / 2 + 0.06 + row * 2.32, 0),
)

type Points = [number, number][]

/** Smooth curve through sorted points that never overshoots them. */
function curveAt(points: Points, x: number): number {
  const last = points.length - 1
  if (x <= points[0][0]) return points[0][1]
  if (x >= points[last][0]) return points[last][1]
  let i = 0
  while (points[i + 1][0] < x) i++
  const rise = (n: number) =>
    (points[n + 1][1] - points[n][1]) / (points[n + 1][0] - points[n][0])
  const slope = (n: number) => {
    if (n === 0 || n === last) return 0
    const a = rise(n - 1)
    const b = rise(n)
    return a * b > 0 ? (2 * a * b) / (a + b) : 0
  }
  const [x0, y0] = points[i]
  const [x1, y1] = points[i + 1]
  const span = x1 - x0
  const t = (x - x0) / span
  const t2 = t * t
  const t3 = t2 * t
  return (
    y0 * (2 * t3 - 3 * t2 + 1) +
    slope(i) * span * (t3 - 2 * t2 + t) +
    y1 * (-2 * t3 + 3 * t2) +
    slope(i + 1) * span * (t3 - t2)
  )
}

// The hull in the logo's units: x forward, y down, matching OUTLINE in ship.ts.
const TOP: Points = [
  [3.9, 10.5], [5.2, 10.9], [6.6, 11.7], [7.6, 11.8], [23.2, 11.8], [23.8, 12.1], [24, 13],
]
const BOTTOM: Points = [
  [3.9, 12.3], [4.3, 13], [5.1, 15.1], [6.1, 16.8], [7.3, 18], [8.8, 19.1],
  [10.6, 20], [12.7, 20.6], [15.6, 20.9], [18.6, 20.6], [20.9, 19.8],
  [22.3, 18.6], [23.3, 16.7], [23.9, 14.6], [24, 13.4],
]
const WIDTH: Points = [
  [3.9, 0.6], [5.2, 1], [6.6, 2], [8.4, 3.5], [11, 4.4], [15, 4.7], [19, 4.6],
  [21.5, 3.9], [23, 2.8], [23.8, 1.5], [24, 0.5],
]

/** Joins equally sized rings of points into a capped surface. */
function loft(rings: THREE.Vector3[][]): THREE.BufferGeometry {
  const around = rings[0].length
  const indices: number[] = []
  for (let r = 0; r < rings.length - 1; r++) {
    for (let k = 0; k < around; k++) {
      const a = r * around + k
      const b = r * around + ((k + 1) % around)
      indices.push(a, b, a + around, b, b + around, a + around)
    }
  }
  const end = (rings.length - 1) * around
  for (let k = 1; k < around - 1; k++) {
    indices.push(0, k + 1, k, end, end + k, end + k + 1)
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(rings.flat())
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(new Float32Array(rings.length * around * 2), 2),
  )
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function hullGeometry(count: number, around: number) {
  const rings: THREE.Vector3[][] = []
  for (let r = 0; r <= count; r++) {
    // rings bunch up towards the blunt bow
    const x = 24 - 20.1 * (1 - r / count) ** 1.5
    const top = curveAt(TOP, x)
    const bottom = curveAt(BOTTOM, x)
    const mid = (top + bottom) / 2
    const half = (bottom - top) / 2
    const width = curveAt(WIDTH, x)
    const deck = curveAt([[5, 0.85], [9, 0.4]], x)
    rings.push(
      Array.from({ length: around }, (_, k) => {
        const a = (k / around) * Math.PI * 2
        const c = Math.cos(a)
        const s = Math.sin(a)
        return new THREE.Vector3(
          x + HULL_OFFSET.x,
          HULL_OFFSET.deck - mid + half * Math.sign(s) * Math.abs(s) ** (s > 0 ? deck : 0.8),
          width * Math.sign(c) * Math.abs(c) ** 0.7,
        )
      }),
    )
  }
  return loft(rings)
}

/**
 * The tail is caught mid-turn: one fluke sweeps back towards the viewer and
 * the other points up, which gives the logo's outline from the side and a
 * proper pair of flukes from above.
 */
function flukeGeometry(side: 1 | -1, count: number, around: number) {
  const root = new THREE.Vector3(4.6 + HULL_OFFSET.x, 0.35, 0)
  const near = new THREE.Vector3(-1 + HULL_OFFSET.x, 2.7, 4)
  const far = new THREE.Vector3(3.6 + HULL_OFFSET.x, 5.6, -4)
  const tip = side > 0 ? near : far
  const normal = near.clone().sub(root).cross(far.clone().sub(root)).normalize()
  const forward = new THREE.Vector3(1, -0.4, 0).multiplyScalar(1.1)
  const bend = root.clone().lerp(tip, 0.55).add(forward)
  const path = new THREE.QuadraticBezierCurve3(root, bend, tip)
  const chord: Points = [[0, 0.7], [0.2, 1.15], [0.45, 1.35], [0.75, 0.85], [1, 0.06]]
  const rings: THREE.Vector3[][] = []
  for (let r = 0; r <= count; r++) {
    const t = r / count
    const centre = path.getPoint(t)
    const across = normal.clone().cross(path.getTangent(t)).normalize()
    const c = curveAt(chord, t)
    const thick = curveAt([[0, 0.65], [0.4, 0.32], [1, 0.05]], t)
    rings.push(
      Array.from({ length: around }, (_, k) => {
        const a = (k / around) * Math.PI * 2
        return centre
          .clone()
          .addScaledVector(across, Math.cos(a) * c)
          .addScaledVector(normal, Math.sin(a) * thick)
      }),
    )
  }
  return loft(rings)
}

/** Points around each ring of a whale part drawn as wire. */
const WIRE_AROUND = 14

export const whaleParts = () => [
  hullGeometry(90, 32),
  flukeGeometry(1, 20, 16),
  flukeGeometry(-1, 20, 16),
]
export const whaleWire = () =>
  [
    hullGeometry(24, WIRE_AROUND),
    flukeGeometry(1, 6, WIRE_AROUND),
    flukeGeometry(-1, 6, WIRE_AROUND),
  ].map((part) => {
    const wire = wireframe(part)
    part.dispose()
    return wire
  })

/** Wire drawing of a lofted shape: ribs and stringers only. */
function wireframe(geometry: THREE.BufferGeometry) {
  const around = WIRE_AROUND
  const p = geometry.getAttribute("position")
  const rings = p.count / around
  const points: number[] = []
  const push = (i: number) => points.push(p.getX(i), p.getY(i), p.getZ(i))
  for (let r = 0; r < rings; r++) {
    for (let k = 0; k < around; k++) {
      push(r * around + k)
      push(r * around + ((k + 1) % around))
      if (r < rings - 1) {
        push(r * around + k)
        push((r + 1) * around + k)
      }
    }
  }
  const wire = new THREE.BufferGeometry()
  wire.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  return wire
}

/** Texture pixels per drawn unit; keeps edges crisp up close. */
const DETAIL = 4

function canvasTexture(
  w: number,
  h: number,
  draw: (rect: (x: number, y: number, w: number, h: number, c: string) => void) => void,
) {
  const canvas = document.createElement("canvas")
  canvas.width = w * DETAIL
  canvas.height = h * DETAIL
  const ctx = canvas.getContext("2d")!
  ctx.scale(DETAIL, DETAIL)
  draw((x, y, rw, rh, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, rw, rh)
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.colorSpace = THREE.NoColorSpace
  return texture
}

const SHADOW: RGB = [8, 18, 30]
const SUN: RGB = [255, 246, 226]

function steelTexture(paint: RGB, door: boolean) {
  const dark = css(mix(paint, SHADOW, 0.55))
  const groove = css(mix(paint, SHADOW, 0.26))
  const ridge = css(mix(paint, SUN, 0.16))
  const w = door ? 28 : 60
  return canvasTexture(w, 24, (rect) => {
    rect(0, 0, w, 24, css(paint))
    for (let x = 3; x < w - 2; x += 4) {
      rect(x, 2, 1, 20, groove)
      rect(x + 1, 2, 1, 20, ridge)
    }
    rect(0, 0, w, 2, dark)
    rect(0, 22, w, 2, dark)
    rect(0, 0, 2, 24, dark)
    rect(w - 2, 0, 2, 24, dark)
    if (door) {
      rect(13, 0, 2, 24, dark)
      for (const x of [6, 9, 18, 21]) rect(x, 2, 1, 20, css(mix(paint, SUN, 0.5)))
      rect(8, 11, 4, 2, dark)
      rect(16, 11, 4, 2, dark)
    }
  })
}

const interior = () =>
  canvasTexture(64, 64, (rect) => {
    rect(0, 0, 64, 64, "#0a1829")
    for (let i = 0; i <= 64; i += 16) {
      rect(i - 0.25, 0, 0.5, 64, "#1c568a")
      rect(0, i - 0.25, 64, 0.5, "#1c568a")
    }
    for (let i = 0; i <= 64; i += 16) {
      for (let k = 0; k <= 64; k += 16) rect(i - 0.75, k - 0.75, 1.5, 1.5, "#4aa3ea")
    }
  })

type Wall = { hinge: THREE.Group; axis: "x" | "z" | "y"; open: number; door: boolean }

/** A container whose doors swing and whose walls fold flat. */
export class Container {
  group = new THREE.Group()
  /** Rises off the stack when the container is on show. */
  lift = 0
  doors = 0
  unpack = 0
  closed: THREE.Mesh
  edges: THREE.LineSegments
  private rig = new THREE.Group()
  private walls: Wall[] = []
  private skin: THREE.ShaderMaterial[] = []
  private glow = glowMaterial()

  constructor(
    public index: number,
    insideMap: THREE.Texture,
  ) {
    const paint = ACCENT_PAINT[CARGO[index].paint]
    const side = solidMaterial({ map: steelTexture(paint, false) })
    const door = solidMaterial({ map: steelTexture(paint, true) })
    const inside = solidMaterial({ map: insideMap })
    this.skin = [side, door]
    for (const m of this.skin) m.uniforms.uBounds.value.set(-BOX.h / 2, BOX.h / 2)
    inside.uniforms.uGlow.value = 0.45

    const { w, h, d } = BOX
    const box = new THREE.BoxGeometry(w, h, d)
    this.closed = new THREE.Mesh(box, [side, side, side, side, door, side])
    this.closed.userData.container = index
    this.edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), this.glow)
    this.group.add(this.closed, this.edges, this.rig)
    this.rig.visible = false

    const t = 0.07
    const panel = (
      size: [number, number, number],
      hinge: [number, number, number],
      offset: [number, number, number],
      faces: THREE.Material[],
      axis: Wall["axis"],
      open: number,
      isDoor = false,
    ) => {
      const pivot = new THREE.Group()
      pivot.position.set(...hinge)
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), faces)
      mesh.position.set(...offset)
      pivot.add(mesh)
      this.rig.add(pivot)
      this.walls.push({ hinge: pivot, axis, open, door: isDoor })
    }
    // faces are ordered +x -x +y -y +z -z
    const s = side
    const i = inside
    panel([w, t, d], [0, -h / 2, 0], [0, 0, 0], [s, s, i, s, s, s], "x", 0)
    panel([t, h, d], [-w / 2, -h / 2, 0], [0, h / 2, 0], [i, s, s, s, s, s], "z", 1.35)
    panel([t, h, d], [w / 2, -h / 2, 0], [0, h / 2, 0], [s, i, s, s, s, s], "z", -1.35)
    panel([w, h, t], [0, -h / 2, -d / 2], [0, h / 2, 0], [s, s, s, s, i, s], "x", -1.35)
    panel([w, t, d], [0, h / 2, -d / 2], [0, 0, d / 2], [s, s, s, i, s, s], "x", -2.1)
    const leaf = (sign: number) =>
      panel(
        [w / 2, h, t],
        [(sign * w) / 2, 0, d / 2],
        [(-sign * w) / 4, 0, 0],
        [door, door, door, door, side, i],
        "y",
        sign * 2.25,
        true,
      )
    leaf(-1)
    leaf(1)
    // image layers stacked at the far end
    for (let k = 0; k < 4; k++) {
      const layer = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.5, 0.09, 1),
        solidMaterial({ color: ["#2496ed", "#1b6fb4", "#5bb4f5", "#cfe8fb"][k] }),
      )
      ;(layer.material as THREE.ShaderMaterial).uniforms.uGlow.value = 0.2
      layer.position.set(0, -h / 2 + 0.16 + k * 0.15, -d / 2 + 0.95)
      this.rig.add(layer)
    }
  }

  /** `build` rises 0..1 as the container is assembled. */
  update(build: number, hover: number, outline: number) {
    const open = this.doors > 0.004 || this.unpack > 0.004
    this.closed.visible = !open && build > 0.001
    this.rig.visible = open
    for (const m of this.skin) {
      m.uniforms.uBuild.value = build
      m.uniforms.uGlow.value = hover
    }
    this.glow.uniforms.uOpacity.value = Math.max(outline, hover * 0.9)
    this.edges.visible = !open && this.glow.uniforms.uOpacity.value > 0.01
    if (!open) return
    for (const wall of this.walls) {
      wall.hinge.rotation[wall.axis] = wall.open * (wall.door ? this.doors : this.unpack)
    }
  }
}

export function buildContainers(): Container[] {
  const inside = interior()
  return CARGO.map((_, i) => new Container(i, inside))
}
