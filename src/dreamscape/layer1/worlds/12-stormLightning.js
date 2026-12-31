import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderStormLightning(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 12: Deep Storm & Silent Heat Lightning (side-flank angled strikes, sky crawlers, twin leaders & sheet glow)
  vec3 renderStormLightning(vec2 p, float t) {
    vec2 drift1 = vec2(t * 0.024, sin(t * 0.014) * 0.04);
    vec2 drift2 = vec2(t * 0.042, -cos(t * 0.012) * 0.03);

    vec2 q1 = p * vec2(0.88, 1.25) - drift1;
    vec2 warp = vec2(fbm(q1 * 1.1 + 3.1), fbm(q1 * 1.1 + 7.9));
    float cloudA = fbm(q1 * 1.6 + warp * 1.25);
    float cloudB = fbm((p * vec2(1.4, 1.9) - drift2) * 1.7 + warp * 0.65);

    // Organic non-metronomic storm rhythm (~7–10s per cycle on real uTime so lightning remains crisp & natural)
    float cycle = uTime * 0.122 + sin(uTime * 0.043) * 0.34;
    float epoch = floor(cycle);
    float phase = fract(cycle);

    float hSpecies = hash21(vec2(epoch, 7.13));
    float hSide = hash21(vec2(epoch, 19.7));
    float hPos = hash21(vec2(epoch, 31.4));
    float hAng = hash21(vec2(epoch, 47.9));
    float hJag = hash21(vec2(epoch, 61.2));
    float hTint = hash21(vec2(epoch, 83.6));

    // Vary dwell & fade profile subtly per strike (never harsh strobing)
    float peakEnd = 0.44 + hJag * 0.20;
    float arcEnv = smoothstep(0.05, 0.19, phase) * (1.0 - smoothstep(0.22, peakEnd, phase));
    float afterglow = smoothstep(0.03, 0.24, phase) * (1.0 - smoothstep(0.24, 0.84, phase));

    // Push origins away from dead center onto the left or right flanks (wide-screen composition)
    float sideSign = hSide < 0.56 ? -1.0 : 1.0;
    float flankX = sideSign * (0.64 + hPos * 0.78);

    // 4 Distinct Lightning Species:
    //   A (< 0.36): Angled side-flank spider bolt with 2 distinct branches
    //   B (< 0.64): High horizontal / shallow-angled cloud-to-cloud anvil crawler
    //   C (< 0.85): Steeper diagonal twin-leader ribbon bolt on the outer wing
    //   D (>= 0.85): Distant silent sheet-lightning cloud-belly bloom (no harsh bolt)
    bool isCrawler = (hSpecies >= 0.36 && hSpecies < 0.64);
    bool isTwin = (hSpecies >= 0.64 && hSpecies < 0.85);
    bool isSheet = (hSpecies >= 0.85);

    vec2 origin;
    float theta;
    float boltLen;
    if (isCrawler) {
      // Sweep horizontally or at a shallow diagonal across upper/mid clouds inward from a side edge
      origin = vec2(sideSign * (1.08 + hPos * 0.42), 0.18 + hAng * 0.68);
      theta = -sideSign * (1.12 + hAng * 0.38);
      boltLen = 1.25 + hJag * 0.55;
    } else if (isTwin) {
      origin = vec2(flankX, 0.82 + hAng * 0.24);
      theta = -sideSign * (0.28 + hAng * 0.42);
      boltLen = 1.35 + hJag * 0.42;
    } else {
      origin = vec2(flankX, 0.86 + hAng * 0.20);
      float inward = (hAng - 0.35) * 0.88;
      theta = -sideSign * (0.22 + abs(inward) * 0.58) * (hAng > 0.78 ? -1.0 : 1.0);
      boltLen = 1.28 + hJag * 0.48;
    }

    // Transform pixel into rotated local bolt coordinates (along = travel axis, across = lateral offset)
    vec2 lp = rot(theta) * (p - origin);
    float along = -lp.y;
    float across = lp.x;
    float uAlong = clamp(along / max(boltLen, 0.01), 0.0, 1.0);
    float spanMask = smoothstep(-0.06, 0.14, along) * smoothstep(boltLen + 0.12, boltLen * 0.72, along);

    // Per-strike randomized jaggedness frequency, kink amplitude, and core crispness
    float jagFreq = 2.8 + hJag * 3.2;
    float jagAmp = (isCrawler ? 0.34 : 0.24) + hPos * 0.26;
    float jagCoarse = (fbm(vec2(along * jagFreq + epoch * 4.7, epoch * 1.9)) - 0.5) * jagAmp;
    float jagFine = (vnoise(vec2(along * jagFreq * 2.5 + epoch * 2.3, 3.7)) - 0.5) * (jagAmp * 0.32);
    float boltPath = (jagCoarse + jagFine) * smoothstep(0.0, 0.22, uAlong);
    float dMain = abs(across - boltPath);

    float coreSharp = 30.0 + hPos * 26.0;
    float mainCore = exp(-dMain * coreSharp) * spanMask;
    float mainAura = exp(-dMain * (5.2 + hJag * 3.0)) * spanMask;

    // Fork 1 (primary side branch splitting at randomized height & angle)
    float f1Start = 0.18 + hash21(vec2(epoch, 9.1)) * 0.28;
    float f1Dir = hash21(vec2(epoch, 63.2)) > 0.5 ? 1.0 : -1.0;
    float f1Len = 0.34 + hash21(vec2(epoch, 27.5)) * 0.32;
    float f1T = uAlong - f1Start;
    float f1Mask = smoothstep(0.0, 0.05, f1T) * smoothstep(f1Len, 0.02, f1T) * spanMask;
    float f1Jag = (vnoise(vec2(along * 6.4 + epoch * 3.1, 2.7)) - 0.5) * 0.17;
    float f1Path = boltPath + f1Dir * max(f1T, 0.0) * (0.58 + hAng * 0.45) + f1Jag * smoothstep(0.0, 0.16, f1T);
    float fork1Core = exp(-abs(across - f1Path) * (coreSharp * 1.28)) * f1Mask;

    // Fork 2 (secondary opposing or trailing tendril — especially expressive on spider & crawler strikes)
    float f2Start = 0.42 + hash21(vec2(epoch, 51.8)) * 0.24;
    float f2Dir = -f1Dir;
    float f2Len = 0.24 + hash21(vec2(epoch, 74.1)) * 0.28;
    float f2T = uAlong - f2Start;
    float f2Mask = smoothstep(0.0, 0.05, f2T) * smoothstep(f2Len, 0.02, f2T) * spanMask;
    float f2Jag = (vnoise(vec2(along * 7.8 + epoch * 5.9, 8.1)) - 0.5) * 0.14;
    float f2Path = boltPath + f2Dir * max(f2T, 0.0) * (0.48 + hJag * 0.42) + f2Jag * smoothstep(0.0, 0.14, f2T);
    float fork2Core = exp(-abs(across - f2Path) * (coreSharp * 1.45)) * f2Mask;

    // Twin leader partner filament (for Species C twin-ribbon bolts)
    float twinCore = 0.0;
    if (isTwin) {
      float sep = (0.09 + 0.11 * sin(uAlong * 4.2 + epoch)) * smoothstep(0.0, 0.25, uAlong);
      float twinJag = (vnoise(vec2(along * (jagFreq * 1.4) + epoch * 6.3, 9.4)) - 0.5) * 0.14;
      float dTwin = abs(across - (boltPath + f1Dir * sep + twinJag));
      twinCore = exp(-dTwin * (coreSharp * 1.15)) * spanMask * 0.78;
    }

    float boltEnergy = isSheet
      ? 0.0
      : (mainAura * 0.40 + (mainCore + fork1Core * 0.72 + fork2Core * 0.52 + twinCore) * 1.08) * arcEnv;

    // Internal cloud scatter positioned along the active flank (sheet lightning gets twin lush cloud-belly blooms)
    vec2 midCloud = origin + vec2(sin(theta), -cos(theta)) * (boltLen * 0.45);
    float cloudScatter = exp(-length(p - midCloud) * 1.18) * (0.42 + 0.68 * cloudA);
    if (isSheet) {
      vec2 sheetLobeB = vec2(flankX * 0.85, -0.15 + hAng * 0.72);
      cloudScatter += exp(-length(p - sheetLobeB) * 1.05) * (0.45 + 0.72 * cloudB) * 0.85;
    }

    vec3 twilightSky = palette(0.76 + p.y * 0.18 + uColorTime * 0.010) * 0.22;
    vec3 stormClouds = palette(0.54 + cloudA * 0.32 + cloudB * 0.16) * (0.20 + 0.38 * smoothstep(0.28, 0.82, cloudA));
    vec3 spectralShift = mix(vec3(0.78, 0.90, 1.0), vec3(0.95, 0.84, 1.0), hTint);
    vec3 boltTint = mix(palette(0.14 + hTint * 0.18 + uColorTime * 0.012), spectralShift, 0.54);

    vec3 col = mix(twilightSky, stormClouds, 0.78);
    col += boltTint * cloudScatter * afterglow * (isSheet ? 0.86 : 0.64);
    col += boltTint * boltEnergy;
    return col * 0.90;
  }
`,
});
