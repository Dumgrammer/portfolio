import * as THREE from "three"
import { BUILD_BERTH } from "~/world/camera"
import { PAINT } from "~/world/cargo"
import { buoyGeometry } from "~/world/fleet"
import { hash, mix, rgb, type RGB } from "~/world/pixels"
import { glowMaterial, voxelMaterial, WATER } from "~/world/shaders"
import { LAMP, Voxels } from "~/world/voxels"

/**
 * The harbor the whale sails through. Positions are along the route: a thing
 * at x = 100 is level with the whale once it has sailed 100.
 */

const INK = rgb("#0e1c33")
const STONE = rgb("#8d99a6")
const STONE_DARK = rgb("#67747f")
const CREAM = rgb("#d8d6c8")
const RED = rgb("#a34c3d")
const YELLOW = rgb("#c4923f")
const dark = (c: RGB, t = 0.3) => mix(c, INK, t)

function lighthouse(): THREE.BufferGeometry {
  const v = new Voxels()
  v.box(-15, 0, -9, 30, 6, 18, (x, y, z) => {
    const r = Math.hypot((x + 0.5) / 14, (z + 0.5) / 8.5) + hash(x * 3 + z, y) * 0.16
    if (r > 1 - y * 0.13) return null
    return y > 2 && hash(x, z) > 0.35 ? rgb("#5f9160") : hash(x + y, z) > 0.5 ? STONE : STONE_DARK
  })
  for (let y = 5; y < 27; y++) {
    const r = 3.1 - (y - 5) * 0.045
    const c = Math.floor((y - 5) / 4.4) % 2 ? CREAM : RED
    v.box(-4, y, -4, 8, 1, 8, (x, _, z) => {
      if (Math.hypot(x + 0.5, z + 0.5) > r) return null
      return z > 1 && x === 0 && y % 7 === 2 ? LAMP : c
    })
  }
  v.box(-4, 27, -4, 8, 1, 8, INK)
  v.box(-3, 28, -3, 6, 3, 6, (x, _, z) =>
    (x === -3 || x === 2) && (z === -3 || z === 2) ? INK : LAMP,
  )
  v.box(-4, 31, -4, 8, 1, 8, RED).box(-3, 32, -3, 6, 1, 6, dark(RED, 0.15)).box(-1, 33, -1, 2, 2, 2, INK)
  // keeper's house
  v.box(6, 3, -2, 7, 5, 6, (x, y, z) => (z === 3 && y === 5 && x % 3 === 1 ? LAMP : CREAM))
  v.box(5, 8, -3, 9, 1, 8, RED).box(6, 9, -1, 7, 1, 4, RED)
  return v.build(0.9)
}

/** Ship-to-shore gantry crane, its boom reaching over the water. */
function shoreCrane(paint: RGB): THREE.BufferGeometry {
  const v = new Voxels()
  const d = dark(paint, 0.25)
  for (const x of [-6, 5]) {
    for (const z of [-6, 5]) v.box(x, 0, z, 2, 24, 2, paint)
    v.box(x, 10, -6, 2, 1, 13, d)
    v.line([x, 11, -5], [x, 22, 5], d)
  }
  v.box(-6, 14, 5, 13, 1, 2, d).box(-6, 14, -6, 13, 1, 2, d)
  v.box(-1, 24, -16, 3, 2, 42, (x, y, z) => (y === 25 && z % 3 === 0 && x === 0 ? null : paint))
  v.box(-1, 26, -2, 3, 10, 2, paint)
  v.line([0, 35, 0], [0, 26, 24], d).line([0, 35, -1], [0, 26, -15], d)
  v.box(-3, 26, -13, 7, 4, 7, STONE_DARK)
  v.box(-1, 21, 8, 4, 3, 4, (x, y, z) => (y === 22 && (z === 11 || x === 2) ? LAMP : CREAM))
  v.box(0, 35, -2, 1, 2, 1, LAMP)
  return v.build(0.95)
}

