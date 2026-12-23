import * as THREE from "three"

/** The colors of the world by day. Night comes from the light alone. */
export const C = {
  ink: "#1f2a33",
  cream: "#f1e8d4",
  wood: "#c09a70",
  woodDark: "#8d6f55",
  woodDeep: "#5d4b40",
  plank: "#cdae86",
  plankDark: "#bd9c74",
  steel: "#aab4b4",
  dark: "#35424e",
  leaf: "#4f9c6c",
  leafDark: "#357a56",
  leafLight: "#68ae78",
  pot: "#c97a55",
  rope: "#d9bd8c",
  brass: "#e2aa3e",
  glass: "#33505e",
  paper: "#f7f2e4",
  /** The whale's own paint, frame, and deck. */
  whale: "#3f8fc4",
  whaleFrame: "#245f8c",
  whaleDeck: "#a8cde0",
} as const

/** Container paints: skin and frame. */
export const BOXES = {
  blue: ["#5b93c4", "#33658f"],
  red: ["#cc6248", "#8f3d2c"],
  green: ["#5c9c74", "#376b4d"],
  yellow: ["#e0ab45", "#a67424"],
  cream: ["#e6dac0", "#ac9c7c"],
  teal: ["#58a5a0", "#2f6f6e"],
} as const
export type BoxPaint = keyof typeof BOXES

const steps = new THREE.DataTexture(new Uint8Array([0, 0, 255, 255]), 4, 1, THREE.RedFormat)
steps.minFilter = steps.magFilter = THREE.NearestFilter
steps.needsUpdate = true

/** Seconds, for whatever moves in the wind. */
export const wind = { value: 0 }
/** Moves a corner in the wind, as far as its `_sway` says. */
export const SWAY = /* glsl */ `
  transformed += _sway * vec3(
    sin(uWind * 1.1 + position.y * 1.7 + position.x * 0.9) * 0.7 + sin(uWind * 2.3 + position.x * 3.0) * 0.3,
    0.0,
    sin(uWind * 0.9 + position.x * 2.1 + position.y * 1.2));`

/**
 * With `CLEAR_FACE`, a head looks for shadows above itself, so hair, nose, and chin leave none on it, while
 * those of the room and the ship still do. The head is part 1 in `art/karl.py`, which `cel.py` stores as 39 / 255.
 */
const CLEAR = /* glsl */ `
#if defined(CLEAR_FACE) && defined(USE_SHADOWMAP)
  worldPosition.y += 0.42 * step(abs(_ink - 39.0 / 255.0), 0.01);
#endif`

/** Two flat tones, light and shade, with a hard edge between them. */
export function cel(options: THREE.MeshToonMaterialParameters = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: !options.color && !options.map, gradientMap: steps, ...options })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float _sway;\nattribute float _ink;\nuniform float uWind;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWAY}`)
      .replace("#include <shadowmap_vertex>", `${CLEAR}\n#include <shadowmap_vertex>`)
  }
  return m
}
