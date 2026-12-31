import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderInkWash(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 14: Ink-in-Water Wash (calm painterly sumi-e & watercolor plumes unfurling in liquid light)
  vec3 renderInkWash(vec2 p, float t) {
    float slow = t * 0.052;
    vec2 q = p * 0.78;
    // Double domain-warped liquid ink diffusion
    vec2 warp1 = vec2(
      fbm(q * 1.25 + vec2(slow, -slow * 0.6) + 1.7),
      fbm(q * 1.25 + vec2(-slow * 0.7, slow * 0.5) + 5.2)
    );
    vec2 warp2 = vec2(
      fbm(q * 1.75 + warp1 * 1.65 + vec2(0.0, slow * 0.4)),
      fbm(q * 1.75 + warp1 * 1.65 + vec2(3.4, -slow * 0.35))
    );
    float plume = fbm(q * 1.45 + warp2 * 1.85);
    float veil = fbm(q * 2.2 - warp1 * 1.15 + slow * 0.25);

    // Delicate dark sumi ink core surrounded by luminous watercolor bloom edges
    float inkDensity = smoothstep(0.34, 0.78, plume);
    float pigmentEdge = smoothstep(0.28, 0.48, plume) * (1.0 - smoothstep(0.50, 0.74, plume));
    float washSilk = smoothstep(0.38, 0.82, veil) * 0.55;

    vec3 paperLight = palette(0.78 + p.y * 0.12 + uColorTime * 0.010) * 0.26 + vec3(0.04, 0.05, 0.08);
    vec3 inkCore = palette(0.62 + warp2.x * 0.25) * 0.16;
    vec3 bloomTint = palette(0.16 + warp1.y * 0.48 + uColorTime * 0.013) * (0.72 + 0.35 * washSilk);
    vec3 goldVein = palette(0.05 + veil * 0.25) * pow(pigmentEdge, 1.4) * 0.78;

    vec3 col = mix(paperLight, bloomTint, smoothstep(0.24, 0.66, plume) * 0.75);
    col = mix(col, inkCore, inkDensity * 0.58);
    col += goldVein + bloomTint * washSilk * 0.28;
    return col * 0.94;
  }
`,
});
