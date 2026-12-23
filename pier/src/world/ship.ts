import * as THREE from "three"
import { lights } from "./harbor"
import { NO_INK } from "./ink"
import { CARGO, DECK, GANGWAY, SHIP_Z } from "./layout"
import { BOXES, C, cel, type BoxPaint } from "./paint"
import { Sculpt, type P3 } from "./sculpt"

/** How far a corrugated wall stands out, `s` along it: flat, slope, flat, slope. */
function rib(s: number, pitch = 0.44, depth = 0.09): number {
  const t = (((s / pitch) % 1) + 1) % 1
  return depth * (t < 0.3 ? 0 : t < 0.45 ? (t - 0.3) / 0.15 : t < 0.85 ? 1 : (1 - t) / 0.15)
}
/** The places along a corrugated wall where it bends. */
function bends(length: number, pitch = 0.44): number[] {
  const out = [0]
  for (let k = 0; k * pitch < length; k++) for (const t of [0.3, 0.45, 0.85, 1]) if ((k + t) * pitch < length) out.push((k + t) * pitch)
  return [...out, length]
}

/** A shipping container standing on `at`, long side to the front. */
export function container(s: Sculpt, at: P3, paint: BoxPaint, turn = 0) {
  const [skin, frame] = BOXES[paint]
  const { length: full, depth: D, height: H } = CARGO
  const L = full - 0.06
  const put = ([x, y, z]: P3): P3 => {
    const [c, n] = [Math.cos(turn), Math.sin(turn)]
    return [at[0] + x * c + z * n, at[1] + y, at[2] - x * n + z * c]
  }
  const wall = (length: number, place: (u: number, out: number, y: number) => P3) => {
    const us = bends(length)
    const line = (y: number) => us.map((u) => put(place(u, rib(u) - 0.1, y)))
    s.skin([line(H - 0.1), line(0.1)], skin)
  }
  wall(L, (u, out, y) => [u - L / 2, y, D / 2 + out])
  wall(L, (u, out, y) => [L / 2 - u, y, -D / 2 - out])
  wall(D, (u, out, y) => [L / 2 + out, y, D / 2 - u])
  wall(D, (u, out, y) => [-L / 2 - out, y, u - D / 2])
  const bar = (size: P3, p: P3, color: string = frame) => s.box(size, put(p), color, [0, turn, 0])
  bar([L - 0.1, 0.05, D - 0.1], [0, H - 0.06, 0], skin)
  for (const y of [0.07, H - 0.07]) {
    for (const z of [-1, 1]) bar([L, 0.14, 0.12], [0, y, z * (D / 2 - 0.05)])
    for (const x of [-1, 1]) bar([0.12, 0.14, D], [x * (L / 2 - 0.05), y, 0])
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      bar([0.14, H, 0.14], [x * (L / 2 - 0.05), H / 2, z * (D / 2 - 0.05)])
      for (const y of [0.09, H - 0.09]) bar([0.2, 0.18, 0.2], [x * (L / 2 - 0.07), y, z * (D / 2 - 0.07)], "#5a6268")
    }
  }
}

/** How wide the hull is at the deck, from stern to bow. */
const BEAM: [number, number][] = [
  [9.6, 0], [9.65, 1.1], [10.1, 2.3], [11.1, 3.5], [12.4, 4.1], [14, 4.2], [24.2, 4.2], [25.8, 3.95], [26.9, 3.2], [27.5, 2.2], [27.75, 1.1], [27.8, 0],
]

/** The outline of the deck, evenly walked: front side from stern to bow, then back. */
function outline() {
  const front = BEAM.map(([x, w]) => new THREE.Vector2(x, w))
  const back = BEAM.slice(1, -1).reverse().map(([x, w]) => new THREE.Vector2(x, -w))
  const curve = new THREE.CatmullRomCurve3([...front, ...back].map((p) => new THREE.Vector3(p.x, 0, p.y)), true, "centripetal")
  const length = curve.getLength()
  curve.arcLengthDivisions = 800
  curve.updateArcLengths()
  return { curve, length }
}