/** Stone quay with a yard of stacked containers. */
function quay(length: number): THREE.BufferGeometry {
  const v = new Voxels()
  v.box(0, 0, -12, length, 3, 24, (x, y, z) =>
    z < 10 && y < 2 && x > 0 && x < length - 1
      ? null
      : y === 2
        ? z === 11 ? YELLOW : (x + z) % 9 === 0 ? STONE_DARK : STONE
        : x % 6 === 0 ? INK : STONE_DARK,
  )
  const paints = [PAINT.blue, PAINT.red, PAINT.green, PAINT.yellow, PAINT.steel]
  for (let i = 0; i * 7 + 6 < length; i++) {
    for (const [row, z] of [-10, -5].entries()) {
      const tall = Math.floor(hash(i * 5, row + 3) * (row ? 3.2 : 4.6))
      for (let k = 0; k < tall; k++) {
        const c = paints[Math.floor(hash(i, k + row * 9) * paints.length)]
        v.box(i * 7 + 1, 3 + k * 3, z, 6, 3, 3, (x, y) =>
          (y - 3) % 3 === 2 ? dark(c, 0.35) : x % 2 ? c : dark(c, 0.14),
        )
      }
    }
  }
  return v.build(1.1)
}

/** Skyline behind the quay. */
function city(length: number): THREE.BufferGeometry {
  const v = new Voxels()
  let x = 0
  for (let i = 0; x < length; i++) {
    const w = 5 + Math.floor(hash(i, 1) * 6)
    const h = 5 + Math.floor(hash(i, 2) ** 2 * 13)
    const c = [rgb("#6f86a8"), rgb("#8a9ab2"), rgb("#5a7196")][i % 3]
    v.box(x, 0, 0, w, h, 5, (a, b, k) => {
      if (k < 4 && a > x && a < x + w - 1 && b < h - 1) return null
      return k === 4 && b % 3 === 1 && a % 2 === 0 && hash(a, b + i) > 0.9 ? LAMP : c
    })
    x += w + (hash(i, 4) > 0.6 ? 2 : 0)
  }
  return v.build(2.1)
}

/** Suspension bridge: the network between two shores. */
function bridge(): THREE.BufferGeometry {
  const v = new Voxels()
  const half = 46
  const tower = 24
  v.box(-half, 11, 0, half * 2, 2, 4, (x, y) => (y === 11 && x % 4 === 0 ? null : dark(RED, 0.1)))
  for (const t of [-tower, tower]) {
    v.box(t - 1, 0, 0, 3, 34, 1, RED).box(t - 1, 0, 3, 3, 34, 1, RED)
    for (const y of [18, 25, 32]) v.box(t - 1, y, 1, 3, 2, 2, RED)
    v.box(t - 3, 0, -1, 7, 3, 6, STONE_DARK).box(t, 34, 1, 1, 1, 1, LAMP)
  }
  for (let x = -half; x < half; x++) {
    const inner = Math.abs(x) <= tower
    const y = inner
      ? 15 + 18 * (x / tower) ** 2
      : 33 - 20 * ((Math.abs(x) - tower) / (half - tower))
    v.set(x, Math.round(y), 3, YELLOW)
    if (x % 4 === 0) v.box(x, 13, 3, 1, Math.max(0, Math.round(y) - 13), 1, dark(YELLOW, 0.3))
  }
  return v.build(1.2)
}

function cloud(seed: number): THREE.BufferGeometry {
  const v = new Voxels()
  const puffs = 3 + Math.floor(hash(seed, 1) * 3)
  for (let i = 0; i < puffs; i++) {
    const r = 2.6 + hash(seed, i + 2) * 2.6
    const cx = (i - (puffs - 1) / 2) * 4.6
    v.box(-20, 0, -4, 40, 7, 8, (x, y, z) =>
      Math.hypot((x + 0.5 - cx) / 1.25, (y + 0.2) * 1.15, z * 1.1) < r ? rgb("#ffffff") : null,
    )
  }
  return v.build(2.6)
}

