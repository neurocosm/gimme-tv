import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderUkiyoeWaves(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 21: Ukiyo-e Woodblock Mist & Waves (layered Japanese woodblock swells on mulberry washi paper)
  vec3 renderUkiyoeWaves(vec2 p, float t) {
    float grain = paperGrain(p * vec2(0.75, 1.45));
    // Soft twilight mulberry washi sky with classic woodblock bokashi gradient
    float skyGrad = smoothstep(-0.25, 1.0, p.y);
    vec3 skyLow = mix(palette(0.16 + uColorTime * 0.010), vec3(0.74, 0.66, 0.58), 0.28) * 0.56;
    vec3 skyHigh = palette(0.70 + uColorTime * 0.009) * 0.26;
    vec3 col = mix(skyLow, skyHigh, pow(skyGrad, 0.76));

    // Pale woodblock moon/sun disc gliding right-to-left behind horizontal mist bands
    vec2 discPos = uMoonPos;
    float discMask = smoothstep(0.30, 0.275, length(p - discPos));
    vec3 discCol = mix(vec3(0.96, 0.88, 0.74), palette(0.08 + uColorTime * 0.011), 0.24) * 0.86;
    col = mix(col, discCol, discMask * 0.82);

    // Classic horizontal drifting woodblock mist ribbons (kasumi) across upper sky
    float mistBand1 = exp(-pow((p.y - 0.34 - sin(p.x * 0.8 + t * 0.06) * 0.03) / 0.085, 2.0))
                    * smoothstep(-0.2, 0.7, sin(p.x * 1.15 - t * 0.08 + 1.0));
    float mistBand2 = exp(-pow((p.y - 0.14 - cos(p.x * 0.9 - t * 0.05) * 0.025) / 0.070, 2.0))
                    * smoothstep(-0.3, 0.7, cos(p.x * 1.35 + t * 0.06));
    vec3 kasumiCol = mix(palette(0.22 + uColorTime * 0.010), vec3(0.84, 0.82, 0.78), 0.36) * 0.54;
    col = mix(col, kasumiCol, clamp(mistBand1 * 0.44 + mistBand2 * 0.38, 0.0, 0.55));

    // 4 Layered stylized rolling Ukiyo-e woodblock ocean swells with crisp ink crest lines & pale foam lace
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
      float phase = p.x * (1.85 + fi * 0.42) - t * (0.20 + fi * 0.06) * dir + fi * 2.4;
      // Characteristic asymmetric curling woodblock wave silhouette (sharp crests, wide troughs)
      float swell = sin(phase) + 0.30 * sin(phase * 2.0 - 0.65 * dir) + 0.10 * sin(phase * 3.0);
      float waveY = 0.04 - fi * 0.25 + swell * (0.11 + fi * 0.015);

      float belowWave = smoothstep(waveY + 0.012, waveY - 0.012, p.y);
      float depthInWave = clamp((waveY - p.y) * 3.4, 0.0, 1.0);
      // Curved interior woodblock water-rib striations following the wave contour
      float woodblockRibs = 0.5 + 0.5 * sin((waveY - p.y) * 44.0 + sin(phase) * 1.4);

      vec3 waveTop = mix(palette(0.46 + fi * 0.08 + uColorTime * 0.010), vec3(0.32, 0.54, 0.68), 0.32) * (0.58 - fi * 0.06);
      vec3 waveDeep = palette(0.68 + fi * 0.06 + uColorTime * 0.010) * (0.28 - fi * 0.03);
      vec3 waveCol = mix(waveTop, waveDeep, smoothstep(0.0, 0.85, depthInWave));
      waveCol *= (0.90 + 0.16 * woodblockRibs);

      // Pale woodblock foam trim & fine dark sumi ink outline right along each wave crest
      float foamTrim = smoothstep(0.055, 0.010, abs(p.y - (waveY - 0.018))) * smoothstep(0.15, 0.85, swell);
      float inkLine = exp(-abs(p.y - waveY) * 105.0);
      vec3 foamCol = mix(vec3(0.95, 0.93, 0.88), palette(0.10 + uColorTime * 0.011), 0.16) * 0.84;

      vec3 layerCol = mix(waveCol, foamCol, foamTrim * 0.72);
      layerCol = mix(layerCol, vec3(0.05, 0.07, 0.12), inkLine * 0.75);
      col = mix(col, layerCol, belowWave);
    }

    // Subtle fibrous mulberry washi paper tooth
    col *= (1.0 + grain * 0.15);
    return col * 0.94;
  }
`,
});