/** Two flukes on a stock, as sheet steel in a frame. */
function flukes(s: Sculpt, at: THREE.Vector3) {
  const across = new THREE.Vector3(0.9, 0, 0.44)
  const thick = new THREE.Vector3(-0.44, 0, 0.9)
  const put = (u: number, v: number, w: number): P3 =>
    at.clone().addScaledVector(across, u).addScaledVector(new THREE.Vector3(-0.12, 0.99, 0), v).addScaledVector(thick, w).toArray() as P3
  // from the stock out along the trailing edge to the tip, and back along the leading edge
  const upper: [number, number][] = [[0, 0.62], [0.5, 1.05], [1.05, 1.5], [1.65, 1.82], [2.3, 1.98], [2.85, 1.92]]
  const lower: [number, number][] = [[0, -0.35], [0.5, -0.05], [1.15, 0.4], [1.85, 0.9], [2.45, 1.4], [2.85, 1.92]]
  for (const side of [-1, 1]) {
    // ribs run from root to tip, so the steel is folded like the containers'
    const strips = 9
    const line = (k: number, face: number) =>
      upper.map(([ux, uy], i) => {
        const t = k / strips
        const [lx, ly] = lower[i]
        const fold = face * (0.09 + (k % 2 ? 0.06 : 0) * (1 - i / 6))
        return put(side * (ux + (lx - ux) * t), uy + (ly - uy) * t, fold)
      })
    for (const face of [1, -1]) {
      const rows = Array.from({ length: strips + 1 }, (_, k) => line(k, face))
      s.skin(rows, C.whale, true)
    }
    const edge = [...upper, ...lower.slice(0, -1).reverse()].map(([u, v]) => put(side * u, v, 0))
    s.bars([...edge, edge[0]], 0.12, C.whaleFrame)
    for (const p of edge) s.ball(0.125, p, C.whaleFrame)
  }
}

/**
 * Half container ship, half Docker's whale. The hull is folded steel in a
 * frame, like the containers it carries: flat deck, blunt bow, pale belly for
 * the paint below the waterline, a tail for a rudder, and a funnel where the
 * whale blows.
 */
export class Ship {
  group = new THREE.Group()
  private puffs: THREE.Mesh[] = []
  private funnel: P3 = [24.95, DECK + 4.05, SHIP_Z - 0.3]

