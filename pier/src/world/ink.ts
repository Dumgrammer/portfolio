import * as THREE from "three"

/** Drawn only in color: the sky, light, and steam get no ink lines. */
export const NO_INK = 1

/**
 * Draws the scene twice, once in color and once as shapes, and inks a line
 * wherever the shapes break. The line shakes, swells, and skips like a pen's.
 */
export class Ink {
  private color = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  private shape = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private normals = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })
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
        uInk: { value: new THREE.Color("#1d2a35") },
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
          vec3 n = texture2D(tShape, uv).xyz * 2.0 - 1.0;
          float z = away(d), jump = 0.0, bend = 0.0;
          for (int i = 0; i < 4; i++) {
            vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.7, 0.7) : vec2(0.7, -0.7);
            float a = texture2D(tDepth, uv + o * px).r, b = texture2D(tDepth, uv - o * px).r;
            // flat things are flat in raw depth, however far they lean away
            jump = max(jump, abs(a + b - 2.0 * d));
            vec3 na = texture2D(tShape, uv + o * px).xyz * 2.0 - 1.0, nb = texture2D(tShape, uv - o * px).xyz * 2.0 - 1.0;
            bend = max(bend, 1.0 - dot(na, nb));
          }
          float far = jump * z * z / uNear / z;
          float edge = max(smoothstep(0.012, 0.03, far), smoothstep(0.32, 0.6, bend) * step(d, 0.99999));
          // things far off are drawn lighter
          return edge * mix(1.0, 0.35, smoothstep(30.0, 130.0, z));
        }
        void main() {
          vec2 at = vUv * uSize / uPen;
          vec2 shake = vec2(noise(at / 13.0 + uBeat), noise(at / 13.0 + 40.0 + uBeat)) - 0.5;
          vec2 uv = vUv + shake * 2.2 * uPen / uSize;
          float press = noise(at / 38.0 + 7.0);
          // a finer pen for what is further off
          float z = away(texture2D(tDepth, vUv).r);
          float fine = mix(1.0, 0.62, smoothstep(5.0, 18.0, z));
          float ink = line(uv, uPen * fine * mix(0.65, 1.25, press));
          ink *= mix(1.0, 0.72, smoothstep(5.0, 18.0, z)) * smoothstep(0.1, 0.17, noise(at / 26.0 + 90.0));
          vec3 c = texture2D(tColor, vUv).rgb;
          gl_FragColor = vec4(mix(c, uInk, ink * 0.92), 1.0);
          #include <colorspace_fragment>
        }`,
    })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pass)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }

  resize(w: number, h: number, ratio: number) {
    this.color.setSize(w * ratio, h * ratio)
    this.shape.setSize(w * ratio, h * ratio)
    this.pass.uniforms.uSize.value.set(w * ratio, h * ratio)
    this.pass.uniforms.uPen.value = Math.max(1, ratio) * (h > 700 ? 1.15 : 0.95)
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
    scene.overrideMaterial = this.normals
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
