import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  extraUniforms: `
  uniform sampler2D uSplatterMap;
  uniform float uSplatterWallDark;
  uniform float uSplatterAct;
`,
  entryCall: "renderPaintSplatter(vUv, wpHorizon, breathPool, uBgTime)",
  body: `
  // ------------------------------------------------------------
  // Layer 1 World 26: Paint Splatter — Living 3-Act Studio Wall + 3D Wet-Paint Drip Relief
  // Act 1: Warm Venetian Gallery Plaster + Calm Palette-Matched Paint
  // Act 2: Moody Twilight Concrete + Pollock Whip-Streaks & Aerosol Mist
  // Act 3: Midnight Charcoal Slate Wall + Vivid Multi-Color Neon-Gloss Drips
  // ------------------------------------------------------------
  vec3 renderPaintSplatter(vec2 uv, vec2 pHorizon, float breathPool, float t) {
    // 1. Procedural Venetian gallery plaster -> twilight concrete -> obsidian charcoal wall
    float plasterMacro = fbm2(pHorizon * 1.85 + vec2(3.1, -1.7));
    float plasterFine = fbm2(pHorizon * 11.5 + vec2(-2.4, 5.2));
    float trowelStroke = fbm2(vec2(pHorizon.x * 4.2 + plasterMacro * 0.9, pHorizon.y * 1.6));
    float wallGrain = (plasterMacro - 0.5) * 0.12 + (plasterFine - 0.5) * 0.065 + (trowelStroke - 0.5) * 0.06;

    // Moody gallery-lit plaster (Act 1) smoothly transitioning to deep obsidian charcoal slate (Act 3)
    vec3 palAmbient = palette(0.22 + uColorTime * 0.05) * 0.18;
    vec3 warmPlaster = vec3(0.175, 0.162, 0.150) + palAmbient * 0.26 + vec3(wallGrain * 0.55);
    vec3 darkSlate = vec3(0.038, 0.044, 0.058) + palAmbient * 0.18 + vec3(wallGrain * 0.30);
    vec3 wallCol = mix(warmPlaster, darkSlate, clamp(uSplatterWallDark, 0.0, 1.0));

    // Soft overhead museum gallery spotlight (shifts gently across the wall)
    vec2 spotPos = vec2(-0.18 + sin(t * 0.08) * 0.14, 0.42 + cos(t * 0.06) * 0.08);
    float spotDist = length((pHorizon - spotPos) * vec2(0.72, 1.05));
    float gallerySpot = exp(-spotDist * spotDist * 0.85);
    wallCol *= (0.72 + 0.36 * gallerySpot + 0.08 * breathPool);

    // 2. Sample live accumulated paint splatter + slow gravity drips texture (RGB = pigment, A = wet freshness)
    vec4 paint = texture2D(uSplatterMap, uv);
    float hC = paint.a;

    // Compute raised 3D wet-paint surface normal & subtle drop shadow via finite-difference height taps
    vec2 tx = vec2(1.45 / 1024.0, 1.45 / 576.0);
    float hL = texture2D(uSplatterMap, uv - vec2(tx.x, 0.0)).a;
    float hR = texture2D(uSplatterMap, uv + vec2(tx.x, 0.0)).a;
    float hD = texture2D(uSplatterMap, uv - vec2(0.0, tx.y)).a;
    float hU = texture2D(uSplatterMap, uv + vec2(0.0, tx.y)).a;
    // Soft downward contact shadow cast just beneath fresh thick paint edges & drip tips
    float shadowTap = texture2D(uSplatterMap, uv + vec2(-tx.x * 1.0, tx.y * 1.9)).a;
    float dropShadow = clamp((shadowTap - hC) * 1.1, 0.0, 1.0) * (1.0 - smoothstep(0.16, 0.60, hC));
    wallCol *= (1.0 - dropShadow * 0.34);

    // Age-aware drying: newest throws (high alpha) stay glossy & wet; older layers dry matte & recede into wall
    float wetness = smoothstep(0.54, 0.94, hC);
    vec3 paintNorm = normalize(vec3((hL - hR) * 3.1, (hD - hU) * 3.1, 0.48));
    vec3 lightDir = normalize(vec3(-0.36, 0.68, 0.64));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float diff = 0.72 + 0.30 * max(dot(paintNorm, lightDir), 0.0);
    float wetSpec = pow(max(dot(paintNorm, halfVec), 0.0), 30.0) * wetness;
    float broadSheen = pow(max(dot(paintNorm, halfVec), 0.0), 7.0) * 0.11 * wetness;

    // Rich gallery oil/jewel pigment (un-premultiplied so edges stay crisp & halo-free on plaster)
    vec3 pigment = clamp(paint.rgb / max(paint.a, 0.04), 0.0, 1.0);
    float lum = dot(pigment, vec3(0.299, 0.587, 0.114));
    // Older drying paint softly softens saturation into atmospheric patina
    pigment = mix(vec3(lum), pigment, mix(0.58, 0.96, wetness));

    // Gentle center-stage & HUD composure so Layer 3 subjects & Clock/Weather HUD shine cleanly in front
    vec2 stageCenter = vec2(mix(0.50, 0.44, uHudMask), 0.50);
    float stageDist = length((uv - stageCenter) * vec2(1.18, 1.0));
    float centerCalm = mix(0.68, 1.0, smoothstep(0.10, 0.44, stageDist));
    float hudCalm = 1.0 - uHudMask * 0.34 * smoothstep(0.68, 0.85, uv.x) * smoothstep(0.30, 0.56, uv.y);
    float composure = centerCalm * hudCalm;

    vec3 paintCol = pigment * diff * (0.62 + 0.08 * uSplatterWallDark) * composure;
    paintCol += vec3(1.0, 0.98, 0.94) * (wetSpec * 0.44 + broadSheen) * composure;

    // Smooth opacity ramp so aging splatters melt softly back into the textured gallery wall
    float cover = smoothstep(0.05, 0.72, hC) * (0.76 + 0.12 * wetness) * mix(0.84, 1.0, composure);
    vec3 finalCol = mix(wallCol, paintCol, cover);
    // Calm ambient TV tonal rolloff matching Gimme TV's other Layer 1 worlds
    finalCol = finalCol / (1.0 + finalCol * 0.18);
    return finalCol * 0.84;
  }
`,
});