  constructor(glow: THREE.Material, lit: THREE.Material) {
    const paint = cel()
    const { curve, length } = outline()
    const pitch = length / Math.round(length / 0.46)
    const stops = bends(length, pitch)
    // the hull narrows towards the keel, most of all at the stern
    const MID = 18.6
    const ring = (y: number, out: (s: number) => number): P3[] =>
      stops.map((d) => {
        const u = (d / length) % 1
        const p = curve.getPointAt(u)
        const t = curve.getTangentAt(u)
        const n = new THREE.Vector3(-t.z, 0, t.x).normalize()
        const deep = Math.max(0, (DECK - y) / (DECK + 2.4))
        const o = out(d)
        const slim = 1 - 0.2 * deep ** 2.2
        const x = MID + (p.x + n.x * o - MID) * (1 - (p.x < MID ? 0.24 : 0.1) * deep ** 1.7)
        return [x, y, SHIP_Z + (p.z + n.z * o) * slim]
      })
    const fold = (d: number) => rib(d, pitch, 0.1) - 0.05
    const hull = new Sculpt()
    hull.skin([1.75, 1, 0.2, -0.45].map((y) => ring(y, fold)), C.whale)
    hull.skin([ring(-0.62, fold), ring(-1.3, fold), ring(-2.2, fold)], C.cream)
    const band = (hi: number, lo: number, out: number, color: string) =>
      hull.skin([ring(hi, () => -0.1), ring(hi, () => out), ring(lo, () => out), ring(lo, () => -0.1)], color)
    band(DECK + 0.12, 1.72, 0.13, C.whaleFrame)
    band(-0.4, -0.65, 0.1, C.whaleFrame)

    // posts between the panels, as at the corners of a container
    for (const u of [0.03, 0.115, 0.2, 0.285, 0.37, 0.455, 0.545, 0.7, 0.85, 0.97]) {
      const foot: P3[] = [1.75, 1, 0.2, -0.45].map((y) => {
        const row = ring(y, () => 0.06)
        return row[Math.min(row.length - 1, Math.round(u * row.length))]
      })
      hull.bars(foot, 0.1, C.whaleFrame)
      const [x, , z] = foot[0]
      hull.box([0.32, 0.3, 0.32], [x, DECK - 0.1, z], "#5a6268")
    }

    const deck = new THREE.Shape(curve.getSpacedPoints(120).map((p) => new THREE.Vector2(p.x, -p.z)))
    hull.add(new THREE.ShapeGeometry(deck).rotateX(-Math.PI / 2), C.whaleDeck, [0, DECK, SHIP_Z])

    // the stock of the tail: ring after ring of plate, curling up out of the stern
    const bend = new THREE.CatmullRomCurve3(
      [[11.2, 0.55], [9.9, 0.75], [8.75, 1.5], [8.05, 2.65], [7.75, 3.9], [7.7, 4.6]].map(([x, y]) => new THREE.Vector3(x, y, SHIP_Z)),
    )
    const rings = 11
    const tube = (t: number, swell: number): P3[] => {
      const p = bend.getPoint(t)
      const along = bend.getTangent(t)
      const up = new THREE.Vector3(-along.y, along.x, 0).normalize()
      const wide = (2.1 * (1 - t) ** 1.25 + 0.36) * swell
      const tall = (1.05 * (1 - t) ** 0.9 + 0.32) * swell
      return Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        // a box with its corners cut, rather than round
        const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) / 1.42)
        return p.clone().addScaledVector(up, -Math.cos(a) * k * tall).add(new THREE.Vector3(0, 0, Math.sin(a) * k * wide)).toArray() as P3
      })
    }
    for (let r = 0; r < rings; r++) {
      const [a, b] = [r / rings, (r + 1) / rings]
      const m = a + (b - a) * 0.78
      hull.skin([tube(a, 1), tube(m, 0.97)], C.whale, true)
      hull.skin([tube(m, 0.97), tube(m, 1.07), tube(b, 1.07), tube(b, 1)], C.whaleFrame, true)
    }
    flukes(hull, new THREE.Vector3(7.7, 4.55, SHIP_Z))

    // a fin of plate on either side, where a ship has its stabilizers
    for (const side of [1, -1]) {
      const z = (out: number) => SHIP_Z + side * (4.0 + out)
      // root along the hull, swept back and down to a blunt tip
      const root: [number, number][] = [[22.6, 1.25], [21.9, 1.2], [21.1, 1.12], [20.3, 1.02]]
      const tip: [number, number][] = [[20.2, 0.02], [19.75, -0.02], [19.3, 0.02], [18.95, 0.16]]
      const line = (t: number, lift: number): P3[] =>
        root.map(([x, y], i) => [x + (tip[i][0] - x) * t, y + (tip[i][1] - y) * t ** 1.3 + lift, z(0.12 + 0.85 * Math.sin(t * 1.5))])
      const fin = Array.from({ length: 9 }, (_, k) => line(k / 8, k % 2 ? 0.05 : 0))
      hull.skin(fin, C.whale, true)
      const edge = [...line(0, 0), ...line(0.5, 0).slice(-1), ...[...line(1, 0)].reverse(), line(0.5, 0)[0], line(0, 0)[0]]
      hull.bars(edge, 0.075, C.whaleFrame)
      for (const p of edge) hull.ball(0.08, p, C.whaleFrame)
    }

    // the porthole, where the whale's eye would be
    {
      const [x, y, r] = [25.1, 0.85, 0.3]
      const w = this.side(x) + 0.2
      hull.add(new THREE.TorusGeometry(r, r * 0.24, 8, 22), C.brass, [x, y, w])
      hull.add(new THREE.CylinderGeometry(r * 1.15, r * 1.15, 0.26, 22), C.whaleFrame, [x, y, w - 0.12], [Math.PI / 2, 0, 0])
      hull.add(new THREE.CylinderGeometry(r, r, 0.04, 22), "#22333f", [x, y, w + 0.03], [Math.PI / 2, 0, 0])
      hull.ball([r * 0.24, r * 0.24, 0.02], [x - r * 0.3, y + r * 0.32, w + 0.06], C.cream)
    }

    // the wheelhouse on the brow
    const house: P3 = [25.1, DECK, SHIP_Z]
    hull
      .block([1.9, 2.3, 3], house, C.cream)
      .block([1.98, 0.28, 3.08], house, C.whaleFrame)
      .block([2.3, 0.16, 3.4], [house[0], DECK + 2.3, house[2]], BOXES.red[0])
      .block([1.5, 0.12, 2.4], [house[0], DECK + 2.46, house[2]], BOXES.red[1])
      .block([0.62, 1.75, 0.08], [24.65, DECK + 0.05, SHIP_Z + 1.52], C.woodDark)
      .ball(0.045, [24.86, DECK + 0.95, SHIP_Z + 1.6], C.brass)
    const windows = new Sculpt()
      .box([0.72, 0.62, 0.05], [25.55, DECK + 1.55, SHIP_Z + 1.51], "#fff")
      .box([0.05, 0.62, 0.95], [26.06, DECK + 1.55, SHIP_Z + 0.75], "#fff")
      .box([0.05, 0.62, 0.95], [26.06, DECK + 1.55, SHIP_Z - 0.75], "#fff")
    const panes = windows.build(glow, 0)
    panes.castShadow = false
    this.group.add(panes)
    hull.bars([[25.17, DECK + 1.22, SHIP_Z + 1.53], [25.93, DECK + 1.22, SHIP_Z + 1.53], [25.93, DECK + 1.88, SHIP_Z + 1.53], [25.17, DECK + 1.88, SHIP_Z + 1.53], [25.17, DECK + 1.22, SHIP_Z + 1.53]], 0.035, C.whaleFrame)

    // the funnel: its blowhole
    const [fx, , fz] = this.funnel
    hull
      .cyl(0.42, 0.5, 1.15, [fx, DECK + 3.1, fz], C.whale)
      .cyl(0.445, 0.455, 0.24, [fx, DECK + 3.35, fz], C.cream)
      .cyl(0.47, 0.47, 0.13, [fx, DECK + 3.7, fz], C.whaleFrame)
      .cyl(0.34, 0.34, 0.02, [fx, DECK + 3.77, fz], C.dark)
    // the mast
    hull.bars([[26.4, DECK, SHIP_Z], [26.55, DECK + 3.9, SHIP_Z]], 0.05, C.whaleFrame)
    hull.bars([[26.5, DECK + 3.1, SHIP_Z - 0.7], [26.5, DECK + 3.1, SHIP_Z + 0.7]], 0.035, C.whaleFrame)

    // the anchor under the bow
    const ax = 26.35
    const az = this.side(ax) + 0.16
    hull
      .cyl(0.2, 0.2, 0.12, [ax, 1.2, az - 0.08], "#4a5258", [Math.PI / 2, 0, 0])
      .bars([[ax, 1.2, az], [ax, 0.42, az + 0.04]], 0.05, "#4a5258")
      .tube([[ax - 0.32, 0.66, az + 0.04], [ax - 0.2, 0.44, az + 0.04], [ax, 0.38, az + 0.04], [ax + 0.2, 0.44, az + 0.04], [ax + 0.32, 0.66, az + 0.04]], 0.05, "#4a5258")

    // rails, open where the gangway lands
    const rail: P3[] = []
    const flush = () => {
      if (rail.length < 2) return
      hull.bars(rail.map(([x, y, z]): P3 => [x, y + 0.92, z]), 0.032, C.cream)
      hull.bars(rail.map(([x, y, z]): P3 => [x, y + 0.5, z]), 0.024, C.cream)
      for (const [x, y, z] of rail) hull.bars([[x, y, z], [x, y + 0.92, z]], 0.032, C.cream)
      rail.length = 0
    }
    for (let i = 0; i <= 46; i++) {
      const p = curve.getPointAt((i / 46) % 1)
      const [x, z] = [p.x, SHIP_Z + p.z * 0.985]
      if ((p.z > 0 && x > GANGWAY.x0 - 0.35 && x < GANGWAY.x1 + 0.35) || x < 10.4) flush()
      else rail.push([x, DECK, z])
    }
    flush()

    // the cargo: the front row holds a section each
    const slot = (i: number) => CARGO.x + CARGO.length * (i + 0.5)
    const [d1, d2] = [DECK + 0.02, DECK + 0.02 + CARGO.height]
    const d3 = d2 + CARGO.height
    const front: BoxPaint[] = ["yellow", "red", "green", "blue"]
    front.forEach((p, i) => container(hull, [slot(i), d1, CARGO.z], p))
    const above: BoxPaint[] = ["teal", "cream", "red"]
    above.forEach((p, i) => container(hull, [slot(i + 0.45), d2, CARGO.z], p, [0.012, -0.02, 0.015][i]))
    container(hull, [slot(1.2), d3, CARGO.z], "yellow", -0.03)
    const behind: BoxPaint[] = ["cream", "blue", "teal", "red"]
    behind.forEach((p, i) => container(hull, [slot(i), d1, CARGO.z - 2.45], p))
    container(hull, [slot(1.5), d2, CARGO.z - 2.45], "green")
    container(hull, [slot(2.5), d2, CARGO.z - 2.45], "yellow")
    // dressed with lights, from the flukes over the top box to the mast
    const bulbs = new Sculpt()
    const peak: P3 = [slot(1.2), d3 + CARGO.height + 0.75, CARGO.z]
    hull.bars([[peak[0], d3 + CARGO.height, peak[2]], peak], 0.05, C.whaleFrame)
    lights(hull, bulbs, [9.9, 6.0, SHIP_Z + 0.9], peak, 0.5, 6, 0.1)
    lights(hull, bulbs, peak, [26.55, DECK + 3.9, SHIP_Z], 0.8, 10, 0.1)
    const shine = bulbs.build(lit, 0)
    shine.castShadow = false
    this.group.add(shine)
    this.group.add(hull.build(paint, 0.025))

    const steam = new THREE.MeshBasicMaterial({ color: "#f4efe2", transparent: true, opacity: 0.92 })
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), steam)
      puff.layers.set(NO_INK)
      this.puffs.push(puff)
      this.group.add(puff)
    }
  }

  /** z of the hull's front side at the deck. */
  private side(x: number) {
    const i = Math.max(1, BEAM.findIndex(([bx]) => bx >= x))
    const [[x0, w0], [x1, w1]] = [BEAM[i - 1], BEAM[i]]
    return SHIP_Z + (w0 + ((w1 - w0) * (x - x0)) / (x1 - x0)) * 0.985
  }

  update(time: number, night: number) {
    const [x, y, z] = this.funnel
    this.puffs.forEach((puff, i) => {
      const t = (time * 0.13 + i / this.puffs.length) % 1
      // up, and over to both sides, as a whale blows
      const lean = i % 2 ? 1 : -1
      puff.position.set(x + lean * t * t * 1.5 + 0.12 * Math.sin(time + i), y + t * 2.3 - t * t * 0.7, z + 0.1 * i)
      puff.scale.setScalar(0.16 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.4)
      puff.visible = t < 0.87
    })
    ;(this.puffs[0].material as THREE.MeshBasicMaterial).color.set("#f4efe2").lerp(new THREE.Color("#7f8fb4"), night)
  }
}
