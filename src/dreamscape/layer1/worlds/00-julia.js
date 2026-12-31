import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderJulia(wpRadial, uBgTime) * radialBreath",
  body: `
  // World 0: Velvet Silk Julia Fractal (zoomed-in, off-center drifting gossamer filaments over smoky obsidian core)
  vec3 renderJulia(vec2 p, float t) {
    // Zoom in (~1.9x) and glide slowly along a sweeping off-center spiral arm instead of a dead-center knot
    vec2 drift = vec2(-0.30 + sin(t * 0.026) * 0.24, 0.14 + cos(t * 0.021) * 0.18);
    vec2 z = p * (0.62 + 0.08 * sin(t * 0.062)) * rot(t * 0.022) + drift;
    vec2 c = vec2(-0.742, 0.184) + 0.030 * vec2(cos(t * 0.045), sin(t * 0.039));

    float trapMin = 10.0;
    float trapLine = 10.0;
    float iterSmooth = 0.0;
    float didEscape = 0.0;
    int maxIter = uQuality > 0.65 ? 42 : (uQuality > 0.30 ? 32 : 24);

    for (int i = 0; i < 42; i++) {
      if (i >= maxIter) break;
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      float r2 = dot(z, z);
      trapMin = min(trapMin, r2);
      trapLine = min(trapLine, abs(z.x * z.y));
      if (r2 > 24.0) {
        iterSmooth = float(i) - log2(log2(r2)) + 4.0;
        didEscape = 1.0;
        break;
      }
      iterSmooth = float(i);
    }

    float n = clamp(iterSmooth / float(maxIter), 0.0, 1.0);
    float trapGlow = exp(-3.4 * sqrt(trapMin));
    float trapSilk = exp(-8.5 * trapLine);

    // Exterior: soft misty twilight wash that blooms into delicate gossamer filaments along the fractal shoreline
    vec3 extBase = palette(n * 1.15 + uColorTime * 0.012 + 0.12);
    vec3 extRim  = palette(n * 0.85 + trapGlow * 0.35 + uColorTime * 0.014 + 0.38);
    float outerWash = pow(n, 0.92) * 0.42;
    float shoreMist = smoothstep(0.18, 0.86, n) * (1.0 - smoothstep(0.86, 1.0, n) * 0.45);
    vec3 extCol = vec3(0.012, 0.015, 0.026)
      + extBase * (0.06 + outerWash)
      + extRim * (shoreMist * 0.34 + trapGlow * 0.18 + trapSilk * 0.16);

    // Interior: deep velvety midnight obsidian with faint whisper-thin internal silk veins (never blown-out solid cyan)
    vec3 intTint = palette(trapGlow * 0.55 + uColorTime * 0.012 + 0.25);
    vec3 intCol = vec3(0.014, 0.017, 0.030)
      + intTint * (0.07 + trapGlow * 0.19 + trapSilk * 0.17);

    // Seamless blend between velvet interior and smoky exterior shoreline
    vec3 col = mix(intCol, extCol, didEscape);

    // Gentle TV-safe desaturation & photographic highlight shoulder so Layer 2 & 3 stay crisp and restful
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma), 0.24);
    col = col / (1.0 + col * 0.82);
    return col * 0.72;
  }
`,
});
