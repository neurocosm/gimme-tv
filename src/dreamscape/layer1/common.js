/**
 * Layer 1 Modular Backdrop Shader Infrastructure
 * Shared vertex shader, GLSL noise/palette/paper helpers, fragment wrapper,
 * and safe fallback wash so each Layer 1 world compiles independently in <5ms.
 */

export const BACKDROP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

export const LAYER1_SHARED_HEADER = `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uBgTime;
  uniform float uColorTime;
  uniform vec2 uMoonPos;
  uniform vec2 uResolution;
  uniform float uTwist;
  uniform float uKaleido;
  uniform float uQuality;
  uniform float uUnderwater;
  uniform vec3 uPalA;
  uniform vec3 uPalB;
  uniform vec3 uPalC;
  uniform vec3 uPalD;
  uniform vec4 uFocal0;
  uniform vec4 uFocal1;
  uniform vec4 uFocal2;
  uniform float uHudMask;
  uniform float uSlotMorph;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  vec3 palette(float t) {
    return clamp(uPalA + uPalB * cos(TAU * (uPalC * t + uPalD)), 0.0, 1.35);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 a = fract(p.xyx * vec3(123.34, 234.34, 345.65));
    a += dot(a, a + 34.45);
    return fract(vec2(a.x * a.y, a.y * a.z));
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    int oct = uQuality > 0.65 ? 5 : (uQuality > 0.30 ? 4 : 3);
    for (int i = 0; i < 5; i++) {
      if (i >= oct) break;
      v += a * vnoise(p);
      p = m * p * 2.02 + vec2(0.13, -0.17);
      a *= 0.5;
    }
    return v;
  }

  // Ultra-fast 2-octave fbm for atmospheric fine-art washes (60fps on Smart TVs)
  float fbm2(vec2 p) {
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    float v = 0.55 * vnoise(p);
    p = m * p * 2.03 + vec2(0.17, -0.13);
    v += 0.33 * vnoise(p);
    return v;
  }

  // Ultra-fast 3-octave fbm for subtle painterly paper/water gradients
  float fbm3(vec2 p) {
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    float v = 0.52 * vnoise(p);
    p = m * p * 2.02 + vec2(0.13, -0.17);
    v += 0.28 * vnoise(p);
    p = m * p * 2.02 + vec2(-0.11, 0.19);
    v += 0.15 * vnoise(p);
    return v;
  }

  // Shared fast fine-art cold-press cotton / mulberry paper tooth helper (1 vnoise + analytical fiber)
  float paperGrain(vec2 p) {
    float coarse = vnoise(p * 24.0) * 0.72;
    float fiber = (0.5 + 0.5 * sin(p.x * 130.0 + sin(p.y * 42.0))) * 0.28;
    return (coarse + fiber) - 0.5;
  }

  // Fast single-pass 3x3 Voronoi (9 iterations total) returning (edgeDist = d2-d1, d1, cellHash)
  vec3 voronoiFast(vec2 x, float t) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float d1 = 8.0;
    float d2 = 8.0;
    float cellHash = 0.0;

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        float h1 = hash21(n + g);
        float h2 = hash21(n + g + 37.2);
        vec2 o = 0.5 + 0.42 * sin(t * 0.065 + TAU * vec2(h1, h2));
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          cellHash = h1;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    float s1 = sqrt(d1);
    float s2 = sqrt(d2);
    return vec3(s2 - s1, s1, cellHash);
  }
`;

/**
 * Assemble a complete standalone fragment shader for a single Layer 1 world.
 * Slot A runs with uSlotMorph = 0.0 (opaque alpha = 1.0).
 * Slot B runs during crossfade with uSlotMorph in (0.001, 0.999) and blends
 * organically over Slot A via hardware alpha blending using noise + luminance dissolve.
 */
