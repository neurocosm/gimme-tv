import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderWatercolorMountains(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 16: Wet-on-Wet Watercolor Misty Mountains (twilight cold-press paper & layered bleeding ridges)
  vec3 renderWatercolorMountains(vec2 p, float t) {
    float grain = paperGrain(p);
    float skyT = smoothstep(-0.35, 1.05, p.y);

    // Damp twilight cold-press paper base with soft wet-on-wet sky pigment washes
    float skyWash = fbm3(p * vec2(1.15, 1.45) + vec2(t * 0.014, -t * 0.008));
    float skyBloom = smoothstep(0.32, 0.72, skyWash);
    float skyTideEdge = exp(-abs(skyWash - 0.52) * 14.0) * 0.32;

    vec3 paperSkyLow = mix(palette(0.16 + uColorTime * 0.010), vec3(0.46, 0.38, 0.44), 0.30) * 0.62;
    vec3 paperSkyHigh = palette(0.72 + uColorTime * 0.008) * 0.28;
    vec3 col = mix(paperSkyLow, paperSkyHigh, pow(skyT, 0.78));
    col = mix(col, palette(0.28 + skyWash * 0.25 + uColorTime * 0.011) * 0.54, skyBloom * 0.38);
    // Subtle darker capillary tide-mark where upper wet sky wash pools
    col *= (1.0 - skyTideEdge * 0.24);

    // Soft watercolor moon/sun bleed gliding right-to-left through damp mist
    vec2 sunPos = uMoonPos;
    float sunWash = exp(-length(p - sunPos) * 2.25);
    col += mix(palette(0.08 + uColorTime * 0.011), vec3(1.0, 0.88, 0.72), 0.48) * sunWash * 0.40;

    // Shared wet paper granulation evaluated once outside the ridge loop
    float sharedGran = fbm2(p * 3.1 + vec2(t * 0.014, -t * 0.008));

    // 4 Layered wet-on-wet watercolor mountain ridges fading downward into misty valleys
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float drift = t * (0.010 + fi * 0.007) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
      float xCoord = p.x * (0.72 + fi * 0.24) + drift + fi * 4.3;
      float ridge = 0.26 - fi * 0.26
        + (fbm2(vec2(xCoord, fi * 2.1 + 1.3)) - 0.42) * (0.48 - fi * 0.06)
        + sin(xCoord * 1.4 + fi) * 0.06;

      // Soft bleeding wet ridge edge (fuzzier in back, crisper in foreground)
      float bleedW = 0.065 - fi * 0.011;
      float underRidge = smoothstep(ridge + bleedW, ridge - bleedW, p.y);
      // Authentic darker watercolor pigment tide-mark along the upper crest
      float crestRim = exp(-abs(p.y - ridge) * (24.0 + fi * 8.0));
      // Pigment fades softly into pale valley fog near the foot of each ridge
      float depthBelow = clamp((ridge - p.y) * 2.4, 0.0, 1.0);
      float valleyMist = smoothstep(0.18, 0.95, depthBelow) * (0.55 - fi * 0.10);
      float wetGran = 0.84 + 0.30 * (0.5 + 0.5 * sin(sharedGran * 5.0 + fi * 1.9 + p.x * 1.6));

      vec3 ridgePigment = palette(0.56 + fi * 0.11 + uColorTime * 0.010) * (0.48 - fi * 0.085) * wetGran;
      vec3 mistTone = mix(palette(0.24 + uColorTime * 0.009), vec3(0.76, 0.80, 0.92), 0.35) * 0.42;
      vec3 layerCol = mix(ridgePigment, mistTone, valleyMist);
      layerCol *= (1.0 - crestRim * 0.36);

      col = mix(col, layerCol, underRidge * (0.76 + fi * 0.07));
    }

    col *= (1.0 + grain * 0.14);
    return col * 0.94;
  }
`,
});
