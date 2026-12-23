import * as THREE from "three"
import { NO_INK } from "./ink"

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }`

const shared = { uTime: { value: 0 }, uNight: { value: 0 } }
const color = (c: string) => ({ value: new THREE.Color(c) })

/** The sky: big flat clouds with an ink line round them, and stars at night. */
function sky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      ...shared,
      uHigh: color("#62b7bd"), uLow: color("#a9ddd0"), uCloud: color("#f4ecd8"), uShade: color("#d3e6d8"),
      nHigh: color("#1c2747"), nLow: color("#33446d"), nCloud: color("#4a5b86"), nShade: color("#3a4a74"),
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime, uNight;
      uniform vec3 uHigh, uLow, uCloud, uShade, nHigh, nLow, nCloud, nShade;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec2 p = vec2(atan(d.x, -d.z) * 2.1, up * 5.2) + vec2(uTime * 0.004, 0.0);
        float n = fbm(p * vec2(1.0, 1.35) + 3.0) + 0.05 * noise(p * 14.0);
        float w = fwidth(n);
        float cover = 0.56 + 0.12 * smoothstep(0.5, 1.4, up * 2.0);
        vec3 high = mix(uHigh, nHigh, uNight), low = mix(uLow, nLow, uNight);
        vec3 c = mix(low, high, smoothstep(0.13, 0.15, up + 0.05 * (noise(p * 3.0) - 0.5)));
        c = mix(c, mix(uShade, nShade, uNight), smoothstep(cover - w, cover + w, n));
        c = mix(c, mix(uCloud, nCloud, uNight), smoothstep(cover + 0.035 - w, cover + 0.035 + w, n));
        float pen = 1.0 - smoothstep(w * 0.7, w * 1.6, abs(n - cover));
        c = mix(c, c * 0.45, pen * 0.75 * step(0.3, noise(p * 9.0)));
        vec2 s = floor(p * 34.0);
        float star = step(0.988, hash(s)) * step(length(fract(p * 34.0) - 0.5), 0.13) * step(n, cover) * step(0.08, up);
        c += star * uNight * vec3(0.9, 0.85, 0.7);
        // the moon
        float moon = distance(d, normalize(vec3(0.5, 0.42, -1.0)));
        c = mix(c, vec3(0.93, 0.87, 0.7), uNight * (1.0 - smoothstep(0.062, 0.065, moon)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), m)
  mesh.layers.set(NO_INK)
  mesh.renderOrder = -10
  mesh.frustumCulled = false
  return mesh
}

/** Height of the sea; the pier is at 0. */
export const SEA = -1.3

/** The sea: flat color, drifting patches, and foam round the pier and the ship. */
function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uBase: color("#3f9ba1"), uLight: color("#62b8b4"), uFoam: color("#eaf1e2"), uAir: color("#a9ddd0"),
      nBase: color("#22385c"), nLight: color("#2f4b74"), nFoam: color("#8ba4c0"), nAir: color("#33446d"),
    },
    vertexShader: "varying vec3 vAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      uniform float uTime, uNight;
      uniform vec3 uBase, uLight, uFoam, uAir, nBase, nLight, nFoam, nAir;
      ${NOISE}
      float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
      void main() {
        vec2 p = vAt.xz;
        float dist = distance(vAt, cameraPosition);
        float n = fbm(p * vec2(0.16, 0.42) + vec2(uTime * 0.05, uTime * 0.03));
        vec3 base = mix(uBase, nBase, uNight), light = mix(uLight, nLight, uNight), foam = mix(uFoam, nFoam, uNight);
        vec3 c = mix(base, light, step(0.53, n));
        float glint = fbm(p * vec2(0.5, 2.4) + vec2(-uTime * 0.12, 4.0));
        c = mix(c, foam, step(0.735, glint) * (1.0 - smoothstep(30.0, 70.0, dist)));
        // foam breathes round whatever stands in the water
        float ship = (length((p - vec2(18.2, -9.6)) / vec2(10.3, 5.0)) - 1.0) * 5.0;
        float near = min(ship, box(p, vec2(12.6, 0.3), vec2(17.6, 4.5)));
        float lap = near + 0.35 * noise(p * 1.6 + uTime * 0.25) + 0.12 * sin(uTime * 0.9);
        c = mix(c, foam, step(lap, 0.42) * step(-0.7, near) + step(abs(lap - 0.95), 0.07 * noise(p * 2.0)));
        c = mix(c, mix(uAir, nAir, uNight), smoothstep(60.0, 220.0, dist) * 0.75);
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), m)
  mesh.position.y = SEA
  return mesh
}

/** Sun and moon, sky and sea; `night` runs from 0 to 1. */
export class Air {
  group = new THREE.Group()
  private sun = new THREE.DirectionalLight("#fff0d2", 3)
  private fill = new THREE.HemisphereLight("#cfe6e4", "#c9a98a", 2)
  private lamps: THREE.PointLight[] = []
  private shine: { material: THREE.MeshBasicMaterial; day: THREE.Color; night: THREE.Color }[] = []

  constructor() {
    const { sun } = this
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -13, near: 1, far: 70 })
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.05
    this.group.add(sky(), sea(), sun, sun.target, this.fill)
  }

  lamp(x: number, y: number, z: number, power: number) {
    const l = new THREE.PointLight("#ffd3a0", 0, 12, 1.1)
    l.position.set(x, y, z)
    l.userData.power = power
    this.lamps.push(l)
    this.group.add(l)
  }

  /** A material that glows at night. */
  glowing(day: string, night: string) {
    const material = new THREE.MeshBasicMaterial({ color: day })
    this.shine.push({ material, day: new THREE.Color(day), night: new THREE.Color(night) })
    return material
  }

  update(time: number, night: number, focus: THREE.Vector3) {
    shared.uTime.value = time
    shared.uNight.value = night
    // the shadows follow whoever is being watched, in whole steps so they don't crawl
    const x = Math.round(focus.x)
    const z = Math.round(focus.z)
    this.sun.position.set(x - 14, 26, z + 17)
    this.sun.target.position.set(x, 0, z)
    this.sun.color.set("#fff0d2").lerp(new THREE.Color("#8fa9e8"), night)
    this.sun.intensity = 2.5 - 1.85 * night
    this.fill.color.set("#b9d3da").lerp(new THREE.Color("#4a5c94"), night)
    this.fill.groundColor.set("#a98f86").lerp(new THREE.Color("#39406a"), night)
    this.fill.intensity = 1.95 - 0.7 * night
    for (const l of this.lamps) {
      l.intensity = night * l.userData.power
      l.visible = night > 0
    }
    for (const s of this.shine) s.material.color.copy(s.day).lerp(s.night, night)
  }
}