export function buildLayer1FragmentShader({ extraUniforms = '', body, entryCall }) {
  return `${LAYER1_SHARED_HEADER}
${extraUniforms}
${body}

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;

    // Gentle liquid underwater wave sway when aquatic atmosphere is active (calm 2x slower bg tempo)
    if (uUnderwater > 0.01) {
      p.x += sin(p.y * 2.8 + uBgTime * 0.48) * 0.028 * uUnderwater;
      p.y += cos(p.x * 2.3 - uBgTime * 0.38) * 0.020 * uUnderwater;
    }

    // 3 Asynchronous off-center breathing focal pools (never going fully dark; staggered swells across wide canvas)
    float d0 = length(p - uFocal0.xy);
    float d1 = length(p - uFocal1.xy);
    float d2 = length(p - uFocal2.xy);
    float b0 = exp(-d0 * d0 * uFocal0.w) * uFocal0.z;
    float b1 = exp(-d1 * d1 * uFocal1.w) * uFocal1.z;
    float b2 = exp(-d2 * d2 * uFocal2.w) * uFocal2.z;
    float breathPool = clamp(b0 + b1 + b2, 0.0, 1.35);

    // Gaussian-weighted nearest breathing focal origin so radial worlds (fractals, mandalas, nebulae)
    // emerge organically from multiple off-center regions and gently expand/recede at offset tempos
    float fw0 = exp(-d0 * 1.32) * (0.26 + 0.74 * uFocal0.z);
    float fw1 = exp(-d1 * 1.32) * (0.26 + 0.74 * uFocal1.z);
    float fw2 = exp(-d2 * 1.32) * (0.26 + 0.74 * uFocal2.z);
    float fwSum = fw0 + fw1 + fw2 + 0.0001;
    vec2 activeCenter = (uFocal0.xy * fw0 + uFocal1.xy * fw1 + uFocal2.xy * fw2) / fwSum;
    float activeBreath = (uFocal0.z * fw0 + uFocal1.z * fw1 + uFocal2.z * fw2) / fwSum;

    vec2 radialBase = (p - activeCenter) * (1.14 - 0.22 * activeBreath);
    float rDist = length(radialBase);
    float twistAngle = uTwist * sin(rDist * 1.35 - uBgTime * 0.065) * 0.45;
    vec2 wpRadial = radialBase * rot(twistAngle);

    if (uKaleido > 0.01) {
      float a = atan(wpRadial.y, wpRadial.x);
      float seg = TAU / 8.0;
      float fa = abs(mod(a + PI, seg) - seg * 0.5);
      vec2 kp = vec2(cos(fa), sin(fa)) * length(wpRadial);
      wpRadial = mix(wpRadial, kp, uKaleido * 0.36);
    }

    float dist = length(p);
    vec2 wpHorizon = p * rot(uTwist * 0.20 * sin(dist * 1.15 - uBgTime * 0.055));

    float radialBreath = 0.64 + 0.46 * breathPool;
    float horizonBreath = 0.78 + 0.30 * breathPool;

    vec3 color = ${entryCall};

    // Organic noise + luminance dissolve alpha when rendering in crossfade Slot B
    float alpha = 1.0;
    if (uSlotMorph > 0.001 && uSlotMorph < 0.999) {
      float maskNoise = fbm2(p * 1.45 + vec2(uBgTime * 0.025, -uBgTime * 0.02));
      float lumB = dot(color, vec3(0.299, 0.587, 0.114));
      float dissolve = smoothstep(
        uSlotMorph * 1.45 - 0.45,
        uSlotMorph * 1.45 + 0.10,
        maskNoise * 0.72 + lumB * 0.28
      );
      alpha = clamp(1.0 - dissolve, 0.0, 1.0);
      // Gentle luminous overlap lift at mid-crossfade to preserve the dreamy screen-blend glow
      float overlapAmt = sin(clamp(uSlotMorph, 0.0, 1.0) * PI);
      color = mix(color, color * 1.16 + vec3(0.025), overlapAmt * 0.35);
    }

    // Gentle wide-canvas vignette so off-center TV/tablet regions stay bright & open
    float vig = smoothstep(2.45, 0.45, dist);
    color *= (0.72 + 0.32 * vig);

    // Gentle HUD legibility guardrail under top-right clock/weather column (fades cleanly to 0 in full-frame mode)
    float hudMask = smoothstep(0.70, 0.96, vUv.x) * smoothstep(0.22, 0.82, vUv.y);
    color *= mix(1.0, 0.62, hudMask * uHudMask);

    gl_FragColor = vec4(max(color, 0.0), alpha);
  }
`;
}

/**
 * Ultra-lightweight guaranteed-safe ambient palette wash used briefly while a
 * dynamic world shader loads (typically <15ms) or as an isolated safety fallback
 * if an individual world shader ever fails GPU compilation.
 */
export const FALLBACK_LAYER1_FRAGMENT_SHADER = buildLayer1FragmentShader({
  body: `
  vec3 renderAmbientFallback(vec2 p, float breathPool, float t) {
    float n = fbm2(p * 1.15 + vec2(t * 0.02, -t * 0.015));
    vec3 c = palette(0.25 + n * 0.42 + uColorTime * 0.02);
    return c * (0.28 + 0.24 * breathPool);
  }
`,
  entryCall: 'renderAmbientFallback(wpHorizon, breathPool, uBgTime)',
});
