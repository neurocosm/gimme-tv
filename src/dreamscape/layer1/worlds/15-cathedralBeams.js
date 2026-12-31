import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderCathedralBeams(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 15: Sunlit Cathedral Beams (diagonal volumetric god-rays streaming gently through deep atmospheric haze)
  vec3 renderCathedralBeams(vec2 p, float t) {
    // Rotate coordinates to align with serene diagonal light shafts drifting slowly across the wide nave
    vec2 rp = rot(-0.56) * (p - vec2(uFocal1.x * 0.52, 0.55));

    // Multi-scale parallel shaft bands softly undulating in slow motion
    float shaftA = 0.5 + 0.5 * sin(rp.x * 5.8 + sin(t * 0.12) * 0.9);
    float shaftB = 0.5 + 0.5 * sin(rp.x * 11.4 - t * 0.16 + fbm(vec2(rp.x * 2.2, t * 0.04)) * 2.2);
    float shaftC = 0.5 + 0.5 * cos(rp.x * 3.1 + t * 0.08);
    float beams = pow(shaftA * 0.55 + shaftB * 0.30 + shaftC * 0.15, 2.2);

    // Distance attenuation along the ray axis + atmospheric dust haze modulation
    float alongRay = smoothstep(-1.45, 0.85, rp.y);
    float haze = 0.55 + 0.45 * fbm(p * 1.45 + vec2(t * 0.025, -t * 0.018));
    float rayIntensity = beams * alongRay * haze;

    // Deep velvety cathedral interior backdrop
    vec3 deepAir = palette(0.74 + p.y * 0.18 + uColorTime * 0.010) * (0.16 + 0.14 * smoothstep(-1.0, 1.0, p.y));
    vec3 warmShaft = mix(palette(0.10 + shaftC * 0.18 + uColorTime * 0.012), vec3(1.0, 0.88, 0.62), 0.44);
    vec3 haloBounce = palette(0.32 + haze * 0.3) * 0.22 * alongRay;

    vec3 col = deepAir + haloBounce + warmShaft * rayIntensity * 0.98;
    return col * 0.92;
  }
`,
});
