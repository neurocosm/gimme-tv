import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  extraUniforms: `
  uniform sampler2D uCropMap;
  uniform float uCropMood;
  uniform float uCropFieldFade;
  uniform vec3 uCropOrb0;
  uniform vec3 uCropOrb1;
  uniform vec3 uCropOrb2;
`,
  entryCall: "renderCropCircles(vUv, wpHorizon, breathPool, uBgTime)",
  body: `
  // ------------------------------------------------------------
  // Layer 1 World 27: Crop Circles — Moonlit Aerial Wiltshire Wheat Field
  // Wind-rippled standing grain, parallel tractor tramlines, combed spiral crop circles
  // with 3D raking cut-bank shadows, and glowing plasma orbs pressing patterns live!
  // ------------------------------------------------------------
  vec3 renderCropCircles(vec2 uv, vec2 pHorizon, float breathPool, float t) {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    // 1. Sample live crop-flattening map (R = flattened depth, G = combed spiral sheen)
    vec4 cm = texture2D(uCropMap, uv);
    float pressed = smoothstep(0.06, 0.72, cm.r) * uCropFieldFade;
    float swirlSheen = cm.g;

    // 2. Topographic 3D bank shadow & moonlit rim along the step-edge between tall wheat & pressed floor
    vec2 tx = vec2(1.8 / 1024.0, 1.8 / 576.0);
    float hLight = smoothstep(0.06, 0.72, texture2D(uCropMap, uv + vec2(-tx.x * 1.4, tx.y * 1.7)).r) * uCropFieldFade;
    float hDark  = smoothstep(0.06, 0.72, texture2D(uCropMap, uv + vec2( tx.x * 1.4,-tx.y * 1.7)).r) * uCropFieldFade;
    // Tall grain at upper-left casts a crisp shadow onto the flattened interior edge
    float cutShadow = clamp((pressed - hLight) * 1.35, 0.0, 1.0);
    // Standing grain bank at lower-right catches a silver-golden raking rim highlight
    float litBank   = clamp((hLight - pressed) * 1.15, 0.0, 1.0);
    float softRim   = clamp((pressed - hDark) * 0.75, 0.0, 1.0);

    // 3. Procedural aerial wheat field: wind waves rolling across fine stalks + subtle farmer tramlines
    vec2 fieldP = pHorizon * rot(0.22); // Slight diagonal countryside orientation
    float windWave1 = fbm2(vec2(fieldP.x * 1.85 - t * 0.34, fieldP.y * 2.65 + t * 0.14));
    float windWave2 = fbm2(vec2(fieldP.x * 4.2 - t * 0.52, fieldP.y * 5.8 + windWave1 * 0.9));
    float windGust  = (windWave1 * 0.62 + windWave2 * 0.38);

    // Fine directional grain stalks (sway softly in standing wheat, stay combed & still when flattened)
    vec2 stalkUv = fieldP * vec2(26.0, 74.0) + vec2(windWave1 * 1.8, windWave2 * 1.1) * (1.0 - pressed);
    float stalkGrain = vnoise(stalkUv) * 0.55 + vnoise(fieldP * 118.0 + vec2(windWave1 * 2.2, 0.0)) * 0.45;

    // Signature parallel Wiltshire farmer tractor tramlines (faint double wheel ruts across the field)
    float rowPhase = fract(fieldP.y * 1.75 + 0.35);
    float rutDA = (rowPhase - 0.18) * 62.0;
    float rutDB = (rowPhase - 0.24) * 62.0;
    float rutA = exp(-rutDA * rutDA);
    float rutB = exp(-rutDB * rutDB);
    float tramline = clamp(rutA + rutB, 0.0, 1.0) * 0.26 * (1.0 - pressed * 0.75);

    // Smooth atmospheric lighting mood: Golden Harvest Dusk (0.0) -> Silver-Indigo Moonlight (0.65) -> Mystical Night (1.0)
    vec3 palTint = palette(0.28 + uColorTime * 0.04);
    vec3 goldenWheat = vec3(0.30, 0.235, 0.115) + palTint * 0.07;
    vec3 moonWheat   = vec3(0.105, 0.135, 0.185) + palTint * 0.085;
    vec3 wheatBase   = mix(goldenWheat, moonWheat, smoothstep(0.0, 1.0, uCropMood));

    // Standing wheat shading: sunlit/moonlit wind crests + micro stalk sparkle - tramline furrows
    float windCrest = 0.78 + 0.34 * windGust + (stalkGrain - 0.5) * 0.24;
    vec3 standingCol = wheatBase * windCrest * (1.0 - tramline);
    standingCol += mix(vec3(0.24, 0.19, 0.09), vec3(0.16, 0.21, 0.28), uCropMood) * litBank * 0.62;

    // Flattened crop circle floor: darker velvet-combed stalks with silky anisotropic swirl sheen
    float combedStriation = 0.86 + 0.28 * sin((fieldP.x * 54.0 + fieldP.y * 54.0) + swirlSheen * 11.0);
    vec3 flatBase = wheatBase * mix(0.42, 0.66, swirlSheen) * combedStriation;
    // Slight warm golden straw glint inside combed spirals so the geometry reads like museum aerial photography
    flatBase += mix(vec3(0.14, 0.10, 0.04), vec3(0.09, 0.13, 0.19), uCropMood) * smoothstep(0.55, 0.92, swirlSheen) * 0.55;
    flatBase *= (1.0 - cutShadow * 0.58);
    flatBase += mix(vec3(0.12, 0.10, 0.06), vec3(0.08, 0.12, 0.17), uCropMood) * softRim * 0.32;

    vec3 col = mix(standingCol, flatBase, pressed);

    // 4. Soft drifting aerial moonbeam / twilight cloud-break lighting across the field
    vec2 beamPos = vec2(-0.18 + sin(t * 0.055) * 0.22, 0.10 + cos(t * 0.042) * 0.14);
    float beamDist = length((pHorizon - beamPos) * vec2(0.68, 0.92));
    float moonbeam = exp(-beamDist * beamDist * 0.65);
    col *= (0.74 + 0.38 * moonbeam + 0.10 * breathPool);

    // 5. Mysterious luminous plasma orbs silently gliding & pressing the sacred geometry into the grain!
    vec3 orbHue = mix(vec3(1.0, 0.93, 0.72), vec3(0.68, 0.92, 1.0), uCropMood) * 0.72 + palTint * 0.36;
    vec3 orbGlow = vec3(0.0);
    if (uCropOrb0.z > 0.005) {
      float d0 = length((uv - uCropOrb0.xy) * aspect);
      float core0 = exp(-d0 * d0 * 6200.0);
      float halo0 = exp(-d0 * d0 * 145.0) * 0.52 + exp(-d0 * d0 * 24.0) * 0.18;
      orbGlow += (vec3(1.0, 0.99, 0.95) * core0 * 1.15 + orbHue * halo0) * uCropOrb0.z;
    }
    if (uCropOrb1.z > 0.005) {
      float d1 = length((uv - uCropOrb1.xy) * aspect);
      float core1 = exp(-d1 * d1 * 6200.0);
      float halo1 = exp(-d1 * d1 * 145.0) * 0.52 + exp(-d1 * d1 * 24.0) * 0.18;
      orbGlow += (vec3(1.0, 0.99, 0.95) * core1 * 1.15 + orbHue * halo1) * uCropOrb1.z;
    }
    if (uCropOrb2.z > 0.005) {
      float d2 = length((uv - uCropOrb2.xy) * aspect);
      float core2 = exp(-d2 * d2 * 6200.0);
      float halo2 = exp(-d2 * d2 * 145.0) * 0.52 + exp(-d2 * d2 * 24.0) * 0.18;
      orbGlow += (vec3(1.0, 0.99, 0.95) * core2 * 1.15 + orbHue * halo2) * uCropOrb2.z;
    }
    col += orbGlow;

    // Gentle TV-safe tonal rolloff so Layer 2 Atmospheres & Layer 3 3D Subjects shine cleanly above
    col = col / (1.0 + col * 0.16);
    return col * 0.88;
  }
`,
});
