import * as THREE from "three"

// Colours are authored and dithered as plain sRGB, like the 2D ocean.
THREE.ColorManagement.enabled = false

/** Uniforms shared by every material, updated once per frame. */
export const shared = {
  uTime: { value: 0 },
  uTravel: { value: 0 },
  uNight: { value: 1 },
  uWater: { value: -6.4 },
  uBlueprint: { value: 0 },
  uSea: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0.5, 0.6, 0.6).normalize() },
}

export const DOCKER_BLUE = new THREE.Color("#2496ed")

/** Lit, optionally textured surface that sinks and reflects at the waterline. */
export function solidMaterial(options: {
  color?: string
  map?: THREE.Texture
  reflection?: boolean
  /** Fades away under water instead of ending at a hard line. */
  submerged?: boolean
  side?: THREE.Side
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: options.side ?? THREE.FrontSide,
    transparent: Boolean(options.reflection || options.submerged),
    uniforms: {
      ...shared,
      uColor: { value: new THREE.Color(options.color ?? "#ffffff") },
      uMap: { value: options.map ?? null },
      uGlow: { value: 0 },
      uBuild: { value: 1 },
      uBounds: { value: new THREE.Vector2(-1, 1) },
    },
    defines: {
      ...(options.map ? { USE_TEX: "" } : {}),
      ...(options.reflection ? { REFLECTION: "" } : {}),
      ...(options.submerged ? { SUBMERGED: "" } : {}),
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uWater;
      varying vec3 vWorld, vNormal2;
      varying vec2 vUv2;
      varying float vLocalY;
      void main() {
        vUv2 = uv;
        vLocalY = position.y;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormal2 = normalize(mat3(modelMatrix) * normal);
        vWorld = world.xyz;
        #ifdef REFLECTION
          float d = world.y - uWater;
          world.y = uWater - d;
          world.x += sin(d * 2.4 + uTime * 2.0) * (0.06 + max(d, 0.0) * 0.035);
        #endif
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uWater, uNight, uGlow, uBuild;
      uniform vec3 uColor, uSea, uSun;
      uniform vec2 uBounds;
      uniform sampler2D uMap;
      varying vec3 vWorld, vNormal2;
      varying vec2 vUv2;
      varying float vLocalY;
      void main() {
        vec3 base = uColor;
        #ifdef USE_TEX
          vec4 tex = texture2D(uMap, vUv2);
          base *= tex.rgb;
        #endif
        float height = (vLocalY - uBounds.x) / (uBounds.y - uBounds.x);
        if (uBuild < 0.999 && height > uBuild) discard;
        float weld = uBuild < 0.999 ? smoothstep(uBuild - 0.09, uBuild, height) : 0.0;

        vec3 n = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
        float light = 0.5 + 0.5 * dot(n, uSun);
        light = mix(0.42, 1.22, light);
        vec3 lamp = mix(vec3(1.0, 0.98, 0.93), vec3(0.56, 0.66, 0.86), uNight);
        vec3 c = base * light * lamp;
        c += base * uGlow * 0.55 + vec3(0.14, 0.59, 0.93) * (uGlow * 0.18 + weld * 1.3);

        float d = vWorld.y - uWater;
        #ifdef REFLECTION
          if (d < 0.0) discard;
          gl_FragColor = vec4(mix(c, uSea, 0.35), 0.46 * (1.0 - smoothstep(4.0, 17.0, d)));
        #else
          float wave = sin(vWorld.x * 0.9 + uTime * 1.3) * 0.1;
          float under = max(wave - d, 0.0);
          float a = 1.0;
          if (under > 0.0) {
            c = mix(c, uSea * 1.3, 0.5);
            a = 0.62 * exp(-under * 0.42);
            #ifndef SUBMERGED
              c = mix(uSea * 1.2, c, a);
              a = 1.0;
            #endif
          }
          gl_FragColor = vec4(c, a);
        #endif
      }`,
  })
}

/** Additive line or tube used for blueprints and network links. */
export function glowMaterial(pulse = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: shared.uTime,
      uOpacity: { value: 0 },
      uColor: { value: DOCKER_BLUE.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv2;
      void main() {
        vUv2 = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv2;
      void main() {
        float a = uOpacity;
        ${pulse ? "a *= 0.4 + 1.6 * pow(fract(vUv2.x * 1.5 - uTime * 0.45), 7.0);" : ""}
        gl_FragColor = vec4(uColor * 1.15, a);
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
      uniform vec3 uEye, uSea, uSun;
      uniform float uTime, uTravel, uNight, uWater, uBlueprint;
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
        float h = clamp(d.y, 0.0, 1.0);
        vec3 day = mix(hex(0xf1d3ae), hex(0xc9d6d8), smoothstep(0.0, 0.14, h));
        day = mix(day, hex(0x7ea6c2), smoothstep(0.1, 0.5, h));
        vec3 night = mix(hex(0x35466a), hex(0x15233f), smoothstep(0.0, 0.14, h));
        night = mix(night, hex(0x070d1a), smoothstep(0.1, 0.5, h));
        vec3 c = mix(day, night, uNight);

        float az = atan(d.x, -d.z);
        float drift = uTime * 0.004 + uTravel * 0.0006;
        float cl = fbm(vec2((az + drift) * 5.0, h * 26.0));
        c = mix(c, mix(hex(0xf1f1ea), hex(0x2c3b5a), uNight),
                smoothstep(0.52, 0.74, cl) * smoothstep(0.02, 0.1, h) * smoothstep(0.62, 0.2, h) * 0.75);

        vec3 orbDir = normalize(vec3(0.42, mix(0.12, 0.23, uNight), -0.86));
        float o = acos(clamp(dot(d, orbDir), -1.0, 1.0));
        vec3 orb = mix(hex(0xfff3d6), hex(0xe8e6d6), uNight);
        c += orb * 0.16 * smoothstep(0.2, 0.03, o);
        c = mix(c, orb, smoothstep(0.034, 0.031, o));

        if (uNight > 0.5 && h > 0.03) {
          vec2 g = vec2(az * 60.0, d.y * 70.0);
          vec2 id = floor(g);
          float s = hash(id);
          if (s > 0.955 && length(fract(g) - 0.5) < 0.16)
            c += vec3(0.7, 0.77, 0.9) * (0.35 + 0.65 * hash(id + 9.0));
        }
        // far shore
        float ridge = (fbm(vec2(az * 7.0 + uTravel * 0.002, 3.0)) - 0.36) * 0.13;
        if (d.y < ridge) c = mix(c, mix(hex(0xa9b7bd), hex(0x1c2943), uNight), 0.75);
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
          float far = smoothstep(40.0, 420.0, t);
          vec2 w = q + vec2(uTravel, 0.0);
          c = mix(uSea, uSea * 1.5 + 0.02, fbm(w * vec2(0.05, 0.09)) * 0.7);
          // swell strokes, long in the direction of travel
          float a = noise(vec2(w.x * 0.22, w.y * 1.5 + uTime * 0.35));
          float b = noise(vec2(w.x * 0.31 + 7.0, w.y * 1.9 - uTime * 0.3));
          float detail = 1.0 - smoothstep(60.0, 230.0, t);
          c += (smoothstep(0.7, 0.86, a) * 0.09 - smoothstep(0.72, 0.9, b) * 0.05) * detail;
          vec3 mirrored = sky(normalize(vec3(d.x, -d.y + 0.01, d.z)));
          float grazing = pow(1.0 - clamp(-d.y, 0.0, 1.0), 6.0);
          c = mix(c, mirrored, grazing * 0.72);
          c = mix(c, mix(hex(0xe0cfb4), hex(0x2c3b59), uNight), far * 0.55);

          // foam around the hull and a wake trailing behind it
          vec2 e = vec2((q.x - 1.4) / 11.4, q.y / 4.9);
          float ring = abs(length(e) - 1.0 - 0.05 * noise(vec2(atan(e.y, e.x) * 7.0, uTime * 1.5)));
          float foam = smoothstep(0.055, 0.0, ring) * 0.55;
          float back = -8.0 - q.x;
          if (back > 0.0) {
            float width = 1.2 + back * 0.17;
            float arms = smoothstep(0.9, 0.0, abs(abs(q.y) - width));
            float churn = smoothstep(width, 0.0, abs(q.y)) * 0.5;
            float n = noise(vec2(w.x * 0.9, q.y * 2.2));
            foam += (arms + churn) * smoothstep(0.45, 0.8, n) * smoothstep(70.0, 0.0, back) * 0.7;
          }
          c = mix(c, mix(hex(0xeef5f5), hex(0x9db4cc), uNight), clamp(foam, 0.0, 0.8));

          // drafting grid drawn across the water while the image builds
          vec2 g = abs(fract(q / 4.0) - 0.5);
          float px = t * 0.0022;
          float grid = smoothstep(0.5 - px * 0.32, 0.5, max(g.x, g.y));
          float reach = smoothstep(46.0, 8.0, length(q));
          c = mix(c, c * 0.62, uBlueprint * reach);
          c += vec3(0.14, 0.59, 0.93) * grid * uBlueprint * reach * 0.55;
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
