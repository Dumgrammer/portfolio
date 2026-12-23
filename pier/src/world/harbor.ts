import * as THREE from "three"
import type { Air } from "./air"
import { GANGWAY, DECK, PIER, SHIP_Z } from "./layout"
import { SEA } from "./air"
import { C, cel } from "./paint"
import { dice, Sculpt, type P3 } from "./sculpt"
import { leafy } from "./green"

/** Light bulbs on a line between two points. */
export function lights(s: Sculpt, bulbs: Sculpt, a: P3, b: P3, drop: number, count: number, size = 0.075) {
  const at = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  s.tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.018, C.woodDeep, 5)
  for (let i = 1; i <= count; i++) {
    const [x, y, z] = at(i / (count + 1))
    s.cyl(0.03, 0.035, 0.07, [x, y - 0.05, z], C.woodDeep, undefined, 8)
    bulbs.ball([size, size * 1.25, size], [x, y - 0.09 - size, z], "#fff")
  }
}

/** The pier, what lies on it, and the far shore. */
export function harbor(air: Air): THREE.Group {
  const group = new THREE.Group()
  const roll = dice(7)

  const planks = new Sculpt()
  const n = 74
  const w = (PIER.x1 - PIER.x0) / n
  for (let i = 0; i < n; i++) {
    const long = PIER.z1 - PIER.z0 + roll() * 0.24
    planks.box([w - 0.035, 0.12, long], [PIER.x0 + w * (i + 0.5), -0.06 - roll() * 0.012, (PIER.z0 + PIER.z1) / 2 + (roll() - 0.5) * 0.1], roll() < 0.3 ? C.plankDark : C.plank)
  }
  const wide = PIER.x1 - PIER.x0
  for (const z of [PIER.z0 + 0.25, 0.3, PIER.z1 - 0.25]) planks.box([wide, 0.26, 0.22], [PIER.x0 + wide / 2, -0.26, z], C.woodDark)
  // nothing but dark between the planks
  planks.box([wide, 0.02, PIER.z1 - PIER.z0 - 0.2], [PIER.x0 + wide / 2, -0.14, (PIER.z0 + PIER.z1) / 2], "#4d3626")
  for (let x = PIER.x0 + 0.6; x < PIER.x1; x += 3.4) {
    for (const z of [PIER.z0 + 0.15, PIER.z1 - 0.15]) planks.cyl(0.17, 0.19, 2.6, [x, -1.35, z], C.woodDeep, undefined, 10)
  }
  group.add(planks.build(cel({ patches: 0.1 }), 0.015))

  const things = new Sculpt()
  const bulbs = new Sculpt()
  // bollards, with the ship's lines made fast to them
  const bollard = (x: number, z: number) =>
    things.lathe([[0, 0.62], [0.2, 0.6], [0.24, 0.52], [0.2, 0.44], [0.13, 0.38], [0.13, 0.1], [0.24, 0.06], [0.24, 0], [0, 0]].map(([r, y]) => [r, y]), [x, 0, z], C.dark, 16)
  bollard(9.4, -3.6)
  bollard(24.6, -3.6)
  bollard(18.6, -3.6)
  const line = (a: P3, b: P3) => things.tube([a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3 - 0.35, (a[2] * 2 + b[2]) / 3], [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3 - 0.35, (a[2] + b[2] * 2) / 3], b], 0.045, C.rope)
  line([9.4, 0.32, -3.6], [11.4, DECK + 0.05, SHIP_Z + 3.7])
  line([24.6, 0.32, -3.6], [23.2, DECK + 0.05, SHIP_Z + 4.1])
  for (const [x, z] of [[9.4, -3.6], [24.6, -3.6]]) for (const y of [0.24, 0.31]) things.add(new THREE.TorusGeometry(0.16, 0.04, 6, 16), C.rope, [x, y, z], [Math.PI / 2, 0, 0])
  for (let k = 0; k < 4; k++) things.add(new THREE.TorusGeometry(0.48 - k * 0.03, 0.055, 7, 24), C.rope, [28, 0.06 + k * 0.1, -3.55], [Math.PI / 2, 0, 0])

  // crates by the wall
  const crate = (x: number, y: number, z: number, size: number, turn: number) => {
    things.block([size, size, size], [x, y, z], C.wood, [0, turn, 0])
    const spin = (dx: number, dz: number): [number, number] => [x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)]
    const h = size / 2
    for (const fy of [0.08, size - 0.08]) for (const [dx, dz, along] of [[0, h, 1], [0, -h, 1], [h, 0, 0], [-h, 0, 0]] as const) {
      const [px, pz] = spin(dx, dz)
      things.box(along ? [size + 0.05, 0.14, 0.05] : [0.05, 0.14, size + 0.05], [px, y + fy, pz], C.woodDark, [0, turn, 0])
    }
    for (const dx of [-h, h]) for (const dz of [-h, h]) {
      const [px, pz] = spin(dx * 0.93, dz * 0.93)
      things.block([0.13, size + 0.02, 0.13], [px, y, pz], C.woodDark, [0, turn, 0])
    }
  }
  crate(7, 0, -3.35, 1, 0.08)
  crate(7.95, 0, -3.1, 0.72, -0.2)
  things.lathe([[0, 0], [0.2, 0], [0.27, 0.36], [0.31, 0.36], [0.31, 0.44], [0.24, 0.44], [0, 0.4]], [7, 1, -3.35], C.pot, 16)
  group.add(leafy([7, 1.42, -3.35], 0.55, 60, 3))

  // the gangway
  const run = GANGWAY.z1 + 5.5
  const slope = Math.atan2(DECK, run)
  const mid: P3 = [(GANGWAY.x0 + GANGWAY.x1) / 2, DECK / 2 - 0.05, GANGWAY.z1 - run / 2]
  const wideG = GANGWAY.x1 - GANGWAY.x0
  things.box([wideG, 0.09, Math.hypot(run, DECK)], mid, C.wood, [slope, 0, 0])
  for (let i = 1; i < 11; i++) {
    const t = i / 11
    things.box([wideG - 0.16, 0.05, 0.07], [mid[0], DECK * t + 0.02, GANGWAY.z1 - run * t], C.woodDark, [slope, 0, 0])
  }
  for (const x of [GANGWAY.x0, GANGWAY.x1]) {
    const post = (t: number): P3 => [x, DECK * t, GANGWAY.z1 - run * t]
    const top = (t: number): P3 => [x, DECK * t + 0.9, GANGWAY.z1 - run * t]
    for (const t of [0.02, 0.34, 0.66, 0.98]) things.bars([post(t), top(t)], 0.035, C.cream)
    things.bars([top(0.02), top(0.98)], 0.035, C.cream)
    things.bars([post(0), post(1)], 0.07, C.whaleFrame)
  }

  // low lamps along the edge
  for (const x of [10.9, 16.4, 21.8, 27]) {
    things.cyl(0.05, 0.08, 0.95, [x, 0.47, PIER.z0 + 0.3], C.dark, undefined, 10).cyl(0.05, 0.17, 0.1, [x, 1.2, PIER.z0 + 0.3], C.dark, undefined, 12)
    bulbs.cyl(0.1, 0.1, 0.2, [x, 1.05, PIER.z0 + 0.3], "#fff", undefined, 12)
    air.lamp(x, 1.7, PIER.z0 + 1.5, 3)
  }

  // the lantern
  const [lx, lz] = [10.2, 3.3]
  things
    .block([0.5, 0.42, 0.5], [lx, 0, lz], C.wood)
    .cyl(0.17, 0.19, 0.06, [lx, 0.45, lz], C.dark, undefined, 12)
    .cyl(0.05, 0.19, 0.16, [lx, 0.92, lz], C.dark, undefined, 12)
    .add(new THREE.TorusGeometry(0.13, 0.016, 6, 16), C.dark, [lx, 1.06, lz])
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2
    things.bars([[lx + Math.cos(a) * 0.15, 0.46, lz + Math.sin(a) * 0.15], [lx + Math.cos(a) * 0.15, 0.86, lz + Math.sin(a) * 0.15]], 0.016, C.dark)
  }
  bulbs.cyl(0.11, 0.11, 0.32, [lx, 0.66, lz], "#fff", undefined, 12)
  air.lamp(lx, 0.95, lz + 0.35, 2.4)
  group.add(things.build(cel(), 0.012))
  const glow = bulbs.build(air.glowing("#fbeec4", "#ffd07a"), 0)
  glow.castShadow = false
  group.add(glow)

  // the far shore: hills, a terminal, and a lighthouse
  const far = new Sculpt()
  const hill = (x: number, z: number, rx: number, h: number, color: string) => far.ball([rx, h, rx * 0.3], [x, SEA - 0.6, z], color)
  hill(-40, -120, 46, 15, "#78a69a")
  hill(12, -135, 60, 12, "#86b0a4")
  hill(70, -120, 44, 18, "#78a69a")
  hill(-62, -95, 26, 9, "#5f9580")
  hill(96, -95, 30, 10, "#5f9580")
  far.block([64, 1.4, 6], [40, SEA, -82], "#8e8a7c")
  const paints = ["#c4705a", "#6d97b5", "#d7ad5e", "#6ba085", "#d9cfb8"]
  for (let i = 0; i < 30; i++) {
    const h = 1 + Math.floor(roll() * 3)
    for (let k = 0; k < h; k++) far.block([4, 1.7, 2.2], [12 + (i % 15) * 4.2, SEA + 1.4 + k * 1.75, -81 - Math.floor(i / 15) * 2.4], paints[Math.floor(roll() * paints.length)])
  }
  for (const x of [20, 47]) {
    for (const [dx, dz] of [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6]]) far.block([0.7, 13, 0.7], [x + dx, SEA + 1.4, -80 + dz], "#c4705a")
    far.block([6.4, 0.9, 4.2], [x, SEA + 8, -80], "#c4705a").block([1, 1, 25], [x, SEA + 14, -74], "#c4705a").block([0.8, 6, 0.8], [x, SEA + 15, -80], "#c4705a")
    far.bars([[x, SEA + 21, -80], [x, SEA + 15, -64]], 0.16, "#c4705a")
  }
  const [hx, hz] = [-26, -62]
  far
    .ball([11, 2.6, 5], [hx, SEA - 0.4, hz], "#a5977f")
    .cyl(1.25, 1.9, 9, [hx, SEA + 6, hz], C.cream)
    .cyl(1.5, 1.62, 2, [hx, SEA + 6.4, hz], "#c4705a")
    .cyl(1.7, 1.7, 0.4, [hx, SEA + 10.6, hz], C.dark)
    .cyl(0.1, 1.6, 1.4, [hx, SEA + 13.1, hz], "#c4705a")
  const land = far.build(cel({ patches: 0.05 }), 0.12)
  land.castShadow = land.receiveShadow = false
  group.add(land)
  const beam = new Sculpt().cyl(0.95, 0.95, 1.5, [hx, SEA + 11.6, hz], "#fff").build(air.glowing("#fbeec4", "#ffdc92"), 0)
  beam.castShadow = false
  group.add(beam)
  return group
}
