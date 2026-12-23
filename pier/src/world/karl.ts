import * as THREE from "three"
import { cel, drawing } from "./paint"
import { Sculpt, type P3 } from "./sculpt"

const SKIN = "#c98f68"
const HAIR = "#22252e"
const COAT = "#30333c"
const RED = "#c2334a"
const WHITE = "#f3efe4"
const GOLD = "#e2aa3e"

/** The hexagons on one half of the haori, each split into three. */
function hexagons() {
  const paints = ["#2f8f57", "#eeb13c", "#e2703a", "#2f8f57", "#25506a", "#eeb13c"]
  const t = drawing(256, 256, (c) => {
    c.fillStyle = "#2f8f57"
    c.fillRect(0, 0, 256, 256)
    const w = 64
    const s = 256 / 6
    c.lineWidth = 5
    c.lineJoin = "round"
    c.strokeStyle = "#20302f"
    for (let r = -1; r < 5; r++) {
      for (let q = -1; q < 5; q++) {
        const x = q * w + (r & 1 ? w / 2 : 0) + w / 2
        const y = r * s * 1.5 + s
        const corner = (k: number): [number, number] => [
          x + Math.sin((k * Math.PI) / 3) * (w / 2),
          y - Math.cos((k * Math.PI) / 3) * s,
        ]
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.moveTo(x, y)
          for (const p of [corner(k * 2), corner(k * 2 + 1), corner(k * 2 + 2)]) c.lineTo(...p)
          c.closePath()
          c.fillStyle = paints[(((q + 4) % 4) + ((r + 4) % 4) * 2 + k * 2) % paints.length]
          c.fill()
          c.stroke()
        }
      }
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Cloth between rows of points, with the pattern laid evenly over it. */
function cloth(rows: P3[][], material: THREE.Material, repeat: [number, number]) {
  const positions: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  const n = rows[0].length
  rows.forEach((row, r) =>
    row.forEach((p, i) => {
      positions.push(...p)
      uvs.push((i / (n - 1)) * repeat[0], (r / (rows.length - 1)) * repeat[1])
      if (r && i) {
        const a = r * n + i
        index.push(a - n - 1, a - 1, a - n, a - n, a - 1, a)
      }
    }),
  )
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, material)
  mesh.castShadow = true
  return mesh
}

type Leg = { hip: THREE.Group; knee: THREE.Group }
type Arm = { shoulder: THREE.Group; elbow: THREE.Group }

/**
 * Karl, as in the photo under About me: round glasses, parted black hair, a
 * black uniform with gold buttons, and a haori that is hexagons on one side
 * and red on the other. Faces +z; stands on y = 0.
 */
export class Karl {
  group = new THREE.Group()
  private body = new THREE.Group()
  private head = new THREE.Group()
  private eyes: THREE.Mesh
  private tails: THREE.Mesh[] = []
  private legs: Leg[] = []
  private arms: Arm[] = []
  private stride = 0
  private pace = 0
  private wave = 0

  constructor() {
    const paint = cel({ patches: 0 })
    const halves = [
      cel({ patches: 0, map: hexagons(), side: THREE.DoubleSide }),
      cel({ patches: 0, color: RED, side: THREE.DoubleSide }),
    ]
    const part = (s: Sculpt) => s.build(paint, 0)

    // the uniform
    const torso = new Sculpt()
      .add(new THREE.CylinderGeometry(0.2, 0.185, 0.56, 16), COAT, [0, 1.12, 0], [0, 0, 0], [1, 1, 0.68])
      .add(new THREE.CylinderGeometry(0.085, 0.2, 0.09, 16), COAT, [0, 1.44, 0], [0, 0, 0], [1, 1, 0.72])
      .add(new THREE.CylinderGeometry(0.09, 0.095, 0.075, 16), COAT, [0, 1.5, 0])
      .add(new THREE.TorusGeometry(0.088, 0.013, 6, 18), WHITE, [0, 1.54, 0], [Math.PI / 2, 0, 0])
      .cyl(0.07, 0.075, 0.12, [0, 1.55, 0], SKIN)
      .box([0.36, 0.06, 0.27], [0, 0.88, 0], WHITE)
    for (const y of [1.02, 1.16, 1.3, 1.42]) torso.ball([0.017, 0.017, 0.012], [0, y, 0.139 - (y > 1.4 ? 0.01 : 0)], GOLD)
    this.body.add(part(torso))

    // the haori, open down the front; one shell for each half
    halves.forEach((material, side) => {
      const sign = side ? 1 : -1
      const rows: P3[][] = []
      for (let r = 0; r <= 9; r++) {
        const t = r / 9
        const y = 1.5 - t * 0.98
        const shoulder = Math.min(1, 0.4 + Math.sqrt(t) * 1.75)
        const rx = (0.225 + t * 0.075) * shoulder
        const rz = (0.165 + t * 0.075) * Math.min(1, 0.6 + t * 3)
        const row: P3[] = []
        for (let i = 0; i <= 14; i++) {
          const a = (0.36 + t * 0.16) * (1 - i / 14) + (Math.PI * i) / 14
          const fold = 1 + Math.sin(i * 1.9) * 0.035 * t
          row.push([sign * Math.sin(a) * rx * fold, y, Math.cos(a) * rz * fold])
        }
        rows.push(row)
      }
      const shell = cloth(rows, material, [2.1, 3.2])
      this.tails.push(shell)
      this.body.add(shell)

      // arm: a wide sleeve, a white cuff, and a hand
      const shoulder = new THREE.Group()
      shoulder.position.set(sign * 0.2, 1.385, 0)
      const elbow = new THREE.Group()
      elbow.position.y = -0.27
      const ring = (y: number, rx: number, rz: number): P3[] =>
        Array.from({ length: 15 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2
          return [Math.sin(a) * rx, y, Math.cos(a) * rz]
        })
      shoulder.add(cloth([ring(0.045, 0.012, 0.02), ring(0.028, 0.05, 0.068), ring(-0.03, 0.078, 0.098), ring(-0.14, 0.088, 0.108), ring(-0.29, 0.1, 0.125)], material, [1.5, 1]))
      elbow.add(cloth([ring(0.05, 0.095, 0.12), ring(-0.1, 0.105, 0.14), ring(-0.2, 0.11, 0.155)], material, [1.5, 0.8]))
      elbow.add(
        part(
          new Sculpt()
            .cyl(0.058, 0.062, 0.1, [0, -0.2, 0], WHITE)
            .ball([0.045, 0.062, 0.055], [0, -0.295, 0.004], SKIN)
            .ball([0.016, 0.034, 0.018], [-sign * 0.03, -0.275, 0.04], SKIN, [0.4, 0, 0]),
        ),
      )
      shoulder.add(elbow)
      this.body.add(shoulder)
      this.arms.push({ shoulder, elbow })

      // leg: loose trousers gathered at the shin
      const hip = new THREE.Group()
      hip.position.set(sign * 0.095, 0.86, 0)
      const knee = new THREE.Group()
      knee.position.y = -0.4
      hip.add(part(new Sculpt().cyl(0.098, 0.105, 0.44, [0, -0.2, 0], COAT)))
      knee.add(
        part(
          new Sculpt()
            .cyl(0.105, 0.078, 0.2, [0, -0.08, 0], COAT)
            .cyl(0.06, 0.055, 0.2, [0, -0.26, 0], WHITE)
            .add(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#4a3a34", [0, -0.44, 0.045], [0, 0, 0], [0.068, 0.095, 0.135])
            .box([0.13, 0.03, 0.27], [0, -0.447, 0.045], "#2a2425"),
        ),
      )
      hip.add(knee)
      this.group.add(hip)
      this.legs.push({ hip, knee })
    })

    // the head
    const face = new Sculpt()
      .ball([0.158, 0.175, 0.168], [0, 0.17, 0], SKIN)
      .ball([0.112, 0.1, 0.12], [0, 0.07, 0.034], SKIN)
      .ball([0.024, 0.04, 0.03], [-0.16, 0.135, -0.005], SKIN)
      .ball([0.024, 0.04, 0.03], [0.16, 0.135, -0.005], SKIN)
      .ball([0.018, 0.026, 0.024], [0, 0.112, 0.168], SKIN)
      .tube([[-0.034, 0.05, 0.142], [-0.016, 0.041, 0.151], [0.008, 0.04, 0.152], [0.034, 0.054, 0.142]], 0.0055, "#7d4034", 6)
      .box([0.058, 0.014, 0.012], [-0.066, 0.218, 0.156], HAIR, [0, -0.35, 0.08])
      .box([0.058, 0.014, 0.012], [0.066, 0.218, 0.156], HAIR, [0, 0.35, -0.08])
    // glasses
    for (const s of [-1, 1]) {
      face.add(new THREE.TorusGeometry(0.052, 0.0075, 6, 22), "#1c1e24", [s * 0.066, 0.15, 0.172], [0, s * 0.26, 0])
      face.bars([[s * 0.117, 0.16, 0.156], [s * 0.163, 0.158, 0.0]], 0.006, "#1c1e24")
    }
    face.bars([[-0.016, 0.16, 0.184], [0.016, 0.16, 0.184]], 0.007, "#1c1e24")
    // hair: a full crown, short sides, and a fringe parted off the middle
    face
      .ball([0.186, 0.16, 0.186], [0, 0.262, -0.026], HAIR)
      .ball([0.172, 0.15, 0.13], [0, 0.18, -0.07], HAIR)
      .ball([0.12, 0.07, 0.12], [-0.05, 0.38, 0.0], HAIR, [0, 0, 0.3])
      .ball([0.11, 0.07, 0.12], [0.075, 0.372, 0.0], HAIR, [0, 0, -0.35])
      .ball([0.09, 0.06, 0.09], [0.0, 0.37, -0.1], HAIR)
    const fringe: [number, number, number, number, number][] = [
      // x, y, z, lean, length
      [-0.142, 0.235, 0.085, -0.25, 0.095],
      [-0.098, 0.262, 0.136, -0.42, 0.092],
      [-0.045, 0.283, 0.156, -0.62, 0.085],
      [0.022, 0.29, 0.158, -0.75, 0.07],
      [0.074, 0.279, 0.146, 0.62, 0.085],
      [0.118, 0.255, 0.12, 0.4, 0.09],
      [0.15, 0.232, 0.07, 0.2, 0.09],
    ]
    for (const [x, y, z, lean, long] of fringe) face.ball([0.036, long, 0.03], [x, y, z], HAIR, [0.12, 0, lean])
    this.head.add(part(face))
    this.eyes = part(
      new Sculpt()
        .ball([0.013, 0.021, 0.007], [-0.062, 0.148, 0.157], "#1a1718", [0, -0.3, 0])
        .ball([0.013, 0.021, 0.007], [0.062, 0.148, 0.157], "#1a1718", [0, 0.3, 0]),
    )
    this.head.add(this.eyes)
    this.head.position.y = 1.555
    this.body.add(this.head)
    this.group.add(this.body)
  }

  /** Raises a hand for a moment. */
  greet() {
    this.wave = 2.6
  }

  /** `speed` is in units a second; `glance` turns the head. */
  update(time: number, dt: number, speed: number, glance = 0) {
    this.pace += (Math.min(1, speed / 3) - this.pace) * Math.min(1, dt * 10)
    const p = this.pace
    this.stride += dt * speed * 2.55
    this.legs.forEach(({ hip, knee }, i) => {
      const a = this.stride + i * Math.PI
      hip.rotation.x = -Math.sin(a) * 0.62 * p
      knee.rotation.x = Math.max(0, Math.sin(a - 1.9)) * 1.0 * p
    })
    this.wave = Math.max(0, this.wave - dt)
    const up = Math.min(1, this.wave * 3, (2.6 - this.wave) * 3) * (this.wave > 0 ? 1 : 0)
    const breath = Math.sin(time * 1.7)
    this.arms.forEach(({ shoulder, elbow }, i) => {
      const sign = i ? 1 : -1
      const a = this.stride + i * Math.PI
      const raised = i ? 0 : up
      shoulder.rotation.x = Math.sin(a) * 0.5 * p
      shoulder.rotation.z = sign * (0.2 + breath * 0.008 + 0.04 * p) - raised * 1.75
      elbow.rotation.x = -0.16 - (0.35 + 0.2 * Math.sin(a + 1)) * p
      elbow.rotation.z = -raised * (1.15 + Math.sin(time * 9) * 0.32)
    })
    this.body.position.y = Math.abs(Math.cos(this.stride)) * 0.045 * p + breath * 0.004
    this.body.rotation.x = 0.07 * p
    this.body.rotation.y = Math.sin(this.stride) * 0.07 * p
    this.head.rotation.y += (glance - this.head.rotation.y) * Math.min(1, dt * 5)
    this.head.rotation.x = -0.05 * p + breath * 0.008
    // the coat swings a little behind the step
    this.tails.forEach((t, i) => (t.rotation.x = p * (0.1 + Math.sin(this.stride * 2 + i) * 0.035)))
    this.eyes.scale.y = time % 3.9 < 0.12 ? 0.1 : 1
    this.eyes.position.y = this.eyes.scale.y < 1 ? 0.133 : 0
  }
}
