import * as THREE from "three"
import { PROJECTS } from "@/data"
import { LINKS } from "@/story/network"
import { FOV, posterLayout, type Point } from "@/story/poster"
import {
  EXPOSE_STAGE,
  FIRST_PROJECT,
  IMAGES_STAGE,
  NETWORK_STAGE,
} from "@/story/stages"
import { blendPose, CameraPath, HELD, type Pose } from "@/world/deck/camera"
import {
  BOX,
  buildContainers,
  SLOTS,
  whaleParts,
  whaleWire,
  type Container,
} from "@/world/deck/models"
import {
  backdropMaterial,
  glowMaterial,
  screenMaterial,
  shared,
  solidMaterial,
} from "@/world/deck/shaders"
import { clamp } from "@/world/pixels"

const SEA_DAY = new THREE.Color("#336a86")
const SEA_NIGHT = new THREE.Color("#0e2341")
const JUMP_SECONDS = 1.5

const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Rises over a..b and falls over c..d. */
const window4 = (a: number, b: number, c: number, d: number, v: number) =>
  smooth(a, b, v) * (1 - smooth(c, d, v))

/** The 3D Docker host behind the home page, driven by scroll position. */
export class DeckEngine {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.2, 900)
  private target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  })
  private screen = new THREE.Scene()
  private screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private backdrop = backdropMaterial()
  private post = screenMaterial()
  private path: CameraPath

  private whale = new THREE.Group()
  private containers: Container[] = buildContainers()
  private reflections: THREE.Mesh[] = []
  private hullWire = glowMaterial()
  private links: { material: THREE.ShaderMaterial; tech: string[] }[] = []
  private volumes: THREE.Group[] = []
  private volumeRopes = glowMaterial(true)
  private buoys: THREE.Group[] = []

  private raf = 0
  private last = 0
  private goal = 0
  private position = 0
  private night: number
  private nightGoal: number
  private jump: { from: Pose; t: number } | null = null
  private pose: Pose
  private hovered = -1
  private hover: number[] = SLOTS.map(() => 0)
  private tech: string | null = null
  private travel = 0
  private pointer = new THREE.Vector2()
  private sway = new THREE.Vector2()
  private ray = new THREE.Raycaster()

  constructor(
    private canvas: HTMLCanvasElement,
    night: boolean,
    private still: boolean,
    private sideNav: boolean,
    /** Where each poster is on screen, or null when it can't be seen. */
    private onPoster: (index: number, corners: Point[] | null) => void,
  ) {
    this.path = this.makePath()
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.autoClear = false
    this.night = this.nightGoal = night ? 1 : 0
    this.build()
    this.pose = this.path.at(0)
    this.resize()
  }

  // ------------------------------------------------------------- control

  start() {
    cancelAnimationFrame(this.raf)
    this.last = performance.now()
    if (this.still) {
      this.frame(0)
      return
    }
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      this.frame(dt)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
  }

  dispose() {
    this.stop()
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        o.geometry.dispose()
        for (const m of [o.material].flat() as THREE.ShaderMaterial[]) {
          ;(m.uniforms?.uMap?.value as THREE.Texture | null)?.dispose()
          m.dispose()
        }
      }
    })
    this.target.dispose()
    this.backdrop.dispose()
    this.post.dispose()
    this.renderer.dispose()
  }

  /** Where the scroll has got to, in stages. */
  setGoal(at: number, snap = false) {
    this.goal = at
    if (snap || this.still) this.position = at
    if (this.still) this.frame(0)
  }

  /** The next goal is reached by gliding there, not by passing every stage. */
  glide() {
    if (!this.still) this.jump = { from: { ...this.pose }, t: 0 }
  }

  setNight(night: boolean) {
    this.nightGoal = night ? 1 : 0
    if (this.still) {
      this.night = this.nightGoal
      this.frame(0)
    }
  }

  setHover(index: number) {
    this.hovered = index
    if (this.still) this.frame(0)
  }

  setTech(tech: string | null) {
    this.tech = tech
    if (this.still) this.frame(0)
  }

  point(clientX: number, clientY: number) {
    this.pointer.set(
      (clientX / window.innerWidth) * 2 - 1,
      1 - (clientY / window.innerHeight) * 2,
    )
  }

  /** Container under the pointer, while the stack can be browsed. */
  pick(): number {
    if (this.position < IMAGES_STAGE - 0.05 || this.position > FIRST_PROJECT + 0.02) {
      return -1
    }
    this.ray.setFromCamera(this.pointer, this.camera)
    const hit = this.ray.intersectObjects(
      this.containers.map((c) => c.closed),
      false,
    )[0]
    return hit ? (hit.object.userData.container as number) : -1
  }

  setSideNav(sideNav: boolean) {
    this.sideNav = sideNav
    this.resize()
  }

  private makePath() {
    return new CameraPath(
      window.innerWidth / window.innerHeight,
      posterLayout(this.sideNav),
    )
  }

  resize() {
    const { innerWidth: w, innerHeight: h } = window
    const scale = w < 640 ? 2 : Math.max(2, Math.round(h / 430))
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(w, h, false)
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    const rw = Math.ceil(w / scale)
    const rh = Math.ceil(h / scale)
    this.target.setSize(rw, rh)
    this.post.uniforms.uSize.value.set(rw, rh)
    this.camera.aspect = w / h
    this.path = this.makePath()
    if (this.still) this.frame(0)
  }

  // --------------------------------------------------------------- build

  private build() {
    const quad = new THREE.PlaneGeometry(2, 2)
    const back = new THREE.Mesh(quad, this.backdrop)
    back.frustumCulled = false
    back.renderOrder = -10
    this.scene.add(back)

    this.post.uniforms.uFrame.value = this.target.texture
    const front = new THREE.Mesh(quad, this.post)
    front.frustumCulled = false
    this.screen.add(front)

    const skin = solidMaterial({ color: "#2b86d1", submerged: true })
    const mirrored = solidMaterial({
      color: "#2b86d1",
      reflection: true,
      side: THREE.BackSide,
    })
    for (const part of whaleParts()) {
      const mirror = new THREE.Mesh(part, mirrored)
      mirror.renderOrder = -1
      this.whale.add(new THREE.Mesh(part, skin), mirror)
    }
    for (const wire of whaleWire()) {
      this.whale.add(new THREE.LineSegments(wire, this.hullWire))
    }
    this.scene.add(this.whale)

    const box = new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d)
    this.containers.forEach((c, i) => {
      c.group.position.copy(SLOTS[i])
      this.scene.add(c.group)
      const [side] = c.closed.material as THREE.ShaderMaterial[]
      const twin = new THREE.Mesh(
        box,
        solidMaterial({
          map: side.uniforms.uMap.value,
          reflection: true,
          side: THREE.BackSide,
        }),
      )
      twin.position.copy(SLOTS[i])
      twin.renderOrder = -1
      this.reflections.push(twin)
      this.scene.add(twin)
    })

    // network links leave each container by its door and arc over the water
    for (const { from, to, tech } of LINKS) {
      const a = SLOTS[from]
      const b = SLOTS[to]
      const reach = 2.2 + Math.abs(a.x - b.x) * 0.55
      const front = BOX.d / 2 + 0.05
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(a.x, a.y, front),
        new THREE.Vector3(a.x, a.y + reach * 0.35, front + reach),
        new THREE.Vector3(b.x, b.y + reach * 0.35, front + reach),
        new THREE.Vector3(b.x, b.y, front),
      )
      const material = glowMaterial(true)
      this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.09, 5), material))
      this.links.push({ material, tech })
    }

    // volumes: drums moored alongside
    const drum = new THREE.CylinderGeometry(1.7, 1.7, 2.7, 14)
    const cap = new THREE.CylinderGeometry(1.78, 1.78, 0.28, 14)
    ;[-3.2, 2.6, 8.4].forEach((x) => {
      const group = new THREE.Group()
      group.position.set(x, -5.5, 12.5)
      group.add(new THREE.Mesh(drum, solidMaterial({ color: "#3a4f69" })))
      for (const y of [-1.2, -0.4, 0.4, 1.25]) {
        const ring = new THREE.Mesh(cap, solidMaterial({ color: "#2496ed" }))
        ring.position.y = y
        ring.scale.y = y > 1 ? 1 : 0.35
        ;(ring.material as THREE.ShaderMaterial).uniforms.uGlow.value = 0.5
        group.add(ring)
      }
      const rope = new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 1.3, 0),
          new THREE.Vector3(0, 2.4, -4),
          new THREE.Vector3(0, 4.6, -8.2),
        ),
        20, 0.08, 5,
      )
      group.add(new THREE.Mesh(rope, this.volumeRopes))
      this.volumes.push(group)
      this.scene.add(group)
    })

    for (let i = 0; i < 6; i++) {
      const red = i % 2 === 0
      const paint = red ? "#b04c3c" : "#4d8a68"
      const buoy = new THREE.Group()
      const add = (g: THREE.BufferGeometry, y: number, color: string) => {
        const mesh = new THREE.Mesh(g, solidMaterial({ color }))
        mesh.position.y = y
        buoy.add(mesh)
      }
      add(new THREE.CylinderGeometry(1.1, 0.9, 0.9, 10), 0.2, paint)
      add(new THREE.CylinderGeometry(0.24, 0.72, 2.6, 6), 1.9, paint)
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8), 3.4, "#e9dcb8")
      buoy.position.set(0, shared.uWater.value, red ? 15 + i * 2 : -17 - i * 3)
      this.buoys.push(buoy)
      this.scene.add(buoy)
    }
  }

  // --------------------------------------------------------------- frame

  private frame(dt: number) {
    const time = this.still ? 0 : this.last / 1000
    const before = this.position
    this.position += (this.goal - this.position) * (1 - Math.exp(-dt * 6))
    if (Math.abs(this.goal - this.position) < 0.0005) this.position = this.goal
    if (this.jump) this.position = this.goal
    const at = this.position
    const rate = Math.min(1.5, Math.abs(at - before) / Math.max(dt, 0.001))
    this.travel += dt * (3.2 + rate * 9)
    this.night += (this.nightGoal - this.night) * (1 - Math.exp(-dt * 4))

    shared.uTime.value = time
    shared.uTravel.value = this.travel
    shared.uNight.value = this.night
    shared.uSea.value.copy(SEA_DAY).lerp(SEA_NIGHT, this.night)
    const blueprint = window4(0.9, 1.1, 1.88, 2.06, at)
    shared.uBlueprint.value = blueprint
    this.hullWire.uniforms.uOpacity.value = blueprint * 0.42

    const bob = this.still ? 0 : Math.sin(time * 1.1) * 0.16 + Math.sin(time * 0.47) * 0.12
    this.whale.position.y = bob
    this.updateContainers(at, dt, bob, blueprint)

    const network = window4(NETWORK_STAGE - 0.02, NETWORK_STAGE + 0.16, EXPOSE_STAGE - 0.12, EXPOSE_STAGE + 0.05, at)
    for (const { material, tech } of this.links) {
      const lit = !this.tech || tech.includes(this.tech)
      const goal = network * (lit ? (this.tech ? 1.5 : 1) : 0.08)
      const u = material.uniforms.uOpacity
      u.value += (goal - u.value) * (this.still ? 1 : 0.15)
    }

    this.volumes.forEach((v, i) => {
      const s = smooth(EXPOSE_STAGE - 0.3 + i * 0.06, EXPOSE_STAGE - 0.08 + i * 0.06, at)
      v.visible = s > 0.001
      v.scale.setScalar(Math.max(0.001, s))
      v.position.y = -5.5 + Math.sin(time * 1.3 + i * 1.7) * 0.18
    })
    this.volumeRopes.uniforms.uOpacity.value = 0.9

    this.buoys.forEach((b, i) => {
      const range = 190
      b.position.x = ((((i * 34 - this.travel) % range) + range) % range) - 95
      b.rotation.z = Math.sin(time * 1.4 + i) * 0.09
      b.visible = at < FIRST_PROJECT || at > NETWORK_STAGE - 0.1
    })

    this.moveCamera(at, dt)
    this.placePosters()
    this.render()
  }

  private updateContainers(at: number, dt: number, bob: number, blueprint: number) {
    const ease = this.still ? 1 : 1 - Math.exp(-dt * 9)
    this.containers.forEach((c, i) => {
      // the stack comes apart into its drawing, then builds layer by layer
      const order = i / this.containers.length
      const gone = smooth(0.86, 1.02, at)
      const built = clamp((at - 1.24 - order * 0.5) / 0.09)
      const build = at < 1.1 ? 1 - gone : at < 1.9 ? built : 1

      const u = i < PROJECTS.length ? at - FIRST_PROJECT - i : -9
      const out = window4(-0.12, 0.2, 0.77, 0.98, u)
      const turn = window4(0.04, 0.26, 0.74, 0.9, u)
      c.out += (out - c.out) * ease
      c.turn += (turn - c.turn) * ease
      this.hover[i] += ((i === this.hovered ? 1 : 0) - this.hover[i]) * ease

      const slot = SLOTS[i]
      const nudge = this.hover[i] * 0.45
      c.group.position.set(
        slot.x,
        slot.y + bob * (1 - c.out) + nudge + smooth(0.25, 1, c.out) * HELD.y,
        // slides out like a drawer before it rises past its neighbours
        slot.z + smooth(0, 0.35, c.out) * HELD.z,
      )
      c.group.rotation.y = (-Math.PI / 2) * c.turn
      const network = window4(NETWORK_STAGE, NETWORK_STAGE + 0.15, EXPOSE_STAGE - 0.1, EXPOSE_STAGE, at)
      c.update(build, this.hover[i], Math.max(blueprint * 0.85, i < PROJECTS.length ? network * 0.7 : 0))

      const twin = this.reflections[i]
      twin.visible = build > 0.5 && c.out < 0.02
      twin.position.y = c.group.position.y
    })
  }

  private moveCamera(at: number, dt: number) {
    let pose = this.path.at(at)
    if (this.jump) {
      this.jump.t += dt / JUMP_SECONDS
      if (this.jump.t >= 1) this.jump = null
      else pose = blendPose(this.jump.from, pose, smooth(0, 1, this.jump.t))
    }
    this.pose = pose
    this.sway.lerp(this.pointer, this.still ? 0 : 0.05)
    const loose = clamp((pose.radius - 4) / 30)
    const az = THREE.MathUtils.degToRad(pose.azimuth + this.sway.x * 3 * loose)
    const el = THREE.MathUtils.degToRad(pose.elevation - this.sway.y * 2 * loose)
    const { camera } = this
    camera.position.set(
      pose.x + Math.sin(az) * Math.cos(el) * pose.radius,
      Math.max(shared.uWater.value + 1.2, pose.y + Math.sin(el) * pose.radius),
      pose.z + Math.cos(az) * Math.cos(el) * pose.radius,
    )
    camera.lookAt(pose.x, pose.y, pose.z)

    const { width, height } = this.target
    camera.setViewOffset(
      width, height, -pose.shift * width, pose.rise * height, width, height,
    )
    camera.updateMatrixWorld()
    this.backdrop.uniforms.uEye.value.copy(camera.position)
    this.backdrop.uniforms.uInverse.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert()
  }

  private placePosters() {
    for (let i = 0; i < PROJECTS.length; i++) {
      const c = this.containers[i]
      if (c.turn < 0.02) {
        this.onPoster(i, null)
        continue
      }
      const points = c.printCorners().map((v) => v.project(this.camera))
      const corners = points.map((v) => ({
        x: ((v.x + 1) / 2) * window.innerWidth,
        y: ((1 - v.y) / 2) * window.innerHeight,
      }))
      const [a, b, , d] = corners
      const facing = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
      const inFront = points.every((v) => v.z < 1)
      this.onPoster(i, inFront && facing > 50 ? corners : null)
    }
  }

  private render() {
    const { renderer } = this
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(this.scene, this.camera)
    renderer.setRenderTarget(null)
    renderer.render(this.screen, this.screenCamera)
  }
}
