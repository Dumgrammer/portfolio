import * as THREE from "three"

/** The colors of the world by day. Night comes from the light alone. */
export const C = {
  ink: "#1d2a35",
  cream: "#f1e8d4",
  wall: "#ead9bf",
  wallLow: "#d5bd9c",
  wood: "#c4935f",
  woodDark: "#8f623f",
  woodDeep: "#6d482f",
  plank: "#d0a877",
  plankDark: "#bd925f",
  roof: "#bf5f47",
  steel: "#aab4b4",
  dark: "#2c3640",
  leaf: "#4f9a62",
  leafDark: "#34754f",
  leafLight: "#7cb870",
  pot: "#c9714e",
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

/** Two tones, light and shade, with patches of worn paint. */
export function cel(options: THREE.MeshToonMaterialParameters & { patches?: number } = {}) {
  const { patches = 0.07, ...rest } = options
  const m = new THREE.MeshToonMaterial({ vertexColors: !rest.color && !rest.map, gradientMap: steps, ...rest })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;")
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vSpot;
        float celHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float celNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(celHash(i), celHash(i + vec3(1,0,0)), f.x), mix(celHash(i + vec3(0,1,0)), celHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(celHash(i + vec3(0,0,1)), celHash(i + vec3(1,0,1)), f.x), mix(celHash(i + vec3(0,1,1)), celHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float worn = celNoise(vSpot * vec3(0.9, 1.7, 0.9)) * 0.65 + celNoise(vSpot * 4.3) * 0.35;
        diffuseColor.rgb *= 1.0 - ${patches.toFixed(3)} * step(0.58, worn) + ${(patches * 0.6).toFixed(3)} * step(worn, 0.36);`,
      )
  }
  return m
}

/** Something that gives light of its own, brighter at night. */
export const shining = (color: string) => new THREE.MeshBasicMaterial({ color })

/** A picture drawn on a canvas. */
export function drawing(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext("2d")!)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
