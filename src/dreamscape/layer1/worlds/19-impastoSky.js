import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderImpastoSky(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 19: Swirling Impasto Oil Brushstrokes (meditative thick palette-knife sky on woven linen)
  vec3 renderImpastoSky(vec2 p, float t) {
    vec2 flow = vec2(0.45, 0.08 * sin(p.x * 1.5 + t * 0.08));
    vec2 d0 = p - uFocal0.xy;
    vec2 d1 = p - uFocal1.xy;
    float r0 = length(d0) + 0.18;
    float r1 = length(d1) + 0.18;
    flow += vec2(-d0.y, d0.x) * (0.75 * exp(-r0 * 1.05));
    flow -= vec2(-d1.y, d1.x) * (0.68 * exp(-r1 * 1.10));
    float ang = atan(flow.y, flow.x);

    vec2 sp = rot(-ang) * p;
    vec2 strokeUv = vec2(sp.x * 7.5 - t * 0.12, sp.y * 26.0);
    vec2 cellId = floor(strokeUv);
    vec2 cellF = fract(strokeUv);

    float hStroke = hash21(cellId);
    float hShift = hash21(cellId + 19.3);
    float dabMask = smoothstep(0.04, 0.20, cellF.x) * smoothstep(0.96, 0.78, cellF.x)
                  * smoothstep(0.06, 0.28, cellF.y) * smoothstep(0.94, 0.72, cellF.y);
    float bristles = 0.5 + 0.5 * sin(cellF.y * 22.0 + hShift * 6.28);
    float ridgeLight = smoothstep(0.45, 0.88, cellF.y) * (0.55 + 0.45 * bristles) * dabMask;

    vec2 strokeUv2 = vec2(sp.x * 5.2 + 3.7 - t * 0.08, sp.y * 18.0 + 4.1);
    vec2 cellId2 = floor(strokeUv2);
    vec2 cellF2 = fract(strokeUv2);
    float hStroke2 = hash21(cellId2 + 31.7);
    float dabMask2 = smoothstep(0.05, 0.22, cellF2.x) * smoothstep(0.95, 0.76, cellF2.x)
                   * smoothstep(0.08, 0.30, cellF2.y) * smoothstep(0.92, 0.70, cellF2.y);

    float swirlEnergy = exp(-r0 * 1.25) + exp(-r1 * 1.30);
    vec3 baseCoat = palette(0.72 + fbm2(p * 1.1 + t * 0.015) * 0.24 + uColorTime * 0.010) * 0.26;
    vec3 dabCol1 = palette(0.14 + hStroke * 0.42 + swirlEnergy * 0.24 + uColorTime * 0.011) * (0.48 + 0.38 * swirlEnergy);
    vec3 dabCol2 = palette(0.32 + hStroke2 * 0.38 + p.y * 0.15 + uColorTime * 0.011) * (0.42 + 0.32 * swirlEnergy);

    vec3 col = mix(baseCoat, dabCol2, dabMask2 * 0.62);
    col = mix(col, dabCol1, dabMask * 0.76);
    col += mix(dabCol1, vec3(1.0, 0.94, 0.80), 0.38) * ridgeLight * 0.26;
    float linen = (sin(p.x * 140.0) * sin(p.y * 140.0)) * 0.035;
    col *= (1.0 + linen);
    return col * 0.92;
  }
`,
});
