import * as THREE from "three"
import type { Air } from "./air"
import { NO_INK } from "./ink"
import { cel } from "./paint"

/** Cups with steam over them, on the table and on the desk. */
const CUPS: [number, number, number][] = [[-3.37, 0.93, 0.73], [-3.71, 0.93, 0.59], [2.55, 1.02, -2.8]]

/** Karl's room, from `art/room.py`. `front` closes it and is shown only from outside. */
export function room(model: THREE.Group, air: Air) {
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
  group.add(model, front)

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
  const update = (time: number) => {
    for (const { m, x, y, z, i, c } of wisps) {
      const t = (time * 0.32 + i / 3 + c * 0.17) % 1
      m.position.set(x + Math.sin(t * 6 + i) * 0.025, y + t * 0.34, z)
      m.scale.set(0.016, 0.045, 0.016).multiplyScalar(Math.sin(t * Math.PI) + 0.01)
    }
  }
  return { group, front, update }
}
