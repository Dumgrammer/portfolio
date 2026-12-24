import * as THREE from "three"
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

/** What the computer shows: the 3D harbor as it opens, by day or by night, from the still it shows while it loads. */
export async function loadScreen(dark: boolean): Promise<THREE.Texture> {
  const map = await new THREE.TextureLoader().loadAsync(asset(`harbor-${dark ? "night" : "day"}.png`))
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.NearestFilter
  map.anisotropy = 8
  return map
}
