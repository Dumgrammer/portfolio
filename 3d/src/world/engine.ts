import * as THREE from "three"
import { CERTS, PROJECTS, STACK } from "@/data"
import { LINKS } from "@/network"
import { FOV, posterLayout, type Point } from "~/story/poster"
import { BUILD, CERTIFIED, CLOUD, FIRST_PROJECT, HONORS, IMAGES, LIFT, NETWORK } from "~/story/stages"
import { blendPose, CameraPath, HELD, type Pose } from "~/world/camera"
import {
  Badge,
  Container,
  drumGeometry,
  linkGeometry,
  Pallet,
  SLOTS,
  Whale,
  type Hit,
} from "~/world/fleet"
import { between, clamp, smooth } from "~/world/pixels"
import { BuildCrane, Scenery } from "~/world/scenery"
import {
  backdropMaterial,
  cableMaterial,
  screenMaterial,
  shared,
  voxelMaterial,
  WATER,
} from "~/world/shaders"

const SEA = [new THREE.Color("#3f6c80"), new THREE.Color("#101c31")]
const HAZE = [new THREE.Color("#b9c6c8"), new THREE.Color("#26344f")]

export type HarborEvents = {
  /** Where each poster is on screen, or null when it can't be seen. */
  onPoster: (index: number, corners: Point[] | null) => void
  /** Where the label of each layer of the stack belongs, or null to hide it. */
  onLayer: (index: number, at: Point | null) => void
  /** Where the sun or moon is on screen, and how big. */
  onOrb: (orb: Orb) => void
}

/**
 * The sun or moon painted in the sky (see `sky` in shaders.ts). `ahead` is
 * false when it is behind the camera; x and y then only give its direction.
 */
export type Orb = Point & { radius: number; ahead: boolean }

/** Where the sky shader paints the orb: bearing and height of its centre. */
const ORB = { bearing: 0.72, day: 0.15, night: 0.17, size: 13 / 260 }

