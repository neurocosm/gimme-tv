import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderSilkFire(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 11: Silk Fire / Solar Flames (slow-motion undulating liquid flame ribbons rising into dark velvet sky)
  vec3 renderSilkFire(vec2 p, float t) {
    float rise1 = t * 0.14;
    float rise2 = t * 0.21;

    // Gentle upward vertical fade so upper screen remains calm and open
    float heightFade = smoothstep(1.05, -0.82, p.y);
    float emberBase = smoothstep(0.35, -1.05, p.y);

    // Two layered slow-motion warped silk ribbons
    vec2 q1 = vec2(p.x * 1.15 + sin(p.y * 1.6 - rise1) * 0.18, p.y * 0.9 - rise1);
    float w1 = fbm(q1 * 1.65 + vec2(fbm(q1 * 1.2 + 2.3), -rise1 * 0.4));

    vec2 q2 = vec2(p.x * 1.65 - cos(p.y * 2.0 - rise2) * 0.14, p.y * 1.15 - rise2);
    float w2 = fbm(q2 * 2.05 + vec2(-w1 * 0.85, w1 * 0.55));

    float flameVeil = smoothstep(0.28, 0.84, w1 * 0.62 + w2 * 0.52) * heightFade;
    float hotCore = pow(clamp(flameVeil * (0.65 + 0.55 * emberBase), 0.0, 1.0), 2.1);
    float silkEdge = smoothstep(0.42, 0.72, w2) * smoothstep(0.92, -0.55, p.y) * 0.45;

    // Velvety dark backdrop enriched by active palette warmed toward molten amber/crimson
    vec3 deepBg = palette(0.74 + p.y * 0.14 + uColorTime * 0.010) * (0.14 + 0.16 * emberBase);
    vec3 fireMid = mix(palette(0.18 + w1 * 0.45 + uColorTime * 0.013), vec3(0.95, 0.34, 0.12), 0.36);
    vec3 fireGold = mix(palette(0.06 + w2 * 0.25 + uColorTime * 0.015), vec3(1.0, 0.78, 0.38), 0.42);

    vec3 col = deepBg + fireMid * flameVeil * 0.78 + fireGold * (hotCore * 0.85 + silkEdge * 0.42);
    return col * 0.92;
  }
`,
});
