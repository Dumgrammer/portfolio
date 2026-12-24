import * as THREE from "three"
import type { Air } from "./air"
import { NO_INK } from "./ink"
import { CUP, SCREEN } from "./layout"
import { cel } from "./paint"

/** Cups with steam over them, on the table and on the desk; the first is measured from the one Karl drinks from. */
const CUPS: [number, number, number][] = [[0, 0.14, 0], [-3.71, 0.93, 0.59], [2.55, 1.02, -2.8]]

/**
 * The glass of the computer, showing the 3D harbor just as that opens, so the view can go into it and come out in
 * the harbor itself. `lit` is for a pointer over it, or Karl next to it.
 */
function computer(map: THREE.Texture) {
  const { x, y, z, w, h, lean, yaw } = SCREEN
  const glass = new THREE.MeshBasicMaterial({ map })
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.04, h + 0.04), new THREE.MeshBasicMaterial({ color: "#63bce6" }))
  edge.position.z = -0.004
  const group = new THREE.Group()
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass), edge)
  group.position.set(x, y, z)
  group.rotation.set(lean, yaw, 0, "YXZ")
  const light = (lit: boolean, whole = false) => {
    edge.visible = lit
    glass.color.setScalar(lit || whole ? 1 : 0.84)
  }
  light(false)
  return { group, light }
}

/** Karl's room, from `art/room.py`. `front` closes it and is shown only from outside. */
export function room(model: THREE.Group, air: Air, shown: THREE.Texture) {
  const plain = cel({ vertexColors: true, side: THREE.DoubleSide })
  const glow: Record<string, THREE.Material> = {
    "glow-bulb": air.glowing("#fdf3cf", "#ffd98c"),
    "glow-shade": air.glowing("#f6ecca", "#ffdf9c"),
    "glow-pane": air.glowing("#3f6f7d", "#ffd083"),
  }
  model.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const shines = glow[(m.material as THREE.Material).name]
    m.material = shines ?? plain
    m.castShadow = m.receiveShadow = !shines
  })
  const front = new THREE.Group()
  for (const name of ["Front", "Panes"]) front.add(model.getObjectByName(name)!)
  const group = new THREE.Group()
  const screen = computer(shown)
  group.add(model, front, screen.group)

  // in front of whoever stands here, so faces are lit
  air.lamp(-1.9, 2.7, 2.6, 3.4)
  air.lamp(2.6, 2.9, 1.6, 2.4)
  air.lamp(1.95, 1.75, -2.3, 2)

  const vapor = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 })
  const wisps = CUPS.flatMap(([x, y, z], c) =>
    Array.from({ length: 3 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), vapor)
      m.layers.set(NO_INK)
      group.add(m)
      return { m, x, y, z, i, c }
    }),
  )
  const thing = (name: string) => model.getObjectByName(name)!
  const cup = thing("Cup")
  cup.position.set(...CUP)
  const update = (time: number) => {
    for (const { m, x, y, z, i, c } of wisps) {
      const t = (time * 0.32 + i / 3 + c * 0.17) % 1
      m.position.set(x + Math.sin(t * 6 + i) * 0.025, y + t * 0.34, z)
      if (!c) m.position.add(cup.position)
      m.scale.set(0.016, 0.045, 0.016).multiplyScalar(Math.sin(t * Math.PI) + 0.01)
    }
  }
  return { group, front, update, light: screen.light, things: { chair: thing("Chair"), stool: thing("Stool") }, cup }
}
