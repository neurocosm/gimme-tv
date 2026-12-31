import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderSplatterVortex(wpHorizon, breathPool, uBgTime) * (0.88 + 0.18 * breathPool)",
  body: `
  // Helper: Dedicated 6-pigment palette lookup for World 24 (Tilted Spectral Spiral Vortex)
  // 0 = New England Autumn, 1 = Independence Day, 2 = Cinco de Mayo, 3 = Arizona Dusk
  void getVortexPalette(
    float idx,
    out vec3 cDeep,
    out vec3 cRich,
    out vec3 cMid,
    out vec3 cBright,
    out vec3 cCloud,
    out vec3 cDust
  ) {
    if (idx < 0.5) {
      // 0: New England Autumn — maple crimson, mulled apple-cider orange, golden birch, pine-slate dusk
      cDeep   = vec3(0.14, 0.18, 0.13);
      cRich   = vec3(0.75, 0.18, 0.11);
      cMid    = vec3(0.84, 0.42, 0.13);
      cBright = vec3(0.90, 0.70, 0.28);
      cCloud  = vec3(0.68, 0.46, 0.34);
      cDust   = vec3(0.45, 0.58, 0.66);
    } else if (idx < 1.5) {
      // 1: Independence Day — July twilight navy, bunting crimson, rocket cobalt, sparkler silver-gold
      cDeep   = vec3(0.08, 0.14, 0.36);
      cRich   = vec3(0.78, 0.16, 0.22);
      cMid    = vec3(0.20, 0.44, 0.82);
      cBright = vec3(0.92, 0.87, 0.74);
      cCloud  = vec3(0.56, 0.68, 0.88);
      cDust   = vec3(0.78, 0.66, 0.38);
    } else if (idx < 2.5) {
      // 2: Cinco de Mayo — hibiscus/papel-picado magenta, fresh lime emerald, marigold gold, Talavera turquoise
      cDeep   = vec3(0.06, 0.22, 0.21);
      cRich   = vec3(0.82, 0.17, 0.38);
      cMid    = vec3(0.18, 0.66, 0.38);
      cBright = vec3(0.90, 0.68, 0.16);
      cCloud  = vec3(0.25, 0.72, 0.72);
      cDust   = vec3(0.82, 0.42, 0.54);
    } else {
      // 3: Arizona Dusk — Sedona terracotta, prickly-pear rose, apricot sunset, desert turquoise, Sonoran violet
      cDeep   = vec3(0.18, 0.09, 0.29);
      cRich   = vec3(0.76, 0.27, 0.18);
      cMid    = vec3(0.80, 0.32, 0.48);
      cBright = vec3(0.90, 0.60, 0.33);
      cCloud  = vec3(0.32, 0.66, 0.65);
      cDust   = vec3(0.58, 0.46, 0.80);
    }
  }

  // World 24: Tilted Spectral Spiral Universe Vortex
  // Oblique 3D perspective-tilted flocculent spiral galaxy painted in velvety splatter-paint clouds,
  // dark cosmic dust lanes, and fine aerosol stipple—cycling smoothly through New England Autumn,
  // Independence Day, Cinco de Mayo, and Arizona Dusk during its timed journey.
  vec3 renderSplatterVortex(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // 1. Smoothly cycle through all 4 seasonal/regional palettes across the ~137s stay (~32s per palette:
    //    ~19s pure showcase + ~13s silky crossfade into the next)
    float cyc = mod(rt / 32.0, 4.0);
    float idxA = floor(cyc);
    float idxB = mod(idxA + 1.0, 4.0);
    float palMix = smoothstep(0.58, 1.0, fract(cyc));

    vec3 aDeep, aRich, aMid, aBright, aCloud, aDust;
    vec3 bDeep, bRich, bMid, bBright, bCloud, bDust;
    getVortexPalette(idxA, aDeep, aRich, aMid, aBright, aCloud, aDust);
    getVortexPalette(idxB, bDeep, bRich, bMid, bBright, bCloud, bDust);

    vec3 cDeep   = mix(aDeep,   bDeep,   palMix);
    vec3 cRich   = mix(aRich,   bRich,   palMix);
    vec3 cMid    = mix(aMid,    bMid,    palMix);
    vec3 cBright = mix(aBright, bBright, palMix);
    vec3 cCloud  = mix(aCloud,  bCloud,  palMix);
    vec3 cDust   = mix(aDust,   bDust,   palMix);

    // 2. Deep obsidian cosmic void & crisp multi-scale background starfield
    vec3 col = vec3(0.007, 0.008, 0.013);

    vec2 starGrid1 = p * 44.0 + vec2(rt * 0.008, -rt * 0.006);
    vec2 sId1 = floor(starGrid1);
    vec2 sUv1 = fract(starGrid1) - 0.5;
    float sHash1 = hash21(sId1 + 3.1);
    if (sHash1 > 0.905) {
      vec2 sOff = vec2(hash21(sId1 + 11.7), hash21(sId1 + 29.3)) - 0.5;
      float sDist = length(sUv1 - sOff * 0.62);
      float twinkle = 0.58 + 0.42 * sin(rt * (1.1 + fract(sHash1 * 19.0) * 1.6) + sHash1 * 47.0);
      float starCore = exp(-sDist * 15.0) * twinkle;
      vec3 starCol = sHash1 > 0.968 ? mix(vec3(0.96, 0.94, 0.88), cBright, 0.40)
                   : (sHash1 > 0.938 ? mix(vec3(0.84, 0.91, 1.0), cCloud, 0.38) : mix(cDust, vec3(0.90), 0.35));
      col += starCol * starCore * 0.72;
    }

    vec2 starGrid2 = p * 88.0 + vec2(-rt * 0.006, rt * 0.005);
    vec2 sId2 = floor(starGrid2);
    vec2 sUv2 = fract(starGrid2) - 0.5;
    float sHash2 = hash21(sId2 + 51.4);
    if (sHash2 > 0.93) {
      float sDist2 = length(sUv2);
      float twinkle2 = 0.52 + 0.48 * sin(rt * 1.7 + sHash2 * 63.0);
      col += mix(vec3(0.88, 0.90, 0.96), cMid, 0.28) * exp(-sDist2 * 17.0) * twinkle2 * 0.42;
    }

    // Fine chalky / aerosol overspray stipple grain (keeps the painterly splatter-cloud texture alive!)
    float stippleFine = hash21(floor(p * 230.0) + floor(rt * 0.30) * 0.07);
    float stippleMed  = hash21(floor(p * 115.0) + 17.3);
    float grain = paperGrain(p * 1.45);
    float sprayDither = (stippleFine * 0.65 + stippleMed * 0.35) - 0.5;

    // 3. Oblique 3D Perspective-Tilted Galactic Plane Projection (inspired by Hubble NGC 4414)
    // Gently offset slightly left to balance the right-side TV HUD (auto-centers to 0.0 when HUD is hidden)
    vec2 center = vec2(-0.12 * uHudMask + sin(rt * 0.036) * 0.05, 0.02 + cos(rt * 0.029) * 0.035);
    vec2 q = p - center;

    float rollAngle = 0.42 + sin(rt * 0.022) * 0.07; // Diagonal major axis (top-left to bottom-right)
    vec2 qr = q * rot(rollAngle);

    float tiltInc = 0.96 + sin(rt * 0.028) * 0.07; // ~55 deg oblique view (clearly tilted, never straight-on)
    float cosTilt = max(cos(tiltInc), 0.36);

    // Perspective foreshortening: near rim (qr.y < 0) sweeps closer/wider; far rim (qr.y > 0) recedes into space
    float persp = 1.0 / max(0.54, 1.0 - qr.y * 0.24);
    vec2 disk = vec2(qr.x * persp, (qr.y / cosTilt) * persp);
    // Near-to-far 3D depth factor (1.0 = near sweeping edge, 0.0 = far receding horizon)
    float depthZ = clamp(0.54 - qr.y * 0.62, 0.0, 1.0);

    float r = length(disk);
    float ang = atan(disk.y, disk.x);

    // 4. Flocculent Spectral Spiral Arms & Marbled Paint-Pour Structure in Tilted Disk Space
    // Logarithmic spiral twist with slow majestic galactic rotation
    float logR = log(r + 0.14);
    float spiralAngle = ang + logR * 4.45 - rt * 0.11;
    vec2 sp = vec2(cos(spiralAngle), sin(spiralAngle)) * r;

    // Organic domain warp so arms break into feathered cosmic filaments & wispy paint clouds
    vec2 armWarp = vec2(
      fbm2(sp * 2.15 + vec2(rt * 0.018, 2.3)),
      fbm2(sp * 2.15 + vec2(-rt * 0.015, 7.9))
    ) - 0.5;
    vec2 spWarped = sp + armWarp * (0.28 + 0.18 * r);

    // Multi-scale flocculent spiral density (2 grand sweeping arms + finer patchy secondary filaments)
    float grandArms = 0.5 + 0.5 * sin(spiralAngle * 2.0 + fbm2(spWarped * 2.4) * 3.1);
    float subArms   = 0.5 + 0.5 * sin(spiralAngle * 4.0 + 1.4 + fbm2(spWarped * 3.8) * 2.6);
    float clumpTex  = fbm2(spWarped * 4.6 + vec2(1.7, -3.1));
    float fineFloc  = fbm2(spWarped * 9.5 + armWarp * 1.4);

    // Elliptical galactic halo envelope + billowy outer splatter-cloud rim
    float rimNoise = fbm2(vec2(cos(ang * 2.0), sin(ang * 2.0)) * 1.7 + armWarp * 1.5);
    float outerBound = 1.18 + 0.26 * rimNoise;
    float diskHalo = exp(-r * r * 1.12);
    float diskEnv = (1.0 - smoothstep(outerBound * 0.42, outerBound * 1.08, r + sprayDither * 0.11));

    // Combined flocculent cloud mass (richly textured like NGC 4414's wispy star-cloud arms)
    float armDensity = (grandArms * 0.52 + subArms * 0.26 + clumpTex * 0.42) * (0.58 + 0.52 * fineFloc);
    float galaxyBody = smoothstep(0.24, 0.82, armDensity + diskHalo * 0.42 + sprayDither * 0.09) * diskEnv;

    // Sculptural dark cosmic dust lanes weaving along the inner trailing edge of the spiral arms
    float dustRidge = 0.5 + 0.5 * sin(spiralAngle * 2.0 - 1.25 + fbm2(spWarped * 3.1 + 4.2) * 3.4);
    float dustVeins = smoothstep(0.46, 0.84, dustRidge * clumpTex * 1.35)
                    * smoothstep(0.12, 0.36, r) * (1.0 - smoothstep(0.72, 1.22, r));

    // Radial spectral pigment transition: warm luminous core -> rich marbled mid-arms -> dreamy outer cloud wings
    float coreProx = exp(-r * 2.6);
    float midBand  = smoothstep(0.14, 0.48, r) * (1.0 - smoothstep(0.68, 1.15, r));
    float outerBand = smoothstep(0.44, 1.05, r);

    vec3 galaxyCol = mix(cDeep, cRich, smoothstep(0.20, 0.78, grandArms * 0.65 + clumpTex * 0.45));
    galaxyCol = mix(galaxyCol, cMid, smoothstep(0.32, 0.84, subArms * 0.6 + fineFloc * 0.5) * (0.65 + 0.35 * midBand));
    galaxyCol = mix(galaxyCol, cCloud, smoothstep(0.38, 0.84, clumpTex) * outerBand * 0.85);
    galaxyCol = mix(galaxyCol, cBright, smoothstep(0.45, 0.90, fineFloc * armDensity) * (0.35 + 0.55 * coreProx));

    // Carve dark velvety dust lanes into the tilted arms (dramatic 3D depth like the Hubble reference)
    galaxyCol = mix(galaxyCol, cDeep * 0.22 + vec3(0.025, 0.015, 0.012), dustVeins * 0.68);

    // Subtle atmospheric outer splatter-fog halo extending gently beyond the main spiral wings
    float outerMist = smoothstep(0.34, 0.86, fbm2(disk * 1.65 + armWarp * 1.1) + sprayDither * 0.14)
                    * smoothstep(0.42, 0.88, r) * (1.0 - smoothstep(0.95, 1.68, r));
    vec3 mistCol = mix(cDust, cCloud, 0.52) * 0.42;
    col += mistCol * outerMist * (0.65 + 0.35 * depthZ);

    // Composite tilted spiral galaxy with subtle near-to-far 3D perspective luminance
    float depthShade = 0.78 + 0.28 * depthZ;
    col = mix(col, galaxyCol * depthShade * (0.86 + 0.14 * breathPool), clamp(galaxyBody * 0.92, 0.0, 0.95));

    // 5. Star-Forming Spectral Paint Knots sparkling along the tilted spiral ridges
    vec2 knotGrid = spWarped * 18.0;
    vec2 kId = floor(knotGrid);
    vec2 kUv = fract(knotGrid) - 0.5;
    float kHash = hash21(kId + 13.7);
    if (kHash > 0.76) {
      float kDist = length(kUv);
      float knotGlow = exp(-kDist * 9.5) * smoothstep(0.38, 0.80, armDensity) * diskEnv * smoothstep(0.14, 0.38, r);
      vec3 knotCol = kHash > 0.89 ? mix(vec3(0.96, 0.93, 0.86), cBright, 0.55) : mix(cCloud, cMid, 0.45);
      col += knotCol * knotGlow * (0.32 + 0.22 * depthZ);
    }

    // 6. Luminous Spectral Galactic Bulge + Subtle Swirling Vortex Heart (softly capped so TV never glares)
    float bulgeGlow = exp(-r * r * 14.5);
    float innerHalo = exp(-r * 3.8) * (0.48 + 0.52 * fineFloc);
    vec3 coreCol = mix(cBright, vec3(0.94, 0.89, 0.78), 0.42);
    col += coreCol * (bulgeGlow * 0.58 + innerHalo * 0.26);

    // Subtle hypnotic spiral singularity swirl right inside the tilted core
    float coreEye = exp(-r * r * 115.0);
    float coreSwirl = pow(0.5 + 0.5 * sin(ang + logR * 8.5 - rt * 0.34), 4.0);
    col = mix(col, cDeep * 0.16, coreEye * 0.45);
    col += mix(cBright, cMid, 0.35) * coreSwirl * exp(-r * r * 26.0) * 0.24;

    // Velvety painterly tooth & gentle TV-safe headroom so Layer 3 glides cleanly above the tilted universe
    col *= (1.0 + grain * 0.09);
    return col * 0.90;
  }
`,
});