function tug(): THREE.BufferGeometry {
  return new Voxels()
    .box(-9, -2, -3, 18, 3, 7, (x, y, z) => (x > 5 && Math.abs(z) > 8 - x ? null : y === 0 ? CREAM : RED))
    .box(-5, 1, -2, 8, 4, 5, (x, y, z) => (y === 3 && (z === 2 || x === 2) && x % 2 === 0 ? LAMP : CREAM))
    .box(-6, 5, -3, 10, 1, 7, rgb("#2b5e96"))
    .box(-3, 6, 0, 2, 4, 1, (_, y) => (y === 8 ? CREAM : RED))
    .build(0.55)
}

/** Pier and portal gantry where the tech stack is put together. */
export class BuildCrane {
  group = new THREE.Group()
  /** Top of the pier. */
  static readonly FLOOR = -4.4
  private trolley: THREE.Mesh
  private hook = new THREE.Group()
  private ropes: THREE.Mesh

  constructor() {
    const S = 0.5
    const pier = new Voxels().box(-37, 0, -9, 74, 4, 18, (x, y, z) =>
      y < 3
        ? x % 8 < 3 && (z > 5 || z < -5) ? dark(STONE_DARK) : null
        : z === 8 ? ((x + 40) % 6 < 3 ? YELLOW : INK) : (x * 3 + z) % 11 === 0 ? STONE_DARK : STONE,
    )
    const frame = new Voxels()
    for (const x of [-34, 31]) {
      for (const z of [-7, 5]) {
        frame.box(x, 0, z, 3, 45, 2, (_, y) => (y < 4 ? ((y >> 1) % 2 ? INK : YELLOW) : YELLOW))
      }
      for (const y of [12, 26, 40]) frame.box(x + 1, y, -6, 1, 2, 12, dark(YELLOW, 0.2))
    }
    // lattice beam
    frame.box(-38, 44, -2, 76, 6, 3, (x, y) => {
      if (y === 44 || y === 49) return YELLOW
      const t = ((x % 8) + 8) % 8
      return y - 45 === (t < 4 ? t : 7 - t) ? dark(YELLOW, 0.2) : null
    })
    const mesh = (v: Voxels, y: number) => {
      const m = new THREE.Mesh(v.build(S), voxelMaterial({ keep: 0.35 }))
      m.position.y = y
      this.group.add(m)
      return m
    }
    mesh(pier, WATER)
    mesh(frame, BuildCrane.FLOOR)
    this.trolley = mesh(
      new Voxels()
        .box(-4, 0, -3, 8, 3, 7, INK)
        .box(-3, -3, 0, 5, 3, 4, (x, y, z) => (y === -2 && (z === 3 || x === 1) ? LAMP : RED)),
      BuildCrane.FLOOR + 21,
    )
    const spreader = new Voxels().box(-5, 0, -2, 10, 1, 4, YELLOW).box(-2, 1, -1, 4, 1, 2, INK)
    this.hook.add(new THREE.Mesh(spreader.build(S), voxelMaterial({ keep: 0.35 })))
    const ropes = new Voxels().box(-4, 0, 0, 1, 1, 1, INK).box(3, 0, 0, 1, 1, 1, INK)
    this.ropes = new THREE.Mesh(ropes.build(S), voxelMaterial({ keep: 0.35 }))
    this.group.add(this.hook, this.ropes)
  }

  /** Trolley position along the beam, and height of the spreader over the pier. */
  update(x: number, height: number) {
    const y = BuildCrane.FLOOR + height
    this.trolley.position.x = x
    this.hook.position.set(x, y, 0)
    this.ropes.position.set(x, y + 0.5, -0.25)
    this.ropes.scale.set(1, Math.max(0.1, (BuildCrane.FLOOR + 20 - y) * 2), 0.5)
  }
}

/** All scenery, plus the parts of it that move. */
export class Scenery {
  group = new THREE.Group()
  crane = new BuildCrane()
  private buoys: THREE.Group[] = []
  private clouds: THREE.Mesh[] = []
  private beams: THREE.Mesh[] = []
  private beamLight = glowMaterial("#e3b566")
  private cloudSkin = voxelMaterial({ keep: 0 })

