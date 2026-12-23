import * as THREE from "three"
import { asset } from "@/asset"
import type { Air } from "./air"
import { leafy, vines } from "./green"
import { lights } from "./harbor"
import { NO_INK } from "./ink"
import { DOOR, ROOM } from "./layout"
import { BOXES, C, cel, drawing } from "./paint"
import { dice, Sculpt, type P3 } from "./sculpt"

const T = 0.2

/** The screen on the desk: a terminal with everything up and running. */
const terminal = () =>
  drawing(512, 300, (c) => {
    c.fillStyle = "#1d2f3f"
    c.fillRect(0, 0, 512, 300)
    c.fillStyle = "#2b4559"
    c.fillRect(0, 0, 512, 30)
    ;["#cc6248", "#e0ab45", "#5c9c74"].forEach((p, i) => {
      c.fillStyle = p
      c.beginPath()
      c.arc(20 + i * 22, 15, 7, 0, 7)
      c.fill()
    })
    c.font = "bold 22px monospace"
    c.fillStyle = "#8fd3ff"
    c.fillText("$ docker ps", 22, 66)
    const rows = [["curiodocs", 9], ["provident", 7], ["lasc-rfid", 8], ["smile", 5], ["sentinel", 10]] as const
    rows.forEach(([name, days], i) => {
      const y = 104 + i * 36
      c.fillStyle = "#7cc48f"
      c.fillRect(24, y - 14, 14, 14)
      c.fillStyle = "#f1e8d4"
      c.fillText(name, 54, y)
      c.fillStyle = "#6f93a8"
      c.fillText(`Up ${days} days`, 300, y)
    })
  })

/** Karl's photo, for the frame on the wall. */
function portrait() {
  const t = drawing(300, 380, (c) => {
    c.fillStyle = "#7fb8c4"
    c.fillRect(0, 0, 300, 380)
  })
  const img = new Image()
  img.onload = () => {
    const c = (t.image as HTMLCanvasElement).getContext("2d")!
    const h = 330
    const w = (img.width / img.height) * h
    c.drawImage(img, 150 - w * 0.475, 380 - h, w, h)
    t.needsUpdate = true
  }
  img.src = asset("Karl.png")
  return t
}

/**
 * Karl's room at the head of the pier, open to the front like a doll's house.
 * `front` is what closes it, shown only from outside.
 */
