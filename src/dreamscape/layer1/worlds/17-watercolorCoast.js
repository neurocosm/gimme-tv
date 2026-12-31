import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderWatercolorCoast(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 17: Watercolor Coastal Horizon (Turner-inspired wet dusk sky melting into tidal reflections)
  vec3 renderWatercolorCoast(vec2 p, float t) {
    float grain = paperGrain(p);
    float horizonY = -0.06 + sin(p.x * 0.6 + t * 0.04) * 0.018;
    float isWater = smoothstep(horizonY + 0.045, horizonY - 0.045, p.y);

    // Wide horizontal wet-on-wet sky washes
    vec2 skyP = vec2(p.x * 0.65 - t * 0.018, p.y * 1.65);
    float washA = fbm3(skyP * 1.35 + 2.1);
    float washB = fbm2(skyP * 2.4 - vec2(t * 0.025, 4.7));
    float skyBand = smoothstep(-0.1, 0.95, p.y);

    vec3 duskZenith = palette(0.74 + uColorTime * 0.009) * 0.28;
    vec3 duskAmber = mix(palette(0.12 + washA * 0.16 + uColorTime * 0.011), vec3(0.95, 0.66, 0.48), 0.34) * 0.72;
    vec3 cloudPigment = palette(0.44 + washB * 0.22 + uColorTime * 0.009) * 0.46;

    vec3 skyCol = mix(duskAmber, duskZenith, pow(skyBand, 0.72));
    skyCol = mix(skyCol, cloudPigment, smoothstep(0.38, 0.76, washA) * 0.48);
    float cloudEdge = exp(-abs(washA - 0.56) * 16.0);
    skyCol *= (1.0 - cloudEdge * 0.22);

    // Glowing twilight sun/moon wash gliding right-to-left above horizon
    float glowX = uMoonPos.x;
    float sunGlow = exp(-length(vec2((p.x - glowX) * 0.78, (p.y - max(horizonY + 0.20, uMoonPos.y - 0.08)) * 1.15)) * 2.1);
    vec3 warmBloom = mix(palette(0.08 + uColorTime * 0.012), vec3(1.0, 0.86, 0.66), 0.45);
    skyCol += warmBloom * sunGlow * 0.46;

    // Wet reflected coastal tidebands below the horizon with soft horizontal brush streaks
    float waterDepth = clamp(horizonY - p.y, 0.0, 1.2);
    vec2 wUv = vec2(p.x * 0.55 + t * 0.022, waterDepth * 5.2 - t * 0.05);
    float tideStreak = fbm2(wUv + vec2(washB * 0.6, 0.0));
    float rippleBrush = 0.5 + 0.5 * sin(waterDepth * 38.0 - t * 0.36 + tideStreak * 5.2);

    vec3 seaDeep = palette(0.66 + waterDepth * 0.18 + uColorTime * 0.010) * (0.34 - waterDepth * 0.12);
    vec3 seaRefl = mix(duskAmber * 0.72, cloudPigment * 0.85, smoothstep(0.0, 0.65, waterDepth));
    vec3 waterCol = mix(seaRefl, seaDeep, 0.38 + 0.48 * smoothstep(0.05, 0.95, waterDepth));
    waterCol += warmBloom * exp(-abs(p.x - glowX) * (1.85 - waterDepth * 0.65)) * (0.22 + 0.42 * rippleBrush) * exp(-waterDepth * 1.15);
    waterCol *= (0.88 + 0.24 * tideStreak);

    float horizonBleed = exp(-abs(p.y - horizonY) * 16.0);
    vec3 col = mix(skyCol, waterCol, isWater);
    col = mix(col, mix(duskAmber, warmBloom, 0.35) * 0.68, horizonBleed * 0.36);

    col *= (1.0 + grain * 0.15);
    return col * 0.94;
  }
`,
});