  constructor() {
    const place = (
      geometry: THREE.BufferGeometry, x: number, z: number,
      options: { y?: number; turn?: number; fade?: number; keep?: number } = {},
    ) => {
      const { y = WATER, turn = 0, fade = 30, keep = 0.14 } = options
      const mesh = new THREE.Mesh(geometry, voxelMaterial({ keep }))
      const twin = new THREE.Mesh(geometry, voxelMaterial({ reflection: true, fade, keep }))
      twin.renderOrder = -2
      for (const m of [mesh, twin]) {
        m.position.set(x, y, z)
        m.rotation.y = turn
        this.group.add(m)
      }
    }

    const light = lighthouse()
    for (const [x, z] of [[34, -62], [512, -58]]) {
      place(light, x, z)
      const beam = new THREE.Mesh(beamGeometry(), this.beamLight)
      beam.position.set(x, WATER + 29.5 * 0.9, z)
      this.beams.push(beam)
      this.group.add(beam)
    }

    place(quay(300), 84, -52)
    ;([["red", 104], ["blue", 158], ["yellow", 206], ["red", 262], ["blue", 322], ["yellow", 372]] as const).forEach(
      ([paint, x]) => place(shoreCrane(PAINT[paint]), x, -40, { y: WATER + 3 }),
    )
    place(city(110), 70, -128, { fade: 40 })
    place(city(60), 330, -150, { fade: 40 })
    place(bridge(), 392, -84, { turn: 0.35 })
    const boat = tug()
    place(boat, 68, -26, { turn: 0.5 })
    place(boat, 348, -24, { turn: -0.4 })
    place(boat, 446, -34, { turn: 2.8 })

    const colours = [RED, rgb("#3f9c66"), YELLOW]
    const spots: [number, number][] = [
      [-14, 13], [22, -17], [52, 17], [80, -15], [150, 19], [176, -16], [214, -15],
      [250, 16], [288, -18], [318, 17], [352, 15], [386, -20], [424, 16], [456, -17], [492, 14],
    ]
    spots.forEach(([x, z], i) => {
      const buoy = new THREE.Group()
      const geometry = buoyGeometry(colours[i % 3])
      const twin = new THREE.Mesh(geometry, voxelMaterial({ reflection: true, fade: 6, keep: 0.45 }))
      twin.renderOrder = -2
      buoy.add(new THREE.Mesh(geometry, voxelMaterial({ keep: 0.45 })), twin)
      buoy.position.set(x, WATER, z)
      this.buoys.push(buoy)
      this.group.add(buoy)
    })

    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(cloud(i), this.cloudSkin)
      mesh.position.set(
        -90 + i * 47 + hash(i, 7) * 20,
        34 + hash(i, 8) * 42,
        -170 - hash(i, 9) * 70,
      )
      mesh.scale.setScalar(0.75 + hash(i, 10) * 0.6)
      mesh.userData.x = mesh.position.x
      this.clouds.push(mesh)
      this.group.add(mesh)
    }

    this.crane.group.position.set(BUILD_BERTH + 15, 0, 13)
    this.group.add(this.crane.group)
  }

  update(sailed: number, time: number, night: number) {
    this.group.position.x = -sailed
    this.buoys.forEach((b, i) => {
      b.position.y = WATER + Math.sin(time * 1.3 + i * 2) * 0.16
      b.rotation.z = Math.sin(time * 1.4 + i) * 0.09
    })
    // clouds keep some of the ship's pace, so they always hang about
    this.clouds.forEach((c, i) => {
      const range = 16 * 47
      const x = c.userData.x + time * (0.5 + (i % 3) * 0.25) + sailed * 0.55
      c.position.x = ((((x - sailed + 260) % range) + range) % range) - 260 + sailed
    })
    this.beams.forEach((b, i) => (b.rotation.y = time * 0.5 + i))
    this.beamLight.uniforms.uOpacity.value = night * 0.18
  }
}

/** Two opposite wedges of light; uv.x runs outwards and fades them. */
function beamGeometry(): THREE.BufferGeometry {
  const position: number[] = []
  const uv: number[] = []
  for (const side of [1, -1]) {
    const far = 70 * side
    position.push(0, 0.5, 0, far, 5, 0, far, -5, 0, 0, 0.5, 0, far, -5, 0, 0, -0.5, 0)
    uv.push(0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  return geometry
}