export function room(air: Air) {
  const group = new THREE.Group()
  const front = new THREE.Group()
  const paint = cel()
  const s = new Sculpt()
  const bulbs = new Sculpt()
  const roll = dice(21)
  const { x0, x1, z0, z1, h } = ROOM
  const deep = z1 - z0
  const midZ = (z0 + z1) / 2

  // floor boards over the planks
  for (let i = 0; i < 17; i++) {
    const d = deep / 17
    s.box([x1 - x0, 0.03, d - 0.02], [0, 0.005, z0 + d * (i + 0.5)], roll() < 0.4 ? "#b98556" : "#c08d5d")
  }

  // walls, with holes for the window and the door
  const W = { x0: 2.05, x1: 4.25, y0: 1.15, y1: 2.95 }
  const wall = (ax: number, bx: number, ay: number, by: number) => s.box([bx - ax, by - ay, T], [(ax + bx) / 2, (ay + by) / 2, z0 - T / 2], C.wall)
  wall(x0 - T, W.x0, 0, h)
  wall(W.x1, x1 + T, 0, h)
  wall(W.x0, W.x1, 0, W.y0)
  wall(W.x0, W.x1, W.y1, h)
  s.box([T, h, deep], [x0 - T / 2, h / 2, midZ], C.wall)
  const right = (az: number, bz: number, ay: number, by: number) => s.box([T, by - ay, bz - az], [x1 + T / 2, (ay + by) / 2, (az + bz) / 2], C.wall)
  right(z0, DOOR.z0, 0, h)
  right(DOOR.z1, z1, 0, h)
  right(DOOR.z0, DOOR.z1, DOOR.h, h)
  // wainscot, skirting, and the beam round the top
  const strip = (y: number, tall: number, out: number, color: string) => {
    s.box([x1 - x0, tall, out], [0, y, z0 + out / 2], color)
    s.box([out, tall, deep], [x0 + out / 2, y, midZ], color)
    s.box([out, tall, DOOR.z0 - z0], [x1 - out / 2, y, (z0 + DOOR.z0) / 2], color)
    s.box([out, tall, z1 - DOOR.z1], [x1 - out / 2, y, (z1 + DOOR.z1) / 2], color)
  }
  strip(0.5, 1, 0.03, C.wallLow)
  strip(1.02, 0.07, 0.06, C.wood)
  strip(0.09, 0.18, 0.05, C.wood)
  s.box([x1 - x0 + 0.5, 0.16, 0.34], [0, h + 0.08, z0 - 0.08], C.woodDark)
  for (const x of [x0 - 0.08, x1 + 0.08]) s.box([0.34, 0.16, deep + 0.3], [x, h + 0.08, midZ], C.woodDark)

  // the window
  const mx = (W.x0 + W.x1) / 2
  const my = (W.y0 + W.y1) / 2
  for (const x of [W.x0, W.x1]) s.box([0.12, W.y1 - W.y0 + 0.12, T + 0.12], [x, my, z0 - T / 2], C.wood)
  for (const y of [W.y0, W.y1]) s.box([W.x1 - W.x0 + 0.12, 0.12, T + 0.12], [mx, y, z0 - T / 2], C.wood)
  s.box([0.07, W.y1 - W.y0, 0.07], [mx, my, z0 - T / 2], C.wood)
  s.box([W.x1 - W.x0, 0.07, 0.07], [mx, my + 0.25, z0 - T / 2], C.wood)
  s.box([W.x1 - W.x0 + 0.4, 0.07, 0.34], [mx, W.y0 - 0.06, z0 + 0.1], C.wood)
  s.bars([[W.x0 - 0.55, W.y1 + 0.24, z0 + 0.16], [W.x1 + 0.4, W.y1 + 0.24, z0 + 0.16]], 0.035, C.woodDark)
  const curtain = (ax: number, bx: number) => {
    const line = (y: number, spread: number): P3[] =>
      Array.from({ length: 17 }, (_, i) => [ax + (bx - ax) * (i / 16) * spread + ((bx - ax) * (1 - spread)) / 2, y, z0 + 0.16 + (i % 2 ? 0.035 : -0.015)])
    s.skin([line(W.y1 + 0.22, 1), line(1.9, 0.82), line(0.85, 1.05)], C.cream, true)
  }
  curtain(W.x0 - 0.5, W.x0 + 0.14)
  curtain(W.x1 - 0.14, W.x1 + 0.36)

  // the door, standing open outside
  for (const z of [DOOR.z0, DOOR.z1]) s.block([T + 0.1, DOOR.h + 0.06, 0.12], [x1 + T / 2, 0, z], C.woodDark)
  s.box([T + 0.1, 0.14, DOOR.z1 - DOOR.z0 + 0.2], [x1 + T / 2, DOOR.h + 0.02, (DOOR.z0 + DOOR.z1) / 2], C.woodDark)
  s.block([1.38, DOOR.h - 0.06, 0.08], [x1 + T + 0.72, 0.02, DOOR.z0 - 0.06], BOXES.teal[0])
  for (const y of [0.35, 1.45]) s.block([1.02, 0.8, 0.03], [x1 + T + 0.72, y, DOOR.z0], BOXES.teal[1])
  s.ball(0.055, [x1 + T + 1.28, 1.1, DOOR.z0 + 0.04], C.brass)

  // the bookshelf
  const [bx, bz] = [-3.25, z0 + 0.26]
  const bw = 1.35
  const bh = 2.25
  s.block([bw, bh, 0.05], [bx, 0, z0 + 0.05], C.woodDeep)
  for (const x of [-1, 1]) s.block([0.08, bh, 0.46], [bx + (x * bw) / 2, 0, bz], C.woodDark)
  for (const y of [0.06, 0.6, 1.14, 1.68, bh]) s.box([bw + 0.08, 0.07, 0.48], [bx, y, bz], C.woodDark)
  const spines = [BOXES.red[0], BOXES.blue[0], BOXES.green[0], BOXES.yellow[0], C.cream, BOXES.teal[1], "#7a5f7c", BOXES.blue[1]]
  for (const y of [0.1, 0.64, 1.18, 1.72]) {
    let x = bx - bw / 2 + 0.1
    while (x < bx + bw / 2 - 0.2) {
      const t = 0.07 + roll() * 0.06
      const tall = 0.3 + roll() * 0.12
      if (roll() > 0.1) {
        const color = spines[Math.floor(roll() * spines.length)]
        s.block([t, tall, 0.28], [x + t / 2, y, bz + 0.04], color, [0, 0, roll() < 0.14 ? -0.14 : 0])
        s.block([t + 0.005, 0.03, 0.285], [x + t / 2, y + tall * 0.72, bz + 0.04], C.cream)
      }
      x += t + 0.012
    }
  }
  s.lathe([[0, 0], [0.13, 0], [0.18, 0.26], [0.21, 0.26], [0.21, 0.32], [0, 0.3]], [bx - 0.35, bh + 0.03, bz], C.pot, 16)
  group.add(leafy([bx - 0.35, bh + 0.32, bz], 0.4, 46, 5))
  group.add(
    vines(
      [
        [[bx - 0.4, bh + 0.34, bz + 0.1], [bx - 0.62, bh + 0.2, bz + 0.3], [bx - 0.78, 1.7, bz + 0.32], [bx - 0.82, 1.0, bz + 0.3]],
        [[bx - 0.3, bh + 0.34, bz + 0.15], [bx - 0.4, bh + 0.15, bz + 0.34], [bx - 0.44, 1.8, bz + 0.34], [bx - 0.38, 1.35, bz + 0.32]],
        [[bx - 0.5, bh + 0.34, bz + 0.1], [bx - 0.8, bh + 0.24, bz + 0.22], [bx - 1.02, 1.8, bz + 0.24], [bx - 1.06, 0.6, bz + 0.22]],
      ],
      0.15,
      9,
    ),
  )

  // the photo on the wall
  const [px, py] = [-1.7, 1.98]
  s.box([0.86, 1.06, 0.07], [px, py, z0 + 0.04], C.woodDark)
  s.box([0.74, 0.94, 0.03], [px, py, z0 + 0.075], C.paper)
  const flat = (w: number, hh: number, map: THREE.Texture, at: P3, turn: P3 = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), cel({ patches: 0, map }))
    m.position.set(...at)
    m.rotation.set(...turn)
    m.receiveShadow = true
    group.add(m)
    return m
  }
  flat(0.62, 0.8, portrait(), [px, py, z0 + 0.096])

  // the desk
  const top = 0.84
  const [dx0, dx1, dz0, dz1] = [-0.85, 3.1, z0 + 0.08, -2.42]
  const dm = (dz0 + dz1) / 2
  s.box([dx1 - dx0, 0.09, dz1 - dz0], [(dx0 + dx1) / 2, top - 0.045, dm], C.wood)
  s.box([dx1 - dx0 - 0.3, 0.16, 0.05], [(dx0 + dx1) / 2, top - 0.17, dz1 - 0.1], C.woodDark)
  for (const z of [dz0 + 0.08, dz1 - 0.08]) s.block([0.12, top - 0.09, 0.12], [dx0 + 0.1, 0, z], C.woodDark)
  s.block([0.95, top - 0.09, dz1 - dz0 - 0.1], [dx1 - 0.52, 0, dm], C.woodDark)
  for (const y of [0.13, 0.37, 0.61]) {
    s.box([0.84, 0.2, 0.04], [dx1 - 0.52, y, dz1 - 0.05], C.wood)
    s.box([0.16, 0.035, 0.04], [dx1 - 0.52, y, dz1 - 0.015], C.brass)
  }
  // monitor, keyboard, mouse
  const mox = 0.75
  s.block([0.42, 0.03, 0.26], [mox, top, -3.14], C.steel)
  s.block([0.09, 0.34, 0.06], [mox, top, -3.2], C.steel)
  s.box([1.36, 0.86, 0.07], [mox, top + 0.62, -3.14], C.dark)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.76), new THREE.MeshBasicMaterial({ map: terminal() }))
  screen.position.set(mox, top + 0.62, -3.1)
  group.add(screen)
  s.box([0.72, 0.03, 0.22], [mox - 0.05, top + 0.015, -2.68], C.cream)
  for (const z of [-2.74, -2.68, -2.62]) s.box([0.64, 0.02, 0.04], [mox - 0.05, top + 0.035, z], C.steel)
  s.ball([0.05, 0.03, 0.075], [mox + 0.48, top + 0.015, -2.66], C.cream)
  // the captain's log, lying open
  const nb: P3 = [1.95, top, -2.72]
  s.block([0.62, 0.02, 0.42], nb, "#7a4a2e", [0, 0.12, 0])
  for (const k of [-1, 1]) s.box([0.28, 0.03, 0.38], [nb[0] + k * 0.145 * Math.cos(0.12), top + 0.035, nb[2] - k * 0.145 * Math.sin(0.12)], C.paper, [0, 0.12, k * 0.06])
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) s.box([0.2, 0.004, 0.012], [nb[0] + k * 0.145, top + 0.054, nb[2] - 0.12 + i * 0.06 - k * 0.017], BOXES.blue[0], [0, 0.12, k * 0.06])
  s.bars([[nb[0] + 0.36, top + 0.02, nb[2] + 0.14], [nb[0] + 0.44, top + 0.02, nb[2] - 0.12]], 0.013, BOXES.red[1])
  // the lamp
  const lp: P3 = [2.85, top, -3]
  s.cyl(0.13, 0.15, 0.04, [lp[0], top + 0.02, lp[2]], C.brass)
  s.cyl(0.02, 0.025, 0.42, [lp[0], top + 0.24, lp[2]], C.brass, undefined, 8)
  const shade = new Sculpt().cyl(0.14, 0.27, 0.3, [lp[0], top + 0.56, lp[2]], "#fff")
  const cone = shade.build(air.glowing("#f3e2bb", "#ffd68a"), 0)
  cone.castShadow = false
  group.add(cone)
  air.lamp(lp[0] - 0.1, top + 0.85, lp[2] + 0.75, 2)
  // a few books and a mug for company
  s.block([0.42, 0.07, 0.3], [2.42, top, -3.22], BOXES.green[0], [0, 0.1, 0])
  s.block([0.38, 0.06, 0.28], [2.42, top + 0.07, -3.22], BOXES.red[0], [0, -0.08, 0])

  // the chair, pushed aside
  const [cx, cz] = [-0.45, -1.65]
  const chair = new Sculpt()
    .cyl(0.29, 0.27, 0.11, [0, 0.52, 0], BOXES.teal[0])
    .cyl(0.035, 0.035, 0.34, [0, 0.3, 0], C.steel, undefined, 8)
    .bars([[0, 0.5, 0.24], [0, 0.68, 0.32], [0, 0.85, 0.32]], 0.03, C.steel)
    .add(new THREE.SphereGeometry(1, 16, 12), BOXES.teal[0], [0, 1.02, 0.31], [-0.1, 0, 0], [0.28, 0.32, 0.07])
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2
    chair.bars([[0, 0.16, 0], [Math.sin(a) * 0.3, 0.09, Math.cos(a) * 0.3]], 0.03, C.steel).ball(0.045, [Math.sin(a) * 0.3, 0.045, Math.cos(a) * 0.3], C.dark)
  }
  const seat = chair.build(paint, 0.01)
  seat.position.set(cx, 0.02, cz)
  seat.rotation.y = -0.7
  group.add(seat)

  // the coffee corner: a counter with the machine, and a table for two
  s.block([0.62, 0.92, 2], [x0 + 0.33, 0, -1.5], C.woodDark)
  s.box([0.7, 0.07, 2.1], [x0 + 0.36, 0.95, -1.5], C.wood)
  for (const z of [-2, -1]) s.box([0.03, 0.7, 0.86], [x0 + 0.655, 0.48, z], C.wood).ball(0.035, [x0 + 0.7, 0.55, z + 0.32], C.brass)
  const mk: P3 = [x0 + 0.36, 0.985, -1.9]
  s.block([0.4, 0.06, 0.4], mk, C.dark)
    .block([0.16, 0.5, 0.4], [mk[0] - 0.12, mk[1], mk[2]], BOXES.red[0])
    .block([0.4, 0.16, 0.4], [mk[0], mk[1] + 0.46, mk[2]], BOXES.red[0])
    .lathe([[0, 0], [0.1, 0], [0.12, 0.1], [0.09, 0.2], [0, 0.2]], [mk[0] + 0.07, mk[1] + 0.06, mk[2]], C.glass, 14)
  const mug = (x: number, y: number, z: number, color: string, turn = 0) => {
    s.lathe([[0, 0.02], [0, 0], [0.055, 0], [0.06, 0.12], [0.048, 0.12], [0.046, 0.1], [0, 0.1]], [x, y, z], color, 16)
    s.add(new THREE.TorusGeometry(0.036, 0.011, 6, 12), color, [x + Math.cos(turn) * 0.065, y + 0.062, z - Math.sin(turn) * 0.065], [0, turn, 0])
    s.cyl(0.045, 0.045, 0.004, [x, y + 0.105, z], "#4a2c1d", undefined, 14)
  }
  for (const z of [-1.3, -1.1, -0.9]) mug(x0 + 0.34, 0.985, z, [C.cream, BOXES.blue[0], BOXES.yellow[0]][Math.round((z + 1.3) / 0.2)], -0.5)
  const [tx, tz] = [-3.55, 0.65]
  s.cyl(0.42, 0.42, 0.06, [tx, 0.76, tz], C.wood, undefined, 26).cyl(0.05, 0.06, 0.74, [tx, 0.38, tz], C.woodDark, undefined, 10).cyl(0.24, 0.28, 0.05, [tx, 0.045, tz], C.woodDark, undefined, 20)
  mug(tx + 0.18, 0.79, tz + 0.08, BOXES.blue[0], 0.6)
  mug(tx - 0.16, 0.79, tz - 0.06, C.cream, 2.6)
  const stool = (x: number, z: number) => {
    s.cyl(0.2, 0.18, 0.07, [x, 0.5, z], BOXES.yellow[0], undefined, 18)
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2
      s.bars([[x + Math.cos(a) * 0.1, 0.47, z + Math.sin(a) * 0.1], [x + Math.cos(a) * 0.17, 0.02, z + Math.sin(a) * 0.17]], 0.022, C.woodDark)
    }
  }
  stool(tx + 0.2, tz + 1)
  stool(tx - 0.85, tz + 0.1)

  // a rug, a cupboard on the wall, and lights along it
  s.add(new THREE.CylinderGeometry(1, 1, 0.03, 40), BOXES.teal[1], [1, 0.03, 0.3], [0, 0, 0], [2.05, 1, 1.3])
  s.add(new THREE.CylinderGeometry(1, 1, 0.03, 40), C.cream, [1, 0.038, 0.3], [0, 0, 0], [1.84, 1, 1.12])
  s.add(new THREE.CylinderGeometry(1, 1, 0.03, 40), BOXES.teal[0], [1, 0.046, 0.3], [0, 0, 0], [1.66, 1, 0.97])
  s.box([0.5, 0.95, 1.9], [x0 + 0.26, 2.45, -1.5], C.wood)
  for (const z of [-1.96, -1.04]) s.box([0.03, 0.8, 0.84], [x0 + 0.52, 2.45, z], C.woodDark).ball(0.03, [x0 + 0.55, 2.2, z + (z < -1.5 ? 0.34 : -0.34)], C.brass)
  const hooks: P3[] = [[x0 + 0.1, 3.1, z0 + 0.1], [-2.3, 3.2, z0 + 0.1], [-0.1, 3.15, z0 + 0.1], [1.4, 3.25, z0 + 0.1]]
  for (let i = 1; i < hooks.length; i++) lights(s, bulbs, hooks[i - 1], hooks[i], 0.26, 6, 0.045)
  // in front of whoever stands here, so faces are lit
  air.lamp(-1.9, 2.7, 2.6, 3.4)
  air.lamp(2.6, 2.9, 1.6, 2.4)
  group.add(s.build(paint, 0.012))
  const glow = bulbs.build(air.glowing("#fbeec4", "#ffd07a"), 0)
  glow.castShadow = false
  group.add(glow)

  // what closes the house when it is seen from the pier
  const f = new Sculpt()
  f.box([x1 - x0 + T * 2, h, T], [0, h / 2, z1 + T / 2], C.wall)
  f.box([x1 - x0 + T * 2 + 0.04, 1, T], [0, 0.5, z1 + T / 2 + 0.03], C.wallLow)
  for (const x of [-2.6, 1.6]) {
    f.box([1.7, 1.4, T + 0.1], [x, 2, z1 + T / 2], C.woodDark)
    f.box([0.07, 1.3, 0.1], [x, 2, z1 + T + 0.08], C.woodDark)
  }
  const panes = new Sculpt()
  for (const x of [-2.6, 1.6]) panes.box([1.5, 1.2, 0.04], [x, 2, z1 + T + 0.06], "#fff")
  const pane = panes.build(air.glowing("#3b6170", "#ffc873"), 0)
  pane.castShadow = false
  front.add(pane)
  const ridge = h + 1.75
  const eave = 0.45
  const tilt = Math.atan2(ridge - h - 0.1, deep / 2 + 0.3)
  const long = Math.hypot(ridge - h - 0.1, deep / 2 + 0.3) + eave
  for (const k of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9
      const out = t * long
      f.box([x1 - x0 + 1.1, 0.1, long / 9 + 0.09], [0, ridge - Math.sin(tilt) * out + 0.05, midZ + k * Math.cos(tilt) * out], i % 2 ? "#b4573f" : C.roof, [k * (tilt - 0.07), 0, 0])
    }
  }
  f.box([x1 - x0 + 1.2, 0.16, 0.3], [0, ridge + 0.12, midZ], C.woodDark)
  for (const x of [x0 - T / 2, x1 + T / 2]) {
    f.skin([[[x, ridge, midZ], [x, ridge, midZ]], [[x, h, z1 + T], [x, h, z0 - T]]], C.wall, true)
  }
  front.add(f.build(paint, 0.015))
  group.add(front)

  // steam over the cups
  const wisps: THREE.Mesh[] = []
  const vapor = new THREE.MeshBasicMaterial({ color: "#fffaf0", transparent: true, opacity: 0.75 })
  for (const [x, z] of [[tx + 0.18, tz + 0.08], [tx - 0.16, tz - 0.06]]) {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), vapor)
      m.userData = { x, z, i }
      m.layers.set(NO_INK)
      wisps.push(m)
      group.add(m)
    }
  }
  const update = (time: number) => {
    for (const m of wisps) {
      const { x, z, i } = m.userData as { x: number; z: number; i: number }
      const t = (time * 0.32 + i / 3 + x) % 1
      m.position.set(x + Math.sin(t * 6 + i) * 0.025, 0.93 + ((t + 1) % 1) * 0.34, z)
      m.scale.set(0.016, 0.045, 0.016).multiplyScalar(Math.sin(((t + 1) % 1) * Math.PI) + 0.01)
    }
  }
  return { group, front, update }
}
