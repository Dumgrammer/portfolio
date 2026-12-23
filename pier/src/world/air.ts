import * as THREE from "three"
import { NO_INK } from "./ink"
import { wind } from "./paint"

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
      uSky: color("#66c2bd"), uCloud: color("#9ae5d3"), uLine: color("#4fa09f"),
      nSky: color("#22345a"), nCloud: color("#33497a"), nLine: color("#18264a"),
    },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime, uNight;
      uniform vec3 uSky, uCloud, uLine, nSky, nCloud, nLine;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir);
        float up = d.y;
        // long clouds, all leaning the same way
        vec2 q = vec2(atan(d.x, -d.z) * 1.6 + uTime * 0.005, up * 2.0);
        vec2 p = vec2(q.x * 0.82 + q.y * 0.57, -q.x * 0.57 + q.y * 0.82) * vec2(1.7, 5.2) + 1.7;
        p += 0.55 * vec2(noise(p * 1.7 + 5.0), noise(p * 1.7 + 11.0));
        float n = noise(p) * 0.66 + noise(p * 2.7 + 3.0) * 0.2 + noise(p * 8.0) * 0.09 + noise(p * 21.0) * 0.05;
        float w = fwidth(n) + 0.0001;
        float cloud = smoothstep(0.53 - w, 0.53 + w, n);
        vec3 c = mix(mix(uSky, nSky, uNight), mix(uCloud, nCloud, uNight), cloud);
        float pen = 1.0 - smoothstep(w * 0.6, w * 1.4, abs(n - 0.53));
        c = mix(c, mix(uLine, nLine, uNight), pen * step(0.3, noise(p * 6.0 + 40.0)));
        vec2 s = floor(q * 34.0);
        c += step(0.985, hash(s)) * step(length(fract(q * 34.0) - 0.5), 0.12) * (1.0 - cloud) * step(0.05, up) * uNight * vec3(0.9, 0.88, 0.75);
        // the moon
        float moon = distance(d, normalize(vec3(0.5, 0.42, -1.0)));
        c = mix(c, vec3(0.93, 0.87, 0.7), uNight * (1.0 - smoothstep(0.062, 0.064, moon)));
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
      uBase: color("#2f97a6"), uLight: color("#4ab0bb"), uFoam: color("#f0f5ea"), uAir: color("#7fd0c8"),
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
    sun.shadow.mapSize.set(4096, 4096)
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
    shared.uTime.value = wind.value = time
    shared.uNight.value = night
    // the shadows follow whoever is being watched, in whole steps so they don't crawl
    const x = Math.round(focus.x)
    const z = Math.round(focus.z)
    this.sun.position.set(x - 14, 26, z + 17)
    this.sun.target.position.set(x, 0, z)
    // together they give a color as it is mixed in the light, and two thirds of it in the shade
    this.sun.color.set("#fffbf2").lerp(new THREE.Color("#8fa9e8"), night)
    this.sun.intensity = 1.75 - 1.25 * night
    this.fill.color.set("#e2efec").lerp(new THREE.Color("#5b70ae"), night)
    this.fill.groundColor.set("#d9cdd2").lerp(new THREE.Color("#4a4f82"), night)
    this.fill.intensity = 1.55 - 0.45 * night
    for (const l of this.lamps) {
      l.intensity = night * l.userData.power
      l.visible = night > 0
    }
    for (const s of this.shine) s.material.color.copy(s.day).lerp(s.night, night)
  }
}
