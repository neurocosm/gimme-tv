import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderWatercolorBlooms(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 18: Nocturnal Wet-on-Wet Pigment Blooms (drops of watercolor bleeding across damp paper from 3 off-center spots)
  vec3 renderWatercolorBlooms(vec2 p, float t) {
    float grain = paperGrain(p);
    vec3 col = palette(0.76 + p.y * 0.10 + uColorTime * 0.008) * (0.17 + 0.05 * grain);

    // Shared organic domain-warp & granulation computed once outside loop for 60fps smoothness
    vec2 baseWarp = vec2(
      fbm2(p * 1.45 + vec2(t * 0.024, 3.7)),
      fbm2(p * 1.45 + vec2(-t * 0.020, 7.1))
    ) - 0.44;
    float baseGran = fbm2(p * 3.1 + baseWarp * 1.4);

    // 3 asynchronous off-center pigment blooms driven by uFocal0..2
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec4 foc = (i == 0) ? uFocal0 : ((i == 1) ? uFocal1 : uFocal2);
      vec2 center = foc.xy;
      float swell = foc.z;
      vec2 d = p - center;

      vec2 warp = rot(fi * 2.1) * baseWarp;
      float warpedR = length(d + warp * 0.56);
      float targetRadius = 0.52 + swell * 0.54;

      // Soft translucent pigment interior + concentrated capillary wet-edge ring
      float inside = smoothstep(targetRadius + 0.16, targetRadius - 0.20, warpedR);
      float wetEdge = exp(-pow((warpedR - targetRadius * 0.92) / 0.095, 2.0));
      float granulation = 0.74 + 0.38 * (0.5 + 0.5 * sin(baseGran * 6.0 + fi * 2.2));

      vec3 washTint = palette(0.14 + fi * 0.28 + warp.x * 0.18 + uColorTime * 0.012);
      vec3 bodyCol = washTint * (0.42 + 0.22 * swell) * granulation;
      vec3 edgeCol = mix(washTint * 0.85, palette(0.05 + fi * 0.30 + uColorTime * 0.012), 0.35) * 0.78;

      col = mix(col, col * 0.52 + bodyCol, inside * 0.72);
      col += edgeCol * wetEdge * (0.34 + 0.26 * swell);
    }

    float backrun = smoothstep(0.54, 0.78, baseGran);
    col += palette(0.32 + uColorTime * 0.011) * backrun * 0.14;
    col *= (1.0 + grain * 0.16);
    return col * 0.94;
  }
`,
});
