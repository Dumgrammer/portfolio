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
    /** Share of its own colour that is kept; the rest fades into the dusk. */
    keep?: number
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
      uKeep: { value: options.keep ?? 1 },
    },
    defines: {
      ...(options.reflection ? { REFLECTION: "" } : {}),
      ...(options.submerged ? { SUBMERGED: "" } : {}),
      ...(options.lamp ? { LAMP: "" } : {}),
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uWater;
      attribute vec4 tint;
      varying vec3 vWorld, vFace;
      varying vec4 vTint;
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
      uniform float uTime, uWater, uNight, uGlow, uFade, uKeep;
      uniform vec3 uSea, uSun, uHaze;
      varying vec3 vWorld, vFace;
      varying vec4 vTint;
      varying vec2 vCell;
      void main() {
        float light = mix(0.5, 1.16, 0.5 + 0.5 * dot(normalize(vFace), uSun));
        vec3 paint = vTint.rgb;
        #ifdef LAMP
          vec3 c = paint * mix(light, 0.68, uNight);
        #else
          vec3 c = paint * mix(vec3(0.98, 0.97, 0.94), vec3(0.43, 0.49, 0.61), uNight);
          // surroundings are silhouettes: mostly the colour of the air, barely their own
          float value = dot(paint, vec3(0.3, 0.59, 0.11));
          vec3 dusk = mix(mix(vec3(0.33, 0.43, 0.5), vec3(0.78, 0.81, 0.8), value),
                          mix(vec3(0.038, 0.066, 0.12), vec3(0.165, 0.22, 0.32), value), uNight);
          c = mix(dusk, c, uKeep) * light;
        #endif
        c = mix(c, mix(vec3(0.48, 0.56, 0.61), paint * 0.96, uNight), vTint.a);

        // a thin seam between cubes, once they are big enough to show one
        vec2 w = fwidth(vCell);
        vec2 e = min(vCell, 1.0 - vCell);
        float seam = max(step(e.x, w.x * 0.6), step(e.y, w.y * 0.6));
        c *= 1.0 - 0.13 * (0.4 + 0.6 * uKeep) * (1.0 - vTint.a) * seam * (1.0 - smoothstep(0.16, 0.26, max(w.x, w.y)));

        c += paint * uGlow * 0.5 + vec3(0.14, 0.59, 0.93) * uGlow * 0.14;
        float dist = distance(vWorld, cameraPosition);
        c = mix(c, uHaze, 0.8 * smoothstep(60.0, 300.0, dist) * (1.0 - 0.6 * vTint.a));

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
        gl_FragColor = vec4(mix(vec3(0.16, 0.4, 0.64), vec3(0.76, 0.7, 0.55), data), uOpacity);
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
      float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float dither() {
        return bayer2(gl_FragCoord.xy * 0.5) * 0.25 + bayer2(gl_FragCoord.xy) - 0.5;
      }
      /** Four colours between the horizon and overhead. */
      vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float h) {
        vec3 o = mix(a, b, smoothstep(0.0, 0.1, h));
        o = mix(o, c, smoothstep(0.08, 0.3, h));
        return mix(o, d, smoothstep(0.26, 0.62, h));
      }
      vec3 sky(vec3 d) {
        float h = clamp(d.y, 0.0, 1.0);
        float az = atan(d.x, -d.z);
        vec3 c = mix(ramp(hex(0xf1d3ae), hex(0xe6dcc8), hex(0xb9d0d8), hex(0x86adc6), h),
                     ramp(hex(0x3a4762), hex(0x22314e), hex(0x111d35), hex(0x070d1a), h), uNight);

        // thin clouds that break up into dither at the edges
        vec2 q = floor(vec2(az + uTime * 0.003 + uTravel * 0.0004, h) * 220.0) / 220.0;
        float cl = fbm(vec2(q.x * 3.4, q.y * 15.0));
        float cover = (cl - 0.53) * 5.0 * smoothstep(0.02, 0.1, h) * smoothstep(0.7, 0.3, h);
        c = mix(c, mix(hex(0xeef0ea), hex(0x2a3854), uNight), step(0.45, cover + dither() * 0.7) * 0.75);

        // sun by day, moon by night, inside stepped rings of light
        vec2 o = floor(vec2(az - 0.72, h - mix(0.15, 0.17, uNight)) * 260.0);
        float r = length(o + 0.5);
        vec3 orb = mix(hex(0xfff3d6), hex(0xe8e6d6), uNight);
        c = mix(c, orb, 0.09 * (step(r, 27.0) + step(r, 20.0) + step(r, 15.0)));
        float disc = step(r, 10.5);
        c = mix(c, orb, disc);
        float crater = step(length(o - vec2(-3.0, 3.0)), 2.6) + step(length(o - vec2(3.0, -3.0)), 1.9)
                     + step(length(o - vec2(3.0, 5.0)), 1.2);
        c = mix(c, hex(0xb4b6b2), disc * min(crater, 1.0) * uNight);

        if (uNight > 0.5 && h > 0.04 && r > 28.0) {
          vec2 id = floor(vec2(az, d.y) * 260.0);
          float s = hash(id);
          if (s > 0.9965)
            c += vec3(0.6, 0.68, 0.8) * (0.3 + 0.7 * hash(id + 9.0))
               * (0.75 + 0.25 * sin(uTime * 1.5 + s * 900.0));
        }
        // far shore
        float ridge = floor((fbm(vec2((az + uTravel * 0.0004) * 6.0, 3.0)) - 0.34) * 0.15 * 220.0) / 220.0;
        if (d.y < ridge) c = mix(hex(0xb3bfc3), hex(0x2a3852), uNight);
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
          float down = -d.y;
          c = mix(ramp(hex(0xa9b9b8), hex(0x7f9ea8), hex(0x4f7889), hex(0x2f586d), down),
                  ramp(hex(0x2b3a56), hex(0x1b2a44), hex(0x111d31), hex(0x0a1423), down), uNight);
          c *= 0.92 + 0.2 * floor(fbm(w * vec2(0.05, 0.12)) * 4.0 + dither() * 0.8) / 4.0;

          // the sky lies faintly on the water
          vec3 mirrored = sky(normalize(vec3(d.x, down + 0.01, d.z)));
          c = mix(c, mirrored, pow(1.0 - clamp(down, 0.0, 1.0), 7.0) * 0.45);

          // short dashes of swell, brightest on the moon's side
          vec2 cell = vec2(w.x * 0.42, w.y * 1.7);
          cell.x += hash(vec2(floor(cell.y), 4.0)) * 9.0;
          vec2 id = floor(cell);
          float beat = floor(uTime * 0.7 + hash(id + 5.0) * 7.0);
          float pick = hash(id + beat * 1.7);
          float detail = 1.0 - smoothstep(50.0, 170.0, t);
          float dash = step(fract(cell.y), 0.42) * step(0.12, fract(cell.x)) * detail;
          float moonlit = smoothstep(0.42, 0.0, abs(atan(d.x, -d.z) - 0.7)) * smoothstep(0.9, 0.3, down);
          c = mix(c, c * mix(0.86, 0.66, uNight), dash * step(0.86, pick));
          c = mix(c, mix(hex(0xf6e6c8), hex(0xb9c4d2), uNight),
                  dash * step(pick, 0.008 + 0.034 * moonlit) * (0.2 + 0.45 * moonlit));
          c = mix(c, uHaze, smoothstep(60.0, 420.0, t) * 0.4);

          // broken foam around the hull and, under way, a wake behind it
          vec2 fq = floor(q * 1.8) / 1.8;
          vec2 e = vec2((fq.x - 1.4) / 11.6, fq.y / 5.1);
          float ring = abs(length(e) - 1.0 - 0.09 * noise(vec2(atan(e.y, e.x) * 5.0, uTime * 1.5)));
          float broken = step(0.42, noise(vec2(w.x * 1.1, fq.y * 2.6 + uTime * 0.6)));
          float foam = step(ring, 0.045) * broken * (0.35 + 0.25 * uSpeed);
          float back = -8.0 - fq.x;
          if (back > 0.0) {
            float width = 1.2 + back * 0.17;
            float arms = smoothstep(0.9, 0.0, abs(abs(fq.y) - width));
            float churn = smoothstep(width, 0.0, abs(fq.y)) * 0.4;
            float n = noise(vec2(floor(w.x * 1.8) * 0.5, fq.y * 2.2));
            foam += (arms + churn) * step(0.58, n) * smoothstep(70.0, 0.0, back) * 0.6 * uSpeed;
          }
          c = mix(c, mix(hex(0xe9f1f0), hex(0x8fa3ba), uNight), clamp(foam, 0.0, 0.5));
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
        float levels = 30.0;
        c = floor(c * levels + bayer(floor(vUv2 * uSize))) / levels;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
}
