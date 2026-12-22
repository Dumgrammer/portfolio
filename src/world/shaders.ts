import * as THREE from "three"

// Colours are authored and dithered as plain sRGB, like pixel art.
THREE.ColorManagement.enabled = false

/** Height of the sea; the whale's deck is at 0. */
export const WATER = -6.4

/** Uniforms shared by every material, updated once per frame. */
export const shared = {
  uTime: { value: 0 },
  uTravel: { value: 0 },
  uSpeed: { value: 0 },
  uNight: { value: 1 },
  uWater: { value: WATER },
  uSea: { value: new THREE.Color() },
  uHaze: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0.45, 0.72, 0.53).normalize() },
}

/** Lit cubes. Every solid thing in the harbor uses this one material. */
export function voxelMaterial(
  options: {
    /** Draws the mesh upside down below the waterline. */
    reflection?: boolean
    /** Fades away under water instead of ending at a hard line. */
    submerged?: boolean
    /** Shines by itself after dark, like a lamp. */
    lamp?: boolean
    /** Height over which a reflection fades out. */
    fade?: number
  } = {},
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: options.reflection ? THREE.BackSide : THREE.FrontSide,
    transparent: Boolean(options.reflection || options.submerged),
    uniforms: {
      ...shared,
      uGlow: { value: 0 },
      uFade: { value: options.fade ?? 17 },
    },
    defines: {
      ...(options.reflection ? { REFLECTION: "" } : {}),
      ...(options.submerged ? { SUBMERGED: "" } : {}),
      ...(options.lamp ? { LAMP: "" } : {}),
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uWater;
      attribute vec3 tint;
      varying vec3 vWorld, vFace, vTint;
      varying vec2 vCell;
      void main() {
        vCell = uv;
        vTint = tint;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vFace = normalize(mat3(modelMatrix) * normal);
        vWorld = world.xyz;
        #ifdef REFLECTION
          float d = world.y - uWater;
          world.y = uWater - d;
          world.x += floor(sin(d * 1.6 + uTime * 1.8) * 2.0 + 0.5) * (0.05 + max(d, 0.0) * 0.018);
        #endif
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uWater, uNight, uGlow, uFade;
      uniform vec3 uSea, uSun, uHaze;
      varying vec3 vWorld, vFace, vTint;
      varying vec2 vCell;
      void main() {
        float light = mix(0.5, 1.16, 0.5 + 0.5 * dot(normalize(vFace), uSun));
        vec3 lamp = mix(vec3(1.0, 0.98, 0.93), vec3(0.6, 0.7, 0.92), uNight);
        #ifdef LAMP
          vec3 c = vTint * mix(light, 1.25, uNight);
        #else
          vec3 c = vTint * light * lamp;
        #endif

        // a thin seam between cubes, once they are big enough to show one
        vec2 w = fwidth(vCell);
        vec2 e = min(vCell, 1.0 - vCell);
        float seam = max(step(e.x, w.x * 0.6), step(e.y, w.y * 0.6));
        c *= 1.0 - 0.13 * seam * (1.0 - smoothstep(0.16, 0.26, max(w.x, w.y)));

        c += vTint * uGlow * 0.5 + vec3(0.14, 0.59, 0.93) * uGlow * 0.14;
        float dist = distance(vWorld, cameraPosition);
        c = mix(c, uHaze, 0.72 * smoothstep(70.0, 330.0, dist));

        float d = vWorld.y - uWater;
        #ifdef REFLECTION
          if (d < 0.0) discard;
          gl_FragColor = vec4(mix(c, uSea, 0.35), 0.46 * (1.0 - smoothstep(uFade * 0.24, uFade, d)));
        #else
          float wave = floor(sin(vWorld.x * 0.9 + uTime * 1.3) * 1.5 + 0.5) * 0.12;
          float under = max(wave - d, 0.0);
          float a = 1.0;
          if (under > 0.0) {
            #ifdef SUBMERGED
              c = mix(c, uSea * 1.3, 0.5);
              a = 0.62 * exp(-under * 0.42);
            #else
              c = mix(c, uSea, 0.6);
            #endif
          }
          gl_FragColor = vec4(c, a);
        #endif
      }`,
  })
}

/** Additive light for halos and the lighthouse beam; uv.x fades it out. */
export function glowMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv2;
      void main() {
        vUv2 = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv2;
      void main() {
        gl_FragColor = vec4(uColor * 1.15, uOpacity * (1.0 - vUv2.x));
      }`,
  })
}

