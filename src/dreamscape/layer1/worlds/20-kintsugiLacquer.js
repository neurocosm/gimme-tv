import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderKintsugiLacquer(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 20: Antique Gold-Leaf Kintsugi & Lacquer Wash (deep ceramic pigment shards joined by subtle burnished gold hairlines)
  vec3 renderKintsugiLacquer(vec2 p, float t) {
    float grain = paperGrain(p);
    vec2 warp = vec2(
      fbm2(p * 1.4 + vec2(t * 0.015, 2.1)),
      fbm2(p * 1.4 + vec2(-t * 0.012, 8.7))
    ) - 0.44;
    vec2 kp = p * 1.65 + warp * 0.46;
    vec3 vMain = voronoiFast(kp, t);
    float seamD = vMain.x;
    float cellId = vMain.z;

    // Fast ridged hairline craquelure (replaces a second heavy Voronoi loop)
    float glazeMottle = fbm2(p * 2.8 + cellId * 5.0 + vec2(t * 0.01, -t * 0.008));
    float fineRidge = abs(glazeMottle - 0.44);

    vec3 plateCol = palette(0.54 + cellId * 0.28 + glazeMottle * 0.14 + uColorTime * 0.010) * (0.17 + 0.15 * glazeMottle);
    plateCol *= smoothstep(0.0, 0.08, seamD) * 0.62 + 0.38;

    // Slow diagonal raking light so seams rest dim and only catch a soft gallery glint as light drifts across
    float rakingLight = pow(0.5 + 0.5 * sin(p.x * 1.45 - p.y * 0.95 - t * 0.14 + warp.y * 2.2), 2.6);
    float microGlint = 0.5 + 0.5 * sin(p.x * 4.2 + p.y * 3.1 - t * 0.32 + warp.x * 3.5);

    float mainVein = exp(-seamD * 64.0) * (0.34 + 0.46 * rakingLight * (0.65 + 0.35 * microGlint));
    float mainHalo = exp(-seamD * 22.0) * (0.04 + 0.06 * rakingLight);
    float hairlineVein = exp(-fineRidge * 78.0) * (0.06 + 0.08 * rakingLight * microGlint);

    vec3 goldBase = mix(vec3(0.54, 0.38, 0.17), palette(0.14 + uColorTime * 0.011), 0.38);
    vec3 goldGlint = mix(vec3(0.76, 0.59, 0.30), palette(0.08 + uColorTime * 0.011), 0.32);
    vec3 seamCol = mix(goldBase, goldGlint, rakingLight);

    vec3 col = plateCol + goldBase * mainHalo + seamCol * (mainVein * 0.72 + hairlineVein);
    col *= (1.0 + grain * 0.09);
    return col * 0.92;
  }
`,
});
