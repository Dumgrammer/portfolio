import * as THREE from "three"
import { SWAY, wind } from "./paint"

/** Drawn only in color: the sky, light, and steam get no ink lines. */
export const NO_INK = 1

/** Which way every surface faces, and in alpha which part it belongs to. */
const shapeMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    uniforms: { uWind: wind },
    vertexShader: /* glsl */ `
      attribute float _ink;
      attribute float _sway;
      uniform float uWind;
      varying vec3 vFacing;
      varying float vPart;
      #include <common>
      #include <skinning_pars_vertex>
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        vFacing = normalize(transformedNormal);
        #ifdef USE_SKINNING
          // people get an outline and a line between their parts, but none for folds
          vFacing = vec3(1.0, 0.0, 0.0);
        #endif
        vPart = _ink;
        #include <begin_vertex>
        ${SWAY}
        #include <skinning_vertex>
        #include <project_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vFacing;
      varying float vPart;
      void main() { vec3 n = normalize(vFacing) * 0.5;
        #ifndef USE_SKINNING
          n *= gl_FrontFacing ? 1.0 : -1.0;
        #endif
        gl_FragColor = vec4(n + 0.5, vPart);
      }`,
  })

/**
 * Draws the scene twice, once in color and once as shapes, and inks a line
 * wherever the shapes break. The line shakes, swells, and skips like a pen's.
 */
export class Ink {
  private color = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  private shape = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private shapes = shapeMaterial()
  private quad: THREE.Mesh
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private scene = new THREE.Scene()
  private pass: THREE.ShaderMaterial

  constructor(private renderer: THREE.WebGLRenderer) {
    this.shape.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
    this.pass = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: this.color.texture },
        tShape: { value: this.shape.texture },
        tDepth: { value: this.shape.depthTexture },
        uSize: { value: new THREE.Vector2() },
        uPen: { value: 1 },
        uNear: { value: 0.3 },
        uFar: { value: 400 },
        uInk: { value: new THREE.Color("#1f2a33") },
        uBeat: { value: 0 },
      },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tColor, tShape, tDepth;
        uniform vec2 uSize; uniform float uPen, uNear, uFar, uBeat; uniform vec3 uInk;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
        }
        float away(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
        float line(vec2 uv, float w) {
          vec2 px = w / uSize;
          float d = texture2D(tDepth, uv).r;
          vec4 here = texture2D(tShape, uv);
          vec3 n = here.xyz * 2.0 - 1.0;
          float z = away(d), jump = 0.0, bend = 0.0, part = 0.0;
          for (int i = 0; i < 4; i++) {
            vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.7, 0.7) : vec2(0.7, -0.7);
            float a = texture2D(tDepth, uv + o * px).r, b = texture2D(tDepth, uv - o * px).r;
            // flat things are flat in raw depth, however far they lean away
            jump = max(jump, abs(a + b - 2.0 * d));
            vec4 na = texture2D(tShape, uv + o * px), nb = texture2D(tShape, uv - o * px);
            bend = max(bend, 1.0 - dot(na.xyz * 2.0 - 1.0, nb.xyz * 2.0 - 1.0));
            part = max(part, abs(na.a - nb.a));
          }
          float far = jump * z / uNear;
          // an arm before a body is close behind it, so people get a finer eye for steps, measured in units
          if (here.r > 0.99 && here.g < 0.51 && here.b < 0.51) far = max(far, 0.03 * smoothstep(0.022, 0.05, far * z));
          float solid = step(d, 0.99999);
          float edge = max(smoothstep(0.012, 0.03, far), solid * max(smoothstep(0.35, 0.6, bend), smoothstep(0.002, 0.004, part)));
          // things far off are drawn lighter
          return edge * mix(1.0, 0.35, smoothstep(30.0, 130.0, z));
        }
        void main() {
          vec2 at = vUv * uSize / uPen;
          // almost straight: the hand shows in the weight of the line and where the pen lifts
          vec2 shake = vec2(noise(at / 34.0 + uBeat), noise(at / 34.0 + 40.0 + uBeat)) - 0.5;
          vec2 uv = vUv + shake * 1.3 * uPen / uSize;
          float z = away(texture2D(tDepth, vUv).r);
          float fine = mix(1.0, 0.7, smoothstep(5.0, 18.0, z));
          float pen = uPen * fine * mix(0.6, 1.0, noise(at / 60.0 + 7.0));
          vec2 q = 0.3 / uSize;
          float ink = 0.25 * (line(uv + q, pen) + line(uv - q, pen) + line(uv + vec2(q.x, -q.y), pen) + line(uv + vec2(-q.x, q.y), pen));
          ink *= mix(1.0, 0.85, smoothstep(5.0, 18.0, z)) * smoothstep(0.1, 0.13, noise(at / 22.0 + 90.0));
          vec3 c = texture2D(tColor, vUv).rgb;
          gl_FragColor = vec4(mix(c, uInk, ink * 0.94), 1.0);
          #include <colorspace_fragment>
        }`,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pass)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  resize(w: number, h: number, ratio: number) {
    this.color.setSize(w * ratio, h * ratio)
    const twice = ratio < 1.6 ? 2 : 1
    this.shape.setSize(w * ratio * twice, h * ratio * twice)
    this.pass.uniforms.uSize.value.set(w * ratio, h * ratio)
    this.pass.uniforms.uPen.value = Math.max(1, ratio) * (h > 700 ? 1 : 0.85)
  }

  /** `beat` redraws the lines now and then, as in hand-drawn animation. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, beat: number) {
    const u = this.pass.uniforms
    u.uNear.value = camera.near
    u.uFar.value = camera.far
    u.uBeat.value = beat * 5.3
    const { renderer } = this
    camera.layers.set(0)
    camera.layers.enable(NO_INK)
    renderer.setRenderTarget(this.color)
    renderer.render(scene, camera)
    camera.layers.disable(NO_INK)
    scene.overrideMaterial = this.shapes
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(this.shape)
    renderer.render(scene, camera)
    renderer.shadowMap.autoUpdate = true
    scene.overrideMaterial = null
    renderer.setRenderTarget(null)
    renderer.render(this.scene, this.flat)
  }

  dispose() {
    this.color.dispose()
    this.shape.dispose()
    this.pass.dispose()
    this.quad.geometry.dispose()
  }
}
