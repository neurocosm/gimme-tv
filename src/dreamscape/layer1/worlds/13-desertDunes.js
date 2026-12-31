import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderDesertDunes(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 13: Desert Heat Dunes (layered wind-sculpted twilight sand ridges & gentle thermal horizon shimmer)
  vec3 renderDesertDunes(vec2 p, float t) {
    // Subtle rising heat-mirage shimmer close to the horizon
    float mirageZone = exp(-abs(p.y + 0.08) * 3.8);
    vec2 sp = p;
    sp.x += sin(p.y * 18.0 - t * 1.15 + p.x * 3.0) * 0.012 * mirageZone;

    // Warm desert twilight sky gradient with a soft glowing horizon band
    float skyT = smoothstep(-0.25, 1.0, sp.y);
    vec3 skyTop = palette(0.72 + uColorTime * 0.010) * 0.28;
    vec3 skyHorizon = mix(palette(0.14 + uColorTime * 0.012), vec3(0.98, 0.64, 0.34), 0.36) * 0.78;
    vec3 col = mix(skyHorizon, skyTop, pow(skyT, 0.78));

    // Soft low desert sun/moon aura gliding steadily right-to-left across the twilight sky
    float sunDist = length(sp - vec2(uMoonPos.x, max(0.22, uMoonPos.y - 0.10)));
    col += mix(palette(0.08), vec3(1.0, 0.86, 0.56), 0.48) * exp(-sunDist * 2.9) * 0.45;

    // 4 parallax receding sculpted sand ridges with wind-ripple shading
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float drift = t * (0.014 + fi * 0.011);
      float xCoord = sp.x * (0.85 + fi * 0.32) + drift + fi * 2.1;
      float ridgeY = 0.06 - fi * 0.24
        + sin(xCoord * 1.35) * (0.14 - fi * 0.015)
        + cos(xCoord * 2.45 + fi * 1.4) * 0.055
        + (fbm(vec2(xCoord * 0.9, fi * 3.1)) - 0.5) * 0.08;

      float mask = smoothstep(ridgeY + 0.022, ridgeY - 0.012, sp.y);
      float crestRim = exp(-abs(sp.y - ridgeY) * 24.0) * smoothstep(ridgeY + 0.05, ridgeY - 0.02, sp.y);
      float slopeShadow = smoothstep(ridgeY, ridgeY - 0.42, sp.y);
      float ripples = 0.88 + 0.12 * sin((sp.x * 16.0 + sp.y * 28.0) * (1.0 + fi * 0.2) + fbm(sp * 4.5 + fi) * 4.0);

      vec3 duneTone = mix(
        mix(palette(0.24 + fi * 0.11 + uColorTime * 0.010), vec3(0.76, 0.42, 0.22), 0.35),
        palette(0.68 + fi * 0.06) * 0.22,
        slopeShadow * 0.72 + (3.0 - fi) * 0.08
      ) * ripples;
      vec3 rimLight = mix(palette(0.08 + uColorTime * 0.012), vec3(1.0, 0.82, 0.50), 0.42) * crestRim * (0.35 + fi * 0.12);

      col = mix(col, duneTone + rimLight, mask);
    }

    return col * 0.92;
  }
`,
});
