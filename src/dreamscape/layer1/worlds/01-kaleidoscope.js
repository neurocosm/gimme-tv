import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderKaleidoscope(wpRadial, uBgTime) * radialBreath",
  body: `
  // World 1: Sacred Kaleidoscope Mandala (softly backlit silk tones, easy on the eyes)
  vec3 renderKaleidoscope(vec2 p, float t) {
    vec2 q = p * rot(t * 0.024);
    float r = length(q);
    float a = atan(q.y, q.x);
    float petals = 6.0 + 2.0 * floor(0.5 + 0.5 * sin(t * 0.04) * 2.0 + 1.0);
    float seg = TAU / max(petals, 6.0);
    a = mod(a + PI, seg);
    a = abs(a - seg * 0.5);
    vec2 kp = vec2(cos(a), sin(a)) * r;

    vec2 w1 = vec2(fbm(kp * 2.1 + t * 0.035), fbm(kp * 2.1 - t * 0.030 + 4.2));
    float field = fbm(kp * 2.8 + w1 * 1.65 - vec2(t * 0.025, 0.0));
    float rings = 0.5 + 0.5 * sin(r * 9.5 - t * 0.14 + field * 5.2);
    float filigree = pow(1.0 - abs(sin(kp.y * 12.0 + field * 3.5)), 5.0);

    vec3 col = palette(field * 1.15 + r * 0.30 + uColorTime * 0.013);
    col *= (0.32 + 0.46 * rings);
    col += palette(field + 0.38) * filigree * 0.24;
    col *= smoothstep(1.95, 0.15, r * 0.85);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma), 0.20);
    col = col / (1.0 + col * 0.65);
    return col * 0.72;
  }
`,
});
