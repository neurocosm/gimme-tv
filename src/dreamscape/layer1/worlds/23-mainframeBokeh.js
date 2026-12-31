import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderMainframeBokeh(wpHorizon, breathPool, uBgTime) * (0.86 + 0.22 * breathPool)",
  body: `
  // Helper: Signed distance to a soft-cornered vintage indicator rectangle/square
  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // World 23: Mid-Century Thinking Mainframe Bokeh ("Relay")
  // Soft-focus 1950s–60s wall of frosted rectangular & square indicator tiles in dull greens, reds, blues & smoked amber,
  // contemplating calmly across a dimly lit nocturnal room with creamy lens bokeh haze.
  vec3 renderMainframeBokeh(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // Very gentle contemplative camera drift across the darkened mainframe room
    vec2 wp = p * 1.05 + vec2(rt * 0.018 + sin(rt * 0.031) * 0.12, cos(rt * 0.024) * 0.08);

    // Subtle dark matte enamel wall & warm nocturnal room haze
    vec3 palHint = palette(0.22 + uColorTime * 0.012);
    float roomHaze = fbm2(wp * 0.95 + vec2(rt * 0.008, -rt * 0.005));
    vec3 col = mix(vec3(0.020, 0.024, 0.029), vec3(0.036, 0.042, 0.048), roomHaze);
    col += palHint * (0.028 + 0.022 * roomHaze);

    // Whispered out-of-focus console rack bays in the darkness (never sharp hardware)
    float baySeamX = smoothstep(0.06, 0.0, abs(fract(wp.x * 0.42) - 0.5));
    float baySeamY = smoothstep(0.08, 0.0, abs(fract(wp.y * 0.52) - 0.5));
    col *= (1.0 - baySeamX * 0.24 - baySeamY * 0.18);

    // 1. Far-background creamy bokeh layer (deeper darkened hall banks out of focus)
    vec2 farGrid = wp * vec2(2.1, 3.1) + vec2(4.7, -2.3);
    vec2 farId = floor(farGrid);
    vec2 farLocal = fract(farGrid) - 0.5;
    float farRnd = hash21(farId + vec2(19.3, 7.1));
    float farCycle = 7.5 + farRnd * 9.0;
    float farPhase = fract(rt / farCycle + hash21(farId * 1.7 + 3.1));
    float farPulse = smoothstep(0.0, 0.26, farPhase) * (1.0 - smoothstep(0.38, 0.88, farPhase));
    float farActive = step(0.58, hash21(farId + vec2(floor(rt / farCycle) * 1.37, 5.2)));
    float farDist = sdRoundedBox(farLocal, vec2(0.34, 0.24), 0.10);
    float farBokeh = exp(-max(farDist, 0.0) * 5.2) * (0.06 + 0.22 * farPulse * farActive);
    vec3 farTint = farRnd < 0.34
      ? vec3(0.28, 0.58, 0.38)
      : (farRnd < 0.64 ? vec3(0.66, 0.22, 0.20) : vec3(0.24, 0.44, 0.72));
    col += mix(farTint, palHint, 0.18) * farBokeh * 0.42;

    // 2. Main soft-focus vintage rectangular & square indicator tile wall (3x3 bokeh neighborhood gather)
    // Rows alternate organically between square register lamps & wider vintage status rectangles
    float rowScale = 4.6;
    float gy = wp.y * rowScale;
    float baseRow = floor(gy);

    // Soft-focus depth-of-field: breathing pools bring regions gently closer to soft focus while shadows stay creamier bokeh
    float localDefocus = mix(0.24, 0.115, clamp(breathPool * 0.78, 0.0, 1.0));
    vec3 lightAccum = vec3(0.0);

    for (int dy = -1; dy <= 1; dy++) {
      float rIdx = baseRow + float(dy);
      float rowHash = hash21(vec2(rIdx * 1.37, 11.7));

      // Quiet dark console-divider bands every ~5th row for authentic mid-century bay rhythm
      float isDividerRow = step(0.86, fract(rowHash * 4.3));
      if (isDividerRow > 0.5) continue;

      // Mix of vintage horizontal status rectangles (~55%) and square register tiles (~45%)
      float isWideRect = step(0.45, rowHash);
      float colScale = mix(4.35, 2.55, isWideRect);
      vec2 tileHalf = mix(vec2(0.27, 0.26), vec2(0.33, 0.22), isWideRect);
      float cornerR = mix(0.075, 0.065, isWideRect);

      // Slow horizontal binary-register wave sweeping gently along each row
      float rowSpeed = (rowHash < 0.5 ? 1.0 : -1.0) * (0.18 + fract(rowHash * 7.3) * 0.26);
      float rowWavePos = rt * rowSpeed + rowHash * 23.0;

      float gx = wp.x * colScale + rowHash * 0.7;
      float baseCol = floor(gx);

      for (int dx = -1; dx <= 1; dx++) {
        float cIdx = baseCol + float(dx);
        vec2 cellId = vec2(cIdx, rIdx);
        float h1 = hash21(cellId + vec2(3.7, 9.1));
        float h2 = hash21(cellId * 1.91 + vec2(17.3, 2.9));

        // Occasional unpopulated bezel spaces (~14%) so indicator banks feel organic
        if (h1 < 0.14) continue;

        // Cell-local coordinates in [-1.5..1.5] so bokeh halos bleed cleanly into neighboring cells!
        vec2 localPos = vec2(gx - (cIdx + 0.5), gy - (rIdx + 0.5));
        // Normalize box aspect so bokeh halo spreads symmetrically in screen space
        vec2 aspectFix = vec2(rowScale / colScale, 1.0);
        vec2 dVec = localPos * aspectFix;
        vec2 boxHalf = tileHalf * aspectFix;
        float dBox = sdRoundedBox(dVec, boxHalf, cornerR);

        // Distinct color "personalities" grouped in small 3-tile cognitive banks (dull greens, reds, blues, smoked amber)
        vec2 bankId = vec2(floor(cIdx / 3.0), rIdx);
        float bankHue = hash21(bankId + vec2(29.4, 5.8));
        // 22% chance a single tile carries its own contrasting personality accent
        float personaSeed = h2 > 0.78 ? fract(bankHue + 0.37) : bankHue;

        vec3 dullGreen = vec3(0.30, 0.66, 0.43);
        vec3 dullRed   = vec3(0.76, 0.25, 0.21);
        vec3 dullBlue  = vec3(0.25, 0.49, 0.78);
        vec3 dullAmber = vec3(0.76, 0.58, 0.31);

        vec3 tileCol = dullGreen;
        if (personaSeed < 0.30) {
          tileCol = mix(dullGreen, vec3(0.24, 0.58, 0.50), h2 * 0.35);
        } else if (personaSeed < 0.57) {
          tileCol = mix(dullRed, vec3(0.72, 0.34, 0.22), h2 * 0.30);
        } else if (personaSeed < 0.84) {
          tileCol = mix(dullBlue, vec3(0.32, 0.56, 0.74), h2 * 0.35);
        } else {
          tileCol = dullAmber;
        }
        // Subtle 14% harmony with active Dreamscape palette so transitions always feel cohesive
        tileCol = mix(tileCol, palHint * 0.88, 0.14);

        // "Slowly thinking..." cognitive rhythm:
        // Combine an unhurried individual tungsten cycle (5s..14s) + gentle horizontal register ripples
        float period = 5.2 + h1 * 8.8;
        float cycleTime = rt + h2 * 41.0;
        float epoch = floor(cycleTime / period);
        float fracC = fract(cycleTime / period);

        // Not every epoch fires — quiet contemplative pauses make each illumination feel deliberate
        float willThink = smoothstep(0.46, 0.62, hash21(vec2(epoch * 1.13 + cIdx * 0.71, rIdx * 2.17 + h1 * 9.0)));
        // Authentic tungsten thermal attack (~0.9s glow-up, calm hold, slow lingering ember decay)
        float tungstenEnv = smoothstep(0.0, 0.17, fracC) * (1.0 - smoothstep(0.42, 0.94, fracC));

        // Subtle horizontal register ripple passing thoughtfully across adjacent cells
        float rippleWave = exp(-pow(sin((cIdx - rowWavePos) * 0.42), 2.0) * 14.0)
                         * (0.5 + 0.5 * sin(rt * 0.22 + rIdx * 1.9));
        float bankRipple = smoothstep(0.45, 0.92, rippleWave) * 0.58;

        // Sleepy resting ember floor (~0.04..0.11) + active thinking bloom
        float filamentHum = 0.96 + 0.04 * sin(rt * 2.4 + h1 * 37.0);
        float restGlow = 0.035 + 0.075 * step(0.62, h2);
        float thinkIntensity = clamp(restGlow + (willThink * tungstenEnv * 0.84 + bankRipple) * filamentHum, 0.0, 1.0);

        // Creamy out-of-focus bokeh lens disc + soft frosted inner tungsten core + wide atmospheric room bleed
        float bokehBody = 1.0 - smoothstep(-localDefocus * 0.45, localDefocus * 1.05, dBox);
        float warmCore = 1.0 - smoothstep(-0.08, localDefocus * 0.55, dBox);
        float wideHalo = exp(-max(dBox, 0.0) / (0.18 + localDefocus * 1.35));

        // Slight warm incandescent brightening in the very center of active frosted tiles
        vec3 litTile = tileCol * (bokehBody * 0.72 + wideHalo * 0.34)
                     + mix(tileCol, vec3(0.95, 0.88, 0.74), 0.32) * warmCore * thinkIntensity * 0.28;

        lightAccum += litTile * thinkIntensity;
      }
    }

    col += lightAccum * 0.78;

    // Gentle vignette & soft atmospheric room-dust depth so edges dissolve gracefully into darkness
    float vig = smoothstep(2.25, 0.35, length(p * vec2(0.75, 0.95)));
    col *= (0.64 + 0.36 * vig);
    return col;
  }
`,
});