/** The voxel harbor behind the whole site, driven by scroll position. */
export class HarborEngine {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 900)
  private target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  })
  private screen = new THREE.Scene()
  private screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private backdrop = backdropMaterial()
  private post = screenMaterial()
  private path: CameraPath

  private whale = new Whale()
  private scenery = new Scenery()
  private containers = SLOTS.map((_, i) => new Container(i))
  private badges = CERTS.map((_, i) => new Badge(i))
  private pallets: Pallet[] = []
  private crateGlow: number[] = []
  private links: { material: THREE.ShaderMaterial; tech: string[] }[] = []
  private drums: THREE.Group[] = []

  private raf = 0
  private last = 0
  private goal = 0
  private position = 0
  private night: number
  private nightGoal: number
  private jump: { from: Pose; t: number; seconds: number } | null = null
  private pose: Pose
  private speed = 0
  private hit: Hit | null = null
  private tech: string | null = null
  private pointer = new THREE.Vector2()
  private sway = new THREE.Vector2()
  private ray = new THREE.Raycaster()

  constructor(
    private canvas: HTMLCanvasElement,
    night: boolean,
    /** Draws single frames on demand instead of animating. */
    private still: boolean,
    private events: HarborEvents,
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

  dispose() {
    cancelAnimationFrame(this.raf)
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    this.target.dispose()
    this.post.dispose()
    this.renderer.dispose()
  }

  /** Where the scroll has got to, in stages. */
  setGoal(at: number, snap = false) {
    this.goal = at
    if (snap || this.still) this.position = at
    this.refresh()
  }

  /** The next goal is reached by gliding there, not by passing every stage. */
  glide(to: number) {
    if (this.still) return
    const distance = Math.abs(this.path.at(to).sailed - this.pose.sailed)
    this.jump = {
      from: { ...this.pose },
      t: 0,
      seconds: 1.4 + Math.min(1.4, distance / 200),
    }
  }

  setNight(night: boolean) {
    this.nightGoal = night ? 1 : 0
    if (this.still) this.night = this.nightGoal
    this.refresh()
  }

  setHover(hit: Hit | null) {
    this.hit = hit
    this.refresh()
  }

  setTech(tech: string | null) {
    this.tech = tech
    this.refresh()
  }

  private refresh() {
    if (this.still) this.frame(0)
  }

  point(clientX: number, clientY: number) {
    this.pointer.set(
      (clientX / window.innerWidth) * 2 - 1,
      1 - (clientY / window.innerHeight) * 2,
    )
  }

  /** What is under the pointer, among the things this stage lets you touch. */
  pick(): Hit | null {
    const at = this.position
    const meshes: THREE.Object3D[] =
      at > BUILD - 0.05 && at < IMAGES - 0.05
        ? this.pallets.filter((p) => p.group.visible).flatMap((p) => p.crates)
        : at > CERTIFIED && at < HONORS
          ? this.badges.filter((b) => b.group.visible).map((b) => b.mesh)
          : at < FIRST_PROJECT + 0.02
            ? this.containers.map((c) => c.mesh)
            : []
    this.ray.setFromCamera(this.pointer, this.camera)
    const found = this.ray.intersectObjects(meshes, false)[0]
    return found ? (found.object.userData.hit as Hit) : null
  }

  private makePath() {
    return new CameraPath(window.innerWidth / window.innerHeight, posterLayout())
  }

  resize() {
    const { innerWidth: w, innerHeight: h } = window
    const scale = Math.max(2, Math.round(Math.min(w * 1.1, h) / 320))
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
    this.refresh()
  }

  // --------------------------------------------------------------- build

  private build() {
    const quad = new THREE.PlaneGeometry(2, 2)
    const back = new THREE.Mesh(quad, this.backdrop)
    back.frustumCulled = false
    back.renderOrder = -10
    this.post.uniforms.uFrame.value = this.target.texture
    const front = new THREE.Mesh(quad, this.post)
    front.frustumCulled = false
    this.screen.add(front)

    this.scene.add(back, this.scenery.group, this.whale.group)
    for (const c of this.containers) this.scene.add(c.group, c.twin)
    for (const b of this.badges) this.scene.add(b.group)

    let tools = 0
    STACK.forEach((group, i) => {
      const pallet = new Pallet(i, tools)
      pallet.group.position.x = palletX(i)
      this.pallets.push(pallet)
      this.scenery.crane.group.add(pallet.group)
      tools += group.items.length
    })
    this.crateGlow = Array.from({ length: tools }, () => 0)

    for (const { from, to, tech } of LINKS) {
      const material = cableMaterial()
      this.scene.add(new THREE.Mesh(linkGeometry(from, to), material))
      this.links.push({ material, tech })
    }

    // volumes: drums moored alongside
    const drum = drumGeometry()
    for (const x of [-3.2, 2.6, 8.4]) {
      const group = new THREE.Group()
      group.position.set(x, WATER, 12.5)
      const twin = new THREE.Mesh(drum, voxelMaterial({ reflection: true, fade: 5 }))
      twin.renderOrder = -1
      group.add(new THREE.Mesh(drum, voxelMaterial()), twin)
      this.drums.push(group)
      this.scene.add(group)
    }
  }

  // --------------------------------------------------------------- frame

  private frame(dt: number) {
    const time = this.still ? 0 : this.last / 1000
    this.position += (this.goal - this.position) * (1 - Math.exp(-dt * 6))
    if (Math.abs(this.goal - this.position) < 0.0005) this.position = this.goal
    if (this.jump) this.position = this.goal
    const at = this.position
    this.night += (this.nightGoal - this.night) * (1 - Math.exp(-dt * 4))

    const before = this.pose.sailed
    this.moveCamera(at, dt)
    const { sailed } = this.pose
    const pace = dt ? clamp(Math.abs(sailed - before) / dt / 40) : 0
    this.speed += (pace - this.speed) * (1 - Math.exp(-dt * 3))

    shared.uTime.value = time
    shared.uTravel.value = sailed
    shared.uSpeed.value = this.speed
    shared.uNight.value = this.night
    shared.uSea.value.copy(SEA[0]).lerp(SEA[1], this.night)
    shared.uHaze.value.copy(HAZE[0]).lerp(HAZE[1], this.night)

    const bob = this.still ? 0 : Math.sin(time * 1.1) * 0.16 + Math.sin(time * 0.47) * 0.12
    this.whale.update(time, bob, this.speed)
    this.scenery.update(sailed, time, this.night)
    const ease = this.still ? 1 : 1 - Math.exp(-dt * 9)
    this.moveContainers(at, ease, bob)
    this.liftCrates(at, ease)

    this.badges.forEach((b, i) => {
      const lit = this.hit?.kind === "badge" && this.hit.index === i ? 1 : 0
      b.hover += (lit - b.hover) * ease
      const u = at - CERTIFIED
      const start = -0.02 + i * 0.022
      b.update(between(start, start + 0.14, 0.9, 1.08, u), time, this.night)
    })

    const network = between(NETWORK - 0.02, NETWORK + 0.12, CLOUD - 0.12, CLOUD, at)
    for (const { material, tech } of this.links) {
      const lit = !this.tech || tech.includes(this.tech)
      const goal = network * (lit ? 1 : 0.06)
      const u = material.uniforms.uOpacity
      u.value += (goal - u.value) * (this.still ? 1 : 0.15)
    }

    this.drums.forEach((drum, i) => {
      const s = smooth(CLOUD - 0.3 + i * 0.06, CLOUD - 0.08 + i * 0.06, at)
      drum.visible = s > 0.001
      drum.position.y = WATER - 3 * (1 - s) + Math.sin(time * 1.3 + i * 1.7) * 0.14
    })

    this.placePosters()
    this.placeLayers(at)
    this.placeOrb()
    this.render()
  }

  private moveContainers(at: number, ease: number, bob: number) {
    const network = between(NETWORK, NETWORK + 0.12, CLOUD - 0.1, CLOUD, at)
    this.containers.forEach((c, i) => {
      const u = i < PROJECTS.length ? at - FIRST_PROJECT - i : -9
      c.out += (between(-0.12, 0.2, 0.77, 0.98, u) - c.out) * ease
      c.turn += (between(0.04, 0.26, 0.74, 0.9, u) - c.turn) * ease
      const lit = this.hit?.kind === "container" && this.hit.index === i ? 1 : 0
      c.hover += (lit - c.hover) * ease

      const slot = SLOTS[i]
      c.group.position.set(
        slot.x,
        slot.y + bob * (1 - c.out) + c.hover * 0.45 + smooth(0.25, 1, c.out) * HELD.y,
        // slides out like a drawer before it rises past its neighbours
        slot.z + smooth(0, 0.35, c.out) * HELD.z,
      )
      c.group.rotation.y = (-Math.PI / 2) * c.turn
      c.glow(Math.max(c.hover, i < PROJECTS.length ? network * 0.35 : 0))
      c.twin.visible = c.out < 0.02
      c.twin.position.copy(c.group.position)
    })
  }

  /** The crane sets the stack down one layer at a time. */
  private liftCrates(at: number, ease: number) {
    const top = 15
    const step = clamp((at - BUILD - LIFT.start) / LIFT.each, 0, STACK.length - 0.001)
    const now = Math.floor(step)
    const part = step - now
    this.pallets.forEach((p, i) => {
      const lowered = i < now ? 1 : i === now ? smooth(0.08, 0.62, part) : 0
      p.group.visible = i <= now
      p.group.position.y = BuildCrane.FLOOR + (1 - lowered) * (top - p.height)
      p.group.scale.setScalar(i === now && now > 0 ? 0.2 + 0.8 * smooth(0, 0.08, part) : 1)
    })
    const { height } = this.pallets[now]
    const down = smooth(0.08, 0.62, part) * (1 - smooth(0.66, 0.92, part))
    const next = Math.min(STACK.length - 1, now + 1)
    const x = palletX(now) + (palletX(next) - palletX(now)) * smooth(0.78, 1, part)
    this.scenery.crane.update(x, top - down * (top - height))

    const lit = this.hit?.kind === "crate" ? this.hit.index : -1
    this.pallets.flatMap((p) => p.crates).forEach((crate, i) => {
      this.crateGlow[i] += ((i === lit ? 1 : 0) - this.crateGlow[i]) * ease
      ;(crate.material as THREE.ShaderMaterial).uniforms.uGlow.value = this.crateGlow[i]
      crate.position.z = this.crateGlow[i] * 0.5
    })
  }

  private moveCamera(at: number, dt: number) {
    let pose = this.path.at(at)
    if (this.jump) {
      this.jump.t += dt / this.jump.seconds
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
      Math.max(WATER + 1.6, pose.y + Math.sin(el) * pose.radius),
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

  /** Projects a point in the scene to CSS pixels. */
  private toScreen(v: THREE.Vector3): Point & { visible: boolean } {
    v.project(this.camera)
    return {
      x: ((v.x + 1) / 2) * window.innerWidth,
      y: ((1 - v.y) / 2) * window.innerHeight,
      visible: v.z < 1,
    }
  }

  private placePosters() {
    PROJECTS.forEach((_, i) => {
      const c = this.containers[i]
      if (c.turn < 0.02) {
        this.events.onPoster(i, null)
        return
      }
      const corners = c.printCorners().map((v) => this.toScreen(v))
      const [a, b, , d] = corners
      const facing = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
      const seen = facing > 50 && corners.every((p) => p.visible)
      this.events.onPoster(i, seen ? corners : null)
    })
  }

  /** Screen position of a direction in the sky, as the sky shader reads it. */
  private skyPoint(bearing: number, height: number) {
    const flat = Math.sqrt(1 - height * height)
    const d = new THREE.Vector3(Math.sin(bearing) * flat, height, -Math.cos(bearing) * flat)
    d.transformDirection(this.camera.matrixWorldInverse)
    const ahead = d.z < -0.02
    if (!ahead) d.z = -0.02
    d.applyMatrix4(this.camera.projectionMatrix)
    return {
      x: ((d.x + 1) / 2) * window.innerWidth,
      y: ((1 - d.y) / 2) * window.innerHeight,
      ahead,
    }
  }

  private placeOrb() {
    const height = ORB.day + (ORB.night - ORB.day) * this.night
    const centre = this.skyPoint(ORB.bearing, height)
    const top = this.skyPoint(ORB.bearing, height + ORB.size)
    const radius = Math.hypot(top.x - centre.x, top.y - centre.y)
    this.events.onOrb({ ...centre, radius })
  }

  private placeLayers(at: number) {
    this.pallets.forEach((p, i) => {
      const landed = at - BUILD - LIFT.start - (i + 0.62) * LIFT.each
      if (landed < 0 || at > IMAGES - 0.04) {
        this.events.onLayer(i, null)
        return
      }
      const top = new THREE.Vector3(0, p.height + 0.5, 0)
      p.group.updateWorldMatrix(true, false)
      this.events.onLayer(i, this.toScreen(p.group.localToWorld(top)))
    })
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

const palletX = (index: number) => (index - (STACK.length - 1) / 2) * 4.75