/** Network cable with data running along it; uv.x is the way along. */
export function cableMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: shared.uTime, uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv2;
      void main() {
        vUv2 = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      varying vec2 vUv2;
      void main() {
        if (uOpacity < 0.02) discard;
        float data = step(0.82, fract(vUv2.x * 2.0 - uTime * 0.5));
        gl_FragColor = vec4(mix(vec3(0.2, 0.86, 1.0), vec3(1.0, 0.97, 0.8), data), uOpacity);
      }`,
  })
}

/** Sky and sea in a single pass: every pixel's view ray decides which it is. */
export function backdropMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      uInverse: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vNdc;
      void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform mat4 uInverse;
      uniform vec3 uEye, uSea, uHaze;
      uniform float uTime, uTravel, uSpeed, uNight, uWater;
      varying vec2 vNdc;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        return noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15;
      }
      vec3 hex(int c) {
        return vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255.0;
      }
      vec3 sky(vec3 d) {
        // everything up there is made of the same square blocks
        float h = clamp((floor(d.y * 90.0) + 0.5) / 90.0, 0.0, 1.0);
        float az = (floor(atan(d.x, -d.z) * 90.0) + 0.5) / 90.0;
        vec3 day = mix(hex(0xf6d9ae), hex(0xcfe3e6), smoothstep(0.0, 0.16, h));
        day = mix(day, hex(0x6fb0d8), smoothstep(0.1, 0.5, h));
        vec3 night = mix(hex(0x3d5380), hex(0x1a2c50), smoothstep(0.0, 0.16, h));
        night = mix(night, hex(0x0a1226), smoothstep(0.1, 0.5, h));
        vec3 c = mix(day, night, uNight);

        float drift = floor((uTime * 0.004 + uTravel * 0.0004) * 90.0) / 90.0;
        float cl = fbm(vec2((az + drift) * 4.0, h * 22.0));
        c = mix(c, mix(hex(0xfaf8ef), hex(0x2f4168), uNight),
                step(0.58, cl) * smoothstep(0.03, 0.08, h) * smoothstep(0.6, 0.25, h) * 0.6);

        // sun by day, moon by night, both with stepped edges
        vec2 o = vec2(az - 0.46, h - mix(0.17, 0.26, uNight)) * 90.0;
        vec2 q = abs(floor(o + 0.5));
        float disc = step(max(q.x, q.y), 4.0) * step(q.x + q.y, 6.0);
        vec3 orb = mix(hex(0xfff1c4), hex(0xf0ecd8), uNight);
        c += orb * 0.13 * smoothstep(20.0, 3.0, length(o));
        c = mix(c, orb, disc);
        c -= 0.09 * disc * uNight * step(0.7, hash(floor(o) + 3.0));

        if (uNight > 0.5 && h > 0.03 && disc < 0.5) {
          vec2 id = floor(vec2(az, d.y) * 90.0);
          float s = hash(id);
          if (s > 0.988)
            c += vec3(0.75, 0.82, 0.95) * (0.3 + 0.7 * hash(id + 9.0))
               * (0.75 + 0.25 * sin(uTime * 1.5 + s * 900.0));
        }
        // far shore
        float ridge = floor((fbm(vec2((az + uTravel * 0.0004) * 7.0, 3.0)) - 0.34) * 0.15 * 180.0) / 180.0;
        if (d.y < ridge) c = mix(c, mix(hex(0xa9b9bd), hex(0x22335a), uNight), 0.75);
        return c;
      }
      void main() {
        vec4 p = uInverse * vec4(vNdc, 1.0, 1.0);
        vec3 d = normalize(p.xyz / p.w - uEye);
        vec3 c;
        if (d.y > -0.0005) {
          c = sky(d);
        } else {
          float t = (uWater - uEye.y) / d.y;
          vec2 q = uEye.xz + d.xz * t;
          vec2 w = q + vec2(uTravel, 0.0);
          w = floor(w * 1.8) / 1.8;
          q = floor(q * 1.8) / 1.8;
          c = mix(uSea, uSea * 1.45 + 0.02, floor(fbm(w * vec2(0.05, 0.09)) * 5.0) / 5.0 * 0.8);
          // swell strokes, long in the direction of travel
          float a = noise(vec2(w.x * 0.22, w.y * 1.5 + uTime * 0.35));
          float b = noise(vec2(w.x * 0.31 + 7.0, w.y * 1.9 - uTime * 0.3));
          float detail = 1.0 - smoothstep(60.0, 230.0, t);
          c += (step(0.74, a) * 0.1 - step(0.78, b) * 0.05) * detail;
          vec3 mirrored = sky(normalize(vec3(d.x, -d.y + 0.01, d.z)));
          float grazing = pow(1.0 - clamp(-d.y, 0.0, 1.0), 6.0);
          c = mix(c, mirrored, grazing * 0.72);
          c = mix(c, uHaze, smoothstep(60.0, 460.0, t) * 0.5);

          // foam around the hull and, under way, a wake behind it
          vec2 e = vec2((q.x - 1.4) / 11.6, q.y / 5.1);
          float ring = abs(length(e) - 1.0 - 0.09 * noise(vec2(atan(e.y, e.x) * 5.0, uTime * 1.5)));
          float foam = step(ring, 0.05) * (0.35 + 0.35 * uSpeed);
          float back = -8.0 - q.x;
          if (back > 0.0) {
            float width = 1.2 + back * 0.17;
            float arms = smoothstep(0.9, 0.0, abs(abs(q.y) - width));
            float churn = smoothstep(width, 0.0, abs(q.y)) * 0.5;
            float n = noise(vec2(w.x * 0.9, q.y * 2.2));
            foam += (arms + churn) * step(0.55, n) * smoothstep(70.0, 0.0, back) * 0.8 * uSpeed;
          }
          c = mix(c, mix(hex(0xf2f8f8), hex(0xa9c0da), uNight), clamp(foam, 0.0, 0.8));
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
}

/** Scales the small render up, snapping colours to dithered bands. */
export function screenMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uFrame: { value: null },
      uSize: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv2;
      void main() { vUv2 = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrame;
      uniform vec2 uSize;
      varying vec2 vUv2;
      float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
      void main() {
        vec3 c = texture2D(uFrame, vUv2).rgb;
        float levels = 26.0;
        c = floor(c * levels + bayer(floor(vUv2 * uSize))) / levels;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
}
