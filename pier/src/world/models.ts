import type * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { asset } from "@/asset"

/** What is modeled in Blender; the scripts are in `art/`. */
const NAMES = ["karl", "room", "whale"] as const
export type Models = Record<(typeof NAMES)[number], THREE.Group>

export async function loadModels(): Promise<Models> {
  const loader = new GLTFLoader()
  const scenes = await Promise.all(NAMES.map((name) => loader.loadAsync(asset(`pier/${name}.glb`))))
  return Object.fromEntries(NAMES.map((name, i) => [name, scenes[i].scene])) as Models
}
